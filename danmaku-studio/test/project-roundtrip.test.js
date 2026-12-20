/* Node 单测：工程里 scripts/enemies/*.gd 全部能读进工坊、再导出回去，且第二遍不再变（只读，不写工程）。
 * 游戏里加了工坊不认识的字段时，这里会红。
 * 运行：node test/project-roundtrip.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');
const sandbox = {
  console, Math, Number, JSON, Array, Object, String, Boolean, Infinity, NaN,
  isFinite, isNaN, parseInt, parseFloat
};
vm.createContext(sandbox);
for (const file of ['js/sim.js', 'js/defaults.js', 'js/scriptgen.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const SG = vm.runInContext('DanmakuScriptGen', sandbox);

const dir = path.join(root, '..', '巅峰之作_战斗', 'scripts', 'enemies');
if (!fs.existsSync(dir)) {
  console.log('跳过：找不到工程目录 ' + dir + '\n');
  process.exit(0);
}

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log('  ok  ' + name); }
  catch (err) { console.error('  FAIL ' + name); throw err; }
}
/* 工坊代码跑在 vm 里，它造出来的数组是另一个 realm 的，deepStrictEqual 会因为原型不同而失败 */
function deq(actual, expected, msg) {
  assert.strictEqual(JSON.stringify(actual), JSON.stringify(expected), msg);
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.gd')).sort();
assert.ok(files.length > 0, '工程里没有 enemies/*.gd');

test('工程里有敌人文件可测（' + files.length + ' 个）', () => {
  assert.ok(files.length >= 5);
});

for (const f of files) {
  const id = f.replace(/\.gd$/, '');
  const text = fs.readFileSync(path.join(dir, f), 'utf8');

  test(id + '：读入 → 导出 → 再读入，文本稳定', () => {
    const enc = SG.encounterFromData(SG.parseEnemyFile(text), id);
    const first = SG.formatEnemyFile(enc, {});
    const srcSpawns = (text.match(/player_spawn/g) || []).length;
    const outSpawns = (first.text.match(/player_spawn/g) || []).length;
    assert.strictEqual(outSpawns, srcSpawns, 'player_spawn 数量应与源文件一致（有就保留、没有就不写）');
    const second = SG.formatEnemyFile(SG.encounterFromData(SG.parseEnemyFile(first.text), id), {});
    assert.strictEqual(second.text, first.text, '第二遍导出和第一遍不一样');
  });

  test(id + '：导入不跳过动作、导出不报警告', () => {
    const enc = SG.encounterFromData(SG.parseEnemyFile(text), id);
    const skipped = (enc.importWarnings || []).filter((w) => w.level === 'skip');
    const built = SG.formatEnemyFile(enc, {});
    deq(skipped.map((w) => w.text), [], '导入时有动作被跳过');
    deq((built.warnings || []).map((w) => w.text), [], '导出时有警告');
  });

  test(id + '：源文件顶层的字段导出后都还在', () => {
    const src = SG.parseEnemyFile(text);
    const out = SG.parseEnemyFile(SG.formatEnemyFile(SG.encounterFromData(src, id), {}).text);
    const lost = Object.keys(src).filter((k) => k !== '__notes' && !(k in out));
    deq(lost, [], '导出后丢了字段：' + lost.join(', '));
  });
}

test('合成的一次性敌人文件：读入 → 导出 → 再读入，文本稳定、once 保留、开启的 player_spawn 保留', () => {
  const text = `extends RefCounted
const DATA := {
	"name": "合成一次性",
	"kind": "normal",
	"accent": Color(0.49, 0.83, 0.99),
	"hp": 40,
	"mode": "chase",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"once": true,
			"player_spawn": Vector2(120, 300),
			"script": [{"t": 0.2, "do": "aimed", "count": 3}],
		},
		{
			"pos": Vector2(120, 180),
			"script": [{"t": 0.2, "do": "ring", "count": 6}],
		},
	],
	"rounds": [[0, 1]],
}
`;
  const enc = SG.encounterFromData(SG.parseEnemyFile(text), 'synth_once');
  const first = SG.formatEnemyFile(enc, {});
  const second = SG.formatEnemyFile(SG.encounterFromData(SG.parseEnemyFile(first.text), 'synth_once'), {});
  assert.strictEqual(second.text, first.text, '第二遍导出和第一遍不一样');
  const out = SG.parseEnemyFile(first.text);
  assert.strictEqual(out.modules[0].once, true);
  assert.strictEqual(out.modules[0].player_spawn.__gd, 'Vector2');
  assert.strictEqual(out.modules[0].player_spawn.x, 120);
  assert.strictEqual(out.modules[0].player_spawn.y, 300);
  assert.strictEqual(out.modules[1].once, undefined, '没勾一次性的段不该被写上 once');
  assert.strictEqual(out.modules[1].player_spawn, undefined);
  assert.ok(first.text.includes('"player_spawn": Vector2(120, 300),'), '开启的段应保留 player_spawn');
  deq((first.warnings || []).map((w) => w.text), [], '导出时有警告');
});

test('合成的回合级字段：round_once / round_modes 读入 → 导出 → 再读入保留，二次导出稳定', () => {
  const text = `extends RefCounted
const DATA := {
	"name": "合成回合级",
	"kind": "normal",
	"hp": 30,
	"mode": "loop",
	"field": "res://scenes/battle_cover.tscn",
	"modules": [{"pos": Vector2(520, 180), "script": [{"t": 0.2, "do": "aimed"}]}],
	"rounds": [[0], [0], [0]],
	"round_once": "false,true,0",
	"round_modes": "chase,loop,",
}
`;
  const enc = SG.encounterFromData(SG.parseEnemyFile(text), 'synth_rounds');
  deq(enc.godot.roundOnce, [false, true, false]);
  deq(enc.godot.roundModes, ['chase', 'loop', '']);
  const first = SG.formatEnemyFile(enc, {});
  assert.ok(first.text.includes('"round_once": "false,true,false",'));
  assert.ok(first.text.includes('"round_modes": "chase,loop,",'));
  const out = SG.parseEnemyFile(first.text);
  assert.strictEqual(out.round_once, 'false,true,false');
  assert.strictEqual(out.round_modes, 'chase,loop,');
  assert.strictEqual(out.modules[0].once, undefined);
  assert.ok(!('round_once' in out.modules[0]));
  const second = SG.formatEnemyFile(SG.encounterFromData(out, 'synth_rounds'), {});
  assert.strictEqual(second.text, first.text, '第二遍导出和第一遍不一样');
  deq((first.warnings || []).map((w) => w.text), [], '导出时有警告');
});

console.log('\n全部通过：' + passed + ' 项（' + files.length + ' 个敌人文件）\n');
