/* Node 单测：工坊里写死的游戏数值 vs《巅峰之作_战斗》源码（只读）。
 * 游戏改了数值而工坊没跟上时这里会红——预览和实际对不上是最难发现的一类问题。
 * 运行：node test/constants-drift.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');
const game = path.join(root, '..', '巅峰之作_战斗');
if (!fs.existsSync(game)) {
  console.log('跳过：找不到工程目录 ' + game + '\n');
  process.exit(0);
}

const sandbox = {
  console, Math, Number, JSON, Array, Object, String, Boolean, Infinity, NaN,
  isFinite, isNaN, parseInt, parseFloat
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'sim.js'), 'utf8'), sandbox, { filename: 'js/sim.js' });
const D = vm.runInContext('Danmaku', sandbox);

const simSrc = fs.readFileSync(path.join(root, 'js', 'sim.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
const cache = {};
function gameSrc(rel) {
  if (!cache[rel]) cache[rel] = fs.readFileSync(path.join(game, rel), 'utf8');
  return cache[rel];
}

function numIn(text, re, label) {
  const m = re.exec(text);
  if (!m) throw new Error('源码里找不到 ' + label + '（' + re + '）');
  return Number(m[1]);
}
function gameNum(rel, re, label) { return numIn(gameSrc(rel), re, label); }
function simNum(re, label) { return numIn(simSrc, re, label); }
function vec2(text, name) {
  const m = new RegExp(name + '\\s*:?=\\s*Vector2\\(\\s*(-?[\\d.]+)\\s*,\\s*(-?[\\d.]+)\\s*\\)').exec(text);
  if (!m) throw new Error('源码里找不到 ' + name);
  return [Number(m[1]), Number(m[2])];
}

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log('  ok  ' + name); }
  catch (err) { console.error('  FAIL ' + name); throw err; }
}
function eq(actual, expected, label) {
  assert.strictEqual(actual, expected, label + '：工坊 ' + actual + '，游戏 ' + expected);
}

const arena = gameSrc('scripts/arena.gd');
const player = gameSrc('scripts/player.gd');
const enemy = gameSrc('scripts/enemy.gd');

test('场地尺寸与子弹回收边距', () => {
  const size = vec2(arena, 'GAME_SIZE');
  eq(D.ARENA.w, size[0], '场地宽');
  eq(D.ARENA.h, size[1], '场地高');
  eq(simNum(/const CULL_MARGIN = ([\d.]+)/, 'CULL_MARGIN'), gameNum('scripts/arena.gd', /const MARGIN := ([\d.]+)/, 'MARGIN'), '回收边距');
});

test('玩家移动 / 冲刺 / 无敌 / 击退', () => {
  const P = D.PLAYER;
  eq(P.speed, gameNum('scripts/player.gd', /const SPEED := ([\d.]+)/, 'SPEED'), '移动速度');
  eq(P.dashSpeed, gameNum('scripts/player.gd', /const DASH_SPEED := ([\d.]+)/, 'DASH_SPEED'), '冲刺速度');
  eq(P.dashTime, gameNum('scripts/player.gd', /const DASH_TIME := ([\d.]+)/, 'DASH_TIME'), '冲刺时长');
  eq(P.dashCooldown, gameNum('scripts/player.gd', /const DASH_COOLDOWN := ([\d.]+)/, 'DASH_COOLDOWN'), '冲刺冷却');
  eq(P.invuln, gameNum('scripts/player.gd', /const INVULN_TIME := ([\d.]+)/, 'INVULN_TIME'), '受伤无敌');
  eq(P.knockTime, gameNum('scripts/player.gd', /const KNOCK_TIME := ([\d.]+)/, 'KNOCK_TIME'), '击退时长');
  eq(P.knockMinDist, gameNum('scripts/player.gd', /const KNOCK_MIN_DIST := ([\d.]+)/, 'KNOCK_MIN_DIST'), '击退最小距离');
  eq(P.hitKnockback, gameNum('scripts/player.gd', /const HIT_KNOCKBACK_DIST := ([\d.]+)/, 'HIT_KNOCKBACK_DIST'), '受击后撤距离');
  eq(P.hitStagger, gameNum('scripts/player.gd', /const HIT_STAGGER_TIME := ([\d.]+)/, 'HIT_STAGGER_TIME'), '受击硬直');
});

test('玩家活动范围 / 盒子内缩 / 击退落点', () => {
  const P = D.PLAYER;
  const min = vec2(player, 'ARENA_MIN');
  const max = vec2(player, 'ARENA_MAX');
  eq(P.minX, min[0], '左边界');
  eq(P.minY, min[1], '上边界');
  eq(P.maxX, max[0], '右边界');
  eq(P.maxY, max[1], '下边界');
  const inset = vec2(player, 'BOX_INSET');
  eq(P.boxInsetX, inset[0], '盒子内缩 X');
  eq(P.boxInsetY, inset[1], '盒子内缩 Y');
  /* player.gd：击退落点夹在场地里再收一圈（x 是 ±20，y 是 +10 / -10） */
  eq(P.knockMinX, min[0] + 20, '击退落点左');
  eq(P.knockMaxX, max[0] - 20, '击退落点右');
  eq(P.knockMinY, min[1] + 10, '击退落点上');
  eq(P.knockMaxY, max[1] - 10, '击退落点下');
});

test('玩家血量 / 冲刺次数 / 判定半径', () => {
  eq(D.PLAYER.maxHp, gameNum('scripts/game.gd', /const MAX_HP := ([\d.]+)/, 'MAX_HP'), '玩家血量');
  eq(D.PLAYER.dashCharges, gameNum('scripts/player.gd', /var dash_count := (\d+)/, 'dash_count'), '冲刺次数');
  eq(D.PLAYER.r, gameNum('scenes/player.tscn', /radius = ([\d.]+)/, 'player.tscn radius'), '玩家判定半径');
  eq(simNum(/const BULLET_HIT_R = ([\d.]+)/, 'BULLET_HIT_R'), gameNum('scenes/bullet.tscn', /radius = ([\d.]+)/, 'bullet.tscn radius'), '子弹判定半径');
});

test('激光 / 闪电 / 重锤的判定与表现时长', () => {
  eq(simNum(/hitRatio:\s*([\d.]+)/, 'LASER.hitRatio'), gameNum('scripts/laser.gd', /const HIT_WIDTH_RATIO := ([\d.]+)/, 'HIT_WIDTH_RATIO'), '激光判定宽度比');
  eq(simNum(/const LASER = \{[^}]*fade:\s*([\d.]+)/, 'LASER.fade'), gameNum('scripts/laser.gd', /const FADE_TIME := ([\d.]+)/, 'FADE_TIME'), '激光淡出');
  eq(simNum(/const LIGHTNING_HIT_EXTRA = ([\d.]+)/, 'LIGHTNING_HIT_EXTRA'), gameNum('scripts/lightning.gd', /const HALF_PLAYER_WIDTH := ([\d.]+)/, 'HALF_PLAYER_WIDTH'), '闪电判定外扩');
  eq(simNum(/const HAMMER = \{[^}]*slam:\s*([\d.]+)/, 'HAMMER.slam'), gameNum('scripts/hammer.gd', /const SLAM_TIME := ([\d.]+)/, 'SLAM_TIME'), '重锤砸下时长');
  eq(simNum(/const HAMMER = \{[^}]*fade:\s*([\d.]+)/, 'HAMMER.fade'), gameNum('scripts/hammer.gd', /const FADE_TIME := ([\d.]+)/, 'FADE_TIME'), '重锤淡出');
});

test('enemy.gd 的 DEFAULTS 与工坊的 GAME_DEFAULTS 一致', () => {
  const block = /const DEFAULTS := \{([\s\S]*?)\n\}/.exec(enemy);
  assert.ok(block, 'enemy.gd 里找不到 const DEFAULTS');
  const gameDefaults = {};
  const re = /"([a-z_]+)"\s*:\s*(-?[\d.]+)/g;
  let m;
  while ((m = re.exec(block[1]))) gameDefaults[m[1]] = Number(m[2]);
  const keys = Object.keys(D.GAME_DEFAULTS).sort();
  assert.deepStrictEqual(Object.keys(gameDefaults).sort(), keys, 'DEFAULTS 的字段和工坊不一致');
  for (const k of keys) eq(D.GAME_DEFAULTS[k], gameDefaults[k], 'DEFAULTS.' + k);
});

test('数量上限：enemy.gd 的 clampi、sim.js 的 LIMITS、app.js 的 COUNT_MAX 三处一致', () => {
  const bounds = [];
  const re = /clampi\(.*,\s*1\s*,\s*(\d+)\)/g;
  let m;
  while ((m = re.exec(enemy))) bounds.push(Number(m[1]));
  assert.deepStrictEqual([...new Set(bounds)].sort((a, b) => a - b), [16, 48, 64], 'enemy.gd 的 clampi 上限变了：' + bounds.join(','));

  const lightningMax = numIn(enemy, /clampi\(int\(step\.get\("count",\s*3\)\),\s*1\s*,\s*(\d+)\)/, '闪电数量上限');
  const laserMax = numIn(enemy, /"count":\s*clampi\(int\(step\.get\("count",\s*4\)\),\s*1\s*,\s*(\d+)\)/, '激光数量上限');
  eq(D.LIMITS.lightning, lightningMax, '闪电数量上限');
  eq(D.LIMITS.laser, laserMax, '激光数量上限');
  for (const k of ['ring', 'wall', 'rain', 'path']) eq(D.LIMITS[k], 48, k + ' 数量上限');

  const appMax = {};
  const block = /const COUNT_MAX = \{([^}]*)\}/.exec(appSrc);
  assert.ok(block, 'app.js 里找不到 COUNT_MAX');
  const kv = /([a-z]+):\s*(\d+)/g;
  while ((m = kv.exec(block[1]))) appMax[m[1]] = Number(m[2]);
  assert.deepStrictEqual(appMax, Object.assign({}, D.LIMITS), 'app.js 的 COUNT_MAX 和 sim.js 的 LIMITS 不一致');
});

test('一次性 / 出生点：工坊写的键和游戏读的键是同一套，贴脸阈值也一致', () => {
  const sgSrc = fs.readFileSync(path.join(root, 'js', 'scriptgen.js'), 'utf8');
  assert.ok(sgSrc.includes('"once": true'), '工坊导出没写 once');
  assert.ok(sgSrc.includes('"player_spawn": Vector2('), '工坊导出没写 player_spawn');
  /* enemy.gd 读这两个键，battle.gd 用它们 */
  assert.ok(enemy.includes('"once"'), 'enemy.gd 没读 once');
  assert.ok(enemy.includes('"player_spawn"'), 'enemy.gd 没读 player_spawn');
  assert.ok(/func module_once\(/.test(enemy), 'enemy.gd 没有 module_once');
  assert.ok(/func module_has_spawn\(/.test(enemy), 'enemy.gd 没有 module_has_spawn');
  assert.ok(/func module_spawn\(/.test(enemy), 'enemy.gd 没有 module_spawn');
  const battle = gameSrc('scripts/battle.gd');
  assert.ok(battle.includes('module_once'), 'battle.gd 没用一次性段落');
  assert.ok(battle.includes('_apply_module_spawn'), 'battle.gd 没应用玩家出生点');
  /* 工坊警告"出生点贴脸"用的阈值要和游戏的判定距离一致，否则警告会骗人 */
  const m = /const reachDist = [^\n]*:\s*([\d.]+);/.exec(sgSrc);
  assert.ok(m, 'scriptgen.js 里找不到 reachDist 默认值');
  eq(Number(m[1]), gameNum('scripts/battle.gd', /const REACH_DIST := ([\d.]+)/, 'REACH_DIST'), '贴脸判定距离');
});

console.log('\n全部通过：' + passed + ' 项\n');
