/* Node 单测：巅峰之作_战斗 剧本适配器（解析 / 导入 / 导出）。
 * 运行：node test/scriptgen.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
function deq(a, b) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b)); }

const root = path.join(__dirname, '..');
const sandbox = {
  console, Math, Number, JSON, Array, Object, String, Boolean, Infinity, NaN,
  isFinite, isNaN, parseInt, parseFloat
};
vm.createContext(sandbox);
for (const file of ['js/sim.js', 'js/defaults.js', 'js/scriptgen.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const D = vm.runInContext('Danmaku', sandbox);
const SG = vm.runInContext('DanmakuScriptGen', sandbox);
const DATA = vm.runInContext('DEFAULT_DATA', sandbox);

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log('  ok  ' + name); }
  catch (err) { console.error('  FAIL ' + name); throw err; }
}

const BASE_GD = `extends RefCounted
## 测试 · 甲
const DATA := {
	# 注释行
	"name": "测试 · 甲",
	"kind": "elite",
	"accent": Color(0.50, 0.25, 1.00),
	"hp": 77,
	"mode": "chase",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle_cover.tscn",
	"requires": ["slime_a"],
	"bullet_speed": 240,
	"modules": [
		{
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.2, "do": "fan", "count": 5, "spread": 60.0, "pierce_middle": true},
				{"t": 1.0, "do": "wall", "count": 1, "dir": [-0.819, -0.574], "speed": 150},
			],
		},
	],
	"rounds": [[0]],
}
`;

function makeEnc(godot, patterns) {
  const g = Object.assign({
    id: 'demo', name: '测试敌人', kind: 'normal', accent: '#7dd3fc', hp: 50,
    mode: 'loop', afterPlayerTurn: 'boss_swap', field: 'res://scenes/battle.tscn',
    requires: [], rounds: [[0]], stats: {}
  }, godot || {});
  return {
    id: 'enc_' + g.id, name: g.name, kind: 'mob', theme: g.accent, note: '',
    godot: g,
    patterns: (patterns || [{ name: '第 1 段' }]).map(function (p) {
      return D.normalizePattern(Object.assign({ color: g.accent, boss: { x: 450, y: 320 }, emitters: [] }, p));
    })
  };
}

console.log('\n[1] GDScript DATA 解析');

test('能解析注释、Color、Vector2、数组和嵌套动作', () => {
  const data = SG.parseEnemyFile(BASE_GD);
  assert.strictEqual(data.name, '测试 · 甲');
  assert.strictEqual(data.kind, 'elite');
  assert.strictEqual(data.accent.__gd, 'Color');
  assert.ok(Math.abs(data.accent.r - 0.5) < 1e-9);
  assert.ok(Math.abs(data.accent.b - 1) < 1e-9);
  assert.strictEqual(data.hp, 77);
  assert.strictEqual(data.bullet_speed, 240);
  deq(data.requires, ['slime_a']);
  assert.strictEqual(data.modules.length, 1);
  assert.strictEqual(data.modules[0].pos.x, 320);
  assert.strictEqual(data.modules[0].pos.y, 180);
  assert.strictEqual(data.modules[0].script.length, 2);
  assert.strictEqual(data.modules[0].script[0].do, 'fan');
  assert.strictEqual(data.modules[0].script[0].pierce_middle, true);
  assert.strictEqual(data.modules[0].script[1].dir[0], -0.819);
  deq(data.rounds, [[0]]);
});

test('文件没有 DATA 或括号不配对会抛错', () => {
  assert.throws(function () { SG.parseEnemyFile('extends RefCounted\nconst FOO := {}'); });
  assert.throws(function () { SG.parseEnemyFile('const DATA := { "a": [1, 2 }'); });
});

console.log('\n[2] DATA → 工坊');

test('敌人字段、数值覆盖和位置映射', () => {
  const data = SG.parseEnemyFile(BASE_GD);
  const enc = SG.encounterFromData(data, 'test_elite');
  assert.strictEqual(enc.godot.id, 'test_elite');
  assert.strictEqual(enc.godot.name, '测试 · 甲');
  assert.strictEqual(enc.godot.kind, 'elite');
  assert.strictEqual(enc.godot.accent, '#8040ff');
  assert.strictEqual(enc.godot.hp, 77);
  assert.strictEqual(enc.godot.mode, 'chase');
  assert.strictEqual(enc.godot.afterPlayerTurn, 'player_reset');
  assert.strictEqual(enc.godot.field, 'res://scenes/battle_cover.tscn');
  deq(enc.godot.requires, ['slime_a']);
  assert.strictEqual(enc.godot.stats.bullet_speed, 240);
  deq(enc.patterns[0].boss, { x: 320, y: 180 });
  assert.strictEqual(enc.patterns[0].emitters.length, 2);
  const fan = enc.patterns[0].emitters[0];
  assert.strictEqual(fan.type, 'fan');
  assert.strictEqual(fan.count, 5);
  assert.strictEqual(fan.arc, 60);
  assert.strictEqual(fan.aim, true);
  assert.strictEqual(fan.speed, 216); // 240 × 0.9
  assert.strictEqual(fan.speedAuto, true);
  assert.strictEqual(fan.start, 0.2);
  assert.strictEqual(fan.extra.pierce_middle, true);
  const wall = enc.patterns[0].emitters[1];
  assert.strictEqual(wall.type, 'fan');
  assert.strictEqual(wall.aim, false);
  assert.strictEqual(wall.count, 1);
  assert.ok(Math.abs(wall.angle - 215.02) < 0.05);
  assert.strictEqual(wall.speed, 150);
  assert.strictEqual(wall.speedAuto, false);
  assert.strictEqual(wall.extra.speed, undefined);
});

test('各动词映射到对应发射器，并保留额外字段', () => {
  const data = {
    name: '动词测试', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0, b: 0 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.1, do: 'aimed', pierce: true, charge: 0.4, speed: 260 },
        { t: 0.5, do: 'ring', count: 8, phase: 30 },
        { t: 0.6, do: 'wall', count: 9, spacing: 30, gap_index: 4, gap_width: 2, dir: [0, 1], speed: 210 },
        { t: 0.7, do: 'snipe', speed: 600, lead: 0.15 },
        { t: 0.8, do: 'rain', count: 6, speed: 220 },
        { t: 0.9, do: 'burst', charge: 0.5, count: 7, spread: 80 },
        { t: 1.0, do: 'swap' },
        { t: 1.1, do: 'arena', w: 400, h: 200 },
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'verbs');
  const em = enc.patterns[0].emitters;
  assert.strictEqual(em.length, 6);
  assert.strictEqual(enc.importWarnings.length, 2);
  assert.strictEqual(enc.patterns[0].rawActions.length, 2);
  assert.strictEqual(enc.patterns[0].rawActions[0].do, 'swap');
  assert.strictEqual(enc.patterns[0].rawActions[1].do, 'arena');
  assert.strictEqual(em[0].type, 'fan');
  assert.strictEqual(em[0].count, 1);
  assert.strictEqual(em[0].aim, true);
  assert.strictEqual(em[0].extra.pierce, true);
  assert.strictEqual(em[0].charge, 0.4);
  assert.strictEqual(em[0].start, 0.5);
  assert.strictEqual(em[1].type, 'ring');
  assert.strictEqual(em[1].angle, 30);
  assert.strictEqual(em[1].speed, 210);
  assert.strictEqual(em[1].speedAuto, true);
  assert.strictEqual(em[2].type, 'wall');
  assert.strictEqual(em[2].count, 9);
  assert.strictEqual(em[2].speed, 210);
  /* 墙的几何提到发射器字段上（预览和导出共用），extra 里不再重复存一份 */
  assert.strictEqual(em[2].wallSpacing, 30);
  assert.strictEqual(em[2].gapIndex, 4);
  assert.strictEqual(em[2].gapWidth, 2);
  assert.strictEqual(em[2].aim, false);
  assert.strictEqual(em[2].angle, 90);
  assert.strictEqual(em[2].extra.spacing, undefined);
  assert.strictEqual(em[2].extra.gap_index, undefined);
  assert.strictEqual(em[2].extra.dir, undefined);
  deq(em[2].src.keys.slice().sort(), ['gapIndex', 'gapWidth', 'wallSpacing']);
  assert.strictEqual(em[3].type, 'snipe');
  assert.strictEqual(em[3].speed, 600);
  assert.strictEqual(em[3].extra.lead, 0.15);
  assert.strictEqual(em[4].type, 'rain');
  assert.strictEqual(em[4].count, 6);
  assert.strictEqual(em[4].speed, 220);
  assert.strictEqual(em[5].type, 'fan');
  assert.strictEqual(em[5].extra._burst, true);
  assert.strictEqual(em[5].charge, 0.5);
  assert.strictEqual(em[5].start, 1.4);
});

console.log('\n[3] 工坊 → 动作');

test('瞄准扇形 / 单发 / 环形 / 锁定弹 / 弹雨', () => {
  const enc = makeEnc({}, [{
    name: '各种动作',
    emitters: [
      { type: 'fan', aim: true, count: 5, arc: 60, speed: 200, start: 0.2, interval: 0.5, duration: 1.0 },
      { type: 'fan', aim: true, count: 1, arc: 0, speed: 220, start: 0.3, interval: 1, duration: 0.1 },
      { type: 'ring', count: 8, angle: 10, angleStep: 15, speed: 170, start: 0.2, interval: 0.5, duration: 1.0 },
      { type: 'snipe', count: 1, speed: 600, start: 0.5, duration: 0.1, extra: { lead: 0.15, shield: true } },
      { type: 'rain', count: 6, speed: 220, start: 0.4, duration: 0.1 },
    ]
  }]);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(built.warnings.length, 0);
  const fans = s.filter(a => a.do === 'fan');
  assert.strictEqual(fans.length, 3);
  assert.strictEqual(fans[0].count, 5);
  assert.strictEqual(fans[0].spread, 60);
  deq(fans.map(a => a.t), [0.2, 0.7, 1.2]);
  const aimed = s.filter(a => a.do === 'aimed');
  assert.strictEqual(aimed.length, 1);
  assert.strictEqual(aimed[0].speed, 220);
  assert.strictEqual(aimed[0].count, undefined);
  const rings = s.filter(a => a.do === 'ring');
  deq(rings.map(a => a.phase), [10, 25, 40]);
  assert.strictEqual(rings[0].count, 8);
  const snipe = s.find(a => a.do === 'snipe');
  assert.strictEqual(snipe.speed, 600);
  assert.strictEqual(snipe.lead, 0.15);
  assert.strictEqual(snipe.shield, true);
  const rain = s.find(a => a.do === 'rain');
  assert.strictEqual(rain.count, 6);
  assert.strictEqual(rain.speed, 220);
});

test('固定方向扇形会被拆成 wall count=1 dir；蓄力时间写进 t / charge', () => {
  const enc = makeEnc({}, [{
    name: '固定方向',
    emitters: [
      { type: 'fan', aim: false, count: 1, angle: 180, arc: 0, speed: 150, start: 0.4, duration: 0.1, extra: { pierce: true } },
      { type: 'fan', aim: false, count: 2, angle: 0, arc: 30, speed: 200, start: 1.5, charge: 0.5, interval: 1, duration: 0.1 },
      { type: 'fan', aim: true, count: 3, arc: 70, speed: 189, start: 1.5, charge: 0.5, interval: 1, duration: 0.1, extra: { _burst: true, pierce_all: true } },
    ]
  }]);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  const single = s.find(a => a.do === 'wall' && a.count === 1);
  assert.ok(single, '没生成 wall count=1');
  deq(single.dir, [-1, 0]);
  assert.strictEqual(single.speed, 150);
  assert.strictEqual(single.pierce, true);
  const pair = s.filter(a => a.do === 'wall' && a.t === 1.5);
  assert.strictEqual(pair.length, 2);
  assert.strictEqual(pair[0].charge, undefined);
  assert.ok(built.warnings.some(w => w.text.includes('固定方向多发')));
  const burst = s.find(a => a.do === 'burst');
  assert.strictEqual(burst.count, 3);
  assert.strictEqual(burst.spread, 70);
  assert.strictEqual(burst.charge, 0.5);
  assert.strictEqual(burst.t, 1.0);
  assert.strictEqual(burst._burst, undefined);
  assert.strictEqual(burst.pierce_all, true);
});

test('新版弹幕墙：几何在发射器字段上，导出与预览共用；朝玩家时不写 dir', () => {
  const enc = makeEnc({}, [{
    name: '墙',
    emitters: [
      { type: 'wall', count: 8, wallSpacing: 28, gapIndex: 3, gapWidth: 2, aim: false, angle: 90, speed: 200, start: 0, duration: 0.1 },
      { type: 'wall', count: 9, wallSpacing: 30, gapIndex: 4, gapWidth: 2, aim: true, speed: 210, start: 0.2, duration: 0.1 },
      { type: 'wall', count: 8, gap: 160, gapAim: true, angle: 90, speed: 200, start: 0.4, duration: 0.1 },
    ]
  }]);
  const built = SG.buildData(enc, {});
  const walls = built.modules[0].script;
  const a = walls[0];
  assert.strictEqual(a.do, 'wall');
  assert.strictEqual(a.count, 8);
  assert.strictEqual(a.spacing, 28);
  assert.strictEqual(a.gap_index, 3);
  assert.strictEqual(a.gap_width, 2);
  deq(a.dir, [0, 1]);
  assert.strictEqual(a.speed, 200);
  const b = walls[1];
  assert.strictEqual(b.spacing, 30);
  assert.strictEqual(b.gap_index, 4);
  assert.strictEqual(b.gap_width, 2);
  assert.strictEqual(b.dir, undefined, '朝玩家的墙不该写 dir');
  const c = walls[2];
  assert.strictEqual(c.gap_width, 6);
  assert.strictEqual(c.gap_index, 1);
  assert.ok(built.warnings.some(w => w.text.includes('缺口跟玩家')));
});

test('导入的墙：源里没写 dir / spacing / gap 就原样不写，改了才写', () => {
  const data = {
    name: '墙往返', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0, b: 0 }, modules: [{
      pos: { __gd: 'Vector2', x: 520, y: 180 },
      script: [
        { t: 0.5, do: 'wall', count: 9, spacing: 30, gap_index: 4, gap_width: 1 },
        { t: 1.5, do: 'wall', count: 7, dir: [0, 1], speed: 200 },
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'wallrt');
  const em = enc.patterns[0].emitters;
  assert.strictEqual(em[0].aim, true);
  assert.strictEqual(em[1].aim, false);
  const a = SG.buildData(enc, {}).modules[0].script;
  assert.strictEqual(a[0].dir, undefined, '没写 dir 的墙导出时也不该有 dir');
  assert.strictEqual(a[0].spacing, 30);
  assert.strictEqual(a[0].gap_index, 4);
  assert.strictEqual(a[1].spacing, undefined, '源里没写 spacing 且没改过 → 不写');
  assert.strictEqual(a[1].gap_index, undefined);
  assert.strictEqual(a[1].gap_width, undefined);
  deq(a[1].dir, [0, 1]);
  /* 用户把间距改掉 → 这次要写回 */
  em[1].wallSpacing = 40;
  const b = SG.buildData(enc, {}).modules[0].script;
  assert.strictEqual(b[1].spacing, 40);
});

test('源里没写的字段不写回默认值；改了才写（激光 / 落雷 / 重锤 / 轨迹）', () => {
  const data = {
    name: '默认值', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0, b: 0 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.5, do: 'laser', count: 3 },
        { t: 1.0, do: 'lightning', count: 2 },
        { t: 1.5, do: 'hammer', w: 120, h: 80 },
        { t: 2.0, do: 'path', points: [[100, 100], [300, 200]] },
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'defaults');
  const s = SG.buildData(enc, {}).modules[0].script;
  const laser = s.find(a => a.do === 'laser');
  assert.strictEqual(laser.count, 3);
  assert.strictEqual(laser.telegraph, undefined, '没写预警就不该把 0.75 写死');
  assert.strictEqual(laser.width, undefined);
  assert.strictEqual(laser.color, undefined);
  const bolt = s.find(a => a.do === 'lightning');
  assert.strictEqual(bolt.count, 2);
  assert.strictEqual(bolt.width, undefined);
  assert.strictEqual(bolt.damage, undefined);
  const hammer = s.find(a => a.do === 'hammer');
  assert.strictEqual(hammer.w, 120);
  assert.strictEqual(hammer.h, 80);
  assert.strictEqual(hammer.telegraph, undefined);
  const p = s.find(a => a.do === 'path');
  assert.strictEqual(p.count, undefined);
  assert.strictEqual(p.life, undefined);
  assert.strictEqual(p.speed, undefined, '轨迹弹没写 speed 就跟着 bullet_speed');
  /* 改一个字段 → 只有它被写回 */
  enc.patterns[0].emitters[0].telegraph = 1.2;
  const s2 = SG.buildData(enc, {}).modules[0].script;
  assert.strictEqual(s2.find(a => a.do === 'laser').telegraph, 1.2);
  assert.strictEqual(s2.find(a => a.do === 'laser').width, undefined);
});

test('备注注释能读回来；accent 原样保留；未知字符会报错而不是被吞掉', () => {
  const enc = makeEnc({ accent: '#8040ff' }, [
    { name: '第 1 段', note: '先慢后快', emitters: [{ type: 'fan', aim: true, count: 3, arc: 30, speed: 200, start: 0, duration: 0.1 }] },
    { name: '第 2 段', note: '', emitters: [{ type: 'ring', count: 6, speed: 150, start: 0, duration: 0.1 }] }
  ]);
  enc.note = '这只敌人专测往返';
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('# 备注：这只敌人专测往返'));
  assert.ok(text.includes('# 备注：先慢后快'));
  const back = SG.encounterFromData(SG.parseEnemyFile(text), 'demo');
  assert.strictEqual(back.note, '这只敌人专测往返');
  assert.strictEqual(back.patterns[0].note, '先慢后快');
  assert.strictEqual(back.patterns[1].note, '');
  const again = SG.formatEnemyFile(back, {}).text;
  assert.strictEqual(again, text, '备注读回来之后二次导出应完全一致');
  /* accent：导入时记住原始浮点，颜色没改就原样写回 */
  const data = SG.parseEnemyFile('const DATA := {"name": "c", "accent": Color(0.902, 0.302, 0.302), "modules": []}');
  const c = SG.encounterFromData(data, 'c');
  assert.ok(SG.formatEnemyFile(c, {}).text.includes('"accent": Color(0.902, 0.302, 0.302)'));
  /* Color("#rrggbb") 原样写回 */
  const hexData = SG.parseEnemyFile('const DATA := {"name": "h", "accent": Color("#fb7185"), "modules": []}');
  const h = SG.encounterFromData(hexData, 'h');
  assert.ok(SG.formatEnemyFile(h, {}).text.includes('"accent": Color("#fb7185")'));
  /* 认不出的字符必须报错，不能悄悄吞掉 */
  assert.throws(function () { SG.parseEnemyFile('const DATA := {"name": "x" @ 1}'); }, /无法识别的字符/);
});

test('轨迹可导出；激光可导出；追踪 / 加速度会警告并忽略', () => {
  const enc = makeEnc({}, [{
    name: '不支持',
    emitters: [
      { type: 'laser', count: 2, duration: 1 },
      { type: 'path', count: 4, duration: 1 },
      { type: 'fan', aim: true, count: 1, accel: 30, homing: 40, jitter: 5, offsetX: 10, speed: 200, start: 0, duration: 0.1 },
    ]
  }]);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(s.length, 3);
  assert.ok(s.some(a => a.do === 'laser'));
  const pathAction = s.find(a => a.do === 'path');
  assert.ok(pathAction, '轨迹应导出为 path 动作');
  assert.ok(Array.isArray(pathAction.points) && pathAction.points.length >= 2, '轨迹点已映射');
  assert.ok(s.some(a => a.do === 'aimed'));
  const skips = built.warnings.filter(w => w.level === 'skip');
  assert.strictEqual(skips.length, 0);
  assert.ok(built.warnings.some(w => w.level === 'warn' && w.text.includes('加速度')));
});

test('激光 laser 导入与导出字段（包含颜色 / 偏移 / 伤害）', () => {
  const data = {
    name: '激光测试', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0, b: 0 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.5, do: 'laser', count: 3, arc: 90, aim: true, telegraph: 0.8, beam_life: 0.5, spin: 20, width: 12 },
        { t: 2.6, do: 'laser', count: 4, arc: 360, angle: 90, telegraph: 0.9, beam_life: 1.0, spin: 45, length: 700, width: 10, offset_x: 5, offset_y: -3, color: '#ff00aa', damage: 3, charge: 0.3 },
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'lasertest');
  const em = enc.patterns[0].emitters;
  assert.strictEqual(em.length, 2);
  assert.strictEqual(em[0].type, 'laser');
  assert.strictEqual(em[0].aim, true);
  assert.strictEqual(em[0].arc, 90);
  assert.strictEqual(em[0].telegraph, 0.8);
  assert.strictEqual(em[0].beamLife, 0.5);
  assert.strictEqual(em[0].spin, 20);
  assert.strictEqual(em[0].color, '#fb7185');
  assert.strictEqual(em[0].start, 0.5);
  assert.strictEqual(em[1].length, 700);
  assert.strictEqual(em[1].offsetX, 5);
  assert.strictEqual(em[1].offsetY, -3);
  assert.strictEqual(em[1].color, '#ff00aa');
  assert.strictEqual(em[1].extra.damage, 3);
  assert.strictEqual(em[1].charge, 0);
  assert.ok(enc.importWarnings.some(w => w.text.indexOf('laser 不支持 charge') >= 0));
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(s.length, 2);
  assert.strictEqual(s[0].do, 'laser');
  assert.strictEqual(s[0].aim, true);
  assert.strictEqual(s[0].arc, 90);
  assert.strictEqual(s[0].beam_life, 0.5);
  /* 源文件没写颜色 / 偏移：导出时也不能把默认值写死，否则会盖掉敌人的数值覆盖 */
  assert.strictEqual(s[0].color, undefined);
  assert.strictEqual(s[0].offset_x, undefined);
  assert.strictEqual(s[0].offset_y, undefined);
  assert.strictEqual(s[1].color, '#ff00aa');
  assert.strictEqual(s[1].offset_x, 5);
  assert.strictEqual(s[1].offset_y, -3);
  assert.strictEqual(s[1].damage, 3);
  assert.strictEqual(s[1].charge, undefined);
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('"do": "laser"'));
  assert.ok(text.includes('"color": "#ff00aa"'));
  const back = SG.parseEnemyFile(text);
  assert.strictEqual(back.modules[0].script[1].length, 700);
});

test('发射次数过多会抽样，动作总数有上限', () => {
  const enc = makeEnc({}, [{
    name: '无限',
    emitters: [{ type: 'ring', count: 4, speed: 100, start: 0, interval: 0.1, duration: 0 }]
  }]);
  const built = SG.buildData(enc, {});
  assert.ok(built.actionCount <= 24);
  assert.ok(built.warnings.some(w => w.text.includes('抽样')));
  assert.ok(built.warnings.some(w => w.text.includes('前 8 秒')));
});

test('段级特殊动作 swap / knock / arena 不预览，但原样写回导出', () => {
  const enc = SG.encounterFromData({
    name: '特殊动作', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0, b: 0 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.0, do: 'arena', w: 460, h: 250, time: 1.0 },
        { t: 0.5, do: 'fan', count: 3, spread: 30 },
        { t: 1.2, do: 'swap' },
        { t: 1.6, do: 'knock', knock_to: [60, 180] },
      ]
    }], rounds: [[0]]
  }, 'special');
  assert.strictEqual(enc.patterns[0].emitters.length, 1);
  assert.strictEqual(enc.patterns[0].rawActions.length, 3);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  deq(s.map(a => a.do), ['arena', 'fan', 'swap', 'knock']);
  deq(s[0], { t: 0, do: 'arena', w: 460, h: 250, time: 1 });
  deq(s[3], { t: 1.6, do: 'knock', knock_to: [60, 180] });
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('"do": "arena"'));
  assert.ok(text.includes('"do": "swap"'));
  const back = SG.parseEnemyFile(text);
  assert.strictEqual(back.modules[0].script.length, 4);
});

test('闪电 lightning 导入、导出与字段保留', () => {
  const data = {
    name: '闪电测试', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 0.5, g: 0.8, b: 1 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.3, do: 'lightning', count: 4, width: 32, telegraph: 0.7, life: 0.22 },
        { t: 1.0, do: 'lightning', count: 1, width: 20, telegraph: 0.2, life: 0.1, charge: 0.5 },
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'lightning');
  const em = enc.patterns[0].emitters;
  assert.strictEqual(em.length, 2);
  assert.strictEqual(em[0].type, 'lightning');
  assert.strictEqual(em[0].count, 4);
  assert.strictEqual(em[0].width, 32);
  assert.strictEqual(em[0].telegraph, 0.7);
  assert.strictEqual(em[0].beamLife, 0.22);
  assert.strictEqual(em[0].start, 0.3);
  assert.strictEqual(em[0].charge, 0);
  assert.ok(enc.importWarnings.some(w => w.text.indexOf('charge') >= 0));
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(s.length, 2);
  assert.strictEqual(s[0].do, 'lightning');
  assert.strictEqual(s[0].count, 4);
  assert.strictEqual(s[0].width, 32);
  assert.strictEqual(s[0].telegraph, 0.7);
  assert.strictEqual(s[0].life, 0.22);
  assert.strictEqual(s[1].t, 1.0);
  assert.strictEqual(s[1].charge, undefined);
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('"do": "lightning"'));
  const back = SG.parseEnemyFile(text);
  assert.strictEqual(back.modules[0].script[0].life, 0.22);
});

test('闪电发射器按轮次导出，蓄力警告并忽略', () => {
  const enc = makeEnc({}, [{
    name: '电',
    emitters: [{ type: 'lightning', count: 2, width: 30, telegraph: 0.4, beamLife: 0.2, start: 0.5, interval: 1, duration: 1.5, charge: 0.3, color: '#bfe9ff' }]
  }]);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(s.length, 2);
  assert.strictEqual(s[0].t, 0.5);
  assert.strictEqual(s[0].count, 2);
  assert.strictEqual(s[0].width, 30);
  assert.strictEqual(s[0].telegraph, 0.4);
  assert.strictEqual(s[0].life, 0.2);
  assert.strictEqual(s[1].t, 1.5);
  assert.strictEqual(s[0].charge, undefined);
  assert.ok(built.warnings.some(w => w.text.includes('lightning 不支持蓄力')));
});

test('闪电新增 angle / positions / length / damage 可导入导出', () => {
  const data = {
    name: '闪电扩展', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 0.5, g: 0.8, b: 1 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.5, do: 'lightning', count: 1, width: 20, telegraph: 0.6, life: 0.2, angle: 105, length: 430, damage: 3, positions: [[120, 20, 100], [320, 20]] }
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'lightning2');
  const em = enc.patterns[0].emitters[0];
  assert.strictEqual(em.angle, 105);
  assert.strictEqual(em.length, 430);
  assert.strictEqual(em.damage, 3);
  assert.strictEqual(em.positions.length, 2);
  const built = SG.buildData(enc, {});
  const a = built.modules[0].script[0];
  assert.strictEqual(a.angle, 105);
  assert.strictEqual(a.length, 430);
  assert.strictEqual(a.damage, 3);
  deq(a.positions, [[120, 20, 100], [320, 20]]);
});

test('轨迹 path 导入再导出保留折线与字段', () => {
  const data = {
    name: '轨迹测试', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 0.3, g: 0.7, b: 0.9 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.5, do: 'path', points: [[100, 100], [250, 120], [400, 250]], count: 6, spacing: 20, speed: 200, life: 8 }
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'pathtest');
  const em = enc.patterns[0].emitters[0];
  assert.strictEqual(em.type, 'path');
  assert.strictEqual(em.name, '轨迹');
  assert.strictEqual(em.count, 6);
  assert.ok(Array.isArray(em.path) && em.path.length === 3);
  const built = SG.buildData(enc, {});
  const a = built.modules[0].script[0];
  assert.strictEqual(a.do, 'path');
  deq(a.points[0], [100, 100]);
  deq(a.points[1], [250, 120]);
  deq(a.points[2], [400, 250]);
  assert.strictEqual(a.count, 6);
  assert.strictEqual(a.speed, 200);
  assert.ok(built.warnings.every(w => w.level !== 'skip'));
  // 工坊发射器导出：路径点按目标坐标映射，且保留 count / spacing / speed
  const enc2 = makeEnc({}, [{
    name: '手绘',
    emitters: [{
      type: 'path', count: 5, spacing: 30, speed: 220, start: 0.5, duration: 0, interval: 1,
      path: [[0, 0], [100, 20], [100, 160]], offsetX: 0, offsetY: 0
    }]
  }]);
  const built2 = SG.buildData(enc2, {});
  const p2 = built2.modules[0].script.find(x => x.do === 'path');
  assert.ok(p2 && p2.points.length === 3);
  assert.strictEqual(p2.count, 5);
  assert.ok(p2.spacing >= 1);
});

test('重锤 hammer 导入、形状字段与导出', () => {
  const data = {
    name: '重锤测试', kind: 'normal', hp: 10, mode: 'loop', after_player_turn: 'boss_swap',
    accent: { __gd: 'Color', r: 1, g: 0.6, b: 0.3 }, modules: [{
      pos: { __gd: 'Vector2', x: 320, y: 180 },
      script: [
        { t: 0.5, do: 'hammer', telegraph: 0.9, w: 100, h: 66, shape: 'rect' },
        { t: 2.0, do: 'hammer', x: 220, y: 240, telegraph: 0.8, shape: 'circle', r: 40, damage: 3 },
        { t: 3.0, do: 'hammer', x: 400, y: 140, telegraph: 0.7, shape: 'ellipse', w: 120, h: 80 },
        { t: 4.0, do: 'hammer', x: 320, y: 180, telegraph: 0.8, shape: 'polygon', points: [[0, -40], [40, 0], [0, 40], [-40, 0]] }
      ]
    }], rounds: [[0]]
  };
  const enc = SG.encounterFromData(data, 'hammertest');
  const em = enc.patterns[0].emitters;
  assert.strictEqual(em.length, 4);
  assert.ok(em.every(x => x.type === 'hammer'));
  assert.strictEqual(em[0].aim, true);
  assert.strictEqual(em[1].aim, false);
  assert.strictEqual(em[1].shape, 'circle');
  assert.strictEqual(em[1].r, 40);
  assert.strictEqual(em[1].damage, 3);
  assert.strictEqual(em[2].shape, 'ellipse');
  assert.strictEqual(em[3].shape, 'polygon');
  assert.strictEqual(em[3].points.length, 4);
  const built = SG.buildData(enc, {});
  const s = built.modules[0].script;
  assert.strictEqual(s.length, 4);
  assert.ok(s.every(x => x.do === 'hammer'));
  assert.strictEqual(s[0].x, undefined);
  assert.strictEqual(s[0].y, undefined);
  assert.strictEqual(s[0].shape, 'rect');
  assert.strictEqual(s[1].shape, 'circle');
  assert.strictEqual(s[1].r, 40);
  assert.ok(Number.isFinite(s[1].x) && Number.isFinite(s[1].y));
  assert.strictEqual(s[2].shape, 'ellipse');
  assert.strictEqual(s[3].shape, 'polygon');
  assert.strictEqual(s[3].points.length, 4);
  assert.ok(built.warnings.every(w => w.level !== 'skip'));
});

console.log('\n[4] DATA / 文件格式');

test('敌人字段和数值覆盖被写成 DATA，坐标映射到 640×360', () => {
  const enc = makeEnc({
    id: 'demo', name: '演示', kind: 'elite', accent: '#ff8800', hp: 123, mode: 'chase',
    afterPlayerTurn: 'player_reset', field: 'res://scenes/battle_cover.tscn',
    requires: ['slime_a', 'slime_b'], rounds: [[0], [0]], stats: { bullet_speed: 240, bullet_damage: 3, qte_seq_len: 4 }
  }, [{ name: '第 1 段', emitters: [{ type: 'fan', aim: true, count: 3, arc: 30, speed: 200, start: 0, duration: 0.1 }] }]);
  const r = SG.formatEnemyFile(enc, {});
  assert.strictEqual(r.id, 'demo');
  const t = r.text;
  assert.ok(t.startsWith('extends RefCounted\n'));
  assert.ok(t.includes('const DATA := {'));
  assert.ok(t.includes('"name": "演示"'));
  assert.ok(t.includes('"kind": "elite"'));
  assert.ok(t.includes('"accent": Color(1, 0.533, 0)'));
  assert.ok(t.includes('"hp": 123'));
  assert.ok(t.includes('"mode": "chase"'));
  assert.ok(t.includes('"after_player_turn": "player_reset"'));
  assert.ok(t.includes('"field": "res://scenes/battle_cover.tscn"'));
  assert.ok(t.includes('"requires": ["slime_a", "slime_b"]'));
  assert.ok(t.includes('"bullet_speed": 240'));
  assert.ok(t.includes('"bullet_damage": 3'));
  assert.ok(t.includes('"pos": Vector2(450, 320)'));
  const back = SG.parseEnemyFile(t);
  assert.strictEqual(back.name, '演示');
  assert.strictEqual(back.bullet_speed, 240);
  assert.strictEqual(back.modules[0].script[0].do, 'fan');
});

test('没有 requires 时不写 requires；越界段号被过滤', () => {
  const enc = makeEnc({ requires: [], rounds: [[0, 5]] }, [{ name: '第 1 段' }]);
  const r = SG.formatEnemyFile(enc, {});
  assert.ok(!r.text.includes('"requires"'));
  const data = SG.buildData(enc, {});
  deq(data.data.rounds, [[0]]);
  assert.ok(data.warnings.some(w => w.text.includes('回合表')));
});

test('老文件的 routes 还能读进来，导出时一律写成 rounds', () => {
  const gd = BASE_GD.replace('"rounds": [[0]]', '"routes": [[0]]');
  const enc = SG.encounterFromData(SG.parseEnemyFile(gd), 'legacy');
  deq(enc.godot.rounds, [[0]]);
  assert.strictEqual(enc.godot.routes, undefined);
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('"rounds": [[0]]'));
  assert.ok(!text.includes('"routes"'));
});

test('回合表：同一段可以出现在多个回合，空回合原样留着', () => {
  const enc = makeEnc({ rounds: [[0, 1], [], [1, 0]] }, [{ name: '第 1 段' }, { name: '第 2 段' }]);
  const text = SG.formatEnemyFile(enc, {}).text;
  assert.ok(text.includes('"rounds": [[0, 1], [], [1, 0]]'));
  const back = SG.encounterFromData(SG.parseEnemyFile(text), 'rounds_demo');
  deq(back.godot.rounds, [[0, 1], [], [1, 0]]);
});

test('round_once：字符串 / 数组都认，true / 1 / yes / on 算真，缺省全 false', () => {
  deq(SG.normalizeRoundOnce('false, TRUE, 1, yes, on, ,0', 8), [false, true, true, true, true, false, false, false]);
  deq(SG.normalizeRoundOnce([true, '0', 'yes'], 4), [true, false, true, false]);
  deq(SG.normalizeRoundOnce(undefined, 3), [false, false, false]);
  deq(SG.normalizeRoundModes('Chase, loop, ,turbo', 5), ['chase', 'loop', '', '', '']);
});

test('round_once / round_modes：顶层字符串导出，数组 / 字符串导入，二次导出稳定', () => {
  /* 没写这两个字段的旧敌人导出保持原样 */
  const plain = SG.formatEnemyFile(DATA.encounters[0], {}).text;
  assert.ok(!plain.includes('round_once'));
  assert.ok(!plain.includes('round_modes'));

  const enc = makeEnc({ rounds: [[0], [0], [0]], round_once: [false, true, 0], round_modes: ['Chase', 'loop', ''] }, [{ name: '第 1 段' }]);
  const r = SG.formatEnemyFile(enc, {});
  assert.ok(/^\t"round_once": "false,true,false",$/m.test(r.text), r.text.split('\n').slice(0, 18).join('\n'));
  assert.ok(/^\t"round_modes": "chase,loop,",$/m.test(r.text), r.text.split('\n').slice(0, 18).join('\n'));
  assert.ok(!r.text.includes('"once": true'), '回合级 once 不应该写成段级 once');
  assert.ok(r.text.indexOf('"round_once"') < r.text.indexOf('"modules"'), 'round_once 应在顶层');
  const jsonObj = JSON.parse(SG.formatDataJson(enc, {}).text);
  assert.strictEqual(jsonObj.round_once, 'false,true,false');
  assert.strictEqual(jsonObj.round_modes, 'chase,loop,');
  assert.ok(!('round_once' in jsonObj.modules[0]), 'round_once 不该写进 module');

  const back = SG.encounterFromData(SG.parseEnemyFile(r.text), 'rounds_demo');
  deq(back.godot.roundOnce, [false, true, false]);
  deq(back.godot.roundModes, ['chase', 'loop', '']);
  assert.strictEqual(back.godot.roundOnceDefined, true);
  assert.strictEqual(back.godot.roundModesDefined, true);
  assert.strictEqual(SG.formatEnemyFile(back, {}).text, r.text, '二次导出应完全一致');

  const gd = `extends RefCounted
const DATA := {
	"name": "数组回合级",
	"kind": "normal",
	"hp": 30,
	"mode": "loop",
	"field": "res://scenes/battle.tscn",
	"modules": [{"pos": Vector2(520, 180), "script": [{"t": 0.2, "do": "aimed"}]}],
	"rounds": [[0], [0], [0]],
	"round_once": [false, 1, 0],
	"round_modes": ["chase", "loop", ""],
}
`;
  const enc2 = SG.encounterFromData(SG.parseEnemyFile(gd), 'arr_rounds');
  deq(enc2.godot.roundOnce, [false, true, false]);
  deq(enc2.godot.roundModes, ['chase', 'loop', '']);
  const out2 = SG.formatEnemyFile(enc2, {});
  assert.ok(out2.text.includes('"round_once": "false,true,false",'));
  assert.ok(out2.text.includes('"round_modes": "chase,loop,",'));
});

test('导入旧文件没有 round_once / round_modes 时回合开关全 false，导出不新增字段', () => {
  const enc = SG.encounterFromData(SG.parseEnemyFile(BASE_GD), 'legacy_rounds');
  deq(enc.godot.roundOnce, [false]);
  deq(enc.godot.roundModes, ['']);
  assert.strictEqual(enc.godot.roundOnceDefined, false);
  assert.strictEqual(enc.godot.roundModesDefined, false);
  const out = SG.formatEnemyFile(enc, {});
  assert.ok(!out.text.includes('round_once'));
  assert.ok(!out.text.includes('round_modes'));
});

test('JSON 输出与全部敌人输出', () => {
  const one = SG.formatDataJson(DATA.encounters[0], {});
  const obj = JSON.parse(one.text);
  assert.strictEqual(obj.name, '普通兵 · 甲');
  assert.strictEqual(obj.accent, '#e64d4d');
  deq(obj.modules[0].pos, [520, 180]);
  assert.strictEqual(obj.modules[0].script.length, 2);
  const all = SG.formatAllJson(DATA.encounters, {});
  const allObj = JSON.parse(all.text);
  deq(Object.keys(allObj), ['slime_a', 'slime_b', 'slime_c', 'elite', 'boss']);
  assert.strictEqual(all.count, 5);
});

console.log('\n[5] 与当前工程 5 只正式敌人的对齐');

test('默认数据对齐 5 只正式敌人（ID / 血量 / 模式 / 场地 / 回合 / 段数）', () => {
  const exp = [
    ['slime_a', '普通兵 · 甲', 'normal', 40, 'loop', 'boss_swap', 'res://scenes/battle.tscn', 3],
    ['slime_b', '普通兵 · 乙', 'normal', 56, 'loop', 'boss_swap', 'res://scenes/battle.tscn', 2],
    ['slime_c', '普通兵 · 丙', 'normal', 72, 'chase', 'boss_swap', 'res://scenes/battle_cover.tscn', 5],
    ['elite', '精英', 'elite', 90, 'chase', 'player_reset', 'res://scenes/battle_cover.tscn', 3],
    ['boss', 'BOSS', 'boss', 140, 'chase', 'player_reset', 'res://scenes/battle_boss.tscn', 3],
  ];
  DATA.encounters.forEach(function (enc, i) {
    const e = exp[i];
    assert.strictEqual(enc.godot.id, e[0]);
    assert.strictEqual(enc.godot.name, e[1]);
    assert.strictEqual(enc.godot.kind, e[2]);
    assert.strictEqual(enc.godot.hp, e[3]);
    assert.strictEqual(enc.godot.mode, e[4]);
    assert.strictEqual(enc.godot.afterPlayerTurn, e[5]);
    assert.strictEqual(enc.godot.field, e[6]);
    assert.strictEqual(enc.patterns.length, e[7]);
  });
  deq(DATA.encounters[1].godot.rounds, [[0], [1]]);
  deq(DATA.encounters[2].godot.rounds, [[0], [4, 2, 3], [1]]);
  deq(DATA.encounters[0].godot.rounds, [[0, 1], [2]]);
  deq(DATA.encounters[4].godot.requires, ['slime_a', 'slime_b', 'slime_c']);
});

test('默认数据动作总数与工程一致（39 / 8 / 45 / 8 / 13）', () => {
  const counts = DATA.encounters.map(function (enc) { return SG.buildData(enc, {}).actionCount; });
  deq(counts, [39, 8, 45, 8, 13]);
});

test('默认数据已同步 T-019 的 round_modes：slime_c 为 chase,loop,chase；5 只敌人默认没有 round_once', () => {
  deq(DATA.encounters[2].godot.roundModes, ['chase', 'loop', 'chase']);
  assert.strictEqual(DATA.encounters[2].godot.roundModesDefined, true);
  assert.ok(SG.formatEnemyFile(DATA.encounters[2], {}).text.includes('"round_modes": "chase,loop,chase",'));
  DATA.encounters.forEach(function (enc) {
    assert.ok(enc.godot.roundOnce.every(function (v) { return v === false; }), enc.godot.id + ' 默认不该有一次性回合');
  });
  assert.ok(!SG.formatEnemyFile(DATA.encounters[2], {}).text.includes('round_once'));
});

test('5 只敌人导出 → 重新导入 → 再导出，文本稳定且零警告', () => {
  for (const enc of DATA.encounters) {
    const r1 = SG.formatEnemyFile(enc, {});
    assert.strictEqual(r1.warnings.length, 0, enc.godot.id + ' 有警告');
    const data = SG.parseEnemyFile(r1.text);
    const enc2 = SG.encounterFromData(data, enc.godot.id);
    const r2 = SG.formatEnemyFile(enc2, {});
    assert.strictEqual(r2.text, r1.text, enc.godot.id + ' 二次导出不一致');
  }
});

test('importEnemyFiles 能一次读回 5 个 .gd', () => {
  const files = DATA.encounters.map(function (enc) {
    const r = SG.formatEnemyFile(enc, {});
    return { id: enc.godot.id, text: r.text };
  });
  const r = SG.importEnemyFiles(files);
  assert.strictEqual(r.encounters.length, 5);
  assert.strictEqual(r.warnings.length, 0);
  assert.strictEqual(r.encounters[4].godot.id, 'boss');
  assert.strictEqual(r.encounters[4].patterns.length, 3);
});

test('扩展默认数据：轨迹 / 锁定弹 / once / rounds 在默认数据里存在且可导出；默认没有开启玩家出生点', () => {
  const slimeA = DATA.encounters[0];
  const built = SG.formatEnemyFile(slimeA, {});
  assert.ok(built.text.includes('"do": "fan"'));
  assert.ok(built.text.includes('"do": "path"'));
  assert.ok(built.text.includes('"do": "snipe"'));
  assert.ok(built.text.includes('"once": true'));
  assert.ok(!built.text.includes('player_spawn'), '默认数据没有开启玩家出生点，不该导出 player_spawn');
  assert.ok(built.text.includes('"rounds": [[0, 1], [2]]'));
  const bossBuilt = SG.formatEnemyFile(DATA.encounters[4], {});
  assert.ok(bossBuilt.text.includes('"do": "burst"'));
  assert.ok(bossBuilt.text.includes('"charge": 0.6'));
  // 工程里没写 speed 的动作导出时也不写 speed，由敌人的基础速度决定
  assert.ok(!bossBuilt.text.includes('"speed":'));
  assert.ok(built.text.includes('"speed": 140'));
});

console.log('\n[6] 一次性弹幕与玩家位置');

test('导出：勾了才写 once；玩家出生点开启才写 player_spawn，关闭不写', () => {
  const enc = makeEnc({}, [
    { name: '开场', once: true, spawnOn: true, playerSpawn: { x: 120, y: 300 } },
    { name: '常规', spawnOn: false, playerSpawn: { x: 9999, y: -50 } }
  ]);
  const r = SG.formatEnemyFile(enc, {});
  assert.strictEqual(r.text.split('"once": true').length - 1, 1);
  assert.strictEqual(r.text.split('player_spawn').length - 1, 1, '只应写开启的那一段');
  assert.ok(r.text.includes('"player_spawn": Vector2(120, 300),'), '开启的段应写 player_spawn');
  assert.strictEqual(r.data.modules[0].player_spawn.__gd, 'Vector2');
  assert.strictEqual(r.data.modules[0].player_spawn.x, 120);
  assert.strictEqual(r.data.modules[0].player_spawn.y, 300);
  assert.ok(!('player_spawn' in r.data.modules[1]), '关闭的段不该写 player_spawn');
  assert.strictEqual(r.data.modules[0].once, true);
  assert.strictEqual(r.data.modules[1].once, undefined);
  assert.strictEqual(r.warnings.length, 0);
});

test('导入：once 读回；player_spawn（Vector2 / 数组）读回并自动开启，再次导出稳定', () => {
  const gd = `extends RefCounted
const DATA := {
	"name": "一次性测试",
	"kind": "normal",
	"hp": 30,
	"mode": "loop",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"once": true,
			"player_spawn": Vector2(120, 300),
			"script": [{"t": 0.2, "do": "aimed"}],
		},
		{
			"pos": Vector2(120, 180),
			"player_spawn": [400, 90],
			"script": [],
		},
		{
			"pos": Vector2(320, 180),
			"once": false,
			"script": [],
		},
	],
	"rounds": [[0, 1, 2]],
}
`;
  const enc = SG.encounterFromData(SG.parseEnemyFile(gd), 'once_demo');
  assert.strictEqual(enc.patterns[0].once, true);
  assert.strictEqual(enc.patterns[0].spawnOn, true);
  assert.strictEqual(enc.patterns[0].playerSpawn.x, 120);
  assert.strictEqual(enc.patterns[0].playerSpawn.y, 300);
  assert.strictEqual(enc.patterns[1].once, false);
  assert.strictEqual(enc.patterns[1].spawnOn, true);
  assert.strictEqual(enc.patterns[1].playerSpawn.x, 400);
  assert.strictEqual(enc.patterns[1].playerSpawn.y, 90);
  assert.strictEqual(enc.patterns[2].once, false);
  assert.strictEqual(enc.patterns[2].spawnOn, false, '没写 player_spawn 的段保持关闭');
  assert.ok(!(enc.importWarnings || []).some(w => /player_spawn|出生点/.test(w.text)), '导入 player_spawn 不该产生警告');
  const out = SG.formatEnemyFile(enc, {});
  assert.ok(out.text.includes('"once": true'));
  assert.strictEqual(out.text.split('player_spawn').length - 1, 2, '两段带 player_spawn 的都应导出');
  assert.ok(out.text.includes('"player_spawn": Vector2(120, 300),'), 'Vector2 写法要保留');
  assert.ok(out.text.includes('"player_spawn": Vector2(400, 90),'), '数组写法读回后导成 Vector2');
  assert.strictEqual(out.text.split('"once"').length - 1, 1, '"once": false 不该写出去');
  const again = SG.encounterFromData(SG.parseEnemyFile(out.text), 'once_demo');
  assert.strictEqual(SG.formatEnemyFile(again, {}).text, out.text, '二次导出应完全一致');
});

test('一次性警告：所有段都一次性会警告；只有一部分一次性不警告', () => {
  const allOnce = makeEnc({}, [{ name: '开场', once: true }, { name: '收尾', once: true }]);
  const r2 = SG.formatEnemyFile(allOnce, {});
  assert.ok(r2.warnings.some(w => w.text.includes('没有弹幕了')));
  /* 只有一部分是一次性：正常，不警告 */
  const mixed = makeEnc({}, [{ name: '开场', once: true }, { name: '循环' }]);
  assert.strictEqual(SG.formatEnemyFile(mixed, {}).warnings.length, 0);
});

test('JSON 输出：带 once 和开启的 player_spawn，关闭的不写', () => {
  const enc = makeEnc({}, [
    { name: '开场', once: true, spawnOn: true, playerSpawn: { x: 120, y: 300 } },
    { name: '关闭', spawnOn: false, playerSpawn: { x: 400, y: 90 } }
  ]);
  const obj = JSON.parse(SG.formatDataJson(enc, {}).text);
  assert.strictEqual(obj.modules[0].once, true);
  assert.deepStrictEqual(obj.modules[0].player_spawn, [120, 300], 'DATA JSON 里开启的段应有 player_spawn');
  assert.ok(!('player_spawn' in obj.modules[1]), '关闭的段不该有 player_spawn');
});

console.log('\n全部通过：' + passed + ' 项\n');
