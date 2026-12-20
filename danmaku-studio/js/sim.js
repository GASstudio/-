/* =========================================================
 * 弹幕工坊 · 模拟内核
 * 纯逻辑，不碰 DOM / Canvas，可以在 Node 里直接单测。
 * 坐标系：x 向右，y 向下，角度 0° 向右、90° 向下。
 *
 * 预览要和《巅峰之作_战斗》实机一致，所以这里的规则全部对着游戏脚本写：
 *   enemy.gd（发射公式 / 压场 / 换边 / 击退）、bullet.gd（回收 / 高度 / 闪现）、
 *   player.gd（移动 / 冲刺 / 受击后撤）、laser.gd / lightning.gd / hammer.gd（各自只判一次）、
 *   arena.gd（弹幕盒）。游戏里改了常量，这里要跟着改（test/constants.test.js 会盯着）。
 * ========================================================= */
const Danmaku = (function () {
  'use strict';

  /* 数值与《巅峰之作_战斗》工程保持一致（arena.gd / player.gd / bullet.tscn / game.gd）。 */
  const ARENA = { w: 640, h: 360 };
  const BOSS = { x: 520, y: 180 };
  const PLAYER = {
    r: 9, speed: 150, dashSpeed: 430, dashTime: 0.16, dashCooldown: 0.35,
    startX: 120, startY: 180,
    minX: 40, maxX: 600, minY: 50, maxY: 320,
    boxInsetX: 18, boxInsetY: 24,
    dashCharges: 3, maxHp: 20,
    invuln: 0.8, knockTime: 0.3, knockMinDist: 110,
    hitKnockback: 80, hitStagger: 0.3,
    /* 击退落点夹在场地里再收一圈（player.gd：ARENA_MIN+20 / ARENA_MAX-20，y 是 +10 / -10） */
    knockMinX: 60, knockMaxX: 580, knockMinY: 60, knockMaxY: 310
  };
  const BULLET_HIT_R = 5;      /* bullet.tscn 的 CircleShape2D 半径 */
  const CULL_MARGIN = 24;      /* arena.gd MARGIN：飞出盒子这么多才回收 */
  const LASER = { hitRatio: 0.45, fade: 0.14 };
  const LIGHTNING_HIT_EXTRA = 4;   /* lightning.gd HALF_PLAYER_WIDTH */
  const HAMMER = { slam: 0.12, fade: 0.22 };
  const AIM_LEAD = 0.3;        /* aimed 预判玩家 0.3 秒后的位置 */
  const SWAP = { midX: 320, nearX: 80, farX: 560, y: 180, safeDist: 200, knockDist: 160 };
  const DEG = Math.PI / 180;
  const TAU = Math.PI * 2;

  /* enemy.gd 的 DEFAULTS：敌人文件里没覆盖时游戏就用这一份 */
  const GAME_DEFAULTS = {
    bullet_speed: 210, fan_speed_ratio: 0.9, script_tail: 1.2,
    bullet_damage: 2, bullet_life: 4, shield_break_hits: 3, snipe_speed: 520,
    laser_telegraph: 0.75, laser_life: 0.65, laser_width: 14, laser_length: 1000,
    lightning_telegraph: 0.6, lightning_life: 0.18, lightning_width: 28, lightning_length: 0,
    hammer_telegraph: 0.9, hammer_width: 96, hammer_height: 64
  };

  /* 游戏里的数量上限（enemy.gd 的 clampi），预览必须一样夹 */
  const LIMITS = { ring: 48, wall: 48, rain: 48, path: 48, lightning: 16, laser: 64 };

  const KIND_NORMAL = 0, KIND_PIERCE = 1, KIND_HIGH = 2;

  const TYPE_LABEL = { ring: '环形', fan: '扇形', wall: '弹幕墙', snipe: '锁定弹', rain: '弹雨', lightning: '闪电', laser: '激光', hammer: '重锤', path: '轨迹' };
  const TYPE_DEFAULTS = {
    ring:  { count: 12, arc: 360, angle: 90, angleStep: 0, interval: 0.5,  speed: 210, size: 5.5, color: '#7dd3fc' },
    fan:   { count: 3,  arc: 26,  angle: 90, angleStep: 0, interval: 0.75, speed: 189, size: 6,   color: '#fca5a5', aim: true },
    wall:  { count: 16, arc: 0,   angle: 90, angleStep: 0, interval: 1.4,  speed: 210, size: 6,   color: '#c4b5fd', gap: 120, gapAim: false,
             wallSpacing: 28, gapIndex: null, gapWidth: 1, aim: false },
    snipe: { count: 1,  arc: 0,   angle: 90, angleStep: 0, interval: 1.4,  speed: 520, size: 6.5, color: '#f0abfc', aim: true, duration: 0.1 },
    rain:  { count: 8,  arc: 0,   angle: 90, angleStep: 0, interval: 1.5,  speed: 210, size: 5.5, color: '#7dd3fc', duration: 0.1 },
    lightning: { count: 3, arc: 0, angle: 90, angleStep: 0, interval: 1.6, speed: 0, size: 6, color: '#bfe9ff',
                 duration: 6, width: 28, telegraph: 0.6, beamLife: 0.18, length: 0, damage: 2 },
    laser: { count: 4,  arc: 360, angle: 90, angleStep: 0, interval: 2.6,  speed: 0,   size: 6,   color: '#fb7185',
             telegraph: 0.75, beamLife: 0.65, spin: 0, length: 1000, width: 14 },
    hammer: { count: 1, arc: 0, angle: 90, angleStep: 0, interval: 1.8, speed: 0, size: 6, color: '#ffb454',
              duration: 0.1, aim: true, telegraph: 0.9, beamLife: 0.12, shape: 'rect', w: 96, h: 64, r: 48, damage: 2 },
    path:  { count: 8,  arc: 0,   angle: 90, angleStep: 0, interval: 1.2,  speed: 210, size: 6,   color: '#7dd3fc', spacing: 30 }
  };
  const TYPE_NAME = { ring: '环形', fan: '扇形', wall: '弹幕墙', snipe: '锁定弹', rain: '弹雨', lightning: '闪电', laser: '激光', hammer: '重锤', path: '轨迹' };

  const DEFAULT_PATH = [[0, 0], [80, 30], [130, 100], [90, 180], [-20, 220], [-120, 280], [-100, 360], [0, 400]];

  const NUM_FIELDS = [
    'start', 'duration', 'interval', 'count', 'arc', 'angle', 'angleStep',
    'speed', 'accel', 'maxSpeed', 'jitter', 'size', 'life',
    'offsetX', 'offsetY', 'gap', 'telegraph', 'beamLife', 'spin', 'length', 'width', 'homing', 'spacing', 'charge'
  ];

  let seq = 0;
  function uid(prefix) {
    seq += 1;
    return (prefix || 'id') + '_' + seq.toString(36) + Math.floor(Math.random() * 1679616).toString(36);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function round(n, p) {
    const m = Math.pow(10, p == null ? 2 : p);
    return Math.round(n * m) / m;
  }

  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- 导出溯源（预览和导出共用） ---------------- */

  function sameVal(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;
    if (Array.isArray(a) || Array.isArray(b) || (a && typeof a === 'object') || (b && typeof b === 'object')) {
      return JSON.stringify(a) === JSON.stringify(b);
    }
    return a === b;
  }

  /* 导出时这个键会不会写出去。
   * 源文件里写过 → 一定写；源文件没写但用户改了 → 写；都没动 → 不写，游戏继续用它自己的数值。
   * 预览必须跟着走同一条路：不写的时候用这只敌人的数值覆盖（tune），否则预览和实机会对不上。 */
  function keyWritten(e, field, value) {
    const src = e && e.src;
    if (!src || typeof src !== 'object') return true;
    const keys = Array.isArray(src.keys) ? src.keys : [];
    if (keys.indexOf(field) >= 0) return true;
    if (!src.vals || !Object.prototype.hasOwnProperty.call(src.vals, field)) return true;
    return !sameVal(src.vals[field], value);
  }

  /* ---------------- 数据 ---------------- */

  function newEmitter(type, patch) {
    type = TYPE_DEFAULTS[type] ? type : 'ring';
    const base = {
      id: uid('em'), name: TYPE_NAME[type], type: type, enabled: true,
      start: 0, duration: 6, interval: 0.5,
      count: 12, arc: 360, angle: 90, angleStep: 0,
      speed: 210, accel: 0, maxSpeed: 640, jitter: 0,
      aim: false, homing: 0, speedAuto: false,
      size: 5.5, color: '#7dd3fc', life: 7,
      offsetX: 0, offsetY: 0,
      gap: 120, gapAim: true,
      wallSpacing: 28, gapIndex: null, gapWidth: 1,
      spacing: 30, pathRev: 0, path: null,
      charge: 0, extra: {},
      telegraph: 0.75, beamLife: 0.65, spin: 0, length: 1000, width: 14,
      positions: [], damage: 1, shape: 'rect', w: 96, h: 64, r: 48, points: []
    };
    const e = Object.assign(base, TYPE_DEFAULTS[type], patch || {});
    e.type = type;
    e.id = e.id || uid('em');
    for (const k of NUM_FIELDS) {
      const v = Number(e[k]);
      e[k] = Number.isFinite(v) ? v : base[k];
    }
    e.path = (type === 'path') ? normalizePath(e.path) : null;
    e.pathRev = Number.isFinite(Number(e.pathRev)) ? Number(e.pathRev) : 0;
    e.extra = (e.extra && typeof e.extra === 'object' && !Array.isArray(e.extra))
      ? JSON.parse(JSON.stringify(e.extra)) : {};
    return e;
  }

  function normalizePath(raw) {
    if (!Array.isArray(raw)) return DEFAULT_PATH.map(function (p) { return p.slice(); });
    const pts = [];
    for (const p of raw) {
      let x, y;
      if (Array.isArray(p)) { x = Number(p[0]); y = Number(p[1]); }
      else if (p && typeof p === 'object') { x = Number(p.x); y = Number(p.y); }
      else continue;
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      pts.push([clamp(x, -1600, 1600), clamp(y, -1600, 1600)]);
      if (pts.length >= 64) break;
    }
    if (pts.length < 2) return DEFAULT_PATH.map(function (p) { return p.slice(); });
    return pts;
  }

  function buildPath(points) {
    const pts = points.map(function (p) { return { x: p[0], y: p[1] }; });
    const cum = [0];
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(len);
    }
    return { pts: pts, cum: cum, len: len };
  }

  function samplePath(p, u) {
    const n = p.pts.length;
    if (n < 2) return { x: 0, y: 0, dx: 0, dy: 1 };
    if (u <= 0) {
      const a = p.pts[0], b = p.pts[1];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: a.x, y: a.y, dx: (b.x - a.x) / d, dy: (b.y - a.y) / d };
    }
    if (u >= p.len) {
      const a = p.pts[n - 2], b = p.pts[n - 1];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const over = u - p.len;
      return { x: b.x + (b.x - a.x) / d * over, y: b.y + (b.y - a.y) / d * over, dx: (b.x - a.x) / d, dy: (b.y - a.y) / d };
    }
    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (p.cum[mid] <= u) lo = mid; else hi = mid;
    }
    const segLen = (p.cum[lo + 1] - p.cum[lo]) || 1;
    const t = (u - p.cum[lo]) / segLen;
    const a = p.pts[lo], b = p.pts[lo + 1];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      dx: (b.x - a.x) / segLen,
      dy: (b.y - a.y) / segLen
    };
  }

  /* 玩家出生点：夹在玩家活动范围内；没有合法坐标就返回 null（调用方按关闭 / 默认站位处理） */
  function normalizePlayerSpawn(raw) {
    let x, y;
    if (Array.isArray(raw)) { x = Number(raw[0]); y = Number(raw[1]); }
    else if (raw && typeof raw === 'object') { x = Number(raw.x); y = Number(raw.y); }
    else return null;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x: clamp(x, PLAYER.minX, PLAYER.maxX), y: clamp(y, PLAYER.minY, PLAYER.maxY) };
  }

  function normalizePattern(p) {
    p = p || {};
    const spawnCoords = normalizePlayerSpawn(p.playerSpawn);
    /* 兼容旧数据：没有 spawnOn 字段但带着合法 playerSpawn 时视为开启；显式 false 仍关闭 */
    const spawnOn = p.spawnOn === true || (p.spawnOn === undefined && !!spawnCoords);
    const rawBoss = p.boss && typeof p.boss === 'object' ? p.boss : {};
    const bx = Number(rawBoss.x);
    const by = Number(rawBoss.y);
    const out = {
      id: p.id || uid('pat'),
      name: p.name || '未命名弹幕',
      /* 段名被手动改过：之后按段号自动编号时不再动它 */
      nameLocked: p.nameLocked === true,
      note: p.note || '',
      color: /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#8b5cf6',
      boss: {
        x: Number.isFinite(bx) ? clamp(bx, 20, ARENA.w - 20) : BOSS.x,
        y: Number.isFinite(by) ? clamp(by, 20, ARENA.h - 20) : BOSS.y
      },
      /* 一次性：本场战斗只放一次，放过就不再出现在回合里 */
      once: p.once === true,
      /* 玩家出生点：只有勾选开关才参与预览并导出 player_spawn；关闭时保留坐标方便再次开启 */
      spawnOn: spawnOn,
      playerSpawn: spawnCoords || { x: PLAYER.startX, y: PLAYER.startY },
      rawActions: Array.isArray(p.rawActions) ? JSON.parse(JSON.stringify(p.rawActions)) : [],
      emitters: []
    };
    const list = Array.isArray(p.emitters) ? p.emitters : [];
    out.emitters = list.filter(Boolean).map(function (raw) {
      const type = TYPE_DEFAULTS[raw.type] ? raw.type : 'ring';
      const ne = newEmitter(type);
      Object.assign(ne, raw);
      ne.type = type;
      ne.id = raw.id || ne.id;
      if (!/^#[0-9a-f]{6}$/i.test(ne.color || '')) ne.color = TYPE_DEFAULTS[type].color;
      for (const k of NUM_FIELDS) {
        const v = Number(ne[k]);
        ne[k] = Number.isFinite(v) ? v : newEmitter(type)[k];
      }
      ne.path = (type === 'path') ? normalizePath(raw.path) : null;
      ne.positions = (type === 'lightning' && Array.isArray(raw.positions))
        ? JSON.parse(JSON.stringify(raw.positions)) : [];
      ne.points = (type === 'hammer' && Array.isArray(raw.points))
        ? JSON.parse(JSON.stringify(raw.points)) : [];
      if (type === 'hammer' && ['rect', 'circle', 'ellipse', 'polygon'].indexOf(ne.shape) < 0) ne.shape = 'rect';
      ne.pathRev = Number.isFinite(Number(raw.pathRev)) ? Number(raw.pathRev) : 0;
      ne.extra = (raw.extra && typeof raw.extra === 'object' && !Array.isArray(raw.extra))
        ? JSON.parse(JSON.stringify(raw.extra)) : {};
      return ne;
    });
    return out;
  }

  function patternDuration(p) {
    if (!p || !Array.isArray(p.emitters)) return 0;
    let d = 0;
    for (const e of p.emitters) {
      if (!e || e.enabled === false) continue;
      if (!(e.duration > 0)) return Infinity;
      d = Math.max(d, (e.start || 0) + e.duration);
    }
    if (Array.isArray(p.rawActions)) {
      for (const a of p.rawActions) {
        const t = Number(a && a.t);
        if (Number.isFinite(t)) d = Math.max(d, t);
      }
    }
    return d;
  }

  /* 弹幕墙几何：预览和导出共用这一份，保证"看到的"就是"导出的"。
   * 对齐游戏 enemy.gd 的 _fire_wall：count 夹到 1..48、spacing 默认 28、
   * gap_index 默认 -1（不开口）、gap_width 默认 1、没写 dir（aim）= 朝玩家。 */
  function wallGeometry(e) {
    e = e || {};
    const count = clamp(Math.round(Number(e.count) || 1), 1, LIMITS.wall);
    let spacing = Number(e.wallSpacing);
    if (!(spacing > 0)) spacing = 28;
    let gapIndex = (e.gapIndex === null || e.gapIndex === undefined || e.gapIndex === '')
      ? null : Math.round(Number(e.gapIndex));
    let gapWidth = Number.isFinite(Number(e.gapWidth)) ? Math.max(1, Math.round(Number(e.gapWidth))) : 1;
    if (gapIndex === null || !Number.isFinite(gapIndex)) {
      /* 旧数据只有像素缺口 gap：换算成"从第几颗开始缺、缺几颗"，并固定在中间 */
      const gapPx = Number(e.gap) || 0;
      if (gapPx > 0) {
        gapWidth = Math.max(1, Math.min(count, Math.round(gapPx / spacing)));
        gapIndex = Math.max(0, Math.round((count - gapWidth) / 2));
      } else {
        gapIndex = -1;
      }
    }
    return {
      count: count,
      spacing: spacing,
      gapIndex: gapIndex,
      gapWidth: gapWidth,
      aim: !!e.aim,
      angle: Number.isFinite(Number(e.angle)) ? Number(e.angle) : 90
    };
  }

  /* ---------------- 小工具（弹型 / 方向 / 闪现） ---------------- */

  function kindFromExtra(x) {
    if (x && x.high) return KIND_HIGH;
    if (x && x.pierce) return KIND_PIERCE;
    return KIND_NORMAL;
  }
  function wallKindOf(x) {
    if (x && x.high_all) return KIND_HIGH;
    if (x && x.pierce_all) return KIND_PIERCE;
    return kindFromExtra(x);
  }
  function fanKindOf(x, n) {
    if (x && x.high_all) return function () { return KIND_HIGH; };
    if (x && x.pierce_all) return function () { return KIND_PIERCE; };
    const mid = Math.floor(n / 2);
    const midKind = (x && x.high_middle) ? KIND_HIGH : ((x && x.pierce_middle) ? KIND_PIERCE : KIND_NORMAL);
    return function (i) { return i === mid ? midKind : KIND_NORMAL; };
  }
  /* 蓄力步默认能闪现穿（enemy.gd _begin_charge 会补 flashable = true） */
  function flashableOf(e) {
    const x = e.extra || {};
    if (Object.prototype.hasOwnProperty.call(x, 'flashable')) return !!x.flashable;
    return (Number(e.charge) || 0) > 0;
  }
  function dirFromExtra(extra, fallback) {
    const d = extra && extra.dir;
    let x, y;
    if (Array.isArray(d) && d.length >= 2) { x = Number(d[0]); y = Number(d[1]); }
    else if (d && typeof d === 'object') { x = Number(d.x); y = Number(d.y); }
    else return fallback;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return fallback;
    const len = Math.hypot(x, y);
    if (len <= 0.01) return fallback;
    return { x: x / len, y: y / len };
  }
  function degToDir(deg) {
    const rad = deg * DEG;
    return { x: Math.cos(rad), y: Math.sin(rad) };
  }
  function normDeg(a) { a = a % 360; return a < 0 ? a + 360 : a; }
  /* 导出的 dir 保留 3 位小数，游戏拿到后再归一化；预览按同一条路算，方向才分毫不差 */
  function exportedDir(deg) {
    const rad = deg * DEG;
    const x = round(Math.cos(rad), 3);
    const y = round(Math.sin(rad), 3);
    const len = Math.hypot(x, y);
    return len > 0.01 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }
  function fullBounds() { return { x: 0, y: 0, w: ARENA.w, h: ARENA.h }; }

  /* ---------------- 模拟 ---------------- */

  function Sim(opts) {
    opts = opts || {};
    this.seed = opts.seed != null ? opts.seed : 20260401;
    this.god = !!opts.god;
    this.loop = true;
    this.pattern = null;
    this.bullets = [];
    this.lasers = [];
    this.emitters = [];
    this.time = 0;
    this.ptime = 0;
    this.finished = false;
    this.maxHp = PLAYER.maxHp;
    this.hp = PLAYER.maxHp;
    this.invuln = 0;
    this.hits = 0;
    this.flashes = 0;
    this.deaths = 0;
    this.shake = 0;
    this.flash = 0;
    this.peak = 0;
    this.shots = 0;
    this.fps = 0;
    this.tune = {};
    this.boss = { x: BOSS.x, y: BOSS.y };
    this.bounds = fullBounds();
    this.player = { x: PLAYER.startX, y: PLAYER.startY };
    this.playerVel = { x: 0, y: 0 };
    this.playerElevation = 0;
    this.dashCount = PLAYER.dashCharges;
    this._dashTimer = 0;
    this._dashCooldown = 0;
    this._dashDir = { x: 1, y: 0 };
    this._dashHeld = false;
    this._facingLeft = false;
    this._stagger = 0;
    this._knock = { x: 0, y: 0, t: 0 };
    this._arenaTween = null;
    this._rawActions = [];
    this._rawIdx = 0;
    this._pathCache = new Map();
    this.rng = mulberry32(this.seed);
  }

  Sim.prototype.setGod = function (v) { this.god = !!v; };

  /* 这只敌人的数值覆盖（scripts/enemies/<id>.gd 顶层的 bullet_speed 之类） */
  Sim.prototype.setTune = function (stats) {
    this.tune = (stats && typeof stats === 'object' && !Array.isArray(stats)) ? stats : {};
  };

  Sim.prototype.t = function (key) {
    const v = Number(this.tune[key]);
    return Number.isFinite(v) ? v : GAME_DEFAULTS[key];
  };

  Sim.prototype.setBoss = function (x, y) {
    this.boss.x = clamp(Number(x) || BOSS.x, 20, ARENA.w - 20);
    this.boss.y = clamp(Number(y) || BOSS.y, 20, ARENA.h - 20);
  };

  Sim.prototype.load = function (pattern, opts) {
    opts = opts || {};
    this.pattern = opts.normalize === false ? pattern : normalizePattern(pattern);
    if (opts.loop != null) this.loop = !!opts.loop;
    this.setLoop(this.loop);
    this.reset();
  };

  /* 一次性弹幕在预览里也只放一遍：放完就停，不循环 */
  Sim.prototype.setLoop = function (v) {
    this.loop = !!v && !(this.pattern && this.pattern.once);
  };

  /* 编辑器中新增 / 删除 / 改类型后调用：保留已有发射器的计时，新发射器从当前时刻开始 */
  Sim.prototype.syncEmitters = function () {
    if (!this.pattern) return;
    const prev = new Map();
    for (const st of this.emitters) prev.set(st.def.id, st);
    this.emitters = this.pattern.emitters.map((def) => {
      const old = prev.get(def.id);
      if (old) { old.def = def; return old; }
      return { def: def, next: Math.max(0, this.ptime), shots: 0, lock: null, lockedFor: -1 };
    });
  };

  /* 本段玩家该从哪开始：开关打开用指定位置，否则回项目默认站位 */
  Sim.prototype._playerSpawnPoint = function () {
    const p = this.pattern;
    const sp = p && p.spawnOn && p.playerSpawn ? normalizePlayerSpawn(p.playerSpawn) : null;
    return sp || { x: PLAYER.startX, y: PLAYER.startY };
  };

  Sim.prototype.reset = function () {
    this.time = 0;
    this.ptime = 0;
    this.finished = false;
    this.bullets.length = 0;
    this.lasers.length = 0;
    this.hp = this.maxHp;
    this.invuln = 0;
    this.hits = 0;
    this.flashes = 0;
    this.deaths = 0;
    this.shake = 0;
    this.flash = 0;
    this.peak = 0;
    this.shots = 0;
    /* 本段开启玩家出生点就按指定位置开始，否则回项目默认站位 */
    const spawn = this._playerSpawnPoint();
    this.player.x = spawn.x;
    this.player.y = spawn.y;
    this.playerVel.x = 0;
    this.playerVel.y = 0;
    this.dashCount = PLAYER.dashCharges;
    this._dashTimer = 0;
    this._dashCooldown = 0;
    this._dashHeld = false;
    this._facingLeft = false;
    this._stagger = 0;
    this._knock.x = 0; this._knock.y = 0; this._knock.t = 0;
    this.bounds = fullBounds();
    this._arenaTween = null;
    this.boss.x = this.pattern && this.pattern.boss ? this.pattern.boss.x : BOSS.x;
    this.boss.y = this.pattern && this.pattern.boss ? this.pattern.boss.y : BOSS.y;
    this._pathCache.clear();
    this.rng = mulberry32(this.seed);
    this._initEmitters();
    this._initRawActions();
  };

  Sim.prototype._initEmitters = function () {
    const list = this.pattern ? this.pattern.emitters : [];
    this.emitters = list.map(function (def) {
      return { def: def, next: Math.max(0, def.start || 0), shots: 0, lock: null, lockedFor: -1 };
    });
  };

  Sim.prototype._initRawActions = function () {
    const list = this.pattern && Array.isArray(this.pattern.rawActions) ? this.pattern.rawActions : [];
    this._rawActions = list
      .filter(function (a) { return a && typeof a === 'object' && Number.isFinite(Number(a.t)); })
      .map(function (a) { return a; })
      .sort(function (a, b) { return Number(a.t) - Number(b.t); });
    this._rawIdx = 0;
  };

  Sim.prototype.duration = function () { return patternDuration(this.pattern); };

  Sim.prototype.clearBullets = function () {
    this.bullets.length = 0;
    this.lasers.length = 0;
  };

  Sim.prototype.update = function (dt, input) {
    if (!this.pattern || !(dt > 0)) return;
    input = input || {};
    if (dt > 0.05) dt = 0.05;

    this.time += dt;
    this.ptime += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 3.2);
    this.flash = Math.max(0, this.flash - dt * 2.6);

    this._runRawActions();
    this._tickBounds(dt);
    this._movePlayer(dt, input);
    this._fireAll();
    this._stepBullets(dt);
    this._stepLasers(dt);
    if (!this.god) {
      this._collide();
      this._judgeLasers();
    }

    const dur = this.duration();
    if (!this.finished && Number.isFinite(dur) && dur > 0 && this.ptime >= dur) {
      if (this.loop) {
        this.ptime -= dur;
        this._initEmitters();
        this._rawIdx = 0;
      } else {
        this.finished = true;
      }
    }

    this.peak = Math.max(this.peak, this.bullets.length);
  };

  /* ---------------- 段级特殊动作：压场 / 换边 / 击退 ---------------- */

  Sim.prototype._runRawActions = function () {
    while (this._rawIdx < this._rawActions.length) {
      const a = this._rawActions[this._rawIdx];
      if (this.ptime + 1e-9 < Number(a.t)) break;
      this._rawIdx += 1;
      const verb = String(a.do || '');
      if (verb === 'arena') this._doArena(a);
      else if (verb === 'swap') this._doSwap(a);
      else if (verb === 'knock') this._knockPlayer(a);
    }
  };

  Sim.prototype._doArena = function (step) {
    const target = this._arenaTarget(step);
    const time = Number(step.time) || 0;
    if (!(time > 0)) {
      this._arenaTween = null;
      this._setBounds(target);
      this._clampBossInto(target);
      return;
    }
    /* from 必须是拷贝：_setBounds 直接改 this.bounds，引用同一个对象会越插越快 */
    const from = { x: this.bounds.x, y: this.bounds.y, w: this.bounds.w, h: this.bounds.h };
    this._arenaTween = { from: from, to: target, t: 0, time: time };
  };

  Sim.prototype._arenaTarget = function (step) {
    const full = fullBounds();
    if (step.reset) return full;
    const w = Number(step.w) || 0;
    const h = Number(step.h) || 0;
    if (!(w > 0) || !(h > 0)) return full;
    const cx = this.bounds.x + this.bounds.w * 0.5;
    const cy = this.bounds.y + this.bounds.h * 0.5;
    let x = cx - w * 0.5;
    let y = cy - h * 0.5;
    if (Object.prototype.hasOwnProperty.call(step, 'x') && Number.isFinite(Number(step.x))) x = Number(step.x);
    if (Object.prototype.hasOwnProperty.call(step, 'y') && Number.isFinite(Number(step.y))) y = Number(step.y);
    return { x: x, y: y, w: w, h: h };
  };

  Sim.prototype._setBounds = function (b) {
    this.bounds.x = b.x; this.bounds.y = b.y; this.bounds.w = b.w; this.bounds.h = b.h;
    return this.bounds;
  };

  Sim.prototype._tickBounds = function (dt) {
    const tw = this._arenaTween;
    if (!tw) return;
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.time);
    this._setBounds({
      x: tw.from.x + (tw.to.x - tw.from.x) * k,
      y: tw.from.y + (tw.to.y - tw.from.y) * k,
      w: tw.from.w + (tw.to.w - tw.from.w) * k,
      h: tw.from.h + (tw.to.h - tw.from.h) * k
    });
    if (k >= 1) {
      this._arenaTween = null;
      this._clampBossInto(tw.to);
    }
  };

  /* 盒子变了之后敌人得站进盒子里，不然它射的弹一出膛就被回收 */
  Sim.prototype._clampBossInto = function (target) {
    let x0 = target.x + 8, y0 = target.y + 8;
    let x1 = target.x + target.w - 8, y1 = target.y + target.h - 8;
    if (x1 <= x0 || y1 <= y0) {
      x0 = x1 = target.x + target.w * 0.5;
      y0 = y1 = target.y + target.h * 0.5;
    }
    if (this.boss.x >= x0 && this.boss.x < x1 && this.boss.y >= y0 && this.boss.y < y1) return;
    this.boss.x = clamp(this.boss.x, x0, x1);
    this.boss.y = clamp(this.boss.y, y0, y1);
  };

  Sim.prototype._doSwap = function (step) {
    const newX = this.boss.x > SWAP.midX ? SWAP.nearX : SWAP.farX;
    this.boss.x = newX;
    this.boss.y = SWAP.y;
    if (Math.abs(this.player.x - newX) >= SWAP.safeDist) return;
    this._knockPlayer(step);
  };

  Sim.prototype._knockPlayer = function (step) {
    const to = step.knock_to || step.to;
    if (Array.isArray(to) && to.length >= 2) {
      this._knockTo(Number(to[0]), Number(to[1]));
      return;
    }
    this._knockAwayFrom(this.boss.x, this.boss.y, SWAP.knockDist);
  };

  Sim.prototype._knockAwayFrom = function (fx, fy, dist) {
    let ax = this.player.x - fx;
    let ay = this.player.y - fy;
    let len = Math.hypot(ax, ay);
    if (len < 1) { ax = 0; ay = 1; len = 1; }
    ax /= len; ay /= len;
    let tx = clamp(this.player.x + ax * dist, PLAYER.knockMinX, PLAYER.knockMaxX);
    let ty = clamp(this.player.y + ay * dist, PLAYER.knockMinY, PLAYER.knockMaxY);
    if (Math.hypot(tx - fx, ty - fy) < PLAYER.knockMinDist) {
      const upOrDown = this.player.y > 185 ? -1 : 1;
      tx = this.player.x;
      ty = clamp(this.player.y + upOrDown * PLAYER.knockMinDist, PLAYER.knockMinY, PLAYER.knockMaxY);
    }
    this._startKnock(tx, ty, false);
  };

  Sim.prototype._knockTo = function (tx, ty) {
    tx = clamp(tx, PLAYER.knockMinX, PLAYER.knockMaxX);
    ty = clamp(ty, PLAYER.knockMinY, PLAYER.knockMaxY);
    this._startKnock(tx, ty, true);
  };

  Sim.prototype._startKnock = function (tx, ty, skipTiny) {
    const ox = tx - this.player.x;
    const oy = ty - this.player.y;
    const len = Math.hypot(ox, oy);
    if (skipTiny && len < 1) return;
    if (len < 1e-6) return;
    const speed = 2 * len / PLAYER.knockTime;
    this._knock.x = ox / len * speed;
    this._knock.y = oy / len * speed;
    this._knock.t = PLAYER.knockTime;
  };

  /* ---------------- 玩家 ---------------- */

  Sim.prototype._movePlayer = function (dt, input) {
    const p = this.player;
    const fx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const fy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(fx, fy);
    let vx = 0, vy = 0;

    if (this._dashTimer > 0) {
      /* 冲刺中：速度完全由冲刺接管，无视输入，也不吃击退 */
      this._dashTimer = Math.max(0, this._dashTimer - dt);
      vx = this._dashDir.x * PLAYER.dashSpeed;
      vy = this._dashDir.y * PLAYER.dashSpeed;
    } else {
      if (this._stagger <= 0 && len > 0) {
        vx = fx / len * PLAYER.speed;
        vy = fy / len * PLAYER.speed;
        if (fx < -0.1) this._facingLeft = true;
        else if (fx > 0.1) this._facingLeft = false;
      }
      /* 冲刺是"按下那一下"才触发（游戏里是 is_action_just_pressed） */
      const pressed = !!input.dash && !this._dashHeld;
      this._dashHeld = !!input.dash;
      if (pressed && this.dashCount > 0 && this._dashCooldown <= 0 && this._stagger <= 0) {
        let dx = fx, dy = fy;
        if (len < 0.01) { dx = this._facingLeft ? -1 : 1; dy = 0; }
        const dl = Math.hypot(dx, dy) || 1;
        this.dashCount -= 1;
        this._dashTimer = PLAYER.dashTime;
        this._dashCooldown = PLAYER.dashCooldown;
        this._dashDir = { x: dx / dl, y: dy / dl };
        this.invuln = Math.max(this.invuln, PLAYER.dashTime + 0.05);
      }
      if (this._knock.t > 0) {
        this._knock.t -= dt;
        const k = Math.max(this._knock.t / PLAYER.knockTime, 0);
        vx += this._knock.x * k;
        vy += this._knock.y * k;
      }
    }

    this._dashCooldown = Math.max(0, this._dashCooldown - dt);
    this._stagger = Math.max(0, this._stagger - dt);
    p.x += vx * dt;
    p.y += vy * dt;
    this.playerVel.x = vx;
    this.playerVel.y = vy;
    this._clampPlayer();
  };

  /* 活动范围 = 自己的边界 ∩ 弹幕盒（压场时跟着缩） */
  Sim.prototype._clampPlayer = function () {
    const b = this.bounds;
    let lox = Math.max(PLAYER.minX, b.x + PLAYER.boxInsetX);
    let loy = Math.max(PLAYER.minY, b.y + PLAYER.boxInsetY);
    let hix = Math.min(PLAYER.maxX, b.x + b.w - PLAYER.boxInsetX);
    let hiy = Math.min(PLAYER.maxY, b.y + b.h - PLAYER.boxInsetY);
    if (lox > hix) lox = hix = b.x + b.w * 0.5;
    if (loy > hiy) loy = hiy = b.y + b.h * 0.5;
    this.player.x = clamp(this.player.x, lox, hix);
    this.player.y = clamp(this.player.y, loy, hiy);
  };

  Sim.prototype._takeHit = function (dmg, dx, dy) {
    if (this.invuln > 0) return false;
    const amount = Math.max(0, Math.round(Number(dmg) || 0));
    this.hp = Math.max(0, this.hp - amount);
    this.invuln = PLAYER.invuln;
    this.hits += 1;
    this.shake = 1;
    this.flash = 1;
    if (this.hp <= 0) { this._die(); return true; }
    this._knockFromHit(dx, dy);
    return true;
  };

  /* 受击后撤：沿来袭方向被推走 80 像素，并硬直 0.3 秒 */
  Sim.prototype._knockFromHit = function (dx, dy) {
    const len = Math.hypot(dx, dy);
    if (len < 0.01) return;
    const tx = clamp(this.player.x + dx / len * PLAYER.hitKnockback, PLAYER.knockMinX, PLAYER.knockMaxX);
    const ty = clamp(this.player.y + dy / len * PLAYER.hitKnockback, PLAYER.knockMinY, PLAYER.knockMaxY);
    const ox = tx - this.player.x;
    const oy = ty - this.player.y;
    const ol = Math.hypot(ox, oy);
    if (ol < 1) return;
    this._stagger = PLAYER.hitStagger;
    this._startKnock(tx, ty, true);
  };

  Sim.prototype._die = function () {
    this.deaths += 1;
    this.hp = this.maxHp;
    /* 死亡复活也回本段的玩家出生点（没开启就是项目默认站位） */
    const spawn = this._playerSpawnPoint();
    this.player.x = spawn.x;
    this.player.y = spawn.y;
    this.invuln = 2.2;
    this.dashCount = PLAYER.dashCharges;
    this._dashTimer = 0;
    this._stagger = 0;
    this._knock.t = 0;
    this._bomb();
  };

  Sim.prototype._bomb = function () {
    const p = this.player;
    this.bullets = this.bullets.filter(function (o) {
      return Math.hypot(o.x - p.x, o.y - p.y) > 130;
    });
  };

  /* ---------------- 发射 ---------------- */

  Sim.prototype._maxShots = function (def) {
    if (!(def.duration > 0)) return Infinity;
    if (!(def.interval > 0)) return Infinity;
    return Math.floor(def.duration / def.interval + 1e-9) + 1;
  };

  Sim.prototype._fireAll = function () {
    for (let i = 0; i < this.emitters.length; i++) {
      const st = this.emitters[i];
      const e = st.def;
      if (!e.enabled || !(e.interval > 0)) continue;
      const maxShots = this._maxShots(e);

      /* 蓄力：到点先把弹道锁死（"线 = 实际弹道"）；写 track 才一直跟着玩家转。
         写 preview:false 就不锁、不画线，开火瞬间才瞄（和游戏 _begin_charge 一致） */
      const previewOff = !!(e.extra && e.extra.preview === false);
      if (e.charge > 0 && !previewOff && st.shots < maxShots && this.ptime + 1e-9 >= st.next - e.charge) {
        const track = !!(e.extra && e.extra.track);
        if (st.lockedFor !== st.shots || track) {
          this._lock(st);
          st.lockedFor = st.shots;
        }
      }

      let guard = 0;
      while (this.ptime + 1e-9 >= st.next && st.shots < maxShots && guard++ < 64) {
        this._fire(st);
        st.shots += 1;
        st.next += e.interval;
        st.lock = null;
        st.lockedFor = -1;
      }
      // 卡顿或长时间暂停后，把落后的计时追平，避免恢复瞬间爆发
      if (this.ptime - st.next > 4) st.next = this.ptime + e.interval;
    }
  };

  Sim.prototype._aimDir = function (ox, oy, lead) {
    const p = this.player;
    const tx = p.x + this.playerVel.x * (lead > 0 ? lead : 0);
    const ty = p.y + this.playerVel.y * (lead > 0 ? lead : 0);
    const dx = tx - ox;
    const dy = ty - oy;
    const len = Math.hypot(dx, dy);
    return len > 1e-9 ? { x: dx / len, y: dy / len } : { x: 0, y: 0 };
  };

  Sim.prototype._dirToPlayer = function (ox, oy) {
    const dx = this.player.x - ox;
    const dy = this.player.y - oy;
    const len = Math.hypot(dx, dy);
    return len > 1e-9 ? { x: dx / len, y: dy / len } : { x: 0, y: 0 };
  };

  /* 蓄力开始时锁定目标（对齐 enemy.gd 的 _lock_targets） */
  Sim.prototype._lock = function (st) {
    const e = st.def;
    const x = e.extra || {};
    const bx = this.boss.x;
    const by = this.boss.y;
    const lock = { dir: null, angle: null, rainXs: null };
    if (e.type === 'fan' && e.aim) {
      const n = Math.max(1, Math.round(Number(e.count) || 1));
      if (n <= 1 && !x._burst) lock.dir = this._aimDir(bx, by, AIM_LEAD);
      else lock.angle = Math.atan2(this.player.y - by, this.player.x - bx) / DEG;
    } else if (e.type === 'snipe') {
      lock.dir = this._aimDir(bx, by, Number(x.lead) || 0);
    } else if (e.type === 'wall') {
      const geo = wallGeometry(e);
      lock.dir = geo.aim ? this._dirToPlayer(bx, by) : degToDir(geo.angle);
    } else if (e.type === 'rain') {
      const n = clamp(Math.round(Number(e.count) || 1), 1, LIMITS.rain);
      lock.rainXs = [];
      for (let i = 0; i < n; i++) lock.rainXs.push(this._randIn(this.bounds.x, this.bounds.x + this.bounds.w));
    }
    st.lock = lock;
  };

  Sim.prototype._randIn = function (lo, hi) { return lo + this.rng() * (hi - lo); };

  /* 这一步的速度：勾了"用敌人基础值"就不写 speed，游戏按 bullet_speed × ratio 算 */
  Sim.prototype._speedFor = function (e, mode) {
    const base = this.t('bullet_speed');
    if (!e.speedAuto) {
      const v = Number(e.speed);
      if (!Number.isFinite(v)) return base;
      if (mode === 'snipe' || mode === 'path') return v;      /* 这两个游戏里不做 >0 回退 */
      if (v > 0) return v;
    }
    if (mode === 'snipe') return this.t('snipe_speed');
    if (mode === 'fan') return base * this.t('fan_speed_ratio');
    return base;
  };

  Sim.prototype._fire = function (st) {
    const e = st.def;
    const bx = this.boss.x;
    const by = this.boss.y;
    /* 只有激光 / 轨迹 / 重锤在游戏里有偏移；其余的偏移导不出去，预览也不能算进去 */
    const ox = bx + (Number(e.offsetX) || 0);
    const oy = by + (Number(e.offsetY) || 0);

    if (e.type === 'laser') { this._fireLaser(e, ox, oy, st); return; }
    if (e.type === 'wall') { this._fireWall(e, st); return; }
    if (e.type === 'path') { this._firePath(e, ox, oy); return; }
    if (e.type === 'rain') { this._fireRain(e, st); return; }
    if (e.type === 'lightning') { this._fireLightning(e); return; }
    if (e.type === 'hammer') { this._fireHammer(e, ox, oy); return; }
    if (e.type === 'snipe') { this._fireSnipe(e, st); return; }
    if (e.type === 'ring') { this._fireRing(e, st); return; }
    this._fireFan(e, st);
  };

  Sim.prototype._spawnFrom = function (x, y, dx, dy, spd, e, kind, flashable, life) {
    this.bullets.push({
      x: x, y: y,
      vx: dx * spd, vy: dy * spd,
      r: Math.max(1, e.size || 5),
      color: e.color || '#ffffff',
      life: life, age: 0,
      spd: spd,
      accel: e.accel || 0,
      maxSpeed: e.maxSpeed > 0 ? e.maxSpeed : 900,
      homing: e.homing || 0,
      kind: kind || KIND_NORMAL,
      elev: kind === KIND_HIGH ? 1 : 0,
      flashable: !!flashable,
      damage: Math.max(0, Math.round(this.t('bullet_damage')))
    });
  };

  /* 环形：固定整圈（游戏的 ring 没有张角），phase = 角度 + 每发旋转 */
  Sim.prototype._fireRing = function (e, st) {
    const n = clamp(Math.round(Number(e.count) || 1), 1, LIMITS.ring);
    const phase = round(normDeg((Number(e.angle) || 0) + (Number(e.angleStep) || 0) * st.shots), 1) * DEG;
    const spd = this._speedFor(e, 'bullet');
    const kind = kindFromExtra(e.extra);
    const fl = flashableOf(e);
    const life = this.t('bullet_life');
    const jitter = e.jitter || 0;
    for (let i = 0; i < n; i++) {
      let a = TAU * i / n + phase;
      if (jitter) a += (this.rng() * 2 - 1) * jitter * DEG;
      this._spawnFrom(this.boss.x, this.boss.y, Math.cos(a), Math.sin(a), spd, e, kind, fl, life);
    }
    this.shots += n;
  };

  Sim.prototype._fireFan = function (e, st) {
    const x = e.extra || {};
    const n = Math.max(1, Math.round(Number(e.count) || 1));
    const burst = !!x._burst;
    const fl = flashableOf(e);
    const life = this.t('bullet_life');
    const bx = this.boss.x;
    const by = this.boss.y;
    const jitter = e.jitter || 0;
    const lock = st.lock;

    if (e.aim) {
      /* 单发瞄准 = aimed（预判 0.3 秒）；多发 / burst = fan（朝当前位置，速度慢一点） */
      const aimed = n <= 1 && !burst;
      const spd = this._speedFor(e, aimed ? 'bullet' : 'fan');
      let dir;
      if (lock && lock.dir) dir = lock.dir;
      else if (lock && lock.angle != null) dir = degToDir(lock.angle);
      else if (aimed) dir = this._aimDir(bx, by, AIM_LEAD);
      else dir = this._dirToPlayer(bx, by);
      const base = Math.atan2(dir.y, dir.x);
      const half = round(Math.max(0, Number(e.arc) || 0), 1) * DEG * 0.5;
      const kindOf = fanKindOf(x, n);
      for (let i = 0; i < n; i++) {
        let a = base + (n > 1 ? -half + 2 * half * i / (n - 1) : 0);
        if (jitter) a += (this.rng() * 2 - 1) * jitter * DEG;
        this._spawnFrom(bx, by, Math.cos(a), Math.sin(a), spd, e, kindOf(i), fl, life);
      }
      this.shots += n;
      return;
    }

    /* 固定方向扇形：导出时拆成 n 条 count=1 的 wall，
     * 所以速度回退用 bullet_speed（不是扇形比例），弹型整排一致，没有"中间那颗特殊"。 */
    const spd = this._speedFor(e, 'bullet');
    const kind = wallKindOf(x);
    const arc = Math.max(0, Number(e.arc) || 0);
    const full = arc >= 360 - 1e-6;
    const baseDeg = (Number(e.angle) || 0) + (Number(e.angleStep) || 0) * st.shots;
    const startA = full ? 0 : (n > 1 ? -arc / 2 : 0);
    const stepA = full ? 360 / n : (n > 1 ? arc / (n - 1) : 0);
    for (let i = 0; i < n; i++) {
      let deg = baseDeg + startA + stepA * i;
      if (jitter) deg += (this.rng() * 2 - 1) * jitter;
      const d = jitter ? degToDir(deg) : exportedDir(deg);
      this._spawnFrom(bx, by, d.x, d.y, spd, e, kind, fl, life);
    }
    this.shots += n;
  };

  Sim.prototype._fireSnipe = function (e, st) {
    const lock = st.lock;
    const dir = (lock && lock.dir) ? lock.dir : this._aimDir(this.boss.x, this.boss.y, Number(e.extra && e.extra.lead) || 0);
    this._spawnFrom(this.boss.x, this.boss.y, dir.x, dir.y, this._speedFor(e, 'snipe'), e,
      kindFromExtra(e.extra), flashableOf(e), this.t('bullet_life'));
    this.shots += 1;
  };

  Sim.prototype._fireWall = function (e, st) {
    const geo = wallGeometry(e);
    const n = geo.count;
    const lock = st.lock;
    const bx = this.boss.x;
    const by = this.boss.y;
    let dir;
    if (lock && lock.dir) dir = lock.dir;
    else if ((Number(e.charge) || 0) > 0) dir = this._dirToPlayer(bx, by);  /* 蓄力没锁时游戏一律朝玩家 */
    else dir = geo.aim ? this._dirToPlayer(bx, by) : exportedDir(geo.angle);
    /* Godot 的 Vector2.orthogonal() = (y, -x) */
    const sideX = dir.y;
    const sideY = -dir.x;
    const spd = this._speedFor(e, 'bullet');
    const kind = wallKindOf(e.extra);
    const fl = flashableOf(e);
    const life = this.t('bullet_life');
    let fired = 0;
    for (let i = 0; i < n; i++) {
      if (geo.gapIndex >= 0 && i >= geo.gapIndex && i < geo.gapIndex + Math.max(geo.gapWidth, 1)) continue;
      const off = (i - (n - 1) * 0.5) * geo.spacing;
      this._spawnFrom(this.boss.x + sideX * off, this.boss.y + sideY * off, dir.x, dir.y, spd, e, kind, fl, life);
      fired += 1;
    }
    this.shots += fired;
  };

  Sim.prototype._fireRain = function (e, st) {
    const n = clamp(Math.round(Number(e.count) || 1), 1, LIMITS.rain);
    const dir = dirFromExtra(e.extra, { x: 0, y: 1 });
    const spd = this._speedFor(e, 'bullet');
    const kind = kindFromExtra(e.extra);
    const fl = flashableOf(e);
    const life = this.t('bullet_life');
    const b = this.bounds;
    const y = dir.y > 0 ? b.y - 8 : b.y + b.h + 8;
    const xs = (st.lock && st.lock.rainXs) ? st.lock.rainXs : null;
    for (let i = 0; i < n; i++) {
      const x = (xs && i < xs.length) ? xs[i] : this._randIn(b.x, b.x + b.w);
      this._spawnFrom(x, y, dir.x, dir.y, spd, e, kind, fl, life);
    }
    this.shots += n;
  };

  Sim.prototype._pathFor = function (e) {
    const key = e.id + ':' + (e.pathRev || 0);
    let hit = this._pathCache.get(key);
    if (hit) return hit;
    const pts = normalizePath(e.path);
    const dedup = [];
    for (const p of pts) {
      const last = dedup[dedup.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) <= 0.001) continue;
      dedup.push(p);
    }
    hit = buildPath(dedup.length >= 2 ? dedup : pts);
    this._pathCache.set(key, hit);
    if (this._pathCache.size > 80) {
      const first = this._pathCache.keys().next().value;
      this._pathCache.delete(first);
    }
    return hit;
  };

  /* 轨迹弹：沿折线排队前进，走完沿最后一段方向直飞 */
  Sim.prototype._firePath = function (e, ox, oy) {
    const built = this._pathFor(e);
    if (built.len < 1) return;
    const n = clamp(Math.round(Number(e.count) || 8), 1, LIMITS.path);
    const spacing = Math.max(1, Number(e.spacing) || 30);
    const gap = n > 1 ? Math.min(spacing, built.len / (n - 1)) : spacing;
    const spd = this._speedFor(e, 'path');
    const kind = kindFromExtra(e.extra);
    const fl = flashableOf(e);
    const pLife = Math.max(0.1, Number(e.life) || 10);
    const life = keyWritten(e, 'life', pLife) ? pLife : 10;
    const jitter = e.jitter || 0;

    for (let i = 0; i < n; i++) {
      const u = gap * i;
      const s = samplePath(built, u);
      let px = s.x;
      let py = s.y;
      if (jitter) {
        const off = (this.rng() * 2 - 1) * jitter;
        px += -s.dy * off;
        py += s.dx * off;
      }
      this.bullets.push({
        x: ox + px, y: oy + py,
        vx: s.dx * spd, vy: s.dy * spd,
        r: Math.max(1, e.size || 5),
        color: e.color || '#ffffff',
        life: life, age: 0, spd: spd, accel: 0, maxSpeed: spd || 900, homing: 0,
        kind: kind, elev: kind === KIND_HIGH ? 1 : 0, flashable: fl,
        damage: Math.max(0, Math.round(this.t('bullet_damage'))),
        path: built, u: u, ox: ox, oy: oy, pathSpeed: spd
      });
    }
    this.shots += n;
  };

  Sim.prototype._fireLaser = function (e, ox, oy, st) {
    const i = st.shots;
    const zCount = Math.max(1, Math.round(Number(e.count) || 1));
    const count = keyWritten(e, 'count', zCount) ? clamp(zCount, 1, LIMITS.laser) : 4;
    const zArc = round(Math.max(0, Number(e.arc) || 0), 1);
    const arc = keyWritten(e, 'arc', zArc) ? clamp(zArc, 0, 360) : 360;
    const zAngle = round((Number(e.angle) || 0) + (Number(e.angleStep) || 0) * i, 2);
    const angle = keyWritten(e, 'angle', zAngle) ? zAngle : 90;
    const zAim = !!e.aim;
    const aim = keyWritten(e, 'aim', zAim) ? zAim : false;
    const zTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
    const telegraph = keyWritten(e, 'telegraph', zTele) ? Math.max(0, zTele) : this.t('laser_telegraph');
    const zLife = round(Math.max(0.05, Number(e.beamLife) || 0.65), 2);
    const life = keyWritten(e, 'beamLife', zLife) ? Math.max(0.05, zLife) : this.t('laser_life');
    const zSpin = round(Number(e.spin) || 0, 2);
    const spin = keyWritten(e, 'spin', zSpin) ? zSpin : 0;
    const zLength = Math.max(1, Number(e.length) || 1000);
    const length = keyWritten(e, 'length', zLength) ? Math.max(1, zLength) : this.t('laser_length');
    const zWidth = Math.max(2, Number(e.width) || 14);
    const width = keyWritten(e, 'width', zWidth) ? Math.max(2, zWidth) : this.t('laser_width');
    const zOffX = round(Number(e.offsetX) || 0, 2);
    const zOffY = round(Number(e.offsetY) || 0, 2);
    const x = ox - this.boss.x + (keyWritten(e, 'offsetX', zOffX) ? zOffX : 0);
    const y = oy - this.boss.y + (keyWritten(e, 'offsetY', zOffY) ? zOffY : 0);
    const zColor = e.color || '#fb7185';
    const color = keyWritten(e, 'color', zColor) ? zColor : '#fb7185';

    const originX = this.boss.x + x;
    const originY = this.boss.y + y;
    let baseDeg = angle;
    if (aim) baseDeg = Math.atan2(this.player.y - originY, this.player.x - originX) / DEG;
    const full = arc >= 360 - 0.001;
    let startDeg = baseDeg;
    let stepDeg = 0;
    if (count > 1) {
      if (full) stepDeg = 360 / count;
      else { startDeg = baseDeg - arc * 0.5; stepDeg = arc / (count - 1); }
    }

    for (let k = 0; k < count; k++) {
      this.lasers.push({
        kind: 'laser',
        x: originX, y: originY,
        angle: startDeg + stepDeg * k,
        t: 0,
        telegraph: telegraph,
        life: life,
        fade: LASER.fade,
        length: length,
        width: width,
        spin: spin,
        color: color,
        damage: Math.max(0, Math.round(this.t('bullet_damage'))),
        hitDone: false
      });
    }
    this.shots += count;
  };

  /* 闪电：positions 指定每道起点；没写就随机 x 落 count 道。
     每道可单独带 angle（[x,y,angle]），整组用 e.angle（0 右 / 90 下），长度 e.length（0 = 弹幕盒高度）。 */
  Sim.prototype._fireLightning = function (e) {
    const lCount = Math.max(1, Math.round(Number(e.count) || 1));
    const count = keyWritten(e, 'count', lCount) ? clamp(lCount, 1, LIMITS.lightning) : 3;
    const lWidth = Math.max(4, Math.round(Number(e.width) || 28));
    const width = keyWritten(e, 'width', lWidth) ? Math.max(4, lWidth) : this.t('lightning_width');
    const lTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
    const telegraph = keyWritten(e, 'telegraph', lTele) ? Math.max(0, lTele) : this.t('lightning_telegraph');
    const lLife = round(Math.max(0.05, Number(e.beamLife) || 0.18), 2);
    const life = keyWritten(e, 'beamLife', lLife) ? Math.max(0.05, lLife) : this.t('lightning_life');
    const lAngle = Number.isFinite(Number(e.angle)) ? Number(e.angle) : 90;
    const angle = (lAngle !== 90 && keyWritten(e, 'angle', lAngle)) ? round(lAngle, 2) : 90;
    const lLength = Number.isFinite(Number(e.length)) ? Number(e.length) : 0;
    let length = (lLength > 0 && keyWritten(e, 'length', lLength)) ? Math.max(1, Math.round(lLength)) : this.t('lightning_length');
    if (!(length > 0)) length = this.bounds.h;
    const lDamage = Math.max(1, Math.round(Number(e.damage) || 2));
    const damage = keyWritten(e, 'damage', lDamage) ? lDamage : Math.max(0, Math.round(this.t('bullet_damage')));

    const b = this.bounds;
    const starts = [];
    if (Array.isArray(e.positions) && e.positions.length) {
      for (const raw of e.positions) {
        let sx, sy, ang = angle;
        if (Array.isArray(raw) && raw.length >= 2) {
          sx = Number(raw[0]); sy = Number(raw[1]);
          if (raw.length >= 3) ang = Number(raw[2]);
        } else if (raw && typeof raw === 'object' && Number.isFinite(Number(raw.x)) && Number.isFinite(Number(raw.y))) {
          sx = Number(raw.x); sy = Number(raw.y);
        } else if (typeof raw === 'number' && Number.isFinite(raw)) {
          sx = raw; sy = b.y;
        } else {
          continue;
        }
        if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;
        if (!Number.isFinite(ang)) ang = angle;
        starts.push({ x: sx, y: sy, angle: ang });
      }
    }
    if (!starts.length) {
      const minX = b.x + width * 0.5;
      const maxX = Math.max(minX, b.x + b.w - width * 0.5);
      for (let i = 0; i < count; i++) {
        starts.push({ x: this._randIn(minX, maxX), y: b.y, angle: angle });
      }
    }
    for (const s of starts) {
      this.lasers.push({
        kind: 'lightning',
        x: s.x, y: s.y, angle: s.angle, t: 0,
        telegraph: telegraph, life: life, fade: 0,
        length: length, width: width, spin: 0,
        color: e.color || '#bfe9ff',
        damage: damage, struck: false
      });
    }
    this.shots += starts.length;
  };

  /* 重锤：aim=true 砸玩家当前位置，aim=false 砸 boss+偏移；落地瞬间判一次 */
  Sim.prototype._fireHammer = function (e, ox, oy) {
    let shape = ['rect', 'circle', 'ellipse', 'polygon'].indexOf(e.shape) >= 0 ? e.shape : 'rect';
    const hW = Math.max(8, Math.round(Number(e.w) || 96));
    const hH = Math.max(8, Math.round(Number(e.h) || 64));
    /* 圆形只写 r、多边形只写 points，所以这两种形状的 w/h 游戏用的是敌人自己的数值 */
    let w = this.t('hammer_width');
    let h = this.t('hammer_height');
    if (shape !== 'circle' && shape !== 'polygon') {
      if (keyWritten(e, 'w', hW)) w = hW;
      if (keyWritten(e, 'h', hH)) h = hH;
    }
    const rExported = Math.max(1, Math.round(Number(e.r) || Math.min(hW, hH) * 0.5));
    let r = Math.max(1, Math.min(w, h) * 0.5);
    if (shape === 'circle' && keyWritten(e, 'r', rExported)) r = rExported;

    let pts = [];
    if (shape === 'polygon' && Array.isArray(e.points)) {
      pts = e.points
        .filter(function (p) { return Array.isArray(p) && p.length >= 2; })
        .map(function (p) { return [round(Number(p[0]) || 0, 1), round(Number(p[1]) || 0, 1)]; });
      if (pts.length < 3) shape = 'rect';   /* 点不够游戏会退回矩形 */
    }

    const hTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
    const wait = keyWritten(e, 'telegraph', hTele) ? Math.max(0, hTele) : this.t('hammer_telegraph');
    const hDamage = Math.max(1, Math.round(Number(e.damage) || 2));
    const damage = keyWritten(e, 'damage', hDamage) ? hDamage : Math.max(0, Math.round(this.t('bullet_damage')));

    const b = this.bounds;
    const cx = clamp(e.aim ? this.player.x : ox, b.x, b.x + b.w);
    const cy = clamp(e.aim ? this.player.y : oy, b.y, b.y + b.h);

    this.lasers.push({
      kind: 'hammer',
      x: cx, y: cy, angle: 0, t: 0,
      telegraph: wait + HAMMER.slam, life: HAMMER.fade, wait: wait, slam: HAMMER.slam, fade: 0,
      length: 0, width: 0, spin: 0,
      color: e.color || '#ffb454',
      shape: shape, w: w, h: h, r: r, points: pts,
      damage: damage, struck: false
    });
    this.shots += 1;
  };

  /* 蓄力预览线（"线 = 实际弹道"）：渲染层直接画 */
  Sim.prototype.chargePreview = function () {
    const out = [];
    const LINE = 1200;
    for (let i = 0; i < this.emitters.length; i++) {
      const st = this.emitters[i];
      const e = st.def;
      if (!e.enabled || !(e.charge > 0) || st.shots >= this._maxShots(e)) continue;
      if (this.ptime + 1e-9 < st.next - e.charge) continue;
      if (e.extra && e.extra.preview === false) continue;
      const k = e.charge > 0 ? clamp((this.ptime - (st.next - e.charge)) / e.charge, 0, 1) : 1;
      const lines = [];
      const bx = this.boss.x;
      const by = this.boss.y;
      const kind = kindFromExtra(e.extra);
      if (e.type === 'snipe' || (e.type === 'fan' && e.aim && Math.max(1, Math.round(Number(e.count) || 1)) <= 1 && !(e.extra && e.extra._burst))) {
        const dir = (st.lock && st.lock.dir) ? st.lock.dir : this._aimDir(bx, by, e.type === 'snipe' ? (Number(e.extra && e.extra.lead) || 0) : AIM_LEAD);
        lines.push({ x: bx, y: by, dx: dir.x, dy: dir.y, len: LINE });
      } else if (e.type === 'fan' && e.aim) {
        const n = Math.max(1, Math.round(Number(e.count) || 1));
        const base = (st.lock && st.lock.angle != null) ? st.lock.angle * DEG : Math.atan2(this.player.y - by, this.player.x - bx);
        const half = round(Math.max(0, Number(e.arc) || 0), 1) * DEG * 0.5;
        for (let j = 0; j < n; j++) {
          const a = base + (n > 1 ? -half + 2 * half * j / (n - 1) : 0);
          lines.push({ x: bx, y: by, dx: Math.cos(a), dy: Math.sin(a), len: LINE });
        }
      } else if (e.type === 'fan') {
        const n = Math.max(1, Math.round(Number(e.count) || 1));
        const arc = Math.max(0, Number(e.arc) || 0);
        const full = arc >= 360 - 1e-6;
        const baseDeg = (Number(e.angle) || 0) + (Number(e.angleStep) || 0) * st.shots;
        const startA = full ? 0 : (n > 1 ? -arc / 2 : 0);
        const stepA = full ? 360 / n : (n > 1 ? arc / (n - 1) : 0);
        for (let j = 0; j < n; j++) {
          const d = exportedDir(baseDeg + startA + stepA * j);
          lines.push({ x: bx, y: by, dx: d.x, dy: d.y, len: LINE });
        }
      } else if (e.type === 'ring') {
        const n = clamp(Math.round(Number(e.count) || 1), 1, LIMITS.ring);
        const phase = round(normDeg((Number(e.angle) || 0) + (Number(e.angleStep) || 0) * st.shots), 1) * DEG;
        for (let j = 0; j < n; j++) {
          const a = TAU * j / n + phase;
          lines.push({ x: bx, y: by, dx: Math.cos(a), dy: Math.sin(a), len: LINE });
        }
      } else if (e.type === 'wall') {
        const geo = wallGeometry(e);
        const dir = (st.lock && st.lock.dir) ? st.lock.dir
          : (geo.aim ? this._dirToPlayer(bx, by) : exportedDir(geo.angle));
        const sideX = dir.y, sideY = -dir.x;
        for (let j = 0; j < geo.count; j++) {
          if (geo.gapIndex >= 0 && j >= geo.gapIndex && j < geo.gapIndex + Math.max(geo.gapWidth, 1)) continue;
          const off = (j - (geo.count - 1) * 0.5) * geo.spacing;
          lines.push({ x: bx + sideX * off, y: by + sideY * off, dx: dir.x, dy: dir.y, len: LINE });
        }
      } else if (e.type === 'rain') {
        const dir = dirFromExtra(e.extra, { x: 0, y: 1 });
        const b = this.bounds;
        const y = dir.y > 0 ? b.y - 8 : b.y + b.h + 8;
        const xs = (st.lock && st.lock.rainXs) ? st.lock.rainXs : [];
        for (let j = 0; j < xs.length; j++) {
          lines.push({ x: xs[j], y: y, dx: dir.x, dy: dir.y, len: LINE });
        }
      }
      if (lines.length) out.push({ color: e.color || '#ffffff', kind: kind, k: k, lines: lines });
    }
    return out;
  };

  /* ---------------- 推进 ---------------- */

  Sim.prototype._stepBullets = function (dt) {
    const b = this.bullets;
    const p = this.player;
    const bd = this.bounds;
    /* 飞出弹幕盒（带宽容度）就回收；has_point 是左闭右开 */
    const x0 = bd.x - CULL_MARGIN, y0 = bd.y - CULL_MARGIN;
    const x1 = bd.x + bd.w + CULL_MARGIN, y1 = bd.y + bd.h + CULL_MARGIN;
    let w = 0;
    for (let i = 0; i < b.length; i++) {
      const o = b[i];
      o.age += dt;
      if (o.age >= o.life) continue;

      if (o.path) {
        o.u += o.pathSpeed * dt;
        const s = samplePath(o.path, o.u);
        o.x = o.ox + s.x;
        o.y = o.oy + s.y;
        o.vx = s.dx * o.pathSpeed;
        o.vy = s.dy * o.pathSpeed;
        if (o.x < x0 || o.x >= x1 || o.y < y0 || o.y >= y1) continue;
        b[w++] = o;
        continue;
      }

      if (o.homing > 0) {
        const want = Math.atan2(p.y - o.y, p.x - o.x);
        const cur = Math.atan2(o.vy, o.vx);
        let diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
        const maxTurn = o.homing * DEG * dt;
        if (Math.abs(diff) <= maxTurn) diff = 0;
        else diff = (diff > 0 ? 1 : -1) * maxTurn;
        const ang = cur + diff;
        o.spd = clamp(o.spd + o.accel * dt, 0, o.maxSpeed);
        o.vx = Math.cos(ang) * o.spd;
        o.vy = Math.sin(ang) * o.spd;
      } else if (o.accel) {
        const ang = Math.atan2(o.vy, o.vx);
        o.spd = clamp(o.spd + o.accel * dt, 0, o.maxSpeed);
        o.vx = Math.cos(ang) * o.spd;
        o.vy = Math.sin(ang) * o.spd;
      }

      o.x += o.vx * dt;
      o.y += o.vy * dt;

      if (o.x < x0 || o.x >= x1 || o.y < y0 || o.y >= y1) continue;
      b[w++] = o;
    }
    b.length = w;
  };

  Sim.prototype._stepLasers = function (dt) {
    const arr = this.lasers;
    let w = 0;
    for (let i = 0; i < arr.length; i++) {
      const l = arr[i];
      l.t += dt;
      if (l.kind === 'laser') {
        /* 只在出束期间旋转；淡出完才回收 */
        if (l.t >= l.telegraph && l.t < l.telegraph + l.life) l.angle += l.spin * dt;
        if (l.t >= l.telegraph + l.life + (l.fade || 0)) continue;
      } else if (l.t >= l.telegraph + l.life) {
        continue;
      }
      arr[w++] = l;
    }
    arr.length = w;
  };

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
    t = clamp(t, 0, 1);
    const qx = x1 + dx * t;
    const qy = y1 + dy * t;
    return Math.hypot(px - qx, py - qy);
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function hammerHit(l, px, py) {
    const dx = px - l.x;
    const dy = py - l.y;
    if (l.shape === 'circle') return dx * dx + dy * dy <= l.r * l.r;
    if (l.shape === 'ellipse') {
      if (!(l.w > 0) || !(l.h > 0)) return false;
      const nx = dx / (l.w * 0.5);
      const ny = dy / (l.h * 0.5);
      return nx * nx + ny * ny <= 1;
    }
    if (l.shape === 'polygon') {
      if (!Array.isArray(l.points) || l.points.length < 3) return false;
      return pointInPoly(dx, dy, l.points);
    }
    return Math.abs(dx) <= l.w * 0.5 && Math.abs(dy) <= l.h * 0.5;
  }

  /* 子弹：碰到玩家就消失（游戏里命中即 queue_free）。
   * 高度不一样 = 从头顶过去，不算命中、子弹继续飞；
   * 可闪现弹 + 正在冲刺 = 闪现，不扣血。无敌帧里子弹照样被吃掉，只是不扣血。 */
  Sim.prototype._collide = function () {
    const p = this.player;
    const rr = BULLET_HIT_R + PLAYER.r;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const o = this.bullets[i];
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (o.elev !== this.playerElevation) continue;
      this.bullets.splice(i, 1);
      if (o.flashable && this._dashTimer > 0) { this.flashes += 1; continue; }
      this._takeHit(o.damage, o.vx, o.vy);
    }
  };

  /* 激光 / 闪电 / 重锤各自只结算一次：
   * 激光在出束期间每帧判，判到就记账（无敌也记），之后不再伤人；
   * 闪电在预警结束那一帧判一次；重锤在落地瞬间判一次。 */
  Sim.prototype._judgeLasers = function () {
    const p = this.player;
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      if (l.kind === 'laser') {
        if (l.hitDone) continue;
        if (l.t < l.telegraph || l.t >= l.telegraph + l.life) continue;
        const d = degToDir(l.angle);
        const dist = distToSegment(p.x, p.y, l.x, l.y, l.x + d.x * l.length, l.y + d.y * l.length);
        if (dist > l.width * LASER.hitRatio + PLAYER.r) continue;
        l.hitDone = true;
        this._takeHit(l.damage, d.x, d.y);
      } else if (l.kind === 'lightning') {
        if (l.struck || l.t < l.telegraph) continue;
        l.struck = true;
        const d = degToDir(l.angle);
        const dist = distToSegment(p.x, p.y, l.x, l.y, l.x + d.x * l.length, l.y + d.y * l.length);
        if (dist > l.width * 0.5 + LIGHTNING_HIT_EXTRA) continue;
        this._takeHit(l.damage, d.x, d.y);
      } else if (l.kind === 'hammer') {
        if (l.struck || l.t < l.telegraph) continue;
        l.struck = true;
        if (!hammerHit(l, p.x, p.y)) continue;
        let dx = p.x - l.x;
        let dy = p.y - l.y;
        if (Math.hypot(dx, dy) < 0.01) { dx = 0; dy = 1; }
        this._takeHit(l.damage, dx, dy);
      }
    }
  };

  /* 给界面用的只读摘要 */
  Sim.prototype.summary = function () {
    const dur = this.duration();
    return {
      time: this.time,
      ptime: this.ptime,
      duration: dur,
      bullets: this.bullets.length,
      lasers: this.lasers.length,
      peak: this.peak,
      shots: this.shots,
      hp: this.hp,
      maxHp: this.maxHp,
      hits: this.hits,
      flashes: this.flashes,
      deaths: this.deaths,
      dashCount: this.dashCount,
      finished: this.finished,
      rate: this.time > 0.25 ? this.shots / this.time : 0
    };
  };

  return {
    ARENA: ARENA,
    BOSS: BOSS,
    PLAYER: PLAYER,
    DEG: DEG,
    GAME_DEFAULTS: GAME_DEFAULTS,
    LIMITS: LIMITS,
    TYPE_DEFAULTS: TYPE_DEFAULTS,
    TYPE_LABEL: TYPE_LABEL,
    NUM_FIELDS: NUM_FIELDS,
    DEFAULT_PATH: DEFAULT_PATH,
    uid: uid,
    clamp: clamp,
    round: round,
    sameVal: sameVal,
    keyWritten: keyWritten,
    mulberry32: mulberry32,
    newEmitter: newEmitter,
    normalizePattern: normalizePattern,
    normalizePath: normalizePath,
    buildPath: buildPath,
    samplePath: samplePath,
    patternDuration: patternDuration,
    wallGeometry: wallGeometry,
    Sim: Sim,
    distToSegment: distToSegment
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Danmaku;
