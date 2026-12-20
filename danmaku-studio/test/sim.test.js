/* Node 单测：不依赖浏览器，直接跑模拟内核。
 * 运行：node test/sim.test.js
 * 这些用例同时是"预览 = 实机"的守卫：游戏里改规则，这里要跟着改。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
function deq(a, b) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b)); }

const root = path.join(__dirname, '..');
const sandbox = {
  console, Math, Number, JSON, Array, Object, String, Boolean,
  Infinity, NaN, isFinite, isNaN, parseInt, parseFloat
};
vm.createContext(sandbox);
for (const file of ['js/sim.js', 'js/defaults.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const D = vm.runInContext('Danmaku', sandbox);
const DATA = vm.runInContext('DEFAULT_DATA', sandbox);

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('  ok  ' + name);
  } catch (err) {
    console.error('  FAIL ' + name);
    throw err;
  }
}

const STEP = 1 / 120;
function run(sim, seconds, input) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) sim.update(STEP, input || {});
}
/* 手工塞一颗子弹（测判定规则用，避免受发射公式影响） */
function bullet(sim, x, y, patch) {
  const o = {
    x: x, y: y, vx: 0, vy: 0, r: 5, color: '#fff', life: 8, age: 0, spd: 0, accel: 0,
    maxSpeed: 900, homing: 0, kind: 0, elev: 0, flashable: false, damage: 2
  };
  Object.assign(o, patch || {});
  sim.bullets.push(o);
  return o;
}
function mkSim(pattern, opts) {
  const sim = new D.Sim(Object.assign({ seed: 7 }, opts || {}));
  sim.load(D.normalizePattern(pattern), { loop: false });
  return sim;
}

console.log('\n[1] 数据结构');
test('5 只正式敌人，3 小怪 + 1 精英 + 1 Boss，共 16 段', () => {
  assert.strictEqual(DATA.encounters.length, 5);
  const kinds = DATA.encounters.map(e => e.kind);
  assert.strictEqual(kinds.join(','), 'mob,mob,mob,elite,boss');
  const total = DATA.encounters.reduce((n, e) => n + e.patterns.length, 0);
  assert.strictEqual(total, 16);
  deq(DATA.encounters.map(e => e.godot.id), ['slime_a', 'slime_b', 'slime_c', 'elite', 'boss']);
});
test('每条弹幕都有可用发射器', () => {
  for (const enc of DATA.encounters) {
    for (const p of enc.patterns) {
      assert.ok(p.emitters.length > 0, p.name);
      for (const e of p.emitters) {
        assert.ok(D.TYPE_DEFAULTS[e.type], p.name + ' / ' + e.type);
        for (const k of D.NUM_FIELDS) assert.ok(Number.isFinite(e[k]), p.name + ' / ' + e.name + ' / ' + k);
      }
    }
  }
});
test('normalizePattern 能修复脏数据', () => {
  const p = D.normalizePattern({ name: 'x', emitters: [{ type: 'nope', count: 'abc' }, { type: 'ring' }] });
  assert.strictEqual(p.emitters.length, 2);
  assert.strictEqual(p.emitters[0].type, 'ring');
  assert.ok(Number.isFinite(p.emitters[0].count));
  assert.strictEqual(p.emitters[1].type, 'ring');
});

console.log('\n[2] 全部样张跑 15 秒');
for (const enc of DATA.encounters) {
  for (const p of enc.patterns) {
    test(enc.name + ' · ' + p.name, () => {
      const sim = new D.Sim({ seed: 7, god: true });
      sim.load(p, { loop: true });
      let maxBullets = 0;
      let maxLasers = 0;
      const steps = Math.round(15 / STEP);
      for (let i = 0; i < steps; i++) {
        sim.update(STEP, {});
        maxBullets = Math.max(maxBullets, sim.bullets.length);
        maxLasers = Math.max(maxLasers, sim.lasers.length);
      }
      assert.ok(sim.shots > 0, '没有开火');
      assert.ok(maxBullets > 0 || maxLasers > 0, '没有子弹/激光');
      assert.ok(sim.bullets.length < 2500, '子弹过多 ' + sim.bullets.length);
      for (const b of sim.bullets) {
        assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y), '坐标 NaN');
        /* 子弹只在弹幕盒外扩 24 的范围内存在 */
        assert.ok(b.x > -24 && b.x < 664 && b.y > -24 && b.y < 384, '越界 ' + b.x + ',' + b.y);
      }
      for (const l of sim.lasers) {
        assert.ok(Number.isFinite(l.angle) && Number.isFinite(l.t), '激光 NaN');
      }
      assert.ok(Number.isFinite(sim.duration()), '时长不是数字');
    });
  }
}

console.log('\n[3] 行为正确性');
test('同种子两次模拟完全一致', () => {
  const p = DATA.encounters[4].patterns[0];
  const a = new D.Sim({ seed: 99, god: true });
  const b = new D.Sim({ seed: 99, god: true });
  a.load(p, { loop: true });
  b.load(p, { loop: true });
  run(a, 4);
  run(b, 4);
  assert.strictEqual(a.bullets.length, b.bullets.length);
  for (let i = 0; i < a.bullets.length; i++) {
    assert.ok(Math.abs(a.bullets[i].x - b.bullets[i].x) < 1e-9);
    assert.ok(Math.abs(a.bullets[i].y - b.bullets[i].y) < 1e-9);
  }
});

test('没有无敌时会被瞄准弹命中', () => {
  const p = D.normalizePattern({
    name: 'aim', emitters: [{ type: 'fan', count: 1, aim: true, speed: 260, interval: 0.5, duration: 4, angle: 90 }]
  });
  const sim = new D.Sim({ seed: 3 });
  sim.load(p, { loop: true });
  run(sim, 4);
  assert.ok(sim.hits > 0, '一直站着居然没被打中');
  assert.ok(sim.hp < sim.maxHp, '血量没掉');
});

test('子弹命中玩家后只消失那一颗；没命中的子弹和激光都不消失', () => {
  const p = D.normalizePattern({ name: 'hit', emitters: [] });
  const sim = new D.Sim({ seed: 1 });
  sim.load(p, { loop: false });
  bullet(sim, sim.player.x, sim.player.y);
  bullet(sim, 600, 40);
  sim.lasers.push({
    kind: 'laser', x: sim.player.x - 20, y: sim.player.y, angle: 0, t: 0.01,
    telegraph: 0, life: 5, fade: 0.14, length: 60, width: 10, spin: 0, color: '#fff', damage: 2, hitDone: false
  });
  sim.invuln = 0;
  sim.update(0.001, {});
  assert.strictEqual(sim.hits, 1, '应被命中一次');
  assert.strictEqual(sim.bullets.length, 1, '只应消失命中的那一颗子弹');
  assert.ok(Math.abs(sim.bullets[0].x - 600) < 1, '没命中的子弹不应消失');
  assert.strictEqual(sim.lasers.length, 1, '激光不应因命中而消失');
});

test('激光会命中站在光束上的人', () => {
  const p = D.normalizePattern({
    name: 'laser', emitters: [{ type: 'laser', count: 1, aim: true, angle: 90, telegraph: 0.1, beamLife: 0.6, interval: 2, duration: 5, width: 40 }]
  });
  const sim = new D.Sim({ seed: 4 });
  sim.load(p, { loop: true });
  run(sim, 3);
  assert.ok(sim.hits > 0, '激光没判到');
});

test('锁定弹 snipe 会朝玩家射出', () => {
  const p = D.normalizePattern({
    name: 'snipe', emitters: [{ type: 'snipe', count: 1, aim: true, speed: 520, interval: 1, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 6, god: true });
  sim.load(p, { loop: false });
  run(sim, 0.1);
  assert.ok(sim.bullets.length > 0, '没有射出锁定弹');
  const b = sim.bullets[0];
  assert.ok(Math.hypot(b.vx, b.vy) > 500, '锁定弹速度不够');
});

test('弹雨 rain 从顶边落下', () => {
  const p = D.normalizePattern({
    name: 'rain', emitters: [{ type: 'rain', count: 8, speed: 200, interval: 1, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 8, god: true });
  sim.load(p, { loop: false });
  run(sim, 0.1);
  assert.ok(sim.bullets.length > 0, '没有雨点');
  for (const b of sim.bullets) {
    assert.ok(b.y < 100, '雨点不是从顶边出来的 y=' + b.y);
    assert.ok(b.vy > 0, '雨点没有向下');
  }
});

test('闪电 lightning 预警后在雷柱上命中', () => {
  const p = D.normalizePattern({
    name: 'lightning',
    emitters: [{ type: 'lightning', count: 1, width: 40, telegraph: 0.25, beamLife: 0.2, interval: 5, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 5 });
  sim.load(p, { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.lasers.length, 1, '没有生成雷柱');
  const bolt = sim.lasers[0];
  assert.strictEqual(bolt.kind, 'lightning');
  assert.ok(bolt.x > 0 && bolt.x < D.ARENA.w, '雷柱 x 越界 ' + bolt.x);
  sim.player.x = bolt.x;
  sim.invuln = 0;
  run(sim, 0.25);
  assert.ok(sim.hits > 0, '站在雷柱上没被劈到');
});

test('闪电 positions / angle / length 参与预览', () => {
  const p = D.normalizePattern({
    name: 'lightning-aim',
    emitters: [{
      type: 'lightning', count: 1, width: 30, telegraph: 0.1, beamLife: 0.2, interval: 5, duration: 0.1,
      positions: [[100, 100, 0], [300, 100]], angle: 90, length: 200
    }]
  });
  const sim = new D.Sim({ seed: 8 });
  sim.load(p, { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.lasers.length, 2, '应按 positions 生成两道');
  assert.strictEqual(sim.lasers[0].x, 100);
  assert.strictEqual(sim.lasers[0].y, 100);
  assert.strictEqual(sim.lasers[0].angle, 0);
  assert.strictEqual(sim.lasers[1].angle, 90);
  assert.strictEqual(sim.lasers[1].length, 200);
  sim.player.x = 200;
  sim.player.y = 100;
  sim.invuln = 0;
  run(sim, 0.2);
  assert.ok(sim.hits > 0, '横向斜雷应命中线段上的玩家');
});

test('弹幕墙：按 gap_index / gap_width 开口，子弹排在垂直于飞行方向的一条线上', () => {
  const p = D.normalizePattern({
    name: 'wall',
    emitters: [{ type: 'wall', count: 8, wallSpacing: 20, gapIndex: 2, gapWidth: 3, angle: 90, speed: 100, interval: 5, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 5, god: true });
  sim.load(p, { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.bullets.length, 5, '8 颗缺 3 颗应剩 5 颗');
  for (const b of sim.bullets) {
    assert.ok(Math.abs(b.vx) < 1e-9 && b.vy > 0, '应竖直向下飞');
    assert.ok(Math.abs(b.x - sim.boss.x) > 25, '缺口里不该有子弹 x=' + b.x);
  }
  /* 方向朝下时 side = (dir.y, -dir.x) = (1, 0)，所以 x 从小到大排开 */
  const xs = sim.bullets.map(b => b.x).sort((a, b) => a - b);
  assert.ok(Math.abs(xs[0] - (sim.boss.x - 70)) < 1e-6);
  assert.ok(Math.abs(xs[4] - (sim.boss.x + 70)) < 1e-6);
});

test('弹幕墙 aim=true 时朝玩家，且不写 dir（游戏自己瞄）', () => {
  const p = D.normalizePattern({
    name: 'wall-aim',
    emitters: [{ type: 'wall', count: 4, wallSpacing: 10, gapIndex: -1, aim: true, speed: 100, interval: 5, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 5, god: true });
  sim.load(p, { loop: false });
  sim.player.x = 320;
  sim.player.y = 300;
  run(sim, 0.05);
  assert.strictEqual(sim.bullets.length, 4);
  for (const b of sim.bullets) {
    const dx = sim.player.x - b.x;
    const dy = sim.player.y - b.y;
    const len = Math.hypot(b.vx, b.vy) || 1;
    assert.ok((b.vx * dx + b.vy * dy) / (len * Math.hypot(dx, dy)) > 0.99, '应朝玩家飞');
  }
});

test('重锤 hammer 按形状预警后命中', () => {
  const p = D.normalizePattern({
    name: 'hammer',
    emitters: [{ type: 'hammer', aim: true, shape: 'circle', r: 80, telegraph: 0.15, interval: 5, duration: 0.1 }]
  });
  const sim = new D.Sim({ seed: 9 });
  sim.load(p, { loop: false });
  sim.invuln = 0;
  run(sim, 0.05);
  assert.ok(sim.lasers.some(l => l.kind === 'hammer'), '应生成重锤');
  run(sim, 0.35);
  assert.ok(sim.hits > 0, '站在重锤形状内应被砸中');
});

test('循环播放时时间回绕、不中断', () => {
  const p = DATA.encounters[0].patterns[1];
  const sim = new D.Sim({ seed: 1, god: true });
  sim.load(p, { loop: true });
  run(sim, 9); // 该弹幕 6.25 秒
  assert.ok(sim.ptime < 6.25, 'ptime 没回绕: ' + sim.ptime);
  assert.strictEqual(sim.finished, false);
  assert.ok(sim.bullets.length > 0);
});

test('非循环时 6.25 秒后停止开火', () => {
  const p = DATA.encounters[0].patterns[1];
  const sim = new D.Sim({ seed: 1, god: true });
  sim.load(p, { loop: false });
  run(sim, 8);
  assert.strictEqual(sim.finished, true);
  const shots = sim.shots;
  run(sim, 2);
  assert.strictEqual(sim.shots, shots, '结束后还在开火');
});

console.log('\n[4] 与游戏一致的规则');
test('血量 20，伤害取敌人的 bullet_damage', () => {
  const sim = mkSim({ name: 'hp', emitters: [{ type: 'fan', count: 1, aim: true, speed: 200, interval: 5, duration: 0.1 }] });
  assert.strictEqual(sim.maxHp, 20);
  sim.setTune({ bullet_damage: 5 });
  run(sim, 2);
  assert.strictEqual(sim.hits, 1);
  assert.strictEqual(sim.hp, 15);
});

test('高弹从头顶过去：不命中也不消失', () => {
  const sim = mkSim({ name: 'high', emitters: [] });
  bullet(sim, sim.player.x, sim.player.y, { kind: 2, elev: 1 });
  sim.invuln = 0;
  sim.update(0.001, {});
  assert.strictEqual(sim.hits, 0);
  assert.strictEqual(sim.hp, sim.maxHp);
  assert.strictEqual(sim.bullets.length, 1, '高弹不该被吃掉');
});

test('冲刺穿过可闪现弹：不扣血，记一次闪现', () => {
  const sim = mkSim({ name: 'flash', emitters: [] });
  bullet(sim, sim.player.x, sim.player.y, { flashable: true });
  sim.invuln = 0;
  sim.update(0.001, { dash: true });
  assert.strictEqual(sim.flashes, 1);
  assert.strictEqual(sim.hits, 0);
  assert.strictEqual(sim.hp, sim.maxHp);
  assert.strictEqual(sim.bullets.length, 0, '闪现穿过的子弹照样消失');
});

test('不能闪现的弹，冲刺无敌帧结束后照样挨打', () => {
  const sim = mkSim({ name: 'noflash', emitters: [] });
  bullet(sim, sim.player.x, sim.player.y, { flashable: false });
  sim.invuln = 0;
  sim.update(0.001, { dash: true });
  assert.strictEqual(sim.hits, 0, '冲刺无敌帧内不该扣血');
  assert.strictEqual(sim.bullets.length, 0, '碰到就消失');
});

test('冲刺：按下那一下才触发，最多 3 次，冷却中不能连冲', () => {
  const sim = mkSim({ name: 'dash', emitters: [] }, { god: true });
  for (let i = 0; i < 3; i++) {
    sim.update(0.01, { dash: true });
    assert.strictEqual(sim.dashCount, 2 - i, '第 ' + (i + 1) + ' 次冲刺后剩余次数不对');
    assert.ok(sim.invuln > 0.2, '冲刺应带无敌帧');
    for (let k = 0; k < 60; k++) sim.update(0.01, {});   // 等冷却 0.35s
  }
  assert.strictEqual(sim.dashCount, 0);
  sim.update(0.01, { dash: true });
  assert.strictEqual(sim.dashCount, 0, '没次数了不该再冲');
});

test('按住冲刺键不会连冲（游戏是 is_action_just_pressed）', () => {
  const sim = mkSim({ name: 'hold', emitters: [] }, { god: true });
  for (let i = 0; i < 30; i++) sim.update(0.01, { dash: true });
  assert.strictEqual(sim.dashCount, 2, '只应冲掉一次');
});

test('激光只结算一次：判到就记账，之后不再伤人', () => {
  const sim = mkSim({
    name: 'laser-once',
    emitters: [{ type: 'laser', count: 1, aim: true, telegraph: 0.1, beamLife: 2, interval: 5, duration: 0.1, width: 40 }]
  });
  run(sim, 0.3);
  assert.strictEqual(sim.hits, 1);
  assert.strictEqual(sim.lasers[0].hitDone, true);
  sim.invuln = 0;
  run(sim, 1.5);
  assert.strictEqual(sim.hits, 1, '同一道激光不该结算第二次');
});

test('闪电只在预警结束那一帧结算一次', () => {
  const sim = mkSim({
    name: 'bolt-once',
    emitters: [{ type: 'lightning', count: 1, width: 40, telegraph: 0.2, beamLife: 1, interval: 5, duration: 0.1, positions: [[120, 0]] }]
  });
  run(sim, 0.3);
  assert.strictEqual(sim.hits, 1);
  sim.invuln = 0;
  run(sim, 0.5);
  assert.strictEqual(sim.hits, 1, '同一道雷不该结算第二次');
});

test('重锤只在落地瞬间结算一次', () => {
  const sim = mkSim({
    name: 'hammer-once',
    emitters: [{ type: 'hammer', aim: true, shape: 'rect', w: 200, h: 200, telegraph: 0.2, interval: 5, duration: 0.1 }]
  });
  run(sim, 0.4);
  assert.strictEqual(sim.hits, 1);
  sim.invuln = 0;
  run(sim, 0.2);
  assert.strictEqual(sim.hits, 1, '同一锤不该结算第二次');
});

test('数量上限与游戏一致（环形/墙/雨/轨迹 48，闪电 16，激光 64）', () => {
  /* 数"发射数"而不是"场上子弹"：墙太宽时两侧的子弹一出膛就在弹幕盒外，会被立刻回收 */
  const count = (type, patch) => {
    const sim = mkSim({ name: 'c', emitters: [Object.assign({ type: type, interval: 5, duration: 0.1 }, patch)] }, { god: true });
    run(sim, 0.05);
    return sim.shots;
  };
  assert.strictEqual(count('ring', { count: 100 }), 48);
  assert.strictEqual(count('wall', { count: 100, gapIndex: -1 }), 48);
  assert.strictEqual(count('rain', { count: 100 }), 48);
  assert.strictEqual(count('path', { count: 100, path: [[0, 0], [0, 300]] }), 48);
  assert.strictEqual(count('lightning', { count: 100 }), 16);
  assert.strictEqual(count('laser', { count: 100 }), 64);
});

test('速度回退与游戏一致（aimed / fan / 固定扇形 / snipe）', () => {
  const spd = (patch) => {
    const sim = mkSim({ name: 's', emitters: [Object.assign({ type: 'fan', interval: 5, duration: 0.1, speedAuto: true }, patch)] }, { god: true });
    run(sim, 0.05);
    return Math.hypot(sim.bullets[0].vx, sim.bullets[0].vy);
  };
  assert.ok(Math.abs(spd({ aim: true, count: 1 }) - 210) < 1e-6, 'aimed 用 bullet_speed');
  assert.ok(Math.abs(spd({ aim: true, count: 3 }) - 189) < 1e-6, 'fan 用 bullet_speed × ratio');
  assert.ok(Math.abs(spd({ aim: false, count: 3, angle: 90 }) - 210) < 1e-6, '固定扇形拆成 wall，用 bullet_speed');

  const snipe = mkSim({ name: 'sn', emitters: [{ type: 'snipe', interval: 5, duration: 0.1, speedAuto: true }] }, { god: true });
  run(snipe, 0.05);
  assert.ok(Math.abs(Math.hypot(snipe.bullets[0].vx, snipe.bullets[0].vy) - 520) < 1e-6, 'snipe 用 snipe_speed');
});

test('敌人数值覆盖会改预览速度', () => {
  const sim = mkSim({ name: 'tune', emitters: [{ type: 'ring', count: 1, interval: 5, duration: 0.1, speedAuto: true }] }, { god: true });
  sim.setTune({ bullet_speed: 300 });
  run(sim, 0.05);
  assert.ok(Math.abs(Math.hypot(sim.bullets[0].vx, sim.bullets[0].vy) - 300) < 1e-6);
});

test('源里没写的键不写回：预览改用这只敌人的数值（激光）', () => {
  const e = D.newEmitter('laser', {
    count: 4, arc: 360, angle: 90, aim: false, telegraph: 0.75, beamLife: 0.65,
    spin: 0, length: 1000, width: 14, offsetX: 0, offsetY: 0, color: '#fb7185'
  });
  e.src = {
    keys: [],
    vals: {
      count: 4, arc: 360, angle: 90, aim: false, telegraph: 0.75, beamLife: 0.65,
      spin: 0, length: 1000, width: 14, offsetX: 0, offsetY: 0, color: '#fb7185'
    }
  };
  const sim = new D.Sim({ seed: 1, god: true });
  sim.setTune({ laser_width: 40, laser_telegraph: 1.5, laser_life: 0.2, laser_length: 300 });
  sim.load(D.normalizePattern({ name: 'z', emitters: [e] }), { loop: false });
  run(sim, 0.05);
  const l = sim.lasers[0];
  assert.strictEqual(l.width, 40);
  assert.strictEqual(l.telegraph, 1.5);
  assert.strictEqual(l.life, 0.2);
  assert.strictEqual(l.length, 300);

  e.width = 22;   // 用户改了 → 导出会写 → 预览跟着改
  sim.load(D.normalizePattern({ name: 'z', emitters: [e] }), { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.lasers[0].width, 22);
});

test('源里没写的键不写回：闪电用敌人数值，长度默认取弹幕盒高度', () => {
  const e = D.newEmitter('lightning', { count: 1, width: 28, telegraph: 0.6, beamLife: 0.18, length: 0, angle: 90, damage: 2 });
  e.src = { keys: [], vals: { count: 1, width: 28, telegraph: 0.6, beamLife: 0.18, angle: 90, length: 0, damage: 2 } };
  const sim = new D.Sim({ seed: 2, god: true });
  sim.setTune({ lightning_width: 60, lightning_telegraph: 1.2, lightning_life: 0.4, lightning_length: 0, bullet_damage: 5 });
  sim.load(D.normalizePattern({ name: 'l', emitters: [e] }), { loop: false });
  run(sim, 0.05);
  const b = sim.lasers[0];
  assert.strictEqual(b.width, 60);
  assert.strictEqual(b.telegraph, 1.2);
  assert.strictEqual(b.life, 0.4);
  assert.strictEqual(b.length, 360);
  assert.strictEqual(b.damage, 5);
});

test('轨迹弹寿命：源里没写 life 就用游戏的 10 秒', () => {
  const e = D.newEmitter('path', { count: 1, spacing: 30, life: 10, path: [[0, 0], [0, 200]] });
  e.src = { keys: [], vals: { count: 1, spacing: 30, life: 10 } };
  const sim = new D.Sim({ seed: 3, god: true });
  sim.load(D.normalizePattern({ name: 'p', emitters: [e] }), { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.bullets[0].life, 10);

  e.life = 3;
  sim.load(D.normalizePattern({ name: 'p', emitters: [e] }), { loop: false });
  run(sim, 0.05);
  assert.strictEqual(sim.bullets[0].life, 3, '改了才写');
});

test('蓄力：开始时锁定弹道，之后玩家移动不影响；track 才持续跟踪；preview:false 不锁', () => {
  const fire = (extra) => {
    const sim = mkSim({
      name: 'charge',
      emitters: [{
        type: 'fan', count: 1, aim: true, charge: 0.5, start: 0.6, duration: 0.5,
        interval: 1, speed: 300, extra: extra || {}
      }]
    }, { god: true });
    sim.player.x = 100;
    sim.player.y = 180;
    run(sim, 0.2);            // 蓄力中（0.1s 开始蓄力），方向已锁
    assert.strictEqual(sim.bullets.length, 0, '蓄力期间不该有子弹');
    sim.player.x = 600;
    sim.player.y = 60;
    run(sim, 0.5);            // 0.7s：已开火
    return sim.bullets[0];
  };
  const locked = fire(null);
  assert.ok(locked && locked.vx < 0, '锁定后应朝原来的方向（左）飞');
  const tracked = fire({ track: true });
  assert.ok(tracked && tracked.vx > 0, 'track 会在开火前重新瞄准');
  const free = fire({ preview: false });
  assert.ok(free && free.vx > 0, 'preview:false 不锁，开火时才瞄');
});

test('蓄力预览线给出的是实际弹道', () => {
  const sim = mkSim({
    name: 'charge-preview',
    emitters: [{ type: 'fan', count: 1, aim: true, charge: 0.5, start: 0.6, duration: 0.5, interval: 1, speed: 300 }]
  }, { god: true });
  sim.player.x = 100;
  sim.player.y = 180;
  run(sim, 0.2);
  const pv = sim.chargePreview();
  assert.strictEqual(pv.length, 1);
  assert.strictEqual(pv[0].lines.length, 1);
  assert.ok(pv[0].lines[0].dx < 0, '预览线应朝锁定方向');
  assert.ok(pv[0].k > 0 && pv[0].k < 1, '应给出蓄力进度');
});

test('蓄力弹默认能闪现穿过（extra.flashable:false 可关）', () => {
  const mk = (extra) => {
    const sim = mkSim({
      name: 'flashable',
      emitters: [{ type: 'fan', count: 1, aim: true, charge: 0.3, start: 0.4, duration: 0.5, interval: 1, speed: 300, extra: extra || {} }]
    }, { god: true });
    run(sim, 0.5);
    return sim.bullets[0].flashable;
  };
  assert.strictEqual(mk(null), true);
  assert.strictEqual(mk({ flashable: false }), false);
});

test('子弹飞出弹幕盒（外扩 24）就回收', () => {
  const sim = mkSim({ name: 'cull', emitters: [] }, { god: true });
  bullet(sim, 660, 180);
  bullet(sim, 700, 180);
  sim.update(0.001, {});
  assert.strictEqual(sim.bullets.length, 1);
  assert.ok(Math.abs(sim.bullets[0].x - 660) < 1);
});

console.log('\n[5] 轨迹与敌人位置');
test('samplePath 能取折线上的点和延长线', () => {
  const path = D.buildPath([[0, 0], [100, 0], [100, 100]]);
  const a = D.samplePath(path, 0);
  assert.ok(Math.abs(a.x) < 1e-9 && Math.abs(a.y) < 1e-9);
  assert.ok(Math.abs(a.dx - 1) < 1e-9 && Math.abs(a.dy) < 1e-9);
  const b = D.samplePath(path, 150);
  assert.ok(Math.abs(b.x - 100) < 1e-9 && Math.abs(b.y - 50) < 1e-9);
  assert.ok(Math.abs(b.dx) < 1e-9 && Math.abs(b.dy - 1) < 1e-9);
  const c = D.samplePath(path, 250);
  assert.ok(Math.abs(c.x - 100) < 1e-9 && Math.abs(c.y - 150) < 1e-9, '延长线不对 ' + c.x + ',' + c.y);
});

test('轨迹弹沿手绘折线前进', () => {
  const p = D.normalizePattern({
    emitters: [{ type: 'path', count: 1, spacing: 10, speed: 200, interval: 5, duration: 2, path: [[0, 0], [100, 0], [100, 300]] }]
  });
  const sim = new D.Sim({ seed: 12, god: true });
  sim.load(p, { loop: true });
  run(sim, 0.4);
  assert.ok(sim.bullets.length > 0);
  const first = sim.bullets[0];
  assert.ok(first.x > 500 && first.y < 200, '第一段应在向右飞: ' + first.x + ',' + first.y);
  run(sim, 0.8);
  const later = sim.bullets[0];
  assert.ok(later.x > 520 && later.y > 220, '第二段应拐向下: ' + later.x + ',' + later.y);
});

test('轨迹折线太短（< 1px）时不发射', () => {
  const sim = mkSim({
    name: 'short-path',
    emitters: [{ type: 'path', count: 4, spacing: 10, speed: 200, interval: 1, duration: 0.1, path: [[0, 0], [0, 0.2]] }]
  }, { god: true });
  run(sim, 0.2);
  assert.strictEqual(sim.bullets.length, 0);
});

test('敌人位置可改，发射点跟着走', () => {
  const p = D.normalizePattern({
    boss: { x: 200, y: 300 },
    emitters: [{ type: 'fan', count: 1, angle: 0, speed: 100, interval: 0.5, duration: 2, aim: false }]
  });
  const sim = new D.Sim({ seed: 13, god: true });
  sim.load(p, { loop: true });
  assert.strictEqual(sim.boss.x, 200);
  run(sim, 0.5);
  assert.ok(sim.bullets.length > 0);
  assert.ok(Math.abs(sim.bullets[0].y - 300) < 2, 'y 应从 300 出发');
  assert.ok(Math.abs(sim.bullets[0].x - 250) < 5, 'x 应向右走 50px');

  sim.setBoss(600, 200);
  assert.strictEqual(sim.boss.x, 600);
  run(sim, 0.5);
  const last = sim.bullets[sim.bullets.length - 1];
  assert.ok(last.x > 590, '新子弹应从新位置出发');
});

test('非法轨迹会被修成默认曲线', () => {
  const pts = D.normalizePath([[0, 0], ['x', 2], [10, 10]]);
  assert.ok(pts.length >= 2);
  for (const p of pts) assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]));
  assert.strictEqual(D.normalizePath('nope').length, D.DEFAULT_PATH.length);
});

console.log('\n[6] 段级特殊动作：压场 / 换边 / 击退');
test('压场：盒子缩小后玩家被夹住、敌人被拉进盒里、盒外子弹被回收', () => {
  const sim = mkSim({
    name: 'arena',
    boss: { x: 600, y: 60 },
    rawActions: [{ t: 0, do: 'arena', w: 200, h: 120 }],
    emitters: []
  }, { god: true });
  bullet(sim, 600, 300);   // 盒外
  bullet(sim, 300, 180);   // 盒内
  run(sim, 0.05);
  assert.strictEqual(sim.bounds.x, 220);
  assert.strictEqual(sim.bounds.y, 120);
  assert.strictEqual(sim.bounds.w, 200);
  assert.strictEqual(sim.bounds.h, 120);
  assert.strictEqual(sim.boss.x, 412, '敌人应被夹进盒内（内缩 8）');
  assert.strictEqual(sim.boss.y, 128);
  assert.strictEqual(sim.bullets.length, 1, '盒外子弹应被回收');
  sim.player.x = 600;
  sim.update(0.001, {});
  assert.ok(sim.player.x <= 402, '玩家活动范围应跟着盒子缩');
});

test('压场带 time：盒子线性过渡，结束后再夹敌人', () => {
  const sim = mkSim({
    name: 'arena-tween',
    boss: { x: 600, y: 60 },
    rawActions: [{ t: 0, do: 'arena', w: 200, h: 120, time: 1 }],
    emitters: []
  }, { god: true });
  run(sim, 0.5);
  assert.ok(Math.abs(sim.bounds.w - 420) < 1, '半程宽度应在一半: ' + sim.bounds.w);
  run(sim, 0.6);
  assert.strictEqual(sim.bounds.w, 200);
  assert.strictEqual(sim.boss.x, 412);
  assert.strictEqual(sim.boss.y, 128);
});

test('压场 reset / 不写尺寸 = 回到整场', () => {
  const sim = mkSim({
    name: 'arena-reset',
    rawActions: [{ t: 0, do: 'arena', w: 200, h: 120 }, { t: 0.2, do: 'arena', reset: true }],
    emitters: []
  }, { god: true });
  run(sim, 0.3);
  assert.strictEqual(sim.bounds.w, 640);
  assert.strictEqual(sim.bounds.h, 360);
});

test('换边：敌人瞬移到另一侧；玩家离得太近会被击退', () => {
  const sim = mkSim({
    name: 'swap',
    boss: { x: 520, y: 180 },
    rawActions: [{ t: 0.1, do: 'swap' }],
    emitters: []
  }, { god: true });
  sim.player.x = 150;
  run(sim, 0.2);
  assert.strictEqual(sim.boss.x, 80);
  assert.strictEqual(sim.boss.y, 180);
  assert.ok(sim.player.x > 150, '玩家应被推离新位置');
});

test('换边：玩家离得远就不动', () => {
  const sim = mkSim({
    name: 'swap-far',
    boss: { x: 520, y: 180 },
    rawActions: [{ t: 0.1, do: 'swap' }],
    emitters: []
  }, { god: true });
  sim.player.x = 400;
  run(sim, 0.2);
  assert.strictEqual(sim.boss.x, 80);
  assert.strictEqual(sim.player.x, 400);
});

test('击退 knock_to：把玩家朝指定点推过去', () => {
  const sim = mkSim({
    name: 'knock',
    rawActions: [{ t: 0, do: 'knock', knock_to: [600, 300] }],
    emitters: []
  }, { god: true });
  sim.player.x = 120;
  sim.player.y = 180;
  run(sim, 0.4);
  /* 游戏里击退是"按剩余时间衰减的速度"，离散积分会略微不到点，所以只要求贴近 */
  assert.ok(sim.player.x > 540 && sim.player.x <= 600, 'x 应被推到 600 附近: ' + sim.player.x);
  assert.ok(sim.player.y > 270 && sim.player.y <= 300, 'y 应被推到 300 附近: ' + sim.player.y);
});

console.log('\n[7] 性能');
test('2000 发子弹 2 秒模拟 < 300ms', () => {
  const p = D.normalizePattern({
    name: 'stress', emitters: [{ type: 'ring', count: 48, interval: 0.05, duration: 10, speed: 120, life: 20, size: 4 }]
  });
  const sim = new D.Sim({ seed: 2, god: true });
  sim.load(p, { loop: true });
  run(sim, 1.5);
  assert.ok(sim.bullets.length > 800, '压力不够 ' + sim.bullets.length);
  const t0 = process.hrtime.bigint();
  run(sim, 2);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log('      ' + sim.bullets.length + ' 发 / 2 秒模拟耗时 ' + ms.toFixed(1) + 'ms');
  assert.ok(ms < 300, '太慢: ' + ms + 'ms');
});

console.log('\n[8] 一次性弹幕与玩家位置');
test('normalizePattern：once 默认关闭；玩家出生点开关 / 坐标保留并夹在玩家活动范围', () => {
  const p = D.normalizePattern({ name: 'x', emitters: [] });
  assert.strictEqual(p.once, false);
  assert.strictEqual(p.spawnOn, false, '新段默认不开启玩家出生点');
  assert.strictEqual(p.playerSpawn.x, D.PLAYER.startX);
  assert.strictEqual(p.playerSpawn.y, D.PLAYER.startY);

  const q = D.normalizePattern({ name: 'y', once: 'yes', spawnOn: true, playerSpawn: { x: 480, y: 90 }, emitters: [] });
  assert.strictEqual(q.once, false, 'once 只认 true');
  assert.strictEqual(q.spawnOn, true);
  assert.strictEqual(q.playerSpawn.x, 480);
  assert.strictEqual(q.playerSpawn.y, 90);

  /* 旧数据兼容：没有 spawnOn 字段但带合法 playerSpawn 时视为开启；数组写法也认 */
  const r = D.normalizePattern({ name: 'z', once: true, playerSpawn: [123.6, 9999], emitters: [] });
  assert.strictEqual(r.once, true);
  assert.strictEqual(r.spawnOn, true);
  assert.strictEqual(r.playerSpawn.x, 123.6);
  assert.strictEqual(r.playerSpawn.y, D.PLAYER.maxY);

  /* 显式关闭时保留坐标，方便再次开启，但不生效 */
  const off = D.normalizePattern({ name: 'w', spawnOn: false, playerSpawn: { x: 480, y: 90 }, emitters: [] });
  assert.strictEqual(off.spawnOn, false);
  assert.strictEqual(off.playerSpawn.x, 480);
});

test('玩家出生点开启：开局 / 重来 / 死亡复活都用指定位置', () => {
  /* 项目默认站位：PLAYER.startX/Y = 120, 180 */
  assert.strictEqual(D.PLAYER.startX, 120);
  assert.strictEqual(D.PLAYER.startY, 180);
  const p = D.normalizePattern({
    name: 'spawn', spawnOn: true, playerSpawn: { x: 480, y: 90 },
    emitters: [{ type: 'ring', count: 4, interval: 1, duration: 2, speed: 60 }]
  });
  const sim = new D.Sim({ seed: 3 });
  sim.load(p, { loop: false });
  assert.strictEqual(sim.player.x, 480);
  assert.strictEqual(sim.player.y, 90);

  sim.player.x = 100;
  sim.player.y = 300;
  sim.reset();
  assert.strictEqual(sim.player.x, 480);
  assert.strictEqual(sim.player.y, 90);

  /* 被打死也回本段指定位置 */
  sim.god = false;
  sim.player.x = 100;
  sim.player.y = 300;
  sim.hp = 1;
  sim.invuln = 0;
  bullet(sim, 100, 300, {});
  sim.update(STEP, {});
  assert.strictEqual(sim.deaths, 1);
  assert.strictEqual(sim.player.x, 480);
  assert.strictEqual(sim.player.y, 90);
});

test('没写玩家位置的普通段落 / 关闭开关的段落都用默认站位', () => {
  const sim = new D.Sim({ seed: 3 });
  sim.load(D.normalizePattern({ name: 'nospawn', emitters: [] }), { loop: false });
  assert.strictEqual(sim.player.x, D.PLAYER.startX);
  assert.strictEqual(sim.player.y, D.PLAYER.startY);

  sim.load(D.normalizePattern({
    name: 'spawn-off', spawnOn: false, playerSpawn: { x: 480, y: 90 }, emitters: []
  }), { loop: false });
  assert.strictEqual(sim.player.x, D.PLAYER.startX);
  assert.strictEqual(sim.player.y, D.PLAYER.startY);
});

test('一次性弹幕：预览里放完就停，开了循环也不回绕', () => {
  const p = D.normalizePattern({
    name: 'once', once: true,
    emitters: [{ type: 'ring', count: 4, interval: 1, duration: 2, speed: 60 }]
  });
  const sim = new D.Sim({ seed: 1, god: true });
  sim.load(p, { loop: true });
  assert.strictEqual(sim.loop, false, '一次性弹幕不循环');
  const dur = sim.duration();
  run(sim, dur + 1);
  assert.strictEqual(sim.finished, true);
  const shots = sim.shots;
  run(sim, 2);
  assert.strictEqual(sim.shots, shots, '结束后还在开火');

  /* 中途再打开循环也不会把它变回循环弹幕 */
  sim.setLoop(true);
  assert.strictEqual(sim.loop, false);
});

test('普通弹幕照旧循环', () => {
  const p = D.normalizePattern({
    name: 'loop', emitters: [{ type: 'ring', count: 4, interval: 1, duration: 2, speed: 60 }]
  });
  const sim = new D.Sim({ seed: 1, god: true });
  sim.load(p, { loop: true });
  assert.strictEqual(sim.loop, true);
  sim.setLoop(false);
  assert.strictEqual(sim.loop, false);
  sim.setLoop(true);
  assert.strictEqual(sim.loop, true);
});

console.log('\n全部通过：' + passed + ' 项\n');
