/* =========================================================
 * 弹幕工坊 · 编辑器
 * ========================================================= */
(function () {
  'use strict';
  const D = Danmaku;
  const SG = DanmakuScriptGen;
  const STORAGE_KEY = 'danmaku-studio.v3';   // v3: 场地从 900×640 改为 640×360，旧缓存坐标不再兼容
  const KIND = {
    mob: { label: '小怪', color: '#38bdf8' },
    elite: { label: '精英', color: '#fb923c' },
    boss: { label: 'BOSS', color: '#f43f5e' }
  };
  const SWATCHES = ['#7dd3fc', '#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#fb7185', '#ffffff'];

  const FIELDS = {
    start: { label: '起始', min: 0, max: 20, step: 0.05, unit: 's' },
    duration: { label: '持续', min: 0, max: 30, step: 0.1, unit: 's' },
    interval: { label: '间隔', min: 0.04, max: 5, step: 0.01, unit: 's' },
    charge: { label: '蓄力', min: 0, max: 5, step: 0.05, unit: 's' },
    count: { label: '数量', min: 1, max: 64, step: 1, unit: '' },
    angle: { label: '角度', min: 0, max: 360, step: 1, unit: '°' },
    arc: { label: '张角', min: 0, max: 360, step: 1, unit: '°' },
    angleStep: { label: '每发旋转', min: -30, max: 30, step: 0.5, unit: '°' },
    speed: { label: '速度', min: 0, max: 600, step: 5, unit: 'px/s' },
    accel: { label: '加速度', min: -300, max: 300, step: 5, unit: 'px/s²' },
    maxSpeed: { label: '限速', min: 50, max: 900, step: 10, unit: 'px/s' },
    jitter: { label: '散布', min: 0, max: 30, step: 0.5, unit: '°' },
    homing: { label: '追踪', min: 0, max: 360, step: 5, unit: '°/s' },
    size: { label: '大小', min: 2, max: 18, step: 0.5, unit: 'px' },
    life: { label: '存活', min: 0.5, max: 15, step: 0.5, unit: 's' },
    spacing: { label: '间距', min: 0, max: 200, step: 2, unit: 'px' },
    offsetX: { label: '偏移 X', min: -360, max: 360, step: 5, unit: 'px' },
    offsetY: { label: '偏移 Y', min: -120, max: 400, step: 5, unit: 'px' },
    wallSpacing: { label: '子弹间距', min: 4, max: 200, step: 1, unit: 'px' },
    gapIndex: { label: '缺口起始', min: -1, max: 47, step: 1, unit: '颗' },
    gapWidth: { label: '缺口宽度', min: 1, max: 48, step: 1, unit: '颗' },
    telegraph: { label: '预警', min: 0, max: 3, step: 0.05, unit: 's' },
    beamLife: { label: '光束', min: 0.1, max: 3, step: 0.05, unit: 's' },
    spin: { label: '旋转', min: -180, max: 180, step: 1, unit: '°/s' },
    length: { label: '长度', min: 100, max: 1400, step: 20, unit: 'px' },
    width: { label: '宽度', min: 4, max: 60, step: 1, unit: 'px' },
    damage: { label: '伤害', min: 0, max: 10, step: 1, unit: '' },
    w: { label: '范围宽', min: 8, max: 300, step: 1, unit: 'px' },
    h: { label: '范围高', min: 8, max: 300, step: 1, unit: 'px' },
    r: { label: '范围半径', min: 4, max: 150, step: 1, unit: 'px' }
  };

  /* 游戏里的数量上限（enemy.gd 的 clampi）：界面按类型夹，免得填了 64 实际只打 48 */
  const COUNT_MAX = { ring: 48, wall: 48, rain: 48, path: 48, lightning: 16, laser: 64 };
  /* 敌人位置的取值范围：sim.setBoss / normalizePattern 都夹在场地内收 20，界面要跟着同一份 */
  const BOSS_MIN = 20;
  const BOSS_MAX_X = D.ARENA.w - 20;
  const BOSS_MAX_Y = D.ARENA.h - 20;
  /* 换发射器类型时能原样带过去的字段：类型不支持的带过去只会让导出多一条警告 */
  const TYPE_NO_COUNT = { snipe: true, hammer: true };
  const TYPE_NO_SPEED = { lightning: true, hammer: true, laser: true };
  const TYPE_NO_CHARGE = { laser: true, path: true, lightning: true, hammer: true };
  const TYPE_NO_BULLET = { lightning: true, laser: true, hammer: true };   /* 这三种不画子弹，size / life 用不上 */
  const TYPE_USES_OFFSET = { laser: true, hammer: true, path: true };

  const state = {
    data: null,
    encId: null,
    patId: null,
    emId: null,
    playing: false,
    speed: 1,
    loop: true,
    god: false,
    hitbox: true,
    sequence: false,
    dashRequest: false,
    acc: 0,
    advTimer: 0,
    fps: 0,
    tool: 'move',
    drag: null,
    drawStroke: null,
    redrawId: null,
    pathActive: -1,
    checkedPats: [],
    checkedEms: [],
    roundIndex: 0,           /* 当前在编排哪个回合（连播 / 新建弹幕段时用） */
    seqPlayed: {},           /* 连播时已经放过的一次性段（段 id → true） */
    seqSpentRounds: {},      /* 连播时已经选中过的一次性回合组（回合下标 → true） */
    seqStopped: false,       /* 连播时所有回合都放完了 */
    dragRef: null            /* 正在拖的"回合里的位置" {round, step, index, pid} */
  };

  const keys = Object.create(null);
  let sim = null;
  let renderer = null;
  let history = [];
  let redoStack = [];
  let lastSnap = 0;
  let saveTimer = null;
  let toastTimer = null;
  let lastHud = 0;
  let emClipboard = [];   /* 发射器复制 / 粘贴只在本页有效，不进缓存 */
  let drawDirty = true;   /* 暂停时没变化就不重画，省 CPU */

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  /* id 可能来自导入的工程文件（内容不受控），所以不拼进选择器：逐行比对 */
  function findEmRow(id) {
    const rows = $$('#inspector .em-row');
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].dataset.emid === id) return rows[i];
    }
    return null;
  }

  function stagePoint(ev) {
    const c = $('#stageCanvas');
    const r = c.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (D.ARENA.w / r.width),
      y: (ev.clientY - r.top) * (D.ARENA.h / r.height)
    };
  }

  function pathPointAt(em, i) {
    const boss = curPat().boss;
    return {
      x: boss.x + (em.offsetX || 0) + em.path[i][0],
      y: boss.y + (em.offsetY || 0) + em.path[i][1]
    };
  }

  function nearestPathPoint(em, pos) {
    let best = -1;
    let bestD = 13;
    for (let i = 0; i < em.path.length; i++) {
      const p = pathPointAt(em, i);
      const d = Math.hypot(p.x - pos.x, p.y - pos.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function angleEmitterFor(em) {
    if (!em) return null;
    if (em.type === 'ring' || em.type === 'fan' || em.type === 'laser') return em;
    return null;
  }

  /* ---------------- 数据 ---------------- */

  function defaultGodot(kind, index, name) {
    const gk = kind === 'boss' ? 'boss' : (kind === 'elite' ? 'elite' : 'normal');
    const ids = ['slime_a', 'slime_b', 'slime_c'];
    return {
      id: gk === 'boss' ? 'boss' : (gk === 'elite' ? 'elite' : (ids[index] || ('enemy_' + (index + 1)))),
      name: name || (gk === 'boss' ? 'BOSS' : (gk === 'elite' ? '精英' : '普通兵')),
      kind: gk,
      accent: SG.accentForKind(gk),
      hp: gk === 'boss' ? 140 : (gk === 'elite' ? 90 : 48 + index * 8),
      mode: gk === 'normal' ? 'loop' : 'chase',
      afterPlayerTurn: index === 0 ? 'boss_swap' : 'player_reset',
      field: SG.defaultField(gk),
      rounds: [[0]],
      roundOnce: [false],
      roundModes: [''],
      roundOnceDefined: false,
      roundModesDefined: false,
      requires: gk === 'boss' ? ['slime_a', 'slime_b', 'slime_c'] : [],
      stats: {}
    };
  }

  /* 回合表：每个回合按顺序放哪几段（数字 = patterns 的下标）。越界的段号直接丢掉，空回合留着。 */
  function normalizeRounds(raw, count) {
    const max = Math.max(1, count);
    if (!Array.isArray(raw)) return [[0]];
    const out = [];
    for (const r of raw) {
      if (!Array.isArray(r)) continue;
      out.push(r.map(Number).filter(function (n) {
        return Number.isInteger(n) && n >= 0 && n < max;
      }));
    }
    return out.length ? out : [[0]];
  }

  /* 回合级字段跟着 rounds 下标走：roundOnce[i] 只用一次，roundModes[i] 覆盖 chase/loop（空 = 沿用）。 */
  function ensureRoundMeta(enc) {
    const g = enc && enc.godot ? enc.godot : null;
    if (!g) return;
    const n = Array.isArray(g.rounds) ? g.rounds.length : 0;
    if (!Array.isArray(g.roundOnce)) g.roundOnce = [];
    if (!Array.isArray(g.roundModes)) g.roundModes = [];
    while (g.roundOnce.length < n) g.roundOnce.push(false);
    while (g.roundModes.length < n) g.roundModes.push('');
    if (g.roundOnce.length > n) g.roundOnce.length = n;
    if (g.roundModes.length > n) g.roundModes.length = n;
    for (let i = 0; i < n; i++) {
      g.roundOnce[i] = g.roundOnce[i] === true;
      g.roundModes[i] = (g.roundModes[i] === 'chase' || g.roundModes[i] === 'loop') ? g.roundModes[i] : '';
    }
  }

  function parseRequires(text) {
    return String(text || '').split(/[,\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* 旧的墙只存了像素缺口 gap；界面上要显示"从第几颗开始空、空几颗"，所以先换算成具体数字。
   * 换算走 sim 的 wallGeometry，预览和导出用的是同一份结果。 */
  function syncWallGeometry(e) {
    if (!e || e.type !== 'wall') return;
    const geo = D.wallGeometry(e);
    e.wallSpacing = geo.spacing;
    e.gapIndex = geo.gapIndex;
    e.gapWidth = geo.gapWidth;
    /* 旧的像素缺口和"缺口跟玩家"游戏里都没有：换成具体数字后清掉，免得导出一直报警告却没地方改 */
    e.gap = 0;
    e.gapAim = false;
  }

  /* 段名跟着段号走：只有自动命名的段会被重新编号，手动改过的（nameLocked）一个字都不动 */
  function syncPatternNames(enc) {
    if (!enc || !Array.isArray(enc.patterns)) return;
    enc.patterns.forEach(function (p, i) {
      if (!p.nameLocked) p.name = '第 ' + (i + 1) + ' 段';
    });
  }

  function normalizeData(raw) {
    raw = raw || {};
    const out = {
      version: 2,
      name: (typeof raw.name === 'string' && raw.name) ? raw.name : '未命名工程',
      encounters: []
    };
    const src = Array.isArray(raw.encounters) ? raw.encounters : [];
    src.forEach(function (e, i) {
      if (!e || typeof e !== 'object') return;
      const kind = KIND[e.kind] ? e.kind : 'mob';
      const enc = {
        id: typeof e.id === 'string' ? e.id : D.uid('enc'),
        name: String(e.name || ('敌人 ' + (i + 1))),
        kind: kind,
        theme: /^#[0-9a-f]{6}$/i.test(e.theme || '') ? e.theme : KIND[kind].color,
        note: String(e.note || ''),
        patterns: []
      };
      const pats = Array.isArray(e.patterns) ? e.patterns : [];
      enc.patterns = pats.filter(function (p) { return p && typeof p === 'object'; })
        .map(function (p) {
          const np = D.normalizePattern(p);
          /* 老数据没带 nameLocked：段名长得像"第 N 段"就当自动编号，其余当手动改过的 */
          if (typeof p.nameLocked !== 'boolean') {
            np.nameLocked = !/^第\s*\d+\s*段$/.test(String(np.name || '').trim());
          }
          return np;
        });
      if (!enc.patterns.length) {
        enc.patterns.push(D.normalizePattern({ name: '第 1 段', color: enc.theme, emitters: [{ type: 'ring' }] }));
      }
      syncPatternNames(enc);
      enc.patterns.forEach(function (p) { p.emitters.forEach(syncWallGeometry); });

      const def = defaultGodot(kind, i, enc.name);
      const g = e.godot && typeof e.godot === 'object' ? e.godot : {};
      const gk = ['normal', 'elite', 'boss'].indexOf(g.kind) >= 0 ? g.kind : (kind === 'mob' ? 'normal' : kind);
      enc.kind = gk === 'normal' ? 'mob' : gk;
      const gname = (typeof g.name === 'string' && g.name.trim()) ? g.name.trim() : enc.name;
      enc.name = gname;
      const accent = /^#[0-9a-f]{6}$/i.test(g.accent || '') ? g.accent : (/^#[0-9a-f]{6}$/i.test(e.theme || '') ? e.theme : SG.accentForKind(gk));
      enc.theme = accent;
      const stats = {};
      if (g.stats && typeof g.stats === 'object' && !Array.isArray(g.stats)) {
        for (const k of Object.keys(g.stats)) {
          const v = g.stats[k];
          if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') stats[k] = v;
        }
      }
      const rounds = normalizeRounds(g.rounds || g.routes || def.rounds, enc.patterns.length);
      const rawRoundOnce = g.roundOnce !== undefined ? g.roundOnce : (g.round_once !== undefined ? g.round_once : stats.round_once);
      const rawRoundModes = g.roundModes !== undefined ? g.roundModes : (g.round_modes !== undefined ? g.round_modes : stats.round_modes);
      /* 旧工程备份里这两个键可能还在 stats 里；迁移到回合级数组后从数值覆盖里拿掉 */
      delete stats.round_once;
      delete stats.round_modes;
      const roundOnceDefined = typeof g.roundOnceDefined === 'boolean' ? g.roundOnceDefined : (rawRoundOnce !== undefined);
      const roundModesDefined = typeof g.roundModesDefined === 'boolean' ? g.roundModesDefined : (rawRoundModes !== undefined);
      enc.godot = {
        id: (typeof g.id === 'string' && g.id.trim()) ? g.id.trim() : def.id,
        name: gname,
        kind: gk,
        accent: accent,
        hp: Number.isFinite(Number(g.hp)) ? Math.max(1, Math.round(Number(g.hp))) : def.hp,
        mode: g.mode === 'chase' ? 'chase' : (g.mode === 'loop' ? 'loop' : def.mode),
        afterPlayerTurn: (g.afterPlayerTurn === 'player_reset' || g.after_player_turn === 'player_reset') ? 'player_reset' :
          ((g.afterPlayerTurn === 'boss_swap' || g.after_player_turn === 'boss_swap') ? 'boss_swap' : def.afterPlayerTurn),
        field: (typeof g.field === 'string' && g.field.trim()) ? g.field.trim() : SG.defaultField(gk),
        rounds: rounds,
        roundOnce: SG.normalizeRoundOnce(rawRoundOnce, rounds.length),
        roundModes: SG.normalizeRoundModes(rawRoundModes, rounds.length),
        roundOnceDefined: roundOnceDefined,
        roundModesDefined: roundModesDefined,
        requires: Array.isArray(g.requires) ? g.requires.map(String).filter(Boolean) : def.requires,
        stats: stats
      };
      /* 导入时记下的 accent 原始浮点要留着：颜色没改就原样写回，不然来回过一遍会变数 */
      if (g.accentExact && typeof g.accentExact === 'object' && !Array.isArray(g.accentExact)) {
        enc.godot.accentExact = {
          r: Number(g.accentExact.r), g: Number(g.accentExact.g), b: Number(g.accentExact.b),
          a: g.accentExact.a === undefined ? 1 : Number(g.accentExact.a)
        };
        if (typeof g.accentExact.hex === 'string') enc.godot.accentExact.hex = g.accentExact.hex;
      }
      recomputeAutoSpeeds(enc);

      out.encounters.push(enc);
    });
    if (!out.encounters.length) out.encounters = clone(DEFAULT_DATA).encounters;
    return out;
  }

  /* 导入时没写 speed 的动作保留“跟随敌人基础速度”的语义：
   * speedAuto 的发射器在导出时不写 speed；这里按当前 stats 算出预览用的速度。 */
  function recomputeAutoSpeeds(enc) {
    if (!enc || !enc.godot) return;
    const st = enc.godot.stats || {};
    const bs = Number.isFinite(Number(st.bullet_speed)) ? Number(st.bullet_speed) : D.GAME_DEFAULTS.bullet_speed;
    const ratio = Number.isFinite(Number(st.fan_speed_ratio)) ? Number(st.fan_speed_ratio) : D.GAME_DEFAULTS.fan_speed_ratio;
    const ss = Number.isFinite(Number(st.snipe_speed)) ? Number(st.snipe_speed) : D.GAME_DEFAULTS.snipe_speed;
    for (const p of enc.patterns || []) {
      for (const e of p.emitters || []) {
        if (!e.speedAuto) continue;
        let v = bs;
        if (e.type === 'snipe') v = ss;
        else if (e.type === 'fan' && e.aim) {
          const n = Math.max(1, Math.round(Number(e.count) || 1));
          const burst = !!(e.extra && e.extra._burst);
          v = (n > 1 || burst) ? bs * ratio : bs;
        }
        e.speed = Math.round(v * 100) / 100;
      }
    }
  }

  function curEnc() { return state.data.encounters.find(function (e) { return e.id === state.encId; }) || state.data.encounters[0]; }
  function curPat() {
    const enc = curEnc();
    return enc.patterns.find(function (p) { return p.id === state.patId; }) || enc.patterns[0];
  }
  function curEm() {
    const p = curPat();
    if (!p) return null;
    return p.emitters.find(function (e) { return e.id === state.emId; }) || null;
  }

  function ensureSelection() {
    let enc = state.data.encounters.find(function (e) { return e.id === state.encId; });
    if (!enc) enc = state.data.encounters[0];
    state.encId = enc.id;
    let pat = enc.patterns.find(function (p) { return p.id === state.patId; });
    if (!pat) pat = enc.patterns[0];
    state.patId = pat.id;
    let em = pat.emitters.find(function (e) { return e.id === state.emId; });
    if (!em) em = pat.emitters[0] || null;
    state.emId = em ? em.id : null;
  }

  let bootNotice = null;

  function loadStored() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      bootNotice = '读不到浏览器存储：这次用默认数据，改动也存不下来';
      return null;
    }
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.encounters) || !data.encounters.length) throw new Error('结构不对');
      return data;
    } catch (err) {
      /* 坏掉的缓存不能直接盖掉：原样另存一份，之后还能手动捞回来 */
      try { localStorage.setItem(STORAGE_KEY + '.bad', raw); } catch (e) { /* 存不下就算了 */ }
      bootNotice = '本地缓存读不出来，已另存为 ' + STORAGE_KEY + '.bad，这次先用默认数据';
      return null;
    }
  }

  /* 撤销栈只在内存里：整份替换（恢复样张 / 导入）之前先往 localStorage 另存一份，刷新了也还能捞回来 */
  function backupData(tag) {
    try {
      localStorage.setItem(STORAGE_KEY + '.bak', JSON.stringify({ at: new Date().toISOString(), tag: tag, data: state.data }));
      return true;
    } catch (err) {
      return false;
    }
  }

  function hasBackup() {
    try { return !!localStorage.getItem(STORAGE_KEY + '.bak'); } catch (err) { return false; }
  }

  function refreshBackupButton() {
    const btn = $('#btnRestoreBak');
    if (btn) btn.hidden = !hasBackup();
  }

  function restoreBackup() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY + '.bak'); } catch (err) { raw = null; }
    if (!raw) { toast('没有可恢复的备份'); return; }
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (err) { toast('备份读不出来'); return; }
    const data = parsed && parsed.data;
    if (!data || !Array.isArray(data.encounters) || !data.encounters.length) { toast('备份内容不对'); return; }
    const when = parsed.at ? String(parsed.at).replace('T', ' ').slice(0, 16) : '上次';
    if (!confirm('用 ' + when + ' 的自动备份（' + (parsed.tag || '手动') + '）覆盖当前工坊？此操作可用 Ctrl+Z 撤销。')) return;
    snapshot(true);
    state.data = normalizeData(data);
    ensureSelection();
    loadSim();
    renderAll();
    markDirty();
    toast('已恢复自动备份');
  }

  function saveNow() {
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
      setDirty(false);
    } catch (err) {
      setDirty(true);
      toast('保存失败：浏览器存储写不进去（可能满了），先「导出工程」备份', 4200);
    }
  }

  function setDirty(dirty) {
    const badge = $('#dirtyBadge');
    if (!badge) return;
    badge.textContent = dirty ? '编辑中…' : '已保存';
    badge.classList.toggle('dirty', !!dirty);
  }

  function markDirty() {
    setDirty(true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 450);
  }

  function snapshot(force) {
    const now = Date.now();
    /* 被节流也要清重做栈：已经动手改新的了，旧的"重做"不能再把改动盖掉 */
    if (!force && now - lastSnap < 600 && history.length) { redoStack = []; setDirty(true); return; }
    const s = JSON.stringify(state.data);
    if (history.length && history[history.length - 1] === s) return;
    history.push(s);
    if (history.length > 80) history.shift();
    redoStack = [];
    lastSnap = now;
    setDirty(true);
  }

  /* ---------------- 模拟 ---------------- */

  function setTool(t) {
    state.tool = t;
    if (t !== 'draw') {
      state.drawStroke = null;
      state.redrawId = null;
    }
    $$('.tool-btn').forEach(function (b) { b.classList.toggle('on', b.dataset.tool === t); });
    const canvas = $('#stageCanvas');
    if (canvas) canvas.style.cursor = t === 'draw' ? 'crosshair' : 'default';
    updateToolHint();
  }

  function updateToolHint() {
    const hint = $('#toolHint');
    if (!hint) return;
    const em = curEm();
    const p = curPat();
    const dragBoss = '拖动敌人改位置';
    const spawnHint = (p && p.spawnOn) ? ' · 拖青色出生点改玩家位置' : '';
    if (state.tool === 'draw') {
      hint.textContent = state.redrawId
        ? '在画布上重画这条轨迹 · Esc 取消'
        : '按住左键在画布上画一条线，松手生成轨迹弹 · Esc 取消';
    } else if (em && em.type === 'path') {
      hint.textContent = '拖动白点改轨迹 · Alt+点击删点 · ' + dragBoss + spawnHint;
    } else {
      hint.textContent = dragBoss + ' · 选中发射器可拖角度手柄' + spawnHint;
    }
  }

  function cancelStageInteraction() {
    state.drag = null;
    state.drawStroke = null;
    state.redrawId = null;
    if (state.tool !== 'move') setTool('move');
    else updateToolHint();
  }

  function loadSim() {
    const p = curPat();
    if (!p) return;
    cancelStageInteraction();
    if (!sim) sim = new D.Sim({ seed: 20260401 });
    /* 数值覆盖要喂给模拟：预览里"没写 speed 就用敌人基础速度"这类回退全靠它 */
    sim.setTune(curEnc().godot.stats);
    sim.setGod(state.god);
    sim.load(p, { loop: state.loop && !state.sequence, normalize: false });
    state.playing = true;
    state.acc = 0;
    state.advTimer = 0;
    $('#stagePaused').classList.remove('show');
    updatePlayButton();
  }

  function applyData(str) {
    state.data = normalizeData(JSON.parse(str));
    resetSequence();
    state.roundIndex = 0;
    ensureSelection();
    loadSim();
    renderAll();
    markDirty();
  }

  /* ---------------- 渲染：顶栏 / 左栏 ---------------- */

  function renderTabs() {
    const host = $('#encounterTabs');
    host.innerHTML = state.data.encounters.map(function (e) {
      const on = e.id === state.encId ? ' on' : '';
      return '<button class="enc-chip' + on + '" data-eid="' + esc(e.id) + '" title="' + esc(e.name) + '">' +
        '<span class="dot" style="color:' + e.theme + ';background:' + e.theme + '"></span>' +
        '<span>' + esc(e.name) + '</span><span class="n">' + e.patterns.length + '</span></button>';
      }).join('') + '<button class="enc-chip add" data-add-enc title="新增敌人">＋</button>';
  }

  function durText(p) {
    const d = D.patternDuration(p);
    return Number.isFinite(d) ? d.toFixed(1) + 's' : '∞';
  }

  /* 回合表：rounds[回合][第几段] 存的是 patterns 的下标，同一段弹幕可以出现在好几个回合里 */
  function patIndex(enc, pid) {
    return enc.patterns.findIndex(function (p) { return p.id === pid; });
  }

  function refCount(enc, idx) {
    let n = 0;
    for (const round of enc.godot.rounds) {
      for (const v of round) if (v === idx) n += 1;
    }
    return n;
  }

  /* 当前选中的弹幕段排在哪个回合的第几位；没编进任何回合就返回 round = -1 */
  function curRef() {
    const enc = curEnc();
    const index = patIndex(enc, state.patId);
    if (index < 0) return { round: -1, step: -1, index: -1 };
    const rounds = enc.godot.rounds;
    if (state.roundIndex >= 0 && state.roundIndex < rounds.length) {
      const step = rounds[state.roundIndex].indexOf(index);
      if (step >= 0) return { round: state.roundIndex, step: step, index: index };
    }
    for (let ri = 0; ri < rounds.length; ri++) {
      const step = rounds[ri].indexOf(index);
      if (step >= 0) return { round: ri, step: step, index: index };
    }
    return { round: -1, step: -1, index: index };
  }

  /* 回合标题：回合1（弹幕段1，弹幕段2）。每个"弹幕段N"单独包一层，窄栏里换行时不会把段号和括号拆开 */
  function roundTitleHtml(rounds, ri) {
    const list = rounds[ri] || [];
    const head = '<span class="round-seg">回合' + (ri + 1) + '（</span>';
    if (!list.length) return head.slice(0, -7) + '空）</span>';
    const segs = list.map(function (n, i) {
      return '<span class="round-seg">弹幕段' + (n + 1) + (i === list.length - 1 ? '）' : '') + '</span>';
    });
    return head + segs.join('，');
  }

  function patRowHtml(p, idx, ri, step, ref) {
    const loose = ri < 0;
    const on = (loose ? (ref.round < 0 && ref.index === idx) : (ref.round === ri && ref.step === step)) ? ' on' : '';
    const checked = state.checkedPats.indexOf(p.id) >= 0;
    return '<div class="pat-row' + on + (checked ? ' checked' : '') + '" data-pid="' + esc(p.id) +
      '" data-index="' + idx + '" data-round="' + ri + '" data-step="' + step + '" role="button" tabindex="0">' +
      '<input type="checkbox" class="pat-check" data-check-pid="' + esc(p.id) + '" title="勾选这段弹幕"' + (checked ? ' checked' : '') + '>' +
      '<span class="pat-drag" draggable="true" title="拖到别的回合 / 调整先后">⋮⋮</span>' +
      '<span class="pat-idx">' + pad2(idx + 1) + '</span>' +
      '<span class="pat-main"><b title="双击改名（手动改过的段名不会再被自动编号）">' + esc(p.name) + '</b>' +
      '<small>' + p.emitters.length + ' 发射器 · ' + durText(p) +
      (p.once ? ' · 一次性' : '') +
      (p.spawnOn ? ' · 出生点 ' + Math.round(p.playerSpawn.x) + ',' + Math.round(p.playerSpawn.y) : '') +
      '</small></span>' +
      '<span class="pat-actions">' +
      (loose ? '' :
        '<button class="mini" data-act="up" title="在这个回合里上移">↑</button>' +
        '<button class="mini" data-act="down" title="在这个回合里下移">↓</button>') +
      '<button class="mini" data-act="dup" title="复制">⧉</button>' +
      '<button class="mini danger" data-act="del" title="' +
      (loose ? '删除这段弹幕' : '从这个回合里移除（只剩这一处时整段删除）') + '">✕</button>' +
      '</span></div>';
  }

  function renderPatternList() {
    const enc = curEnc();
    const host = $('#patternList');
    if (!enc.patterns.length) {
      host.innerHTML = '<div class="pat-empty">还没有弹幕<br>点右上角「＋ 新建」</div>';
      updateBulkControls();
      return;
    }
    const rounds = enc.godot.rounds;
    if (state.roundIndex < 0 || state.roundIndex >= rounds.length) {
      state.roundIndex = Math.max(0, rounds.length - 1);
    }
    ensureRoundMeta(enc);
    const rg = enc.godot;
    const ref = curRef();
    const used = {};
    let html = '';
    rounds.forEach(function (round, ri) {
      html += '<div class="round-group' + (ri === state.roundIndex ? ' current' : '') + '" data-round="' + ri + '">' +
        '<div class="round-head"><span class="round-title">' + roundTitleHtml(rounds, ri) + '</span>' +
        '<span class="round-actions">' +
        '<button class="mini" data-round-act="up" title="回合上移"' + (ri === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button class="mini" data-round-act="down" title="回合下移"' + (ri === rounds.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button class="mini danger" data-round-act="del" title="删除整个回合"' + (rounds.length <= 1 ? ' disabled' : '') + '>✕</button>' +
        '</span></div>' +
        '<div class="round-opts">' +
        '<label class="round-once" title="整个回合组本场只被选中一次，之后轮换会跳过它（与段里的「一次性」不同）"><input type="checkbox" data-round-once="' + ri + '"' + (rg.roundOnce[ri] ? ' checked' : '') + '>只用一次</label>' +
        '<select class="round-mode" data-round-mode="' + ri + '" title="这个回合组用追猎还是循环；默认沿用敌人整体模式">' +
        '<option value=""' + (rg.roundModes[ri] === '' ? ' selected' : '') + '>模式：沿用</option>' +
        '<option value="chase"' + (rg.roundModes[ri] === 'chase' ? ' selected' : '') + '>chase 追猎</option>' +
        '<option value="loop"' + (rg.roundModes[ri] === 'loop' ? ' selected' : '') + '>loop 循环</option>' +
        '</select></div>';
      if (!round.length) {
        html += '<div class="round-empty">空回合 —— 把弹幕段拖进来</div>';
      } else {
        round.forEach(function (idx, step) {
          const p = enc.patterns[idx];
          if (!p) return;
          used[idx] = true;
          html += patRowHtml(p, idx, ri, step, ref);
        });
      }
      html += '</div>';
    });
    const loose = [];
    enc.patterns.forEach(function (p, i) { if (!used[i]) loose.push(patRowHtml(p, i, -1, -1, ref)); });
    if (loose.length) {
      html += '<div class="round-group loose" data-round="-1">' +
        '<div class="round-head"><span class="round-title">未编排（不会被放到）</span></div>' +
        loose.join('') + '</div>';
    }
    html += '<button class="btn tiny ghost" id="btnAddRound" title="加一个空回合，再把弹幕段拖进去">＋ 新回合</button>';
    host.innerHTML = html;
    updateBulkControls();
  }

  /* 批量选择只存在界面状态里，不属于工程数据 */
  function updateBulkControls() {
    const enc = curEnc();
    const ids = enc.patterns.map(function (p) { return p.id; });
    state.checkedPats = (state.checkedPats || []).filter(function (id) { return ids.indexOf(id) >= 0; });
    const btn = $('#btnBulkDelete');
    const allBtn = $('#btnPatSelectAll');
    if (!btn || !allBtn) return;
    const n = state.checkedPats.length;
    const all = n > 0 && n === enc.patterns.length;
    btn.disabled = n === 0 || all;
    btn.textContent = n ? '删除勾选 (' + n + ')' : '删除勾选';
    btn.title = all ? '至少要保留一段弹幕' : '删除勾选的弹幕段（至少保留一段）';
    allBtn.textContent = all ? '取消全选' : '全选';
  }

  function toggleAllPatterns() {
    const enc = curEnc();
    const all = enc.patterns.length > 0 && enc.patterns.every(function (p) {
      return state.checkedPats.indexOf(p.id) >= 0;
    });
    state.checkedPats = all ? [] : enc.patterns.map(function (p) { return p.id; });
    renderPatternList();
  }

  function bulkDeletePatterns() {
    const enc = curEnc();
    const ids = state.checkedPats.slice();
    if (!ids.length) return;
    if (ids.length >= enc.patterns.length) { toast('至少保留一条弹幕段'); return; }
    snapshot();
    const firstIdx = Math.max(0, enc.patterns.findIndex(function (p) { return ids.indexOf(p.id) >= 0; }));
    const currentGone = ids.indexOf(state.patId) >= 0;
    const oldPatterns = enc.patterns.slice();
    const remain = enc.patterns.filter(function (p) { return ids.indexOf(p.id) < 0; });
    enc.patterns = remain;
    syncPatternNames(enc);
    const changedRounds = remapRoundsForPatternOrder(enc, oldPatterns, remain);
    state.checkedPats = [];
    if (currentGone || !enc.patterns.some(function (p) { return p.id === state.patId; })) {
      const next = enc.patterns[Math.max(0, Math.min(firstIdx, enc.patterns.length - 1))];
      state.patId = next.id;
      state.emId = next.emitters[0] ? next.emitters[0].id : null;
    }
    loadSim();
    renderAll();
    markDirty();
    toast('已删除 ' + ids.length + ' 段弹幕，Ctrl+Z 可撤销' + (changedRounds ? '（回合表已同步）' : ''));
  }

  function renderEncounterCard() {
    const enc = curEnc();
    const host = $('#encounterCard');
    host.innerHTML =
      '<div class="label">敌人设置</div>' +
      '<input type="text" id="encName" maxlength="40" value="' + esc(enc.name) + '">' +
      '<div class="kind-row">' + ['mob', 'elite', 'boss'].map(function (k) {
        const on = enc.kind === k;
        return '<button class="kind-btn' + (on ? ' on' : '') + '" data-kind="' + k + '"' +
          (on ? ' style="color:' + KIND[k].color + '"' : '') + '>' + KIND[k].label + '</button>';
      }).join('') + '</div>' +
      '<textarea id="encNote" rows="2" placeholder="这关的教学目标 / 备注">' + esc(enc.note) + '</textarea>' +
      '<div class="enc-actions">' +
      '<button class="btn ghost" id="btnEncUp" title="在顶栏里往前挪一位">上移</button>' +
      '<button class="btn ghost" id="btnEncDown" title="在顶栏里往后挪一位">下移</button>' +
      '<button class="btn ghost danger" id="btnEncDel">删除敌人</button>' +
      '</div>';
  }

  /* ---------------- 渲染：检视器 ---------------- */

  /* 同一个字段在不同类型上取值范围不一样（数量上限、闪电的 length 可以填 0） */
  function fieldRange(e, key) {
    const f = FIELDS[key];
    if (!f) return null;
    let min = f.min;
    let max = f.max;
    if (key === 'count' && e && COUNT_MAX[e.type]) max = Math.min(max, COUNT_MAX[e.type]);
    if (key === 'length' && e && e.type === 'lightning') min = 0;   /* 游戏里 length <= 0 = 场地高度 */
    return { label: f.label, unit: f.unit, min: min, max: max, step: f.step };
  }

  function fieldHTML(key, e) {
    const f = fieldRange(e, key);
    if (!f) return '';
    const v = e[key];
    let label = (key === 'jitter' && e.type === 'path') ? '散布' : f.label;
    let unit = (key === 'jitter' && e.type === 'path') ? 'px' : (f.unit || '');
    if (e.type === 'lightning' && key === 'telegraph') label = '预警';
    if (e.type === 'lightning' && key === 'beamLife') label = '电光';
    if (e.type === 'lightning' && key === 'width') label = '雷柱宽度';
    return '<div class="field">' +
      '<span class="f-label">' + label + '</span>' +
      '<input type="range" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + v + '" data-k="' + key + '">' +
      '<input class="num" type="number" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + v + '" data-k="' + key + '">' +
      '<span class="f-unit">' + unit + '</span>' +
      '</div>';
  }

  function groupHTML(title, list, e) {
    const rows = list.map(function (k) { return fieldHTML(k, e); }).join('');
    return rows ? '<div class="group-label">' + title + '</div>' + rows : '';
  }

  function emitterFormHTML(e) {
    if (!e) {
      return '<section class="insp-section"><div class="sec-head">发射器参数</div>' +
        '<div class="sec-body"><div class="empty-tip">还没有发射器。先在上面加一个。</div></div></section>';
    }
    const isLaser = e.type === 'laser';
    const isWall = e.type === 'wall';
    const isPath = e.type === 'path';
    const isSnipe = e.type === 'snipe';
    const isRain = e.type === 'rain';
    const isLightning = e.type === 'lightning';
    const isHammer = e.type === 'hammer';

    let geom, motion, look;
    if (isPath) {
      geom = ['count', 'spacing', 'jitter', 'offsetX', 'offsetY'];
      motion = ['speed'];
      look = ['size', 'life'];
    } else if (isSnipe) {
      geom = [];
      motion = ['speed'];
      look = ['size', 'life'];
    } else if (isRain) {
      geom = ['count'];
      motion = ['speed'];
      look = ['size', 'life'];
    } else if (isLightning) {
      geom = ['count', 'width', 'angle', 'length'];
      motion = [];
      look = ['telegraph', 'beamLife', 'damage'];
    } else if (isHammer) {
      geom = ['w', 'h', 'r', 'offsetX', 'offsetY'];
      motion = [];
      look = ['telegraph', 'damage'];
    } else if (isLaser) {
      geom = ['count', 'angle', 'arc', 'angleStep', 'offsetX', 'offsetY', 'length', 'width'];
      motion = ['spin'];
      look = ['telegraph', 'beamLife'];
    } else if (isWall) {
      /* 缺口是"从第几颗开始空、空几颗"，不是像素；不朝玩家时才需要角度（导出的 dir） */
      geom = ['count', 'wallSpacing', 'gapIndex', 'gapWidth'].concat(e.aim ? [] : ['angle']);
      motion = ['speed', 'accel'];
      look = ['size', 'life'];
    } else {
      geom = ['count', 'angle', 'arc', 'angleStep'];
      motion = ['speed', 'accel', 'maxSpeed', 'homing'];
      look = ['size', 'life', 'jitter'];
    }

    return '<section class="insp-section">' +
      '<div class="sec-head">发射器参数<span style="color:' + e.color + '">●</span></div>' +
      '<div class="sec-body">' +
      '<div class="f-row"><span class="f-label">名称</span><input class="text grow" type="text" data-k="name" maxlength="24" value="' + esc(e.name) + '"></div>' +
      '<div class="f-row"><span class="f-label">类型</span><select class="grow" data-k="type">' +
      ['ring', 'fan', 'wall', 'snipe', 'rain', 'lightning', 'laser', 'hammer', 'path'].map(function (t) {
        return '<option value="' + t + '"' + (e.type === t ? ' selected' : '') + '>' + D.TYPE_LABEL[t] + '</option>';
      }).join('') + '</select>' +
      '<label class="switch"><input type="checkbox" data-k="enabled"' + (e.enabled ? ' checked' : '') + '><span>启用</span></label></div>' +
      ((e.type === 'fan' || e.type === 'laser' || isHammer || isWall)
        ? '<label class="switch" style="margin:2px 0 8px"><input type="checkbox" data-k="aim"' + (e.aim ? ' checked' : '') + '><span>' +
          (isWall ? '整面墙朝玩家（导出不写 dir）' : '瞄准玩家当前位置') + '</span></label>'
        : '') +
      ((e.type === 'laser' || e.type === 'path' || e.type === 'lightning' || isHammer)
        ? ''
        : '<label class="switch" style="margin:2px 0 8px"><input type="checkbox" data-k="speedAuto"' + (e.speedAuto ? ' checked' : '') + '><span>速度用敌人基础值（导出不写 speed）</span></label>') +
      groupHTML('时间', (isLaser || isPath || isLightning || isHammer) ? ['start', 'duration', 'interval'] : ['start', 'charge', 'duration', 'interval'], e) +
      groupHTML('布置', geom, e) +
      (isWall
        ? '<div class="tiny-note">缺口起始 = 从第几颗开始空（-1 = 不开口），缺口宽度 = 空几颗；整面墙不勾「朝玩家」时按角度导出 <code>dir</code>。</div>'
        : '') +
      (isHammer
        ? '<div class="f-row"><span class="f-label">形状</span><select class="grow" data-k="shape">' +
          ['rect', 'circle', 'ellipse', 'polygon'].map(function (t) {
            const names = { rect: 'rect · 矩形', circle: 'circle · 圆', ellipse: 'ellipse · 椭圆', polygon: 'polygon · 多边形' };
            return '<option value="' + t + '"' + ((e.shape || 'rect') === t ? ' selected' : '') + '>' + names[t] + '</option>';
          }).join('') + '</select></div>' +
          '<div class="group-label">多边形 points（JSON，相对中心）</div>' +
          '<textarea class="em-extra" id="emHammerPoints" rows="3" spellcheck="false" placeholder=\'[[0,-48],[48,0],[0,48],[-48,0]]\'>' +
          esc(JSON.stringify(e.points && e.points.length ? e.points : [])) + '</textarea>' +
          '<div class="tiny-note">rect 用 w/h；circle 用 r；ellipse 用 w/h；polygon 用 points（至少 3 个 [x,y]）。不勾瞄准时落点 = 敌人位置 + offsetX/Y。新版动作 <code>hammer</code>，不支持 charge。</div>'
        : '') +
      (isPath
        ? '<div class="path-tools"><span>' + e.path.length + ' 个顶点</span>' +
          '<button class="btn tiny" data-path-act="redraw">重画这条</button>' +
          '<button class="btn tiny" data-path-act="reverse">反向</button></div>'
        : '') +
      groupHTML('运动', motion, e) +
      groupHTML('表现', look, e) +
      (isLightning
        ? '<div class="group-label">每道起点 positions（JSON）</div>' +
          '<textarea class="em-extra" id="emPositions" rows="3" spellcheck="false" placeholder=\'[120, 320, 520] 或 [[120, 20], [520, 20, 100]]\'>' +
          esc(JSON.stringify(e.positions && e.positions.length ? e.positions : [])) + '</textarea>' +
          '<div class="tiny-note">数字 = 顶边 x；[x, y] = 起点；[x, y, angle] = 起点 + 这道单独角度；留空 [] 时按数量随机 x。angle 是整组方向（0 右 / 90 下），length 留 0 = 场地高度。新版动作 <code>lightning</code>，不支持 charge。</div>'
        : '') +
      '<div class="group-label">新版剧本字段（JSON）</div>' +
      '<textarea class="em-extra" id="emExtra" rows="3" spellcheck="false" placeholder=\'{"pierce": true, "charge": 0.6}\'>' +
      esc(e.extra && Object.keys(e.extra).length ? JSON.stringify(e.extra, null, 2) : '') + '</textarea>' +
      '<div class="tiny-note">直接拼进新版动作：<code>pierce / high / pierce_middle… / preview / track / shield / flashable / lead / dir</code>。蓄力用上面「蓄力」字段，起始 = 开火时间。</div>' +
      '<div class="f-row" style="margin-top:4px"><span class="f-label">颜色</span>' +
      '<div class="color-row grow"><input type="color" data-k="color" value="' + e.color + '">' +
      SWATCHES.map(function (c) {
        return '<button class="swatch" data-color="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
      }).join('') + '</div></div>' +
      '</div></section>';
  }

  function renderInspector(keepScroll) {
    const host = $('#inspector');
    const top = keepScroll ? host.scrollTop : 0;
    const p = curPat();
    if (!p) { host.innerHTML = ''; return; }
    const e = curEm();
    const enc = curEnc();
    const g = enc.godot;

    const enemySection =
      '<section class="insp-section">' +
      '<div class="sec-head">敌人文件<span class="mono" style="color:' + enc.theme + '" title="scripts/enemies/' + esc(g.id) + '.gd">' + esc(g.id) + '.gd</span></div>' +
      '<div class="sec-body">' +
      '<div class="f-row"><span class="f-label">敌人 ID</span><input class="text grow" type="text" id="godotId" maxlength="32" value="' + esc(g.id) + '"></div>' +
      '<div class="f-row"><span class="f-label">显示名</span><input class="text grow" type="text" id="godotName" maxlength="30" value="' + esc(g.name) + '"></div>' +
      '<div class="f-row"><span class="f-label">体型</span><select class="grow" id="godotKind">' +
      '<option value="normal"' + (g.kind === 'normal' ? ' selected' : '') + '>normal · 普通兵</option>' +
      '<option value="elite"' + (g.kind === 'elite' ? ' selected' : '') + '>elite · 精英</option>' +
      '<option value="boss"' + (g.kind === 'boss' ? ' selected' : '') + '>boss · BOSS</option>' +
      '</select><input type="color" id="godotAccent" value="' + esc(g.accent) + '" title="accent 颜色"></div>' +
      '<div class="f-row"><span class="f-label">血量</span><input class="posnum" type="number" id="godotHp" min="1" max="9999" step="1" value="' + g.hp + '"></div>' +
      '<div class="f-row"><span class="f-label">模式</span><select class="grow" id="godotMode">' +
      '<option value="loop"' + (g.mode === 'loop' ? ' selected' : '') + '>loop · 循环（冲到就换你出手）</option>' +
      '<option value="chase"' + (g.mode === 'chase' ? ' selected' : '') + '>chase · 追猎（抓到才换段）</option>' +
      '</select></div>' +
      '<div class="f-row"><span class="f-label">回合后</span><select class="grow" id="godotAfter">' +
      '<option value="boss_swap"' + (g.afterPlayerTurn === 'boss_swap' ? ' selected' : '') + '>boss_swap · 玩家原地不动</option>' +
      '<option value="player_reset"' + (g.afterPlayerTurn === 'player_reset' ? ' selected' : '') + '>player_reset · 玩家退回远处</option>' +
      '</select></div>' +
      '<div class="f-row"><span class="f-label">场地</span><input class="text grow" type="text" id="godotField" value="' + esc(g.field) + '" placeholder="res://scenes/battle.tscn"></div>' +
      '<div class="tiny-note">回合表在左栏编排：回合1（弹幕段1，弹幕段2）。' +
      '循环模式里没冲到就回到这个回合的开头再放；追猎模式里抓到才换下一段。</div>' +
      '<div class="f-row"><span class="f-label">前置</span><input class="text grow" type="text" id="godotRequires" value="' + esc(g.requires.join(', ')) + '" placeholder="slime_a, slime_b"></div>' +
      '<div class="group-label">数值覆盖（JSON）</div>' +
      '<textarea class="em-extra" id="godotStats" rows="2" spellcheck="false" placeholder=\'{"bullet_speed": 240, "bullet_damage": 3}\'>' +
      esc(Object.keys(g.stats || {}).length ? JSON.stringify(g.stats) : '') + '</textarea>' +
      '<div class="tiny-note">导出为 <code>scripts/enemies/&lt;id&gt;.gd</code>；ID 改了记得在 <code>enemy.gd</code> 的 ENEMY_FILES / ENEMY_ORDER 注册新文件。</div>' +
      '</div></section>';

    const patSection =
      '<section class="insp-section">' +
      '<div class="sec-head">弹幕信息<span style="color:' + p.color + '">●</span></div>' +
      '<div class="sec-body">' +
      '<div class="f-row"><span class="f-label">名称</span><input class="text grow" type="text" id="patName" maxlength="30" value="' + esc(p.name) + '"></div>' +
      '<div class="f-row"><span class="f-label">颜色</span><div class="color-row grow">' +
      '<input type="color" id="patColor" value="' + p.color + '">' +
      SWATCHES.map(function (c) {
        return '<button class="swatch" data-pat-color="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
      }).join('') + '</div></div>' +
      '<div class="f-row"><span class="f-label">敌人位置</span>' +
      '<input class="posnum" type="number" id="bossX" min="' + BOSS_MIN + '" max="' + BOSS_MAX_X + '" step="1" value="' + Math.round(p.boss.x) + '" title="敌人 X">' +
      '<input class="posnum" type="number" id="bossY" min="' + BOSS_MIN + '" max="' + BOSS_MAX_Y + '" step="1" value="' + Math.round(p.boss.y) + '" title="敌人 Y">' +
      '<button class="mini" data-boss-act="center" title="敌人居中">⌖</button></div>' +
      '<div class="f-row"><span class="f-label">一次性</span>' +
      '<label class="switch"><input type="checkbox" id="patOnce"' + (p.once ? ' checked' : '') + '><span>本场只放一次，放过就不再出现</span></label></div>' +
      '<div class="f-row" title="开启后在预览中生效，并在导出时写入 player_spawn"><span class="f-label">玩家出生点</span>' +
      '<label class="switch"><input type="checkbox" id="spawnOn"' + (p.spawnOn ? ' checked' : '') + '><span>写入剧本</span></label>' +
      '<input class="posnum" type="number" id="spawnX" min="' + D.PLAYER.minX + '" max="' + D.PLAYER.maxX + '" step="1" value="' + Math.round(p.playerSpawn.x) + '"' + (p.spawnOn ? '' : ' disabled') + ' title="玩家出生点 X">' +
      '<input class="posnum" type="number" id="spawnY" min="' + D.PLAYER.minY + '" max="' + D.PLAYER.maxY + '" step="1" value="' + Math.round(p.playerSpawn.y) + '"' + (p.spawnOn ? '' : ' disabled') + ' title="玩家出生点 Y"></div>' +
      '<div class="tiny-note">一次性：这场战斗里只放一次，放完就不再出现在回合里，预览里也不循环。' +
      '玩家出生点：勾选「写入剧本」后本段才开启，导出时写 <code>player_spawn</code>（游戏切到这一段时把玩家放到这里）；不勾选就不写，玩家位置按游戏自己的规则。预览里开启后会显示青色出生标记，可直接拖动。</div>' +
      '<div class="f-row"><span class="f-label">备注</span><textarea class="grow" id="patNote" rows="2" placeholder="设计意图 / 躲避提示">' + esc(p.note) + '</textarea></div>' +
      '<div class="group-label">段级特殊动作（JSON，不参与预览）</div>' +
      '<textarea class="em-extra" id="patRaw" rows="2" spellcheck="false" placeholder=\'[{"t": 0.2, "do": "arena", "w": 460, "h": 250}]\'>' +
      esc(p.rawActions && p.rawActions.length ? JSON.stringify(p.rawActions) : '') + '</textarea>' +
      '<div class="meta-grid">' +
      '<div class="meta-cell"><span>时长</span><b>' + durText(p) + '</b></div>' +
      '<div class="meta-cell"><span>发射器</span><b>' + p.emitters.length + '</b></div>' +
      '<div class="meta-cell"><span>同屏峰值</span><b id="peakMeta">' + (sim ? sim.peak : 0) + '</b></div>' +
      '</div>' +
      '<div class="action-row">' +
      '<button class="btn ghost" data-pat-act="up" title="在当前回合里上移">↑ 上移</button>' +
      '<button class="btn ghost" data-pat-act="down" title="在当前回合里下移">↓ 下移</button>' +
      '<button class="btn ghost" data-pat-act="dup" title="复制并紧跟在这一段后面">复制</button>' +
      '</div>' +
      '</div></section>';

    const emRows = p.emitters.map(function (em) {
      const on = em.id === state.emId ? ' on' : '';
      const off = em.enabled ? '' : ' off';
      const checked = state.checkedEms.indexOf(em.id) >= 0;
      return '<div class="em-row' + on + off + (checked ? ' checked' : '') + '" data-emid="' + esc(em.id) + '">' +
        '<input type="checkbox" class="em-check" data-check-emid="' + esc(em.id) + '" title="勾选这个发射器"' + (checked ? ' checked' : '') + '>' +
        '<span class="em-dot" style="color:' + em.color + ';background:' + em.color + '"></span>' +
        '<span class="em-name">' + esc(em.name) + '</span>' +
        '<span class="em-type">' + D.TYPE_LABEL[em.type] + '</span>' +
        '<span class="em-actions">' +
        '<button class="mini" data-em-act="up" title="上移">↑</button>' +
        '<button class="mini" data-em-act="down" title="下移">↓</button>' +
        '<button class="mini" data-em-act="dup" title="复制">⧉</button>' +
        '<button class="mini danger" data-em-act="del" title="删除">✕</button>' +
        '</span></div>';
    }).join('') || '<div class="empty-tip">没有发射器</div>';

    const emSection =
      '<section class="insp-section">' +
      '<div class="sec-head">发射器<span>' + p.emitters.length + ' 个</span></div>' +
      '<div class="sec-body">' +
      '<div class="em-list">' + emRows + '</div>' +
      (p.emitters.length
        ? '<div class="em-bulk-bar">' +
          '<span class="em-bulk-count" data-em-bulk="count">已选 0 个</span>' +
          '<button class="btn tiny" data-em-bulk="all" title="全选 / 取消全选发射器">全选</button>' +
          '<button class="btn tiny" data-em-bulk="edit" title="批量修改勾选的发射器" disabled>批量编辑</button>' +
          '<button class="btn tiny danger" data-em-bulk="del" title="删除勾选的发射器" disabled>删除</button>' +
          '<button class="btn tiny" data-em-bulk="copy" title="复制勾选的发射器（没勾就复制当前选中的那个）">复制</button>' +
          '<button class="btn tiny" data-em-bulk="paste" title="把复制过的发射器贴到这一段弹幕里">粘贴</button>' +
          '</div>'
        : '') +
      '<div class="add-row">' +
      ['ring', 'fan', 'wall', 'snipe', 'rain', 'lightning', 'laser', 'hammer', 'path'].map(function (t) {
        return '<button class="btn" data-add-em="' + t + '">＋' + D.TYPE_LABEL[t] + '</button>';
      }).join('') +
      '</div></div></section>';

    host.innerHTML = enemySection + patSection + emSection + emitterFormHTML(e);
    host.scrollTop = top;
    updateEmitterBulkControls();
    updateToolHint();
  }

  function focusEmitterPanel() {
    const host = $('#inspector');
    const secs = host.querySelectorAll('.insp-section');
    const last = secs[secs.length - 1];
    if (!last) return;
    const box = host.getBoundingClientRect();
    const target = last.getBoundingClientRect();
    if (target.top > box.bottom - 120 || target.bottom < box.top) {
      last.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderStageChrome() {
    const enc = curEnc();
    const p = curPat();
    $('#stageCrumb').innerHTML =
      '<span class="crumb-enc" style="color:' + enc.theme + '">' + esc(enc.name) + '</span>' +
      '<span class="crumb-pat">' + esc(p.name) + '</span>';
    updateHud(true);
  }

  function renderAll() {
    renderTabs();
    renderPatternList();
    renderEncounterCard();
    renderInspector();
    renderStageChrome();
    syncTransport();
    updatePlayButton();
  }

  /* ---------------- HUD ---------------- */

  function updateHud(force) {
    if (!sim) return;
    const now = performance.now();
    if (!force && now - lastHud < 90) return;
    lastHud = now;

    const s = sim.summary();
    const dur = Number.isFinite(s.duration) ? s.duration.toFixed(1) + 's' : '∞';
    const host = $('#stageStats');
    host.innerHTML =
      '<span>时间 <b>' + s.ptime.toFixed(1) + '</b>/' + dur + '</span>' +
      '<span>子弹 <b>' + s.bullets + '</b></span>' +
      (s.lasers > 0 ? '<span>光束/雷 <b>' + s.lasers + '</b></span>' : '') +
      '<span>峰值 <b>' + s.peak + '</b></span>' +
      '<span>流速 <b>' + Math.round(s.rate) + '</b>/s</span>' +
      (state.god ? '<span>无敌</span>' : '') +
      '<span class="' + (s.hits > 0 ? 'warn' : '') + '">命中 <b>' + s.hits + '</b></span>' +
      (s.flashes > 0 ? '<span>闪现穿弹 <b>' + s.flashes + '</b></span>' : '') +
      (s.deaths > 0 ? '<span class="warn">死亡 <b>' + s.deaths + '</b></span>' : '') +
      (s.finished ? '<span>已结束</span>' : '');

    /* 血量是 20 点，铺 20 颗心太占地方：直接给数字，旁边是剩余冲刺次数 */
    const pips = [];
    for (let i = 0; i < D.PLAYER.dashCharges; i++) {
      pips.push('<span class="pip' + (i < s.dashCount ? '' : ' off') + '">◆</span>');
    }
    $('#stageHearts').innerHTML =
      '<span class="hp' + (s.hp < s.maxHp ? ' hurt' : '') + '">生命 <b>' + s.hp + '</b>/' + s.maxHp + '</span>' +
      '<span class="pips" title="剩余冲刺次数">' + pips.join('') + '</span>';

    const peakMeta = $('#peakMeta');
    if (peakMeta) peakMeta.textContent = s.peak;
  }

  function updatePlayButton() {
    const btn = $('#btnPlay');
    const icon = $('#playIcon');
    const text = $('#playText');
    const ended = sim && sim.finished && !sim.loop;
    if (ended) { icon.textContent = '↻'; text.textContent = '重播'; btn.classList.add('ended'); return; }
    btn.classList.remove('ended');
    icon.textContent = state.playing ? '❚❚' : '▶';
    text.textContent = state.playing ? '暂停' : '播放';
  }

  function syncTransport() {
    $('#chkLoop').checked = state.loop;
    $('#chkGod').checked = state.god;
    $('#chkHitbox').checked = state.hitbox;
    $('#chkSequence').checked = state.sequence;
    $$('#speedSeg button').forEach(function (b) {
      b.classList.toggle('on', Number(b.dataset.speed) === state.speed);
    });
  }

  function toast(msg, ms) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 1800);
  }

  /* ---------------- 画布交互：拖敌人 / 画轨迹 / 拖角度 ---------------- */

  function finishStroke() {
    const pts = state.drawStroke || [];
    const redrawId = state.redrawId;
    state.drawStroke = null;
    state.redrawId = null;
    state.pathActive = -1;

    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (pts.length < 2 || len < 40) {
      setTool('move');
      toast('线太短了：按住左键拖一条长一点的');
      return;
    }

    snapshot();
    const p = curPat();
    const boss = p.boss;
    let rel = pts.map(function (q) {
      return [Math.round(q.x - boss.x), Math.round(q.y - boss.y)];
    });
    if (rel.length > 48) {
      const step = Math.ceil(rel.length / 48);
      rel = rel.filter(function (_, i) { return i % step === 0 || i === rel.length - 1; });
    }

    let em = redrawId ? p.emitters.find(function (x) { return x.id === redrawId; }) : null;
    if (em && em.type === 'path') {
      em.path = rel;
      em.pathRev = (em.pathRev || 0) + 1;
    } else {
      em = D.newEmitter('path', {
        name: '轨迹 ' + (p.emitters.length + 1),
        color: p.color,
        path: rel
      });
      p.emitters.push(em);
    }
    state.emId = em.id;
    sim.syncEmitters();
    setTool('move');
    renderPatternList();
    renderInspector(true);
    markDirty();
    toast('轨迹已生成：' + rel.length + ' 个点，拖白点还能改');
  }

  function onStageDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    const p = curPat();
    if (!p) return;
    const pos = stagePoint(ev);
    const boss = sim.boss;

    if (state.tool === 'draw') {
      ev.preventDefault();
      state.drawStroke = [pos];
      state.drag = { kind: 'draw' };
      return;
    }

    if (p.spawnOn && p.playerSpawn && Math.hypot(pos.x - p.playerSpawn.x, pos.y - p.playerSpawn.y) < 20) {
      ev.preventDefault();
      snapshot();
      state.drag = { kind: 'spawn', offX: pos.x - p.playerSpawn.x, offY: pos.y - p.playerSpawn.y };
      $('#stageCanvas').style.cursor = 'grabbing';
      return;
    }

    const em = curEm();
    const distBoss = Math.hypot(pos.x - boss.x, pos.y - boss.y);

    if (em && em.type === 'path') {
      const hit = nearestPathPoint(em, pos);
      if (ev.altKey && hit > 0 && em.path.length > 3) {
        ev.preventDefault();
        snapshot();
        em.path.splice(hit, 1);
        em.pathRev = (em.pathRev || 0) + 1;
        markDirty();
        renderInspector(true);
        toast('已删除一个轨迹点');
        return;
      }
      if (hit >= 0 && !(hit === 0 && distBoss < 40)) {
        ev.preventDefault();
        snapshot();
        state.drag = { kind: 'point', emitter: em, index: hit };
        state.pathActive = hit;
        return;
      }
    }

    const ae = angleEmitterFor(em);
    if (ae) {
      const ex = boss.x + Math.cos(ae.angle * D.DEG) * 96;
      const ey = boss.y + Math.sin(ae.angle * D.DEG) * 96;
      if (Math.hypot(pos.x - ex, pos.y - ey) < 15) {
        ev.preventDefault();
        snapshot();
        state.drag = { kind: 'angle', emitter: ae };
        return;
      }
    }

    if (distBoss < 42) {
      ev.preventDefault();
      snapshot();
      state.drag = { kind: 'boss', offX: pos.x - boss.x, offY: pos.y - boss.y };
      $('#stageCanvas').style.cursor = 'grabbing';
    }
  }

  function onStageMove(ev) {
    if (!state.drag) return;
    const pos = stagePoint(ev);
    const p = curPat();
    if (!p) return;

    if (state.drag.kind === 'draw') {
      const pts = state.drawStroke;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 5) {
        pts.push(pos);
        if (pts.length > 64) pts.splice(1, 1);
      }
      return;
    }

    if (state.drag.kind === 'boss') {
      const nx = clamp(pos.x - state.drag.offX, BOSS_MIN, BOSS_MAX_X);
      const ny = clamp(pos.y - state.drag.offY, BOSS_MIN, BOSS_MAX_Y);
      p.boss = { x: nx, y: ny };
      sim.setBoss(nx, ny);
      const bx = $('#bossX');
      const by = $('#bossY');
      if (bx) bx.value = Math.round(nx);
      if (by) by.value = Math.round(ny);
      markDirty();
      return;
    }

    if (state.drag.kind === 'spawn') {
      const nx = Math.round(clamp(pos.x - state.drag.offX, D.PLAYER.minX, D.PLAYER.maxX));
      const ny = Math.round(clamp(pos.y - state.drag.offY, D.PLAYER.minY, D.PLAYER.maxY));
      p.playerSpawn = { x: nx, y: ny };
      syncPlayerToSpawnPoint();
      const sx = $('#spawnX');
      const sy = $('#spawnY');
      if (sx) sx.value = nx;
      if (sy) sy.value = ny;
      markDirty();
      return;
    }

    if (state.drag.kind === 'point') {
      const e = state.drag.emitter;
      const i = state.drag.index;
      e.path[i] = [
        Math.round(clamp(pos.x, 0, D.ARENA.w) - p.boss.x - (e.offsetX || 0)),
        Math.round(clamp(pos.y, 0, D.ARENA.h) - p.boss.y - (e.offsetY || 0))
      ];
      e.pathRev = (e.pathRev || 0) + 1;
      markDirty();
      return;
    }

    if (state.drag.kind === 'angle') {
      const e = state.drag.emitter;
      let deg = Math.atan2(pos.y - sim.boss.y, pos.x - sim.boss.x) / D.DEG;
      deg = Math.round((deg + 360) % 360);
      e.angle = deg;
      if (e.aim) {
        e.aim = false;
        const cb = $('#inspector input[data-k="aim"]');
        if (cb) cb.checked = false;
      }
      const sl = $('#inspector input[type="range"][data-k="angle"]');
      const nm = $('#inspector input[type="number"][data-k="angle"]');
      if (sl) sl.value = deg;
      if (nm) nm.value = deg;
      markDirty();
    }
  }

  function onStageUp() {
    if (!state.drag) return;
    const kind = state.drag.kind;
    state.drag = null;
    if (kind === 'draw') { finishStroke(); return; }
    if (kind === 'point') { state.pathActive = -1; return; }
    if (kind === 'boss') {
      const canvas = $('#stageCanvas');
      canvas.style.cursor = state.tool === 'draw' ? 'crosshair' : 'default';
      return;
    }
    if (kind === 'spawn') {
      const canvas = $('#stageCanvas');
      canvas.style.cursor = state.tool === 'draw' ? 'crosshair' : 'default';
      renderPatternList();
    }
  }

  function centerBoss() {
    const p = curPat();
    snapshot();
    p.boss = { x: D.BOSS.x, y: D.BOSS.y };
    sim.setBoss(p.boss.x, p.boss.y);
    const bx = $('#bossX');
    const by = $('#bossY');
    if (bx) bx.value = Math.round(p.boss.x);
    if (by) by.value = Math.round(p.boss.y);
    markDirty();
    toast('敌人已居中');
  }

  /* ---------------- 操作：关卡 ---------------- */

  function selectEncounter(id) {
    state.encId = id;
    state.checkedPats = [];
    state.checkedEms = [];
    resetSequence();
    state.roundIndex = 0;
    const enc = curEnc();
    state.patId = enc.patterns[0].id;
    state.emId = enc.patterns[0].emitters[0] ? enc.patterns[0].emitters[0].id : null;
    loadSim();
    renderAll();
  }

  function addEncounter() {
    snapshot();
    const def = defaultGodot('mob', state.data.encounters.length, '新敌人');
    const used = {};
    state.data.encounters.forEach(function (e) { used[e.godot && e.godot.id] = true; });
    let n = 1;
    let newId = 'enemy_' + n;
    while (used[newId]) { n += 1; newId = 'enemy_' + n; }
    def.id = newId;
    const enc = {
      id: D.uid('enc'),
      name: def.name,
      kind: 'mob',
      theme: def.accent,
      note: '',
      godot: def,
      patterns: [D.normalizePattern({ name: '第 1 段', color: def.accent, emitters: [{ type: 'fan', duration: 0.05, interval: 1 }] })]
    };
    state.data.encounters.push(enc);
    state.encId = enc.id;
    state.patId = enc.patterns[0].id;
    state.emId = enc.patterns[0].emitters[0].id;
    loadSim();
    renderAll();
    markDirty();
    const inp = $('#encName');
    if (inp) { inp.focus(); inp.select(); }
    toast('已新增敌人，改个名字吧');
  }

  function deleteEncounter() {
    if (state.data.encounters.length <= 1) { toast('至少保留一个敌人'); return; }
    snapshot();
    const idx = state.data.encounters.findIndex(function (e) { return e.id === state.encId; });
    state.data.encounters.splice(idx, 1);
    const next = state.data.encounters[Math.max(0, idx - 1)];
    state.encId = next.id;
    state.patId = next.patterns[0].id;
    state.emId = next.patterns[0].emitters[0] ? next.patterns[0].emitters[0].id : null;
    loadSim();
    renderAll();
    markDirty();
    toast('已删除敌人，Ctrl+Z 可撤销');
  }

  function moveEncounter(dir) {
    const arr = state.data.encounters;
    const i = arr.findIndex(function (e) { return e.id === state.encId; });
    const j = i + dir;
    if (j < 0 || j >= arr.length) {
      toast(dir < 0 ? '已经在最前面' : '已经在最后面');
      return;
    }
    snapshot();
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    renderTabs();
    markDirty();
  }

  /* ---------------- 操作：弹幕 ---------------- */

  function selectPattern(id, ri) {
    const pat = curEnc().patterns.find(function (p) { return p.id === id; });
    if (!pat) return;
    state.patId = id;
    if (ri !== undefined && ri >= 0) state.roundIndex = ri;
    if (state.sequence && ri !== undefined && ri >= 0) {
      const encNow = curEnc();
      ensureRoundMeta(encNow);
      if (roundIsOnce(encNow, ri)) state.seqSpentRounds[ri] = true;
    }
    state.checkedEms = [];
    state.emId = pat.emitters[0] ? pat.emitters[0].id : null;
    loadSim();
    renderPatternList();
    renderInspector();
    renderStageChrome();
    updatePlayButton();
  }

  /* 双击列表里的段名：行内改名。回车 / 失焦提交，Esc 取消；清空提交 = 交回自动命名 */
  function startPatternRename(row) {
    const enc = curEnc();
    const p = enc.patterns.find(function (x) { return x.id === row.dataset.pid; });
    const label = row.querySelector('.pat-main b');
    if (!p || !label) return;
    snapshot(true);
    row.classList.add('renaming');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'pat-rename';
    input.maxLength = 30;
    input.value = p.name;
    let done = false;
    const finish = function (commit) {
      if (done) return;
      done = true;
      row.classList.remove('renaming');
      if (commit) {
        const v = input.value.trim();
        if (v) {
          p.name = v;
          p.nameLocked = true;
        } else {
          p.nameLocked = false;
          syncPatternNames(enc);
        }
        markDirty();
      }
      /* 只把名字写回列表里现有的行，不整列重画：点别处提交时，正在点的那一行被冲掉、点击就丢了 */
      const b = document.createElement('b');
      b.title = label.title;
      b.textContent = p.name;
      input.replaceWith(b);
      $$('#patternList .pat-row').forEach(function (r) {
        const q = enc.patterns[Number(r.dataset.index)];
        const tag = r.querySelector('.pat-main b');
        if (q && tag) tag.textContent = q.name;
      });
      renderInspector(true);
      renderStageChrome();
    };
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
      else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
      /* 打字时别让全局快捷键（循环、撤销…）抢走按键 */
      ev.stopPropagation();
    });
    input.addEventListener('blur', function () { finish(true); });
    /* 输入框里的鼠标事件不能冒到列表上，否则整行重画会把输入框冲掉 */
    input.addEventListener('click', function (ev) { ev.stopPropagation(); });
    input.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
    label.replaceWith(input);
    input.focus();
    input.select();
  }

  /* 新段一律追加在最后：前面几段的下标不变，回合表不用跟着改 */
  function addPattern() {
    snapshot();
    const enc = curEnc();
    const p = D.normalizePattern({
      name: '第 ' + (enc.patterns.length + 1) + ' 段',
      color: enc.theme,
      emitters: [{ type: 'fan', duration: 6, interval: 0.8 }]
    });
    enc.patterns.push(p);
    syncPatternNames(enc);
    const rounds = enc.godot.rounds;
    if (!rounds.length) rounds.push([]);
    const ri = Math.max(0, Math.min(state.roundIndex, rounds.length - 1));
    rounds[ri].push(enc.patterns.length - 1);
    state.roundIndex = ri;
    state.patId = p.id;
    state.emId = p.emitters[0].id;
    loadSim();
    renderAll();
    markDirty();
    toast('已新建弹幕，放进回合 ' + (ri + 1) + ' 的末尾');
  }

  function dupPattern(id, ri, step) {
    const enc = curEnc();
    const src = enc.patterns.find(function (p) { return p.id === id; });
    if (!src) return;
    snapshot();
    const copy = clone(src);
    copy.id = D.uid('pat');
    copy.name = src.name + ' · 副本';
    copy.emitters.forEach(function (e) { e.id = D.uid('em'); });
    const i = enc.patterns.indexOf(src);
    const oldPatterns = enc.patterns.slice();
    enc.patterns.splice(i + 1, 0, copy);
    syncPatternNames(enc);
    remapRoundsForPatternOrder(enc, oldPatterns, enc.patterns);
    const rounds = enc.godot.rounds;
    if (ri >= 0 && ri < rounds.length) {
      const at = (step >= 0 && step < rounds[ri].length) ? step + 1 : rounds[ri].length;
      rounds[ri].splice(at, 0, i + 1);
      state.roundIndex = ri;
    }
    state.patId = copy.id;
    state.emId = copy.emitters[0] ? copy.emitters[0].id : null;
    loadSim();
    renderAll();
    markDirty();
    toast(ri >= 0 ? '已复制，紧跟在回合 ' + (ri + 1) + ' 的原位置后面' : '已复制（还没编进回合）');
  }

  /* 把一段弹幕从 patterns 里拿掉，并让回合表里的段号跟着换 */
  function dropPattern(enc, id) {
    const i = enc.patterns.findIndex(function (p) { return p.id === id; });
    if (i < 0) return false;
    const oldPatterns = enc.patterns.slice();
    state.checkedPats = state.checkedPats.filter(function (x) { return x !== id; });
    enc.patterns.splice(i, 1);
    syncPatternNames(enc);
    return remapRoundsForPatternOrder(enc, oldPatterns, enc.patterns);
  }

  function deletePattern(id) {
    const enc = curEnc();
    if (enc.patterns.length <= 1) { toast('至少保留一条弹幕'); return; }
    const i = enc.patterns.findIndex(function (p) { return p.id === id; });
    if (i < 0) return;
    snapshot();
    const changed = dropPattern(enc, id);
    const next = enc.patterns[Math.max(0, i - 1)];
    state.patId = next.id;
    state.emId = next.emitters[0] ? next.emitters[0].id : null;
    loadSim();
    renderAll();
    markDirty();
    toast('已删除，Ctrl+Z 可撤销' + (changed ? '（回合表已同步）' : ''));
  }

  /* 回合表里的一处引用：只拿掉这一处；这是它的最后一处就把整段弹幕也删掉 */
  function removeRef(ri, step) {
    const enc = curEnc();
    const rounds = enc.godot.rounds;
    if (ri < 0 || ri >= rounds.length || step < 0 || step >= rounds[ri].length) return;
    const idx = rounds[ri][step];
    const pat = enc.patterns[idx];
    if (!pat) return;
    if (refCount(enc, idx) <= 1 && enc.patterns.length <= 1) { toast('至少保留一条弹幕'); return; }
    snapshot();
    rounds[ri].splice(step, 1);
    let msg = '已从回合 ' + (ri + 1) + ' 里移除「' + pat.name + '」';
    if (refCount(enc, idx) === 0) {
      dropPattern(enc, pat.id);
      ensureSelection();
      msg = '已删除「' + pat.name + '」（回合表已同步）';
    }
    loadSim();
    renderAll();
    markDirty();
    toast(msg + '，Ctrl+Z 可撤销');
  }

  function moveRef(ri, step, dir) {
    const enc = curEnc();
    const round = enc.godot.rounds[ri];
    if (!round) return;
    const j = step + dir;
    if (j < 0 || j >= round.length) {
      toast(dir < 0 ? '已经是这个回合的第一段' : '已经是这个回合的最后一段');
      return;
    }
    snapshot();
    const tmp = round[step];
    round[step] = round[j];
    round[j] = tmp;
    state.roundIndex = ri;
    renderPatternList();
    markDirty();
    toast('已' + (dir < 0 ? '上移' : '下移'));
  }

  /* 检查器里的"上移 / 下移"：动的是当前段在回合里的位置 */
  function movePattern(dir) {
    const ref = curRef();
    if (ref.round < 0) { toast('这一段还没编进任何回合，先把它拖进某个回合'); return; }
    moveRef(ref.round, ref.step, dir);
  }

  /* 拖动：把"回合里的一处引用"挪到别处；拖的是未编排的段就等于新加一处引用 */
  function moveRefTo(drag, toRound, toStep, after) {
    const enc = curEnc();
    const rounds = enc.godot.rounds;
    if (toRound < 0 || toRound >= rounds.length) return;
    const idx = drag.index;
    if (!enc.patterns[idx]) return;
    const fromRound = drag.round >= 0 ? rounds[drag.round] : null;
    const movable = !!(fromRound && drag.step >= 0 && drag.step < fromRound.length && fromRound[drag.step] === idx);
    /* 落点按"挪之前"的回合算，把自己也挪走之后再修正 */
    const len = rounds[toRound].length;
    let at = (toStep >= 0 && toStep < len) ? toStep + (after ? 1 : 0) : len;
    const sameRound = movable && drag.round === toRound;
    snapshot();
    if (movable) fromRound.splice(drag.step, 1);
    if (sameRound && drag.step < at) at -= 1;
    rounds[toRound].splice(at, 0, idx);
    state.roundIndex = toRound;
    renderPatternList();
    markDirty();
    toast('已挪到回合 ' + (toRound + 1) + ' · 第 ' + (at + 1) + ' 位');
  }

  function addRound() {
    const enc = curEnc();
    snapshot();
    ensureRoundMeta(enc);
    enc.godot.rounds.push([]);
    enc.godot.roundOnce.push(false);
    enc.godot.roundModes.push('');
    state.seqSpentRounds = {};
    state.roundIndex = enc.godot.rounds.length - 1;
    renderPatternList();
    markDirty();
    toast('已新增回合 ' + enc.godot.rounds.length + ' —— 把弹幕段拖进来');
  }

  function roundAction(ri, act) {
    const enc = curEnc();
    const rounds = enc.godot.rounds;
    if (ri < 0 || ri >= rounds.length) return;
    ensureRoundMeta(enc);
    if (act === 'del') {
      if (rounds.length <= 1) { toast('至少保留一个回合'); return; }
      snapshot();
      rounds.splice(ri, 1);
      enc.godot.roundOnce.splice(ri, 1);
      enc.godot.roundModes.splice(ri, 1);
      state.seqSpentRounds = {};
      state.roundIndex = Math.max(0, Math.min(ri, rounds.length - 1));
      renderPatternList();
      markDirty();
      toast('已删除回合 ' + (ri + 1) + '，Ctrl+Z 可撤销');
      return;
    }
    const j = ri + (act === 'up' ? -1 : 1);
    if (j < 0 || j >= rounds.length) {
      toast(act === 'up' ? '已经是第一个回合' : '已经是最后一个回合');
      return;
    }
    snapshot();
    const tmp = rounds[ri];
    rounds[ri] = rounds[j];
    rounds[j] = tmp;
    const tmpOnce = enc.godot.roundOnce[ri];
    enc.godot.roundOnce[ri] = enc.godot.roundOnce[j];
    enc.godot.roundOnce[j] = tmpOnce;
    const tmpMode = enc.godot.roundModes[ri];
    enc.godot.roundModes[ri] = enc.godot.roundModes[j];
    enc.godot.roundModes[j] = tmpMode;
    state.seqSpentRounds = {};
    state.roundIndex = j;
    renderPatternList();
    markDirty();
    toast('回合已' + (act === 'up' ? '上移' : '下移'));
  }

  /* 弹幕段增删后，回合表里的段号要跟着换成新下标。
   * 返回回合表是否真的变了（只有变了才在提示里说"回合表已同步"）。空回合也留着，免得回合编号乱跳。 */
  function remapRoundsForPatternOrder(enc, oldPatterns, newPatterns) {
    if (!enc.godot || !Array.isArray(enc.godot.rounds)) return false;
    const before = JSON.stringify(enc.godot.rounds);
    const map = oldPatterns.map(function (p) {
      return newPatterns.findIndex(function (q) { return q.id === p.id; });
    });
    const rounds = [];
    for (const round of enc.godot.rounds) {
      if (!Array.isArray(round)) continue;
      const mapped = [];
      for (const oldIdx of round) {
        const ni = (Number.isInteger(oldIdx) && oldIdx >= 0 && oldIdx < map.length) ? map[oldIdx] : -1;
        if (ni >= 0 && ni < newPatterns.length) mapped.push(ni);
      }
      rounds.push(mapped);
    }
    if (!rounds.length) rounds.push([0]);
    enc.godot.rounds = rounds;
    ensureRoundMeta(enc);
    if (state.roundIndex >= rounds.length) state.roundIndex = Math.max(0, rounds.length - 1);
    return before !== JSON.stringify(rounds);
  }

  function clearPatternDragMarks() {
    $$('#patternList .pat-row').forEach(function (row) {
      row.classList.remove('dragging', 'drop-before', 'drop-after');
    });
    $$('#patternList .round-group').forEach(function (g) { g.classList.remove('drop-into'); });
  }

  function endPatternDrag() {
    state.dragRef = null;
    clearPatternDragMarks();
  }

  /* ---------------- 操作：发射器 ---------------- */

  function addEmitter(type) {
    const p = curPat();
    snapshot();
    const e = D.newEmitter(type);
    e.name = D.TYPE_LABEL[type] + ' ' + (p.emitters.length + 1);
    e.color = p.color;
    syncWallGeometry(e);
    p.emitters.push(e);
    state.emId = e.id;
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    requestAnimationFrame(focusEmitterPanel);
    markDirty();
    toast('已添加' + D.TYPE_LABEL[type] + '发射器');
  }

  function dupEmitter(id) {
    const p = curPat();
    const src = p.emitters.find(function (e) { return e.id === id; });
    if (!src) return;
    snapshot();
    const e = clone(src);
    e.id = D.uid('em');
    e.name = src.name + ' 副本';
    const i = p.emitters.indexOf(src);
    p.emitters.splice(i + 1, 0, e);
    state.emId = e.id;
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    markDirty();
  }

  function deleteEmitter(id) {
    const p = curPat();
    if (p.emitters.length <= 1) { toast('至少保留一个发射器'); return; }
    snapshot();
    const i = p.emitters.findIndex(function (e) { return e.id === id; });
    state.checkedEms = state.checkedEms.filter(function (x) { return x !== id; });
    p.emitters.splice(i, 1);
    const next = p.emitters[Math.max(0, i - 1)];
    state.emId = next.id;
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    markDirty();
  }

  function moveEmitter(id, dir) {
    const p = curPat();
    const i = p.emitters.findIndex(function (e) { return e.id === id; });
    const j = i + dir;
    if (j < 0 || j >= p.emitters.length) return;
    snapshot();
    const tmp = p.emitters[i];
    p.emitters[i] = p.emitters[j];
    p.emitters[j] = tmp;
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    markDirty();
  }

  /* 复制 / 粘贴：跨弹幕段、跨敌人搬发射器用。剪贴板只在本页内存里，刷新就没了 */
  function copyEmitters() {
    const p = curPat();
    const ids = state.checkedEms.length ? state.checkedEms.slice() : (state.emId ? [state.emId] : []);
    const list = p.emitters.filter(function (e) { return ids.indexOf(e.id) >= 0; });
    if (!list.length) { toast('先选中要复制的发射器'); return; }
    emClipboard = clone(list);
    toast('已复制 ' + list.length + ' 个发射器');
  }

  function pasteEmitters() {
    if (!emClipboard.length) { toast('剪贴板里没有发射器'); return; }
    const p = curPat();
    snapshot();
    let last = null;
    for (const src of emClipboard) {
      const e = clone(src);
      e.id = D.uid('em');
      e.name = src.name + ' 副本';
      p.emitters.push(e);
      last = e;
    }
    state.emId = last.id;
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    markDirty();
    toast('已粘贴 ' + emClipboard.length + ' 个发射器');
  }

  /* ---------------- 操作：发射器批量选择 / 批量编辑 ---------------- */

  const BATCH_FIELD_GROUPS = [
    { title: '时间', keys: ['start', 'charge', 'duration', 'interval'] },
    { title: '布置', keys: ['count', 'angle', 'arc', 'angleStep', 'wallSpacing', 'gapIndex', 'gapWidth', 'spacing', 'offsetX', 'offsetY', 'length', 'width', 'w', 'h', 'r'] },
    { title: '运动', keys: ['speed', 'accel', 'maxSpeed', 'homing', 'jitter', 'spin'] },
    { title: '表现 / 命中', keys: ['size', 'life', 'telegraph', 'beamLife', 'damage'] }
  ];
  const BATCH_BOOL_FIELDS = [
    { key: 'enabled', label: '启用' },
    { key: 'aim', label: '瞄准玩家' },
    { key: 'speedAuto', label: '速度用基础值' }
  ];

  function checkedEmitterList() {
    const p = curPat();
    if (!p) return [];
    return p.emitters.filter(function (e) {
      return state.checkedEms.indexOf(e.id) >= 0;
    });
  }

  function updateEmitterBulkControls() {
    const p = curPat();
    if (!p) return;
    const ids = p.emitters.map(function (e) { return e.id; });
    state.checkedEms = (state.checkedEms || []).filter(function (id) { return ids.indexOf(id) >= 0; });
    const bar = $('#inspector .em-bulk-bar');
    if (!bar) return;
    const n = state.checkedEms.length;
    const all = n > 0 && n === p.emitters.length;
    const countEl = bar.querySelector('[data-em-bulk="count"]');
    const allBtn = bar.querySelector('[data-em-bulk="all"]');
    const editBtn = bar.querySelector('[data-em-bulk="edit"]');
    const delBtn = bar.querySelector('[data-em-bulk="del"]');
    if (countEl) countEl.textContent = '已选 ' + n + ' 个';
    if (allBtn) allBtn.textContent = all ? '取消全选' : '全选';
    if (editBtn) {
      editBtn.disabled = n === 0;
      editBtn.textContent = n ? '批量编辑 (' + n + ')' : '批量编辑';
    }
    if (delBtn) {
      delBtn.disabled = n === 0 || n === p.emitters.length;
      delBtn.title = (n > 0 && n === p.emitters.length) ? '至少要保留一个发射器' : '删除勾选的发射器';
      delBtn.textContent = n ? '删除 (' + n + ')' : '删除';
    }
  }

  function toggleAllEmitters() {
    const p = curPat();
    if (!p) return;
    const all = p.emitters.length > 0 && p.emitters.every(function (e) {
      return state.checkedEms.indexOf(e.id) >= 0;
    });
    state.checkedEms = all ? [] : p.emitters.map(function (e) { return e.id; });
    renderInspector(true);
  }

  function bulkDeleteEmitters() {
    const p = curPat();
    const ids = state.checkedEms.slice();
    if (!ids.length) return;
    if (ids.length >= p.emitters.length) { toast('至少保留一个发射器'); return; }
    snapshot();
    const currentGone = ids.indexOf(state.emId) >= 0;
    p.emitters = p.emitters.filter(function (e) { return ids.indexOf(e.id) < 0; });
    state.checkedEms = [];
    if (currentGone || !p.emitters.some(function (e) { return e.id === state.emId; })) {
      state.emId = p.emitters[0] ? p.emitters[0].id : null;
    }
    sim.syncEmitters();
    renderPatternList();
    renderInspector(true);
    markDirty();
    toast('已删除 ' + ids.length + ' 个发射器，Ctrl+Z 可撤销');
  }

  function batchSharedValue(ems, key) {
    const first = ems[0] ? ems[0][key] : undefined;
    let same = true;
    for (let i = 1; i < ems.length; i++) {
      if (ems[i][key] !== first) { same = false; break; }
    }
    return { same: same, value: first };
  }

  function batchNumberRow(ems, key, f) {
    const sh = batchSharedValue(ems, key);
    const val = (sh.same && sh.value !== undefined && sh.value !== null) ? sh.value : '';
    return '<div class="batch-field">' +
      '<input type="checkbox" data-batch-enable="' + key + '" id="batch_chk_' + key + '">' +
      '<label for="batch_chk_' + key + '" class="batch-label">' + esc(f.label) + '</label>' +
      '<input class="batch-value" type="number" data-batch-value="' + key + '" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + esc(val) + '" placeholder="' + (sh.same ? '' : '多个值') + '">' +
      '<span class="batch-unit">' + esc(f.unit || '') + '</span>' +
      '</div>';
  }

  function batchBoolRow(ems, field) {
    const sh = batchSharedValue(ems, field.key);
    let opts = '';
    opts += '<option value=""' + (sh.same ? '' : ' selected') + '>' + (sh.same ? '请选择' : '多个值') + '</option>';
    opts += '<option value="true"' + (sh.same && sh.value === true ? ' selected' : '') + '>开</option>';
    opts += '<option value="false"' + (sh.same && sh.value === false ? ' selected' : '') + '>关</option>';
    return '<div class="batch-field">' +
      '<input type="checkbox" data-batch-enable="' + field.key + '" id="batch_chk_' + field.key + '">' +
      '<label for="batch_chk_' + field.key + '" class="batch-label">' + esc(field.label) + '</label>' +
      '<select class="batch-value" data-batch-value="' + field.key + '">' + opts + '</select>' +
      '<span class="batch-unit"></span>' +
      '</div>';
  }

  function batchColorRow(ems) {
    const sh = batchSharedValue(ems, 'color');
    const val = (sh.same && /^#[0-9a-f]{6}$/i.test(sh.value || '')) ? sh.value : '#7dd3fc';
    return '<div class="batch-field">' +
      '<input type="checkbox" data-batch-enable="color" id="batch_chk_color">' +
      '<label for="batch_chk_color" class="batch-label">颜色</label>' +
      '<input class="batch-value batch-color" type="color" data-batch-value="color" value="' + val + '">' +
      '<span class="batch-unit"></span>' +
      '</div>';
  }

  function buildEmitterBatchGrid(ems) {
    const used = {};
    let html = '';
    BATCH_FIELD_GROUPS.forEach(function (g) {
      const rows = g.keys.map(function (k) {
        const f = FIELDS[k];
        if (!f) return '';
        used[k] = true;
        return batchNumberRow(ems, k, f);
      }).join('');
      if (rows) html += '<div class="batch-group-title">' + esc(g.title) + '</div>' + rows;
    });
    const extra = Object.keys(FIELDS).filter(function (k) { return !used[k]; });
    if (extra.length) {
      html += '<div class="batch-group-title">其他</div>' +
        extra.map(function (k) { return batchNumberRow(ems, k, FIELDS[k]); }).join('');
    }
    html += '<div class="batch-group-title">开关</div>' +
      BATCH_BOOL_FIELDS.map(function (f) { return batchBoolRow(ems, f); }).join('');
    html += '<div class="batch-group-title">颜色</div>' + batchColorRow(ems);
    return html;
  }

  function openEmitterBatchModal() {
    const ems = checkedEmitterList();
    if (!ems.length) { toast('先勾选要批量修改的发射器'); return; }
    $('#emBatchTitle').textContent = '批量修改发射器（' + ems.length + ' 个）';
    $('#emBatchNote').textContent = '已选 ' + ems.length + ' 个发射器。勾选要修改的字段并填写新值，未勾选的字段保持不动。';
    $('#emBatchGrid').innerHTML = buildEmitterBatchGrid(ems);
    $('#emBatchModal').hidden = false;
    const body = $('#emBatchModal .modal-body');
    if (body) body.scrollTop = 0;
    const grid = $('#emBatchGrid');
    if (grid) grid.scrollTop = 0;
  }

  function closeEmitterBatchModal() {
    const m = $('#emBatchModal');
    if (m) m.hidden = true;
  }

  function batchFieldLabel(key) {
    if (key === 'color') return '颜色';
    const b = BATCH_BOOL_FIELDS.find(function (f) { return f.key === key; });
    if (b) return b.label;
    return FIELDS[key] ? FIELDS[key].label : key;
  }

  function applyEmitterBatch() {
    const ems = checkedEmitterList();
    if (!ems.length) { toast('没有选中的发射器'); return; }
    const grid = $('#emBatchGrid');
    if (!grid) return;
    const boxes = Array.prototype.slice.call(grid.querySelectorAll('[data-batch-enable]:checked'));
    if (!boxes.length) { toast('至少勾选一个要修改的字段'); return; }
    const updates = {};
    for (const cb of boxes) {
      const key = cb.dataset.batchEnable;
      const valEl = grid.querySelector('[data-batch-value="' + key + '"]');
      if (!valEl) continue;
      const label = batchFieldLabel(key);
      if (BATCH_BOOL_FIELDS.some(function (f) { return f.key === key; })) {
        if (valEl.value !== 'true' && valEl.value !== 'false') {
          toast('请为「' + label + '」选择开或关');
          return;
        }
        updates[key] = valEl.value === 'true';
      } else if (key === 'color') {
        if (!/^#[0-9a-f]{6}$/i.test(valEl.value)) {
          toast('颜色格式不对');
          return;
        }
        updates[key] = valEl.value;
      } else {
        const f = FIELDS[key];
        if (!f) continue;
        if (String(valEl.value).trim() === '') {
          toast('请填写「' + label + '」的数值');
          return;
        }
        const v = Number(valEl.value);
        if (!Number.isFinite(v)) {
          toast('「' + label + '」不是有效数字');
          return;
        }
        updates[key] = clamp(v, f.min, f.max);
      }
    }
    const keys = Object.keys(updates);
    if (!keys.length) { toast('没有可应用的字段'); return; }
    snapshot();
    for (const em of ems) {
      for (const key of keys) em[key] = updates[key];
      if (Object.prototype.hasOwnProperty.call(updates, 'speed') &&
          !Object.prototype.hasOwnProperty.call(updates, 'speedAuto')) {
        em.speedAuto = false;
      }
    }
    recomputeAutoSpeeds(curEnc());
    sim.syncEmitters();
    closeEmitterBatchModal();
    renderPatternList();
    renderInspector(true);
    renderStageChrome();
    markDirty();
    toast('已批量修改 ' + ems.length + ' 个发射器（' + keys.length + ' 个字段）');
  }

  function changeEmitterType(type) {
    const p = curPat();
    const old = curEm();
    if (!old) return;
    const i = p.emitters.findIndex(function (e) { return e.id === old.id; });
    snapshot();
    /* 时间 / 颜色 / 启用这类每个类型都有的字段原样带过去；新类型不支持的字段回到默认值，
     * 免得带过去一个用不上的值，导出时多一条警告 */
    const keep = {
      id: old.id,
      name: D.TYPE_LABEL[type] + ' ' + (i + 1),
      start: old.start,
      duration: old.duration,
      interval: old.interval,
      color: old.color,
      enabled: old.enabled
    };
    if (!TYPE_NO_COUNT[type]) {
      const max = COUNT_MAX[type];
      keep.count = max ? Math.min(old.count, max) : old.count;   /* 48 颗的环换成闪电（最多 16 道）不能原样带过去 */
    }
    if (!TYPE_NO_SPEED[type]) { keep.speed = old.speed; keep.speedAuto = old.speedAuto; }
    if (!TYPE_NO_CHARGE[type]) keep.charge = old.charge;
    if (!TYPE_NO_BULLET[type]) { keep.size = old.size; keep.life = old.life; }
    if (TYPE_USES_OFFSET[type]) { keep.offsetX = old.offsetX; keep.offsetY = old.offsetY; }

    const fresh = D.newEmitter(type, keep);
    syncWallGeometry(fresh);
    p.emitters[i] = fresh;
    state.emId = fresh.id;
    recomputeAutoSpeeds(curEnc());
    sim.syncEmitters();
    renderInspector(true);
    renderPatternList();
    markDirty();
    toast('已换成' + D.TYPE_LABEL[type] + '：通用字段保留，其余按新类型重置', 2400);
  }

  /* ---------------- 检视器事件 ---------------- */

  /* 把预览里的玩家放回当前段的出生点；段没开启就回项目默认站位 */
  function syncPlayerToSpawnPoint() {
    const p = curPat();
    if (!p || !sim) return;
    const pt = p.spawnOn && p.playerSpawn ? p.playerSpawn : { x: D.PLAYER.startX, y: D.PLAYER.startY };
    sim.player.x = clamp(pt.x, D.PLAYER.minX, D.PLAYER.maxX);
    sim.player.y = clamp(pt.y, D.PLAYER.minY, D.PLAYER.maxY);
    if (sim.playerVel) { sim.playerVel.x = 0; sim.playerVel.y = 0; }
    if (sim._knock) sim._knock.t = 0;
  }

  function setEmitterNumber(key, value, source) {
    const e = curEm();
    if (!e) return;
    const f = fieldRange(e, key);
    if (String(value).trim() === '') return;   /* 正在删数字：先不动模型，等填完 */
    let v = Number(value);
    if (!Number.isFinite(v)) return;
    if (f) v = clamp(v, f.min, f.max);
    e[key] = v;
    const host = $('#inspector');
    const twinType = source === 'range' ? 'number' : 'range';
    const twin = host.querySelector('input[type="' + twinType + '"][data-k="' + key + '"]');
    if (twin) twin.value = v;
    if (key === 'speed') {
      e.speedAuto = false;
      const box = host.querySelector('input[type="checkbox"][data-k="speedAuto"]');
      if (box) box.checked = false;
    }
    markDirty();
  }

  function onInspectorInput(ev) {
    const t = ev.target;
    if (!t || !t.dataset) return;
    /* 面板里的改动也要能 Ctrl+Z（snapshot 自带 600ms 节流，拖滑杆只会记一条） */
    snapshot();

    if (t.id === 'patName') {
      const p = curPat();
      p.name = t.value;
      /* 手动改过的段名从此不再被自动编号覆盖 */
      p.nameLocked = true;
      renderPatternList();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'patNote') {
      curPat().note = t.value;
      markDirty();
      return;
    }
    if (t.id === 'patRaw') {
      markDirty();
      return;
    }
    if (t.id === 'patColor') {
      const p = curPat();
      p.color = t.value;
      markDirty();
      return;
    }
    if (t.id === 'bossX' || t.id === 'bossY') {
      const p = curPat();
      const v = Number(t.value);
      if (!Number.isFinite(v)) return;
      const nx = t.id === 'bossX' ? clamp(v, BOSS_MIN, BOSS_MAX_X) : p.boss.x;
      const ny = t.id === 'bossY' ? clamp(v, BOSS_MIN, BOSS_MAX_Y) : p.boss.y;
      p.boss = { x: nx, y: ny };
      sim.setBoss(nx, ny);
      markDirty();
      return;
    }
    if (t.id === 'spawnX' || t.id === 'spawnY') {
      const p = curPat();
      const v = Number(t.value);
      if (!Number.isFinite(v)) return;
      const nx = t.id === 'spawnX' ? clamp(v, D.PLAYER.minX, D.PLAYER.maxX) : p.playerSpawn.x;
      const ny = t.id === 'spawnY' ? clamp(v, D.PLAYER.minY, D.PLAYER.maxY) : p.playerSpawn.y;
      p.playerSpawn = { x: nx, y: ny };
      if (p.spawnOn) syncPlayerToSpawnPoint();
      renderPatternList();
      markDirty();
      return;
    }
    if (t.id === 'godotId') {
      curEnc().godot.id = t.value.trim();
      markDirty();
      return;
    }
    if (t.id === 'godotName') {
      const enc = curEnc();
      enc.name = t.value;
      enc.godot.name = t.value;
      renderTabs();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'godotAccent') {
      const enc = curEnc();
      enc.godot.accent = t.value;
      enc.theme = t.value;
      renderTabs();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'godotField') {
      curEnc().godot.field = t.value;
      markDirty();
      return;
    }
    if (t.id === 'godotStats' || t.id === 'emExtra' || t.id === 'emPositions' || t.id === 'emHammerPoints') {
      markDirty();
      return;
    }
    if (t.id === 'godotHp') {
      const v = Number(t.value);
      if (!Number.isFinite(v)) return;
      curEnc().godot.hp = clamp(Math.round(v), 1, 9999);
      markDirty();
      return;
    }
    if (t.id === 'godotRequires') {
      markDirty();
      return;
    }

    const k = t.dataset.k;
    if (!k) return;
    if (k === 'name') {
      const e = curEm();
      if (!e) return;
      e.name = t.value;
      const row = findEmRow(e.id);
      if (row) { const nameEl = row.querySelector('.em-name'); if (nameEl) nameEl.textContent = t.value; }
      markDirty();
      return;
    }
    if (k === 'color') {
      const e = curEm();
      if (!e) return;
      e.color = t.value;
      const row = findEmRow(e.id);
      const dot = row ? row.querySelector('.em-dot') : null;
      if (dot) { dot.style.color = t.value; dot.style.background = t.value; }
      markDirty();
      return;
    }
    if (t.type === 'range') { setEmitterNumber(k, t.value, 'range'); return; }
    if (t.type === 'number') { setEmitterNumber(k, t.value, 'number'); return; }
  }

  function onInspectorChange(ev) {
    const t = ev.target;
    if (!t || !t.dataset) return;
    if (t.classList && t.classList.contains('em-check')) {
      const id = t.dataset.checkEmid;
      if (!id) return;
      if (t.checked) {
        if (state.checkedEms.indexOf(id) < 0) state.checkedEms.push(id);
      } else {
        state.checkedEms = state.checkedEms.filter(function (x) { return x !== id; });
      }
      const row = t.closest('.em-row');
      if (row) row.classList.toggle('checked', t.checked);
      updateEmitterBulkControls();
      return;
    }
    const k = t.dataset.k;
    snapshot();

    if (t.id === 'patName') {
      const p = curPat();
      if (String(t.value || '').trim()) return;
      /* 清空段名 = 交回自动命名 */
      p.nameLocked = false;
      syncPatternNames(curEnc());
      t.value = p.name;
      renderPatternList();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'patOnce') {
      const p = curPat();
      p.once = !!t.checked;
      /* 一次性弹幕放完就停：预览也得跟着不循环 */
      sim.setLoop(state.loop && !state.sequence);
      renderPatternList();
      updatePlayButton();
      markDirty();
      return;
    }
    if (t.id === 'spawnOn') {
      const p = curPat();
      p.spawnOn = !!t.checked;
      const sx = $('#spawnX');
      const sy = $('#spawnY');
      if (sx) sx.disabled = !p.spawnOn;
      if (sy) sy.disabled = !p.spawnOn;
      syncPlayerToSpawnPoint();
      renderPatternList();
      updateToolHint();
      markDirty();
      return;
    }
    if (t.id === 'godotHp') {
      const g = curEnc().godot;
      const v = clamp(Math.round(Number(t.value) || 1), 1, 9999);
      t.value = v;
      g.hp = v;
      markDirty();
      return;
    }
    if (t.id === 'godotMode') {
      curEnc().godot.mode = t.value === 'chase' ? 'chase' : 'loop';
      markDirty();
      return;
    }
    if (t.id === 'godotAfter') {
      curEnc().godot.afterPlayerTurn = t.value === 'player_reset' ? 'player_reset' : 'boss_swap';
      markDirty();
      return;
    }
    if (t.id === 'godotRequires') {
      const g = curEnc().godot;
      g.requires = parseRequires(t.value);
      t.value = g.requires.join(', ');
      markDirty();
      return;
    }
    if (t.id === 'patRaw') {
      const p = curPat();
      const rawText = t.value.trim();
      if (!rawText) {
        p.rawActions = [];
        markDirty();
        return;
      }
      try {
        const arr = JSON.parse(rawText);
        if (!Array.isArray(arr)) throw new Error('需要 JSON 数组');
        p.rawActions = arr;
        t.value = JSON.stringify(arr);
        markDirty();
      } catch (err) {
        toast('段级特殊动作 JSON 格式不对：' + (err && err.message ? err.message : err));
      }
      return;
    }
    if (t.id === 'godotId') {
      const g = curEnc().godot;
      g.id = t.value.trim();
      const mono = $('#inspector .sec-head .mono');
      if (mono) mono.textContent = g.id;
      markDirty();
      return;
    }
    if (t.id === 'godotName') {
      const enc = curEnc();
      enc.name = t.value;
      enc.godot.name = t.value;
      renderTabs();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'godotAccent') {
      const enc = curEnc();
      enc.godot.accent = t.value;
      enc.theme = t.value;
      renderTabs();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'godotField') {
      curEnc().godot.field = t.value;
      markDirty();
      return;
    }
    if (t.id === 'godotKind') {
      const enc = curEnc();
      const gk = ['normal', 'elite', 'boss'].indexOf(t.value) >= 0 ? t.value : 'normal';
      enc.godot.kind = gk;
      enc.kind = gk === 'normal' ? 'mob' : gk;
      renderTabs();
      renderEncounterCard();
      renderStageChrome();
      markDirty();
      return;
    }
    if (t.id === 'godotStats') {
      const g = curEnc().godot;
      const rawText = t.value.trim();
      if (!rawText) {
        g.stats = {};
        recomputeAutoSpeeds(curEnc());
        loadSim();
        renderStageChrome();
        renderInspector(true);
        markDirty();
        return;
      }
      try {
        const obj = JSON.parse(rawText);
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('需要 JSON 对象');
        const stats = {};
        for (const key of Object.keys(obj)) {
          const v = obj[key];
          if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') stats[key] = v;
        }
        g.stats = stats;
        t.value = Object.keys(stats).length ? JSON.stringify(stats) : '';
        recomputeAutoSpeeds(curEnc());
        loadSim();
        renderStageChrome();
        renderInspector(true);
        markDirty();
      } catch (err) {
        toast('数值覆盖 JSON 格式不对：' + (err && err.message ? err.message : err));
      }
      return;
    }
    if (t.id === 'emExtra') {
      const e = curEm();
      if (!e) return;
      const rawText = t.value.trim();
      if (!rawText) {
        e.extra = {};
        markDirty();
        return;
      }
      try {
        const obj = JSON.parse(rawText);
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('需要 JSON 对象');
        e.extra = obj;
        t.value = JSON.stringify(obj, null, 2);
        markDirty();
      } catch (err) {
        toast('额外剧本字段 JSON 格式不对：' + (err && err.message ? err.message : err));
      }
      return;
    }
    if (t.id === 'emPositions') {
      const e = curEm();
      if (!e) return;
      try {
        const arr = JSON.parse(t.value.trim() || '[]');
        if (!Array.isArray(arr)) throw new Error('需要数组');
        e.positions = arr;
        t.value = JSON.stringify(arr);
        markDirty();
      } catch (err) {
        toast('positions JSON 格式不对：' + (err && err.message ? err.message : err));
      }
      return;
    }
    if (t.id === 'emHammerPoints') {
      const e = curEm();
      if (!e) return;
      try {
        const arr = JSON.parse(t.value.trim() || '[]');
        if (!Array.isArray(arr)) throw new Error('需要数组');
        e.points = arr;
        t.value = JSON.stringify(arr);
        markDirty();
      } catch (err) {
        toast('重锤多边形 points JSON 格式不对：' + (err && err.message ? err.message : err));
      }
      return;
    }

    if (k === 'type' && t.tagName === 'SELECT') {
      changeEmitterType(t.value);
      return;
    }
    if (k === 'shape' && t.tagName === 'SELECT') {
      const e = curEm();
      if (!e) return;
      e.shape = t.value;
      markDirty();
      return;
    }
    if (k === 'enabled' || k === 'aim' || k === 'speedAuto') {
      const e = curEm();
      if (!e) return;
      e[k] = !!t.checked;
      const row = findEmRow(e.id);
      if (row) row.classList.toggle('off', !e.enabled);
      if (k === 'speedAuto') {
        /* 勾上就按敌人基础速度重算预览值，取消勾选则保留当前数字 */
        recomputeAutoSpeeds(curEnc());
        sim.syncEmitters();
        renderInspector(true);
      } else if (k === 'aim' && e.type === 'wall') {
        renderInspector(true);   /* 朝玩家时不需要角度，字段要跟着收起 / 展开 */
      }
      markDirty();
      return;
    }
    if (t.classList && t.classList.contains('num')) {
      const e = curEm();
      if (!e) return;
      const f = fieldRange(e, k);
      if (!f) return;
      if (String(t.value).trim() === '') { t.value = e[k]; return; }   /* 清空就还原，别把空当成 0 */
      let v = clamp(Number(t.value) || 0, f.min, f.max);
      t.value = v;
      e[k] = v;
      const slider = $('#inspector input[type="range"][data-k="' + k + '"]');
      if (slider) slider.value = v;
      markDirty();
      return;
    }
    if (t.id === 'bossX' || t.id === 'bossY') {
      const p = curPat();
      const v = Number(t.value);
      if (!Number.isFinite(v)) return;
      t.value = t.id === 'bossX' ? clamp(v, BOSS_MIN, BOSS_MAX_X) : clamp(v, BOSS_MIN, BOSS_MAX_Y);
      p.boss = { x: t.id === 'bossX' ? Number(t.value) : p.boss.x, y: t.id === 'bossY' ? Number(t.value) : p.boss.y };
      sim.setBoss(p.boss.x, p.boss.y);
      markDirty();
    }
  }

  function onInspectorClick(ev) {
    const target = ev.target;

    if (target.closest('.em-check')) return;

    const bossAct = target.closest('[data-boss-act]');
    if (bossAct) { centerBoss(); return; }

    const emBulk = target.closest('[data-em-bulk]');
    if (emBulk) {
      const act = emBulk.dataset.emBulk;
      if (act === 'all') toggleAllEmitters();
      else if (act === 'edit') openEmitterBatchModal();
      else if (act === 'del') bulkDeleteEmitters();
      else if (act === 'copy') copyEmitters();
      else if (act === 'paste') pasteEmitters();
      return;
    }

    const pathAct = target.closest('[data-path-act]');
    if (pathAct) {
      const e = curEm();
      if (!e || e.type !== 'path') return;
      if (pathAct.dataset.pathAct === 'redraw') {
        state.redrawId = e.id;
        setTool('draw');
        toast('在画布上重画这条轨迹');
      } else if (pathAct.dataset.pathAct === 'reverse') {
        snapshot();
        e.path.reverse();
        e.pathRev = (e.pathRev || 0) + 1;
        markDirty();
        renderInspector(true);
        toast('轨迹已反向');
      }
      return;
    }

    const patAct = target.closest('[data-pat-act]');
    if (patAct) {
      const act = patAct.dataset.patAct;
      if (act === 'up') movePattern(-1);
      else if (act === 'down') movePattern(1);
      else if (act === 'dup') { const ref = curRef(); dupPattern(state.patId, ref.round, ref.step); }
      return;
    }

    const swatch = target.closest('[data-pat-color]');
    if (swatch) {
      snapshot();
      const p = curPat();
      p.color = swatch.dataset.patColor;
      $('#patColor').value = p.color;
      markDirty();
      return;
    }

    const emAct = target.closest('[data-em-act]');
    if (emAct) {
      const row = emAct.closest('[data-emid]');
      if (!row) return;
      const id = row.dataset.emid;
      const act = emAct.dataset.emAct;
      if (act === 'up') moveEmitter(id, -1);
      else if (act === 'down') moveEmitter(id, 1);
      else if (act === 'dup') dupEmitter(id);
      else if (act === 'del') deleteEmitter(id);
      return;
    }

    const addEm = target.closest('[data-add-em]');
    if (addEm) { addEmitter(addEm.dataset.addEm); return; }

    const emSwatch = target.closest('[data-color]');
    if (emSwatch) {
      const e = curEm();
      if (!e) return;
      snapshot();
      e.color = emSwatch.dataset.color;
      renderInspector(true);
      markDirty();
      return;
    }

    const row = target.closest('.em-row[data-emid]');
    if (row) {
      state.emId = row.dataset.emid;
      renderInspector(true);
      requestAnimationFrame(focusEmitterPanel);
    }
  }

  /* ---------------- 顶栏 / 左栏事件 ---------------- */

  function bindUI() {
    $('#encounterTabs').addEventListener('click', function (ev) {
      const add = ev.target.closest('[data-add-enc]');
      if (add) { addEncounter(); return; }
      const chip = ev.target.closest('[data-eid]');
      if (chip) selectEncounter(chip.dataset.eid);
    });

    $('#patternList').addEventListener('click', function (ev) {
      if (ev.target.closest('.pat-check')) return;
      const roundAct = ev.target.closest('[data-round-act]');
      if (roundAct) {
        const group = roundAct.closest('.round-group');
        if (group) roundAction(Number(group.dataset.round), roundAct.dataset.roundAct);
        return;
      }
      if (ev.target.closest('#btnAddRound')) { addRound(); return; }
      const row = ev.target.closest('.pat-row');
      if (!row) return;
      const ri = Number(row.dataset.round);
      const step = Number(row.dataset.step);
      const act = ev.target.closest('[data-act]');
      if (act) {
        const a = act.dataset.act;
        if (a === 'up') moveRef(ri, step, -1);
        else if (a === 'down') moveRef(ri, step, 1);
        else if (a === 'dup') dupPattern(row.dataset.pid, ri, step);
        else if (a === 'del') { if (ri < 0) deletePattern(row.dataset.pid); else removeRef(ri, step); }
        return;
      }
      /* 第二次点击就是双击：第一次点击已经把这一段选中，这里直接进行内改名 */
      if (ev.detail >= 2) { startPatternRename(row); return; }
      selectPattern(row.dataset.pid, ri);
    });

    $('#patternList').addEventListener('change', function (ev) {
      const onceBox = ev.target.closest('[data-round-once]');
      if (onceBox) {
        const ri = Number(onceBox.dataset.roundOnce);
        const enc = curEnc();
        ensureRoundMeta(enc);
        if (!Number.isInteger(ri) || ri < 0 || ri >= enc.godot.rounds.length) return;
        snapshot();
        enc.godot.roundOnce[ri] = !!onceBox.checked;
        enc.godot.roundOnceDefined = true;
        if (state.seqSpentRounds) delete state.seqSpentRounds[ri];
        markDirty();
        toast('回合 ' + (ri + 1) + (onceBox.checked ? '：本场只选中一次' : '：不再限制次数'));
        return;
      }
      const modeSel = ev.target.closest('[data-round-mode]');
      if (modeSel) {
        const ri = Number(modeSel.dataset.roundMode);
        const enc = curEnc();
        ensureRoundMeta(enc);
        if (!Number.isInteger(ri) || ri < 0 || ri >= enc.godot.rounds.length) return;
        snapshot();
        const v = modeSel.value === 'chase' || modeSel.value === 'loop' ? modeSel.value : '';
        enc.godot.roundModes[ri] = v;
        enc.godot.roundModesDefined = true;
        markDirty();
        toast('回合 ' + (ri + 1) + ' 模式：' + (v === 'chase' ? 'chase 追猎' : (v === 'loop' ? 'loop 循环' : '沿用敌人模式')));
        return;
      }
      const cb = ev.target.closest('.pat-check');
      if (!cb) return;
      const id = cb.dataset.checkPid;
      if (cb.checked) {
        if (state.checkedPats.indexOf(id) < 0) state.checkedPats.push(id);
      } else {
        state.checkedPats = state.checkedPats.filter(function (x) { return x !== id; });
      }
      /* 同一段弹幕可能出现在好几个回合里：其它几处的勾选框跟着一起变 */
      $$('#patternList .pat-row').forEach(function (row) {
        const box = row.querySelector('.pat-check');
        if (!box || box.dataset.checkPid !== id) return;
        box.checked = cb.checked;
        row.classList.toggle('checked', cb.checked);
      });
      updateBulkControls();
    });

    function isDraggedRow(row) {
      const d = state.dragRef;
      return !!d && Number(row.dataset.round) === d.round && Number(row.dataset.step) === d.step;
    }

    $('#patternList').addEventListener('dragstart', function (ev) {
      const handle = ev.target.closest('.pat-drag');
      if (!handle) return;
      const row = handle.closest('.pat-row');
      if (!row) return;
      state.dragRef = {
        round: Number(row.dataset.round),
        step: Number(row.dataset.step),
        index: Number(row.dataset.index),
        pid: row.dataset.pid
      };
      row.classList.add('dragging');
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        try { ev.dataTransfer.setData('text/plain', row.dataset.pid); } catch (err) { /* ignore */ }
      }
    });

    $('#patternList').addEventListener('dragover', function (ev) {
      if (!state.dragRef) return;
      const row = ev.target.closest('.pat-row');
      const group = ev.target.closest('.round-group');
      /* "未编排"那一组只出不进 */
      if (!group || Number(group.dataset.round) < 0) return;
      if (row && !isDraggedRow(row)) {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        const rect = row.getBoundingClientRect();
        const before = ev.clientY < rect.top + rect.height / 2;
        $$('#patternList .pat-row').forEach(function (r) {
          if (r !== row) r.classList.remove('drop-before', 'drop-after');
        });
        $$('#patternList .round-group').forEach(function (g) { g.classList.remove('drop-into'); });
        row.classList.toggle('drop-before', before);
        row.classList.toggle('drop-after', !before);
        return;
      }
      if (row) { row.classList.remove('drop-before', 'drop-after'); return; }
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
      $$('#patternList .pat-row').forEach(function (r) { r.classList.remove('drop-before', 'drop-after'); });
      $$('#patternList .round-group').forEach(function (g) { if (g !== group) g.classList.remove('drop-into'); });
      group.classList.add('drop-into');
    });

    $('#patternList').addEventListener('drop', function (ev) {
      const drag = state.dragRef;
      if (!drag) return;
      const group = ev.target.closest('.round-group');
      if (!group) return;
      const toRound = Number(group.dataset.round);
      if (toRound < 0) return;
      const row = ev.target.closest('.pat-row');
      let toStep = -1;
      let after = false;
      if (row && !isDraggedRow(row)) {
        const rect = row.getBoundingClientRect();
        toStep = Number(row.dataset.step);
        after = ev.clientY >= rect.top + rect.height / 2;
      }
      ev.preventDefault();
      endPatternDrag();
      moveRefTo(drag, toRound, toStep, after);
    });

    $('#patternList').addEventListener('dragend', function () {
      endPatternDrag();
    });

    $('#encounterCard').addEventListener('input', function (ev) {
      const t = ev.target;
      if (t.id === 'encName') {
        const enc = curEnc();
        enc.name = t.value;
        if (enc.godot) enc.godot.name = t.value;
        renderTabs();
        renderStageChrome();
        markDirty();
      } else if (t.id === 'encNote') {
        curEnc().note = t.value;
        markDirty();
      }
    });

    $('#encounterCard').addEventListener('click', function (ev) {
      const kind = ev.target.closest('[data-kind]');
      if (kind) {
        snapshot();
        const enc = curEnc();
        enc.kind = kind.dataset.kind;
        const gk = enc.kind === 'mob' ? 'normal' : enc.kind;
        enc.godot.kind = gk;
        enc.godot.accent = SG.accentForKind(gk);
        enc.godot.field = SG.defaultField(gk);
        enc.theme = enc.godot.accent;
        renderTabs();
        renderEncounterCard();
        renderInspector(true);
        renderStageChrome();
        markDirty();
        return;
      }
      if (ev.target.closest('#btnEncDel')) { deleteEncounter(); return; }
      if (ev.target.closest('#btnEncUp')) { moveEncounter(-1); return; }
      if (ev.target.closest('#btnEncDown')) { moveEncounter(1); return; }
    });

    $('#inspector').addEventListener('input', onInspectorInput);
    $('#inspector').addEventListener('change', onInspectorChange);
    $('#inspector').addEventListener('click', onInspectorClick);

    const stageCanvas = $('#stageCanvas');
    stageCanvas.addEventListener('pointerdown', onStageDown);
    window.addEventListener('pointermove', onStageMove);
    window.addEventListener('pointerup', onStageUp);
    window.addEventListener('pointercancel', onStageUp);

    $('.stage-tools').addEventListener('click', function (ev) {
      const btn = ev.target.closest('[data-tool]');
      if (btn) {
        if (btn.dataset.tool === 'draw') {
          state.redrawId = null;
          setTool('draw');
          toast('按住左键画线，松手生成轨迹弹');
        } else {
          setTool('move');
        }
        return;
      }
      if (ev.target.closest('#btnBossCenter')) centerBoss();
    });

    $('#btnAddPattern').addEventListener('click', function () { addPattern(); });
    $('#btnPatSelectAll').addEventListener('click', toggleAllPatterns);
    $('#btnBulkDelete').addEventListener('click', bulkDeletePatterns);
    $('#btnPlay').addEventListener('click', function (ev) { ev.currentTarget.blur(); togglePlay(); });
    $('#btnReset').addEventListener('click', function () { resetSim(); });
    $('#btnClear').addEventListener('click', function () { sim.clearBullets(); toast('已清空子弹'); });

    $('#speedSeg').addEventListener('click', function (ev) {
      const b = ev.target.closest('[data-speed]');
      if (!b) return;
      state.speed = Number(b.dataset.speed);
      syncTransport();
    });

    $('#chkLoop').addEventListener('change', function (ev) {
      state.loop = ev.target.checked;
      sim.setLoop(state.loop && !state.sequence);
    });
    $('#chkGod').addEventListener('change', function (ev) {
      state.god = ev.target.checked;
      sim.setGod(state.god);
    });
    $('#chkHitbox').addEventListener('change', function (ev) {
      state.hitbox = ev.target.checked;
    });
    $('#chkSequence').addEventListener('change', function (ev) {
      state.sequence = ev.target.checked;
      sim.setLoop(state.loop && !state.sequence);
      state.advTimer = 0;
      resetSequence();
      if (state.sequence) {
        const encNow = curEnc();
        ensureRoundMeta(encNow);
        const rr = curRef();
        if (rr.round >= 0 && roundIsOnce(encNow, rr.round)) state.seqSpentRounds[rr.round] = true;
        toast('连播本敌人：按回合表播，播完接下一段');
      }
    });

    $('#btnExport').addEventListener('click', exportJSON);
    $('#btnImport').addEventListener('click', function () { $('#fileInput').click(); });
    $('#fileInput').addEventListener('change', importFile);
    $('#btnRestore').addEventListener('click', function () {
      if (!confirm('用 巅峰之作_战斗 的 5 只正式敌人快照覆盖当前工坊？此操作可用 Ctrl+Z 撤销。')) return;
      const backed = backupData('恢复样张前');
      refreshBackupButton();
      snapshot(true);
      state.data = normalizeData(clone(DEFAULT_DATA));
      resetSequence();
      state.roundIndex = 0;
      ensureSelection();
      loadSim();
      renderAll();
      markDirty();
      toast(backed ? '已恢复工程快照（之前的内容已自动备份）' : '已恢复工程快照（自动备份没存上，存储可能满了）', 2600);
    });
    $('#btnRestoreBak').addEventListener('click', restoreBackup);

    $('#btnHelp').addEventListener('click', function () { $('#helpModal').hidden = false; });
    $('#helpModal').addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) $('#helpModal').hidden = true;
    });

    $('#btnScript').addEventListener('click', openScriptModal);
    $('#btnImportGd').addEventListener('click', function () { $('#gdInput').click(); });
    $('#gdInput').addEventListener('change', importGdFiles);
    $$('#scriptModal [data-close-script]').forEach(function (el) {
      el.addEventListener('click', closeScriptModal);
    });
    $$('#emBatchModal [data-close-embatch]').forEach(function (el) {
      el.addEventListener('click', closeEmitterBatchModal);
    });
    $('#btnEmBatchApply').addEventListener('click', applyEmitterBatch);
    $('#scriptFormat').addEventListener('change', renderScriptOutput);
    $('#scriptW').addEventListener('input', renderScriptOutput);
    $('#scriptH').addEventListener('input', renderScriptOutput);
    $('#scriptCopy').addEventListener('click', function () { copyText($('#scriptOutput').value); });
    $('#scriptDownload').addEventListener('click', downloadScript);

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    /* 关页面 / 刷新前把还没落盘的改动写进去，不然最后 0.45 秒的编辑会丢 */
    window.addEventListener('beforeunload', function () {
      if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
    });

    /* 暂停时只有画面可能变了才重画：任何输入都算"变了" */
    ['input', 'change', 'click', 'pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (name) {
      document.addEventListener(name, function () { drawDirty = true; }, true);
    });
    window.addEventListener('resize', function () { drawDirty = true; });
    window.addEventListener('blur', function () {
      for (const k in keys) keys[k] = false;
      state.dashRequest = false;
      if (state.playing) togglePlay(false);
    });
  }

  /* ---------------- 播放控制 ---------------- */

  function togglePlay(force) {
    const next = force == null ? !state.playing : !!force;
    if (next && sim.finished && !sim.loop) {
      sim.reset();
      state.acc = 0;
    }
    state.playing = next;
    $('#stagePaused').classList.toggle('show', !next);
    updatePlayButton();
  }

  function resetSim() {
    sim.reset();
    state.acc = 0;
    state.advTimer = 0;
    if (!state.playing) togglePlay(true);
  }

  /* 只有真正打字的地方才叫"正在输入"：滑杆 / 勾选框 / 颜色块不该吞掉 Ctrl+Z 和 WASD */
  function isTyping(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'textarea' || tag === 'select') return true;
    if (el.isContentEditable) return true;
    if (tag !== 'input') return false;
    const type = (el.type || 'text').toLowerCase();
    return ['range', 'checkbox', 'radio', 'color', 'button'].indexOf(type) < 0;
  }

  function onKeyDown(ev) {
    const typing = isTyping(ev.target);

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      if (typing) return; // 输入框内交给浏览器做文本撤销
      ev.preventDefault();
      if (ev.shiftKey) redo(); else undo();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
      ev.preventDefault();
      redo();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      exportJSON();
      return;
    }
    if (ev.key === 'Escape') {
      if (state.drag || state.tool === 'draw') {
        cancelStageInteraction();
        toast('已取消');
      }
      $('#helpModal').hidden = true;
      $('#scriptModal').hidden = true;
      $('#emBatchModal').hidden = true;
      return;
    }
    if (typing) return;

    const k = ev.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].indexOf(k) >= 0) {
      ev.preventDefault();
    }

    if (k === 'shift') { keys.shift = true; if (!ev.repeat) state.dashRequest = true; return; }
    if (k === ' ' || ev.code === 'Space') { togglePlay(); return; }
    if (k === 'r') { resetSim(); return; }
    if (k === 'c') { sim.clearBullets(); return; }
    if (k === 'h') { state.hitbox = !state.hitbox; $('#chkHitbox').checked = state.hitbox; toast(state.hitbox ? '判定点：开' : '判定点：关'); return; }
    if (k === 'g') { state.god = !state.god; sim.setGod(state.god); $('#chkGod').checked = state.god; toast(state.god ? '无敌：开' : '无敌：关'); return; }
    if (k === 'l') {
      state.loop = !state.loop;
      sim.setLoop(state.loop && !state.sequence);
      $('#chkLoop').checked = state.loop;
      toast(state.loop ? '循环：开' : '循环：关');
      return;
    }
    if (k === '1') { state.speed = 0.25; syncTransport(); return; }
    if (k === '2') { state.speed = 0.5; syncTransport(); return; }
    if (k === '3') { state.speed = 1; syncTransport(); return; }

    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
      keys[k] = true;
      $('#stageHint').classList.add('hide');
    }
  }

  function onKeyUp(ev) {
    const k = ev.key.toLowerCase();
    if (k === 'shift') { keys.shift = false; return; }
    keys[k] = false;
  }

  function inputState() {
    const dash = !!state.dashRequest;
    state.dashRequest = false;
    return {
      left: !!(keys.a || keys.arrowleft),
      right: !!(keys.d || keys.arrowright),
      up: !!(keys.w || keys.arrowup),
      down: !!(keys.s || keys.arrowdown),
      dash: dash
    };
  }

  /* ---------------- 弹幕剧本 ---------------- */

  function renderScriptOutput() {
    if ($('#scriptModal').hidden) return;
    const mode = $('#scriptFormat').value;
    const target = {
      w: clamp(Number($('#scriptW').value) || 640, 200, 2000),
      h: clamp(Number($('#scriptH').value) || 360, 200, 2000)
    };

    let text = '';
    let warnings = [];
    let stats = '';
    let downloadLabel = '下载 .gd';
    const gid = (curEnc().godot.id || curEnc().name || 'enemy').replace(/[\\/:*?"<>|]/g, '_');

    if (mode === 'file') {
      const res = SG.formatEnemyFile(curEnc(), { target: target });
      text = res.text;
      warnings = res.warnings;
      stats = res.id + '.gd · ' + curEnc().patterns.length + ' 段 · ' + res.actionCount + ' 个动作';
      downloadLabel = '下载 ' + res.id + '.gd';
    } else if (mode === 'dataJson') {
      const res = SG.formatDataJson(curEnc(), { target: target });
      text = res.text;
      warnings = res.warnings;
      stats = gid + ' · ' + curEnc().patterns.length + ' 段 · ' + res.actionCount + ' 个动作';
      downloadLabel = '下载 ' + gid + '.json';
    } else {
      const res = SG.formatAllJson(state.data.encounters, { target: target });
      text = res.text;
      warnings = res.warnings;
      stats = res.count + ' 个敌人 · ' + res.actionCount + ' 个动作';
      downloadLabel = '下载全部 DATA .json';
    }

    $('#scriptOutput').value = text;

    const warnHost = $('#scriptWarn');
    if (!warnings.length) {
      warnHost.innerHTML = '<div class="ok">全部动作都能对上，可以直接写回工程。</div>';
    } else {
      warnHost.innerHTML = warnings.map(function (w) {
        return '<div class="warn-line ' + w.level + '">' + esc(w.text) + '</div>';
      }).join('');
    }

    const skipped = warnings.filter(function (w) { return w.level === 'skip'; }).length;
    $('#scriptStats').textContent = stats + (skipped ? ' · ' + skipped + ' 项被跳过' : '') + ' · ' + target.w + '×' + target.h;
    $('#scriptDownload').textContent = downloadLabel;
  }

  function openScriptModal() {
    $('#scriptModal').hidden = false;
    $('#scriptFormat').value = 'file';
    $('#scriptW').value = 640;
    $('#scriptH').value = 360;
    renderScriptOutput();
  }

  function closeScriptModal() {
    $('#scriptModal').hidden = true;
  }

  function copyText(text) {
    const fallback = function () {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      toast(ok ? '已复制剧本' : '复制失败，请手动全选');
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制剧本'); }, fallback);
    } else {
      fallback();
    }
  }

  function downloadScript() {
    const mode = $('#scriptFormat').value;
    const isJson = mode !== 'file';
    const gid = (curEnc().godot.id || curEnc().name || 'enemy').replace(/[\\/:*?"<>|]/g, '_');
    let name;
    if (mode === 'file') name = gid + '.gd';
    else if (mode === 'dataJson') name = gid + '.json';
    else name = 'all_enemies_data.json';
    const blob = new Blob([$('#scriptOutput').value], { type: isJson ? 'application/json' : 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('已下载 ' + a.download);
  }

  /* ---------------- 历史 ---------------- */

  function undo() {
    if (!history.length) { toast('没有可撤销的操作'); return; }
    const cur = JSON.stringify(state.data);
    /* 栈里可能存着"改完之后"的状态（change 事件补记的），跳过它们，不然第一次 Ctrl+Z 看着没反应 */
    let next = history.pop();
    while (next === cur && history.length) next = history.pop();
    if (next === cur) { history.push(next); toast('没有可撤销的操作'); return; }
    redoStack.push(cur);
    applyData(next);
    toast('已撤销');
  }

  function redo() {
    if (!redoStack.length) { toast('没有可重做的操作'); return; }
    const cur = JSON.stringify(state.data);
    let next = redoStack.pop();
    while (next === cur && redoStack.length) next = redoStack.pop();
    if (next === cur) { redoStack.push(next); toast('没有可重做的操作'); return; }
    history.push(cur);
    applyData(next);
    toast('已重做');
  }

  /* ---------------- 导入导出 ---------------- */

  function exportJSON() {
    const text = JSON.stringify(state.data, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = 'danmaku-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('已导出 ' + a.download);
  }

  function importFile(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const raw = JSON.parse(String(reader.result));
        if (!raw || !Array.isArray(raw.encounters) || !raw.encounters.length) {
          toast('不是有效的弹幕工程文件');
          return;
        }
        snapshot(true);
        const backed = backupData('导入工程前');
        refreshBackupButton();
        state.data = normalizeData(raw);
        ensureSelection();
        loadSim();
        renderAll();
        markDirty();
        toast('导入成功：' + state.data.encounters.length + ' 关' + (backed ? '（之前的内容已自动备份）' : ''), 2600);
      } catch (err) {
        toast('导入失败：JSON 解析错误');
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  }

  /* 导入 巅峰之作_战斗/scripts/enemies/*.gd：按 id 覆盖或新增 */
  function importGdFiles(ev) {
    const files = Array.prototype.slice.call(ev.target.files || []);
    ev.target.value = '';
    if (!files.length) return;
    const jobs = files.map(function (file) {
      return new Promise(function (resolve) {
        const reader = new FileReader();
        reader.onload = function () {
          resolve({ id: file.name.replace(/\.gd$/i, ''), text: String(reader.result || '') });
        };
        reader.onerror = function () {
          resolve({ id: file.name.replace(/\.gd$/i, ''), text: '' });
        };
        reader.readAsText(file);
      });
    });
    Promise.all(jobs).then(function (list) {
      const parsed = SG.importEnemyFiles(list);
      if (!parsed.encounters.length) {
        const msg = parsed.warnings.length ? parsed.warnings[0].text : '没有读到有效的敌人文件';
        toast('导入失败：' + msg, 2600);
        return;
      }
      snapshot(true);
      const backed = backupData('导入 .gd 前');
      refreshBackupButton();
      let lastEnc = null;
      let added = 0;
      let replaced = 0;
      for (const rawEnc of parsed.encounters) {
        const enc = normalizeData({ encounters: [rawEnc] }).encounters[0];
        const idx = state.data.encounters.findIndex(function (e) {
          return e.godot && e.godot.id === enc.godot.id;
        });
        if (idx >= 0) {
          state.data.encounters[idx] = enc;
          replaced += 1;
        } else {
          state.data.encounters.push(enc);
          added += 1;
        }
        lastEnc = enc;
      }
      state.encId = lastEnc.id;
      state.patId = lastEnc.patterns[0].id;
      state.emId = lastEnc.patterns[0].emitters[0] ? lastEnc.patterns[0].emitters[0].id : null;
      resetSequence();
      state.roundIndex = 0;
      loadSim();
      renderAll();
      markDirty();
      let msg = '导入 .gd：新增 ' + added + ' 只，覆盖 ' + replaced + ' 只';
      if (parsed.warnings.length) {
        msg += '；有 ' + parsed.warnings.length + ' 条提示，详见控制台';
        console.warn('[弹幕工坊] 导入提示：', parsed.warnings);
      }
      if (backed) msg += '（之前的内容已自动备份）';
      toast(msg, 2800);
    });
  }

  /* ---------------- 主循环 ---------------- */

  function resetSequence() {
    state.seqPlayed = {};
    state.seqSpentRounds = {};
    state.seqStopped = false;
  }

  function roundIsOnce(enc, ri) {
    return !!(enc && enc.godot && Array.isArray(enc.godot.roundOnce) && enc.godot.roundOnce[ri] === true);
  }

  /* 从这个回合的 from 这一位往后找下一段能放的；不绕回（一轮放完就轮到下一个回合组）。
   * 已经放过的"一次性"段跳过。 */
  function playableStep(enc, ri, from) {
    const round = enc.godot.rounds[ri];
    if (!round || !round.length) return -1;
    for (let step = Math.max(0, from); step < round.length; step++) {
      const pat = enc.patterns[round[step]];
      if (!pat) continue;
      if (pat.once && state.seqPlayed[pat.id]) continue;
      return step;
    }
    return -1;
  }

  /* 连播：按回合表轮流走。每个回合组从前往后放一遍就换下一个还有得放的回合组；
   * 放过的一次性段跳过，已经选中过的一次性回合组（round_once）也跳过。 */
  function maybeAdvance(dt) {
    if (!state.sequence || state.seqStopped || !sim.finished) return;
    state.advTimer += dt;
    if (state.advTimer < 0.9) return;
    const enc = curEnc();
    const rounds = enc.godot.rounds;
    const cur = curPat();
    if (cur && cur.once) state.seqPlayed[cur.id] = true;
    const ref = curRef();
    const ri = ref.round >= 0 ? ref.round : Math.max(0, Math.min(state.roundIndex, rounds.length - 1));
    /* 当前回合组已经被选中：一次性回合组从这一刻起记为已用过 */
    if (ref.round >= 0 && roundIsOnce(enc, ri)) state.seqSpentRounds[ri] = true;
    let nextRound = ri;
    let nextStep = ref.round >= 0 ? playableStep(enc, ri, ref.step + 1) : playableStep(enc, ri, 0);
    if (nextStep < 0) {
      for (let k = 1; k <= rounds.length; k++) {
        const r = (ri + k) % rounds.length;
        if (roundIsOnce(enc, r) && state.seqSpentRounds[r]) continue;
        const s = playableStep(enc, r, 0);
        if (s >= 0) { nextRound = r; nextStep = s; break; }
      }
    }
    if (nextStep < 0) {
      state.seqStopped = true;
      toast('所有回合都放完了（一次性回合和一次性弹幕不会重放）', 1800);
      return;
    }
    if (roundIsOnce(enc, nextRound)) state.seqSpentRounds[nextRound] = true;
    const next = enc.patterns[rounds[nextRound][nextStep]];
    selectPattern(next.id, nextRound);
    toast(nextRound === ri ? '连播 → ' + next.name : '换到回合 ' + (nextRound + 1) + ' → ' + next.name, 1300);
  }

  function startLoop() {
    let last = performance.now();
    let hudClock = 0;
    let lastDraw = 0;
    const STEP = 1 / 120;

    function frame(now) {
      requestAnimationFrame(frame);
      const raw = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (raw > 0) state.fps = state.fps ? state.fps * 0.92 + (1 / raw) * 0.08 : 1 / raw;

      if (sim && state.playing) {
        state.acc += raw * state.speed;
        let steps = 0;
        while (state.acc >= STEP && steps < 40) {
          sim.update(STEP, inputState());
          state.acc -= STEP;
          steps += 1;
        }
        if (state.acc > 0.4) state.acc = 0.4;
        maybeAdvance(raw);
      }

      /* 暂停时没有新弹幕：只在界面动过之后重画，另外每半秒兜底重画一次（字体、布局变化之类） */
      if (sim && renderer && (state.playing || drawDirty || now - lastDraw > 500)) {
        drawDirty = false;
        lastDraw = now;
        const em = curEm();
        const patNow = curPat();
        const pathEmitter = (em && em.type === 'path' && state.tool !== 'draw') ? em : null;
        const angleEmitter = state.tool === 'move' ? angleEmitterFor(em) : null;
        renderer.draw(sim, {
          hitbox: state.hitbox,
          tool: state.tool,
          pathEmitter: pathEmitter,
          angleEmitter: angleEmitter,
          playerSpawn: (patNow && patNow.spawnOn && state.tool !== 'draw') ? patNow.playerSpawn : null,
          drawStroke: state.drawStroke,
          pathActive: state.pathActive
        });
      }

      hudClock += raw;
      if (hudClock > 0.1) {
        hudClock = 0;
        updateHud();
        updatePlayButton();
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    renderer = DanmakuRender.create($('#stageCanvas'));
    state.data = normalizeData(loadStored() || clone(DEFAULT_DATA));
    state.encId = state.data.encounters[0].id;
    state.patId = state.data.encounters[0].patterns[0].id;
    state.emId = state.data.encounters[0].patterns[0].emitters[0]
      ? state.data.encounters[0].patterns[0].emitters[0].id : null;

    sim = new D.Sim({ seed: 20260401 });
    bindUI();
    loadSim();
    renderAll();
    startLoop();
    refreshBackupButton();
    if (bootNotice) toast(bootNotice, 5200);
    // 给调试和自动化留一个入口（不影响正常使用）
    window.__DANMAKU__ = {
      get sim() { return sim; },
      get state() { return state; },
      get data() { return state.data; }
    };
    setTimeout(function () {
      const hint = $('#stageHint');
      if (hint) setTimeout(function () { hint.classList.add('hide'); }, 9000);
    }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
