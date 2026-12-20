/* =========================================================
 * 弹幕工坊 · 《巅峰之作_战斗》剧本适配
 * 目标工程：D:\work_on_use\巅峰之作_战斗
 *   - 每只敌人一个文件：scripts/enemies/<id>.gd，里面是 const DATA := {...}
 *   - 动作：aimed / snipe / fan / ring / wall / rain / lightning / laser / hammer / path / burst / swap / knock / arena
 *   - 通用字段：speed / pierce / high / charge / preview / track / shield / flashable / dir
 *
 * 这个文件同时负责：
 *   1) 把 GDScript 的 DATA 字面量解析成 JS（导入敌人 .gd）
 *   2) 把工坊里的发射器翻译成新版动作（导出）
 *   3) 输出 .gd / JSON
 * 纯逻辑，不碰 DOM，可以在 Node 里单测。
 * ========================================================= */
const DanmakuScriptGen = (function () {
  'use strict';
  const D = Danmaku;

  const TARGET = { w: 640, h: 360 };
  const ENEMY_KEYS = ['name', 'kind', 'accent', 'hp', 'mode', 'after_player_turn', 'afterPlayerTurn', 'field', 'requires', 'modules', 'rounds', 'routes', 'round_modes', 'round_once'];
  const SPEEDS = { bullet_speed: 210, fan_speed_ratio: 0.9, snipe_speed: 520 };
  const MAX_PER_EMITTER = 24;
  const MAX_ACTIONS = 90;
  const ACTION_LABELS = { aimed: '瞄准', fan: '扇形', ring: '环形', wall: '弹幕墙', snipe: '锁定弹', rain: '弹雨', lightning: '闪电', laser: '激光', hammer: '重锤', path: '轨迹', burst: '蓄力扇形', swap: '换边', knock: '击退', arena: '压场' };
  const ACTION_KEY_ORDER = ['t', 'do', 'count', 'spread', 'phase', 'speed', 'charge', 'lead', 'spacing', 'gap_index', 'gap_width', 'dir', 'pierce', 'high', 'pierce_middle', 'high_middle', 'pierce_all', 'high_all', 'preview', 'track', 'shield', 'flashable'];

  /* ---------------- 小工具 ---------------- */

  /* round_once：字符串逗号分隔（兼容数组）；true / 1 / yes / on 都算真，其余（含空项）算假。
   * 与游戏 enemy.gd 的 _parse_round_once 同一套规则。 */
  function parseRoundOnce(raw) {
    let parts = [];
    if (Array.isArray(raw)) parts = raw;
    else if (typeof raw === 'string') parts = raw.split(',');
    return parts.map(function (part) {
      const token = String(part == null ? '' : part).trim().toLowerCase();
      return token === '1' || token === 'true' || token === 'yes' || token === 'on';
    });
  }

  /* round_modes：字符串逗号分隔（兼容数组）；空项 = 沿用敌人的 mode。 */
  function parseRoundModes(raw) {
    let parts = [];
    if (Array.isArray(raw)) parts = raw;
    else if (typeof raw === 'string') parts = raw.split(',');
    return parts.map(function (part) {
      return String(part == null ? '' : part).trim().toLowerCase();
    });
  }

  /* 按回合数补全 / 截断；没写的项默认 false / 沿用。 */
  function normalizeRoundOnce(raw, count) {
    const list = parseRoundOnce(raw);
    const out = [];
    for (let i = 0; i < count; i++) out.push(list[i] === true);
    return out;
  }

  function normalizeRoundModes(raw, count) {
    const list = parseRoundModes(raw);
    const out = [];
    for (let i = 0; i < count; i++) {
      const m = list[i];
      out.push(m === 'chase' || m === 'loop' ? m : '');
    }
    return out;
  }

  /* 取整和"这个键要不要写出去"都跟模拟内核共用一份（js/sim.js），
   * 预览按 keyWritten 决定用不用敌人数值，导出按它决定写不写，两边才不会各算各的。 */
  const round = D.round;
  const sameVal = D.sameVal;
  const wantKey = D.keyWritten;
  function normDeg(a) { a = a % 360; return a < 0 ? a + 360 : a; }
  function isHex(s) { return typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s); }
  function colorToHex(c) {
    if (c && typeof c.hex === 'string' && isHex(c.hex)) return c.hex.toLowerCase();
    function ch(v) {
      v = Math.max(0, Math.min(1, Number(v) || 0));
      return ('0' + Math.round(v * 255).toString(16)).slice(-2);
    }
    return '#' + ch(c.r) + ch(c.g) + ch(c.b);
  }
  function hexToColor(hex) {
    const h = String(hex || '#8b5cf6').replace('#', '');
    return {
      r: round(parseInt(h.slice(0, 2), 16) / 255, 3),
      g: round(parseInt(h.slice(2, 4), 16) / 255, 3),
      b: round(parseInt(h.slice(4, 6), 16) / 255, 3)
    };
  }
  /* Color("#fb7185") / Color("#fff") / Color("#fb7185ff")：原样记住字面量，导出时写回同一个写法 */
  function colorFromHexString(s) {
    const m = /^#([0-9a-fA-F]{3,8})$/.exec(String(s || '').trim());
    if (!m) return null;
    let d = m[1];
    if (d.length === 3 || d.length === 4) {
      d = d.split('').map(function (c) { return c + c; }).join('');
    }
    if (d.length !== 6 && d.length !== 8) return null;
    return {
      __gd: 'Color',
      hex: '#' + d.toLowerCase(),
      r: round(parseInt(d.slice(0, 2), 16) / 255, 3),
      g: round(parseInt(d.slice(2, 4), 16) / 255, 3),
      b: round(parseInt(d.slice(4, 6), 16) / 255, 3),
      a: d.length === 8 ? round(parseInt(d.slice(6, 8), 16) / 255, 3) : 1
    };
  }
  function kindFromEncounter(kind) {
    if (kind === 'elite') return 'elite';
    if (kind === 'boss') return 'boss';
    return 'normal';
  }
  function encounterKind(kind) {
    if (kind === 'elite') return 'elite';
    if (kind === 'boss') return 'boss';
    return 'mob';
  }
  function accentForKind(kind) {
    if (kind === 'elite') return '#f2c043';
    if (kind === 'boss') return '#bf73ff';
    return '#e64d4d';
  }
  function defaultField(kind) {
    if (kind === 'boss') return 'res://scenes/battle_boss.tscn';
    if (kind === 'elite') return 'res://scenes/battle_cover.tscn';
    return 'res://scenes/battle.tscn';
  }

  /* 坐标：工坊与目标工程现在都是 640×360，toTarget / toWorkshop 基本是 1:1。
   * 仍保留换算函数，方便以后目标尺寸变了只改 TARGET 与 ARENA 两处。 */
  function toTarget(p, target) {
    const t = target || TARGET;
    return { x: Math.round(p.x * t.w / D.ARENA.w), y: Math.round(p.y * t.h / D.ARENA.h) };
  }
  function toWorkshop(p, target) {
    const t = target || TARGET;
    return {
      x: D.clamp(Math.round(p.x * D.ARENA.w / t.w), 20, D.ARENA.w - 20),
      y: D.clamp(Math.round(p.y * D.ARENA.h / t.h), 20, D.ARENA.h - 20)
    };
  }
  /* 目标坐标 → 工坊坐标（不夹取，给轨迹点用） */
  function fromTarget(p, target) {
    const t = target || TARGET;
    return { x: p.x * D.ARENA.w / t.w, y: p.y * D.ARENA.h / t.h };
  }

  /* ---------------- GDScript DATA 解析 ---------------- */

  function tokenize(src) {
    const tokens = [];
    const skipped = [];
    let i = 0;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"' || c === "'") {
        const quote = c; const sPos = i; i++; let s = '';
        while (i < n && src[i] !== quote) {
          if (src[i] === '\\') {
            i++; const e = src[i];
            s += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e;
            i++;
          } else { s += src[i]; i++; }
        }
        i++; tokens.push({ t: 'str', v: s, pos: sPos }); continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
        tokens.push({ t: 'ident', v: src.slice(i, j), pos: i }); i = j; continue;
      }
      if (/[0-9]/.test(c) || (c === '-' && /[0-9.]/.test(src[i + 1] || ''))) {
        const m = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
        if (m) { tokens.push({ t: 'num', v: Number(m[0]), pos: i }); i += m[0].length; continue; }
      }
      if ('{}[]():,='.indexOf(c) >= 0) { tokens.push({ t: 'punc', v: c, pos: i }); i++; continue; }
      /* 认不出的字符不能默默吞掉 —— 吞掉等于把数据悄悄改错，导入必须报错 */
      skipped.push({ pos: i, ch: c });
      i++;
    }
    return { tokens: tokens, skipped: skipped };
  }

  function parseValue(tokens, st) {
    const tk = tokens[st.i++];
    if (!tk) throw new Error('意外的结尾');
    if (tk.t === 'num' || tk.t === 'str') return tk.v;
    if (tk.t === 'punc') {
      if (tk.v === '[') {
        const arr = [];
        while (st.i < tokens.length && !(tokens[st.i].t === 'punc' && tokens[st.i].v === ']')) {
          arr.push(parseValue(tokens, st));
          if (st.i < tokens.length && tokens[st.i].t === 'punc' && tokens[st.i].v === ',') { st.i++; continue; }
          break;
        }
        if (st.i < tokens.length && tokens[st.i].v === ']') st.i++; else throw new Error('缺少 ]');
        return arr;
      }
      if (tk.v === '{') {
        const obj = {};
        while (st.i < tokens.length && !(tokens[st.i].t === 'punc' && tokens[st.i].v === '}')) {
          const keyTok = tokens[st.i++];
          if (!keyTok || (keyTok.t !== 'str' && keyTok.t !== 'ident')) throw new Error('字典 key 不对');
          if (!(tokens[st.i] && tokens[st.i].t === 'punc' && tokens[st.i].v === ':')) throw new Error('字典缺少 :');
          st.i++;
          obj[keyTok.v] = parseValue(tokens, st);
          if (st.i < tokens.length && tokens[st.i].t === 'punc' && tokens[st.i].v === ',') { st.i++; continue; }
          if (st.i < tokens.length && tokens[st.i].t === 'punc' && tokens[st.i].v === '}') break;
          throw new Error('字典缺少 , 或 }');
        }
        if (st.i < tokens.length && tokens[st.i].v === '}') st.i++; else throw new Error('缺少 }');
        return obj;
      }
      if (tk.v === '-') {
        const num = tokens[st.i++];
        return -Number(num.v);
      }
    }
    if (tk.t === 'ident') {
      if (tk.v === 'true') return true;
      if (tk.v === 'false') return false;
      if (tk.v === 'null') return null;
      if (st.i < tokens.length && tokens[st.i].t === 'punc' && tokens[st.i].v === '(') {
        st.i++;
        const args = [];
        while (st.i < tokens.length && !(tokens[st.i].t === 'punc' && tokens[st.i].v === ')')) {
          args.push(parseValue(tokens, st));
          if (st.i < tokens.length && tokens[st.i].t === 'punc' && tokens[st.i].v === ',') { st.i++; continue; }
          break;
        }
        if (st.i < tokens.length && tokens[st.i].v === ')') st.i++; else throw new Error('缺少 )');
        return { __call: tk.v, args: args };
      }
      return tk.v;
    }
    throw new Error('无法解析 token: ' + JSON.stringify(tk));
  }

  function normalizeParsed(v) {
    if (Array.isArray(v)) return v.map(normalizeParsed);
    if (v && typeof v === 'object') {
      if (v.__call) {
        const args = v.args.map(normalizeParsed);
        if (v.__call === 'Vector2' && args.length >= 2) return { __gd: 'Vector2', x: Number(args[0]), y: Number(args[1]) };
        if (v.__call === 'Color' && args.length >= 3) {
          return { __gd: 'Color', r: Number(args[0]), g: Number(args[1]), b: Number(args[2]), a: args.length > 3 ? Number(args[3]) : 1 };
        }
        if (v.__call === 'Color' && args.length === 1 && typeof args[0] === 'string') {
          const c = colorFromHexString(args[0]);
          if (c) return c;
        }
        return { __call: v.__call, args: args };
      }
      const out = {};
      for (const k of Object.keys(v)) out[k] = normalizeParsed(v[k]);
      return out;
    }
    return v;
  }

  /** 从一只敌人的 .gd 文件里解析出 DATA。失败抛异常。 */
  function parseEnemyFile(text) {
    text = String(text || '');
    const m = /const\s+DATA\s*:?=\s*/.exec(text);
    if (!m) throw new Error('找不到 const DATA := {...}');
    const start = m.index + m[0].length;
    const lexed = tokenize(text.slice(start));
    const tokens = lexed.tokens;
    /* 先按括号配对算出 DATA 字面量到哪儿结束，坏字符只在这个范围内报错：
     * 文件后面可能还有别的代码，不能把人家的写法也算成错。 */
    let endPos = text.length - start;
    if (tokens.length && tokens[0].t === 'punc' && (tokens[0].v === '{' || tokens[0].v === '[')) {
      let depth = 0;
      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        if (tk.t !== 'punc') continue;
        if (tk.v === '{' || tk.v === '[') depth++;
        else if (tk.v === '}' || tk.v === ']') {
          depth--;
          if (depth === 0) { endPos = tk.pos; break; }
        }
      }
    }
    const bad = lexed.skipped.filter(function (s) { return s.pos < endPos; });
    if (bad.length) {
      const seen = [];
      for (const s of bad) {
        if (seen.indexOf(s.ch) < 0) seen.push(s.ch);
        if (seen.length >= 4) break;
      }
      throw new Error('DATA 里有无法识别的字符：' + seen.join(' '));
    }
    const st = { i: 0 };
    const raw = parseValue(tokens, st);
    const data = normalizeParsed(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('DATA 不是字典');
    data.__notes = collectNotes(text, start, findModuleStarts(tokens));
    return data;
  }

  /* 每个 module（段）在源码里的起始位置：段备注要靠它判断"这条注释属于第几段" */
  function findModuleStarts(tokens) {
    const out = [];
    for (let i = 0; i + 2 < tokens.length; i++) {
      if (tokens[i].t !== 'str' || tokens[i].v !== 'modules') continue;
      if (tokens[i + 1].v !== ':' || tokens[i + 2].v !== '[') continue;
      let depth = 0;
      for (let j = i + 2; j < tokens.length; j++) {
        if (tokens[j].t !== 'punc') continue;
        const v = tokens[j].v;
        if (v === '[' || v === '{') {
          if (depth === 1 && v === '{') out.push(tokens[j].pos);
          depth++;
        } else if (v === ']' || v === '}') {
          depth--;
          if (depth === 0) return out;
        }
      }
      break;
    }
    return out;
  }

  /* 工坊导出时把备注写成注释（敌人备注顶格、段备注缩进）；导入时再读回来，
   * 这样"导出 → 导入 → 再导出"不会把设计意图弄丢。其它手写注释不保留。 */
  function collectNotes(text, base, moduleStarts) {
    const out = { enemy: '', modules: [] };
    const starts = Array.isArray(moduleStarts) ? moduleStarts : [];
    for (let k = 0; k < starts.length; k++) out.modules.push('');
    const re = /^([ \t]*)#[ \t]*备注[:：][ \t]*(.*)$/gm;
    let m;
    while ((m = re.exec(text))) {
      const body = m[2].trim();
      if (m[1].length === 0) { out.enemy = body; continue; }
      if (!starts.length) continue;
      /* 这条注释前面已经出现过几个段的 { ，它就属于第几段 */
      const off = m.index - (Number(base) || 0);
      let idx = 0;
      while (idx < starts.length && starts[idx] < off) idx++;
      if (idx < starts.length) out.modules[idx] = body;
    }
    return out;
  }

  /* ---------------- 新版动作 → 工坊发射器 ---------------- */

  function vecFrom(v) {
    if (v && typeof v === 'object' && v.__gd === 'Vector2') return { x: Number(v.x), y: Number(v.y) };
    if (Array.isArray(v) && v.length >= 2) return { x: Number(v[0]), y: Number(v[1]) };
    return null;
  }
  function dirAngle(dir) {
    let d = dir;
    if (d && typeof d === 'object' && d.__gd === 'Vector2') d = [d.x, d.y];
    if (!Array.isArray(d) || d.length < 2) return 90;
    return normDeg(Math.atan2(Number(d[1]), Number(d[0])) / D.DEG);
  }
  function omit(action, keys) {
    const out = {};
    for (const k of Object.keys(action)) {
      if (keys.indexOf(k) >= 0) continue;
      if (k.charAt(0) === '_') continue;
      out[k] = action[k];
    }
    return out;
  }

  /* 点：工程里 [x, y] 和 Vector2 两种写法都有 */
  function ptFrom(p) {
    if (Array.isArray(p) && p.length >= 2) return [Number(p[0]) || 0, Number(p[1]) || 0];
    if (p && typeof p === 'object' && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
      return [Number(p.x) || 0, Number(p.y) || 0];
    }
    return null;
  }

  /* 落雷起点：数字 x / [x, y] / [x, y, angle] / Vector2（工程里四种都收） */
  function normalizePositions(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const p of raw) {
      if (typeof p === 'number' && Number.isFinite(p)) { out.push(p); continue; }
      const pt = ptFrom(p);
      if (!pt) continue;
      if (Array.isArray(p) && p.length >= 3 && Number.isFinite(Number(p[2]))) {
        out.push([pt[0], pt[1], Number(p[2])]);
      } else {
        out.push(pt);
      }
    }
    return out;
  }

  /* 记下"这个字段源文件里写没写、导入时是什么值"。
   * 导出时：源里写过 → 一定写回；源里没写但用户改了 → 写回；源里没写也没改 → 不写，
   * 让游戏继续用它自己的默认值 / 这只敌人的数值覆盖（否则会把默认值写死）。 */
  function trackSrc(em, action, pairs) {
    const keys = [];
    const vals = {};
    for (const pair of pairs) {
      const field = pair[0];
      let explicit = false;
      for (let i = 1; i < pair.length; i++) {
        if (Object.prototype.hasOwnProperty.call(action, pair[i])) explicit = true;
      }
      if (explicit) keys.push(field);
      const v = em[field];
      vals[field] = Array.isArray(v) ? JSON.parse(JSON.stringify(v)) : v;
    }
    em.src = { keys: keys, vals: vals };
    return em;
  }

  function actionToEmitter(action, ctx, warnings, prefix) {
    const verb = String(action && action.do || '');
    const t = Number.isFinite(Number(action.t)) ? Number(action.t) : 0;
    let charge = 0;
    if (verb === 'burst') charge = Number.isFinite(Number(action.charge)) ? Number(action.charge) : 0.8;
    else if (Number.isFinite(Number(action.charge))) charge = Number(action.charge);
    const start = round(t + charge, 2);
    const autoSpeed = !Object.prototype.hasOwnProperty.call(action, 'speed');
    const speedOf = function (fallback) { return Number.isFinite(Number(action.speed)) ? Number(action.speed) : fallback; };
    function mk(type, patch, extra) {
      return D.newEmitter(type, Object.assign({
        name: ACTION_LABELS[verb] || verb,
        start: start,
        duration: 0.05,
        interval: 1,
        charge: charge,
        speedAuto: autoSpeed,
        color: ctx.accent,
        extra: extra || {}
      }, patch || {}));
    }
    let em = null;
    if (verb === 'aimed') {
      em = mk('fan', { count: 1, arc: 0, aim: true, angle: 90, speed: speedOf(ctx.bulletSpeed) },
        omit(action, ['do', 't', 'speed', 'charge']));
    } else if (verb === 'fan' || verb === 'burst') {
      const extra = omit(action, ['do', 't', 'count', 'spread', 'speed', 'charge']);
      if (verb === 'burst') extra._burst = true;
      em = mk('fan', {
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : (verb === 'burst' ? 9 : 5))),
        arc: Number.isFinite(Number(action.spread)) ? Number(action.spread) : (verb === 'burst' ? 70 : 60),
        aim: true, angle: 90, speed: speedOf(ctx.fanSpeed)
      }, extra);
    } else if (verb === 'ring') {
      em = mk('ring', {
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 12)),
        arc: 360, angle: Number.isFinite(Number(action.phase)) ? Number(action.phase) : 0,
        angleStep: 0, aim: false, speed: speedOf(ctx.bulletSpeed)
      }, omit(action, ['do', 't', 'count', 'phase', 'speed', 'charge']));
    } else if (verb === 'wall') {
      const count = Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 8));
      if (count <= 1) {
        const ang = dirAngle(action.dir);
        em = mk('fan', { name: '定向弹', count: 1, arc: 0, aim: false, angle: ang, speed: speedOf(ctx.bulletSpeed) },
          omit(action, ['do', 't', 'count', 'dir', 'speed', 'charge']));
      } else {
        /* 墙的几何（间距 / 缺口 / 朝向）提到发射器字段上，预览和导出共用同一份：
         * 没写 dir = 朝玩家（游戏里的默认），所以用 aim 表达，导出时就不写 dir。 */
        const hasDir = Object.prototype.hasOwnProperty.call(action, 'dir');
        const spacing = Number.isFinite(Number(action.spacing)) ? Number(action.spacing) : 28;
        const gapIndex = Number.isFinite(Number(action.gap_index)) ? Math.round(Number(action.gap_index)) : -1;
        const gapWidth = Number.isFinite(Number(action.gap_width)) ? Math.max(1, Math.round(Number(action.gap_width))) : 1;
        em = mk('wall', {
          count: count,
          wallSpacing: spacing, gapIndex: gapIndex, gapWidth: gapWidth,
          gap: gapIndex >= 0 ? spacing * gapWidth : 0, gapAim: false,
          aim: !hasDir,
          angle: hasDir ? dirAngle(action.dir) : 90,
          speed: speedOf(ctx.bulletSpeed)
        }, omit(action, ['do', 't', 'count', 'spacing', 'gap_index', 'gap_width', 'dir', 'speed', 'charge']));
        trackSrc(em, action, [['wallSpacing', 'spacing'], ['gapIndex', 'gap_index'], ['gapWidth', 'gap_width']]);
      }
    } else if (verb === 'snipe') {
      em = mk('snipe', { count: 1, arc: 0, aim: true, angle: 90, speed: speedOf(ctx.snipeSpeed) },
        omit(action, ['do', 't', 'speed', 'charge']));
    } else if (verb === 'rain') {
      em = mk('rain', {
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 8)),
        aim: false, angle: 90, speed: speedOf(ctx.bulletSpeed)
      }, omit(action, ['do', 't', 'count', 'speed', 'charge']));
    } else if (verb === 'lightning') {
      if (Number.isFinite(Number(action.charge)) && Number(action.charge) > 0) {
        warnings.push({ level: 'warn', text: prefix + '：lightning 不支持 charge，导入时已忽略' });
      }
      em = mk('lightning', {
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 3)),
        width: Math.max(4, Number.isFinite(Number(action.width)) ? Number(action.width) : 28),
        telegraph: Math.max(0, Number.isFinite(Number(action.telegraph)) ? Number(action.telegraph) : 0.6),
        beamLife: Math.max(0.05, Number.isFinite(Number(action.life)) ? Number(action.life) : 0.18),
        angle: Number.isFinite(Number(action.angle)) ? Number(action.angle) : 90,
        length: Number.isFinite(Number(action.length)) ? Math.max(0, Number(action.length)) : 0,
        damage: Math.max(1, Math.round(Number.isFinite(Number(action.damage)) ? Number(action.damage) : 2)),
        positions: normalizePositions(action.positions),
        speed: 0, start: t, charge: 0
      }, omit(action, ['do', 't', 'count', 'width', 'telegraph', 'life', 'angle', 'length', 'damage', 'positions', 'speed', 'charge']));
      trackSrc(em, action, [
        ['count', 'count'], ['width', 'width'], ['telegraph', 'telegraph'], ['beamLife', 'life'],
        ['angle', 'angle'], ['length', 'length'], ['damage', 'damage']
      ]);
    } else if (verb === 'laser') {
      if (Number.isFinite(Number(action.charge)) && Number(action.charge) > 0) {
        warnings.push({ level: 'warn', text: prefix + '：laser 不支持 charge，导入时已忽略' });
      }
      const rawColor = action.color;
      let laserColor = '#fb7185';
      if (isHex(rawColor)) laserColor = rawColor;
      else if (rawColor && rawColor.__gd === 'Color') laserColor = colorToHex(rawColor);
      em = mk('laser', {
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 4)),
        arc: Number.isFinite(Number(action.arc)) ? Number(action.arc) : 360,
        angle: Number.isFinite(Number(action.angle)) ? Number(action.angle) : 90,
        aim: !!action.aim,
        telegraph: Math.max(0, Number.isFinite(Number(action.telegraph)) ? Number(action.telegraph) : 0.75),
        beamLife: Math.max(0.05, Number.isFinite(Number(action.beam_life)) ? Number(action.beam_life) : (Number.isFinite(Number(action.beamLife)) ? Number(action.beamLife) : 0.65)),
        spin: Number.isFinite(Number(action.spin)) ? Number(action.spin) : 0,
        length: Math.max(1, Number.isFinite(Number(action.length)) ? Number(action.length) : 1000),
        width: Math.max(2, Number.isFinite(Number(action.width)) ? Number(action.width) : 14),
        offsetX: Number.isFinite(Number(action.offset_x)) ? Number(action.offset_x) : (Number.isFinite(Number(action.offsetX)) ? Number(action.offsetX) : 0),
        offsetY: Number.isFinite(Number(action.offset_y)) ? Number(action.offset_y) : (Number.isFinite(Number(action.offsetY)) ? Number(action.offsetY) : 0),
        color: laserColor,
        angleStep: 0, speed: 0, start: t, charge: 0
      }, omit(action, ['do', 't', 'count', 'arc', 'angle', 'aim', 'telegraph', 'beam_life', 'beamLife', 'spin', 'length', 'width', 'offset_x', 'offsetX', 'offset_y', 'offsetY', 'color', 'speed', 'charge']));
      trackSrc(em, action, [
        ['count', 'count'], ['arc', 'arc'], ['angle', 'angle'], ['aim', 'aim'],
        ['telegraph', 'telegraph'], ['beamLife', 'beam_life', 'beamLife'], ['spin', 'spin'],
        ['length', 'length'], ['width', 'width'],
        ['offsetX', 'offset_x', 'offsetX'], ['offsetY', 'offset_y', 'offsetY'], ['color', 'color']
      ]);
    } else if (verb === 'path') {
      if (Number.isFinite(Number(action.charge)) && Number(action.charge) > 0) {
        warnings.push({ level: 'warn', text: prefix + '：path 不支持 charge，导入时已忽略' });
      }
      const boss = ctx.boss || D.BOSS;
      const rawPts = Array.isArray(action.points) ? action.points : [];
      const rel = [];
      for (const p of rawPts) {
        const pt = ptFrom(p);
        if (!pt) continue;
        const w = fromTarget({ x: pt[0], y: pt[1] }, TARGET);
        rel.push([round(w.x - boss.x, 1), round(w.y - boss.y, 1)]);
      }
      const spacingScale = ((D.ARENA.w / TARGET.w) + (D.ARENA.h / TARGET.h)) * 0.5;
      em = mk('path', {
        name: '轨迹',
        count: Math.max(1, Math.round(Number.isFinite(Number(action.count)) ? Number(action.count) : 8)),
        spacing: Math.max(0, Math.round((Number.isFinite(Number(action.spacing)) ? Number(action.spacing) : 30) * spacingScale)),
        speed: speedOf(ctx.bulletSpeed),
        life: Math.max(0.1, Number.isFinite(Number(action.life)) ? Number(action.life) : 10),
        path: rel.length >= 2 ? rel : D.DEFAULT_PATH.map(function (q) { return q.slice(); }),
        pathRev: 1, angle: 90, arc: 0, aim: false, start: t, charge: 0
      }, omit(action, ['do', 't', 'count', 'spacing', 'speed', 'points', 'life', 'charge']));
      trackSrc(em, action, [['count', 'count'], ['spacing', 'spacing'], ['life', 'life']]);
    } else if (verb === 'hammer') {
      if (Number.isFinite(Number(action.charge)) && Number(action.charge) > 0) {
        warnings.push({ level: 'warn', text: prefix + '：hammer 不支持 charge，导入时已忽略' });
      }
      const shape = ['rect', 'circle', 'ellipse', 'polygon'].indexOf(action.shape) >= 0 ? action.shape : 'rect';
      const hasPos = Number.isFinite(Number(action.x)) && Number.isFinite(Number(action.y));
      let ox = 0, oy = 0;
      if (hasPos) {
        const wpt = fromTarget({ x: Number(action.x), y: Number(action.y) }, TARGET);
        const boss = ctx.boss || D.BOSS;
        ox = round(wpt.x - boss.x, 1);
        oy = round(wpt.y - boss.y, 1);
      }
      const poly = [];
      if (Array.isArray(action.points)) {
        for (const p of action.points) {
          const pt = ptFrom(p);
          if (pt) poly.push(pt);
        }
      }
      const w = Math.max(8, Number.isFinite(Number(action.w)) ? Number(action.w) : 96);
      const h = Math.max(8, Number.isFinite(Number(action.h)) ? Number(action.h) : 64);
      const r = Math.max(1, Number.isFinite(Number(action.r)) ? Number(action.r) : Math.min(w, h) * 0.5);
      em = mk('hammer', {
        name: '重锤',
        aim: !hasPos,
        shape: shape, w: w, h: h, r: r, points: poly,
        telegraph: Math.max(0, Number.isFinite(Number(action.telegraph)) ? Number(action.telegraph) : 0.9),
        damage: Math.max(1, Math.round(Number.isFinite(Number(action.damage)) ? Number(action.damage) : 2)),
        interval: 1, duration: 0.1, count: 1, speed: 0,
        offsetX: ox, offsetY: oy, start: t, charge: 0
      }, omit(action, ['do', 't', 'x', 'y', 'shape', 'w', 'h', 'r', 'points', 'telegraph', 'damage', 'charge']));
      /* r 也算"源里写过"：圆形不写 r 时游戏用 min(w, h) / 2，
       * 但工坊导出圆形不写 w/h，所以要把算出来的半径写回去才对得上 */
      trackSrc(em, action, [
        ['shape', 'shape'], ['w', 'w'], ['h', 'h'], ['r', 'r', 'w', 'h'],
        ['telegraph', 'telegraph'], ['damage', 'damage']
      ]);
    } else {
      if (verb === 'swap' || verb === 'knock' || verb === 'arena') {
        warnings.push({ level: 'skip', text: prefix + '：动作 ' + verb + ' 目前在工坊里没有对应编辑项，导入时已跳过' });
      } else {
        warnings.push({ level: 'skip', text: prefix + '：未知动作 ' + verb + '，导入时已跳过' });
      }
      return null;
    }
    return em;
  }

  /** 一只敌人的 DATA → 工坊 encounter（带 patterns / emitters）。 */
  function encounterFromData(data, id) {
    id = String(id || 'enemy');
    const warnings = [];
    const g = data || {};
    const notesInfo = (g.__notes && typeof g.__notes === 'object') ? g.__notes : null;
    const moduleNotes = (notesInfo && Array.isArray(notesInfo.modules)) ? notesInfo.modules : null;
    const kind = ['normal', 'elite', 'boss'].indexOf(g.kind) >= 0 ? g.kind : 'normal';
    const accentRaw = (g.accent && g.accent.__gd === 'Color') ? g.accent : null;
    const accent = accentRaw ? colorToHex(accentRaw) : accentForKind(kind);
    const hp = Number.isFinite(Number(g.hp)) ? Math.max(1, Math.round(Number(g.hp))) : 40;
    const mode = g.mode === 'chase' ? 'chase' : 'loop';
    const after = (g.after_player_turn === 'player_reset' || g.afterPlayerTurn === 'player_reset') ? 'player_reset' : 'boss_swap';
    const stats = {};
    for (const k of Object.keys(g)) {
      if (ENEMY_KEYS.indexOf(k) >= 0 || k.charAt(0) === '_') continue;
      const v = g[k];
      if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') stats[k] = v;
    }
    const ctx = {
      accent: accent,
      bulletSpeed: Number.isFinite(Number(stats.bullet_speed)) ? Number(stats.bullet_speed) : SPEEDS.bullet_speed,
      fanSpeed: (Number.isFinite(Number(stats.bullet_speed)) ? Number(stats.bullet_speed) : SPEEDS.bullet_speed) * (Number.isFinite(Number(stats.fan_speed_ratio)) ? Number(stats.fan_speed_ratio) : SPEEDS.fan_speed_ratio),
      snipeSpeed: Number.isFinite(Number(stats.snipe_speed)) ? Number(stats.snipe_speed) : SPEEDS.snipe_speed
    };
    const modules = Array.isArray(g.modules) ? g.modules : [];
    const patterns = [];
    modules.forEach(function (mod, mi) {
      mod = (mod && typeof mod === 'object') ? mod : {};
      const p = vecFrom(mod.pos) || { x: D.BOSS.x, y: D.BOSS.y };
      const boss = toWorkshop(p, TARGET);
      ctx.boss = boss;
      const emitters = [];
      const rawActions = [];
      const script = Array.isArray(mod.script) ? mod.script : [];
      script.forEach(function (action) {
        if (!action || typeof action !== 'object') return;
        const verb = String(action.do || '');
        if (verb === 'swap' || verb === 'knock' || verb === 'arena') {
          rawActions.push(JSON.parse(JSON.stringify(action)));
          warnings.push({ level: 'info', text: (g.name || id) + ' / 第 ' + (mi + 1) + ' 段：' + verb + ' 已保留为段级特殊动作（不参与预览，导出会带回去）' });
          return;
        }
        const em = actionToEmitter(action, ctx, warnings, (g.name || id) + ' / 第 ' + (mi + 1) + ' 段');
        if (em) emitters.push(em);
      });
      patterns.push(D.normalizePattern({
        name: '第 ' + (mi + 1) + ' 段',
        /* 备注只从工坊自己写的 "# 备注：" 注释里读回来；数量对不上就宁可留空 */
        note: (moduleNotes && moduleNotes.length === modules.length) ? String(moduleNotes[mi] || '') : '',
        color: accent,
        boss: boss,
        once: mod.once === true,
        /* 段落里写了 player_spawn 就在工坊里开启并保留；没写就关闭 */
        spawnOn: mod.player_spawn != null,
        playerSpawn: vecFrom(mod.player_spawn) || undefined,
        rawActions: rawActions,
        emitters: emitters
      }));
    });
    if (!patterns.length) {
      patterns.push(D.normalizePattern({ name: '第 1 段', note: '', color: accent, emitters: [] }));
    }
    /* 回合表：rounds 优先，老文件的 routes 还能读（导出时一律写 rounds） */
    const roundsRaw = Array.isArray(g.rounds) ? g.rounds : (Array.isArray(g.routes) ? g.routes : [[0]]);
    const rounds = [];
    let dropped = 0;
    for (const r of roundsRaw) {
      if (!Array.isArray(r)) continue;
      const nums = r.map(Number);
      const round = nums.filter(function (n) { return Number.isInteger(n) && n >= 0 && n < patterns.length; });
      dropped += nums.length - round.length;
      rounds.push(round);
    }
    if (dropped) {
      warnings.push({ level: 'warn', text: (g.name || id) + '：回合表里有 ' + dropped + ' 个段号越界（一共 ' + patterns.length + ' 段），导入时已丢掉' });
    }
    if (!rounds.length) rounds.push([0]);
    const roundOnce = normalizeRoundOnce(g.round_once, rounds.length);
    const roundModes = normalizeRoundModes(g.round_modes, rounds.length);
    const roundOnceDefined = Object.prototype.hasOwnProperty.call(g, 'round_once');
    const roundModesDefined = Object.prototype.hasOwnProperty.call(g, 'round_modes');
    return {
      id: 'enc_' + id,
      name: String(g.name || id),
      kind: encounterKind(kind),
      theme: accent,
      note: (notesInfo && typeof notesInfo.enemy === 'string') ? notesInfo.enemy : '',
      godot: {
        id: id,
        name: String(g.name || id),
        kind: kind,
        accent: accent,
        accentExact: accentRaw ? {
          r: Number(accentRaw.r), g: Number(accentRaw.g), b: Number(accentRaw.b),
          a: accentRaw.a === undefined ? 1 : Number(accentRaw.a),
          hex: typeof accentRaw.hex === 'string' ? accentRaw.hex : undefined
        } : null,
        hp: hp,
        mode: mode,
        afterPlayerTurn: after,
        field: String(g.field || defaultField(kind)),
        requires: Array.isArray(g.requires) ? g.requires.map(String) : [],
        rounds: rounds,
        roundOnce: roundOnce,
        roundModes: roundModes,
        roundOnceDefined: roundOnceDefined,
        roundModesDefined: roundModesDefined,
        stats: stats
      },
      patterns: patterns,
      importWarnings: warnings
    };
  }

  /* ---------------- 工坊发射器 → 新版动作 ---------------- */

  function mergeExtra(action, extras, skip) {
    for (const k of Object.keys(extras)) {
      if (k.charAt(0) === '_') continue;
      if (skip && skip.indexOf(k) >= 0) continue;
      if (action[k] === undefined) action[k] = extras[k];
    }
    return action;
  }

  function buildActions(pattern, target, warnings, pname) {
    const actions = [];
    const baseLabel = pname || pattern.name || '弹幕';
    for (const e of pattern.emitters) {
      if (!e || !e.enabled) continue;
      const label = baseLabel + ' / ' + (e.name || D.TYPE_LABEL[e.type] || e.type);
      const extras = (e.extra && typeof e.extra === 'object' && !Array.isArray(e.extra))
        ? JSON.parse(JSON.stringify(e.extra)) : {};
      const burstFlag = !!extras._burst;
      delete extras._burst;
      delete extras.charge;

      const unsupported = [];
      if (e.accel) unsupported.push('加速度');
      if (e.homing) unsupported.push('追踪');
      if (e.jitter) unsupported.push('抖动');
      /* 激光 / 轨迹 / 重锤的偏移会并进导出参数（激光的 offset_x/y、轨迹的 points、重锤的 x/y） */
      if (((e.offsetX || 0) !== 0 || (e.offsetY || 0) !== 0) &&
          e.type !== 'laser' && e.type !== 'path' && e.type !== 'hammer') unsupported.push('发射偏移');
      if (unsupported.length) warnings.push({ level: 'warn', text: label + '：' + unsupported.join('、') + ' 新版引擎没有对应参数，已忽略' });
      if (e.type === 'ring' && e.arc < 359.999) warnings.push({ level: 'warn', text: label + '：新版的 ring 固定 360°，非整圈会被补成整圈' });
      if (e.type === 'fan' && e.aim && e.angleStep) warnings.push({ level: 'warn', text: label + '：瞄准扇形永远朝玩家，每发旋转不会保留' });
      if (e.type === 'wall' && e.gapAim && (e.gap || 0) > 0) {
        warnings.push({ level: 'warn', text: label + '：新版弹幕墙没有“缺口跟玩家”，已固定到中间（用「缺口起始 / 缺口宽度」调）' });
      }

      const interval = e.interval > 0 ? e.interval : 0.5;
      if (!(e.duration > 0)) warnings.push({ level: 'warn', text: label + '：持续时间为 0（一直打），这里只取前 8 秒' });
      const duration = e.duration > 0 ? e.duration : 8;
      const shots = Math.floor(duration / interval + 1e-9) + 1;
      let step = 1;
      if (shots > MAX_PER_EMITTER) {
        step = Math.ceil(shots / MAX_PER_EMITTER);
        warnings.push({
          level: 'warn',
          text: label + '：要打 ' + shots + ' 次，已抽样成 ' + Math.ceil(shots / step) + ' 次（约 ' + round(interval * step, 2) + 's 一次）'
        });
      }
      const charge = Math.max(0, Number(e.charge) || 0);
      const speed = Number.isFinite(Number(e.speed)) ? Number(e.speed) : (D.TYPE_DEFAULTS[e.type] ? D.TYPE_DEFAULTS[e.type].speed : 210);
      let chargeWarned = false;
      const bossW = pattern.boss || D.BOSS;
      const offX = Number(e.offsetX) || 0;
      const offY = Number(e.offsetY) || 0;
      const pathSpacingScale = ((target.w / D.ARENA.w) + (target.h / D.ARENA.h)) * 0.5;

      for (let i = 0; i < shots; i += step) {
        const fireTime = (e.start || 0) + i * interval;
        let t = round(fireTime - charge, 2);
        if (t < 0) t = 0;

        if (e.type === 'fan') {
          const n = Math.max(1, Math.round(e.count));
          const arc = Math.max(0, Number(e.arc) || 0);
          if (e.aim) {
            const burst = burstFlag;
            const doWhat = burst ? 'burst' : (n <= 1 ? 'aimed' : 'fan');
            const a = { t: t, do: doWhat };
            if (doWhat !== 'aimed') {
              a.count = n;
              a.spread = round(arc, 1);
            }
            if (!e.speedAuto) a.speed = speed;
            if (charge > 0) a.charge = round(charge, 2);
            mergeExtra(a, extras);
            actions.push(a);
          } else {
            const full = arc >= 360 - 1e-6;
            const startA = full ? 0 : (n > 1 ? -arc / 2 : 0);
            const stepA = full ? 360 / n : (n > 1 ? arc / (n - 1) : 0);
            const baseAng = (e.angle || 0) + (e.angleStep || 0) * i;
            const useCharge = charge > 0 && n === 1;
            if (charge > 0 && n > 1 && !chargeWarned) {
              chargeWarned = true;
              warnings.push({ level: 'warn', text: label + '：固定方向多发 + 蓄力，会拆成多步瞬间发射（丢失蓄力预览/护盾）' });
            }
            for (let k = 0; k < n; k++) {
              const ang = (baseAng + startA + stepA * k) * D.DEG;
              const a = {
                t: useCharge ? t : round(fireTime, 2),
                do: 'wall',
                count: 1,
                dir: [round(Math.cos(ang), 3), round(Math.sin(ang), 3)]
              };
              if (!e.speedAuto) a.speed = speed;
              if (useCharge) a.charge = round(charge, 2);
              mergeExtra(a, extras, ['count', 'dir']);
              actions.push(a);
            }
          }
        } else if (e.type === 'ring') {
          const a = {
            t: t,
            do: 'ring',
            count: Math.max(1, Math.round(e.count)),
            phase: round(normDeg((e.angle || 0) + (e.angleStep || 0) * i), 1)
          };
          if (!e.speedAuto) a.speed = speed;
          if (charge > 0) a.charge = round(charge, 2);
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'wall') {
          /* 几何和预览共用 D.wallGeometry：间距 / 缺口 / 朝向只有一份真相 */
          const geo = D.wallGeometry(e);
          const a = { t: t, do: 'wall', count: geo.count };
          if (wantKey(e, 'wallSpacing', geo.spacing)) a.spacing = Math.round(geo.spacing);
          if (wantKey(e, 'gapIndex', geo.gapIndex)) a.gap_index = geo.gapIndex;
          if (wantKey(e, 'gapWidth', geo.gapWidth)) a.gap_width = geo.gapWidth;
          if (!geo.aim) {
            const ang = geo.angle * D.DEG;
            a.dir = [round(Math.cos(ang), 3), round(Math.sin(ang), 3)];
          }
          if (!e.speedAuto) a.speed = speed;
          if (charge > 0) a.charge = round(charge, 2);
          mergeExtra(a, extras, ['count', 'dir', 'spacing', 'gap_index', 'gap_width']);
          actions.push(a);
        } else if (e.type === 'snipe') {
          const a = { t: t, do: 'snipe' };
          if (!e.speedAuto) a.speed = speed;
          if (charge > 0) a.charge = round(charge, 2);
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'rain') {
          const a = { t: t, do: 'rain', count: Math.max(1, Math.round(e.count)) };
          if (!e.speedAuto) a.speed = speed;
          if (charge > 0) a.charge = round(charge, 2);
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'lightning') {
          if (charge > 0 && !chargeWarned) {
            chargeWarned = true;
            warnings.push({ level: 'warn', text: label + '：lightning 不支持蓄力，已忽略 charge' });
          }
          const lCount = Math.max(1, Math.round(e.count));
          const lWidth = Math.max(4, Math.round(Number(e.width) || 28));
          const lTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
          const lLife = round(Math.max(0.05, Number(e.beamLife) || 0.18), 2);
          const a = { t: round(fireTime, 2), do: 'lightning' };
          if (wantKey(e, 'count', lCount)) a.count = lCount;
          if (wantKey(e, 'width', lWidth)) a.width = lWidth;
          if (wantKey(e, 'telegraph', lTele)) a.telegraph = lTele;
          if (wantKey(e, 'beamLife', lLife)) a.life = lLife;
          const lAngle = Number.isFinite(Number(e.angle)) ? Number(e.angle) : 90;
          if (lAngle !== 90 && wantKey(e, 'angle', lAngle)) a.angle = round(lAngle, 2);
          const lLength = Number.isFinite(Number(e.length)) ? Number(e.length) : 0;
          if (lLength > 0 && wantKey(e, 'length', lLength)) a.length = Math.max(1, Math.round(lLength));
          const lDamage = Math.max(1, Math.round(Number(e.damage) || 2));
          if (wantKey(e, 'damage', lDamage)) a.damage = lDamage;
          if (Array.isArray(e.positions) && e.positions.length) {
            a.positions = JSON.parse(JSON.stringify(e.positions));
          }
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'laser') {
          if (charge > 0 && !chargeWarned) {
            chargeWarned = true;
            warnings.push({ level: 'warn', text: label + '：laser 不支持蓄力，已忽略 charge' });
          }
          const zCount = Math.max(1, Math.round(e.count));
          const zArc = round(Math.max(0, Number(e.arc) || 0), 1);
          const zAngle = round((Number(e.angle) || 0) + (Number(e.angleStep) || 0) * i, 2);
          const zAim = !!e.aim;
          const zTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
          const zLife = round(Math.max(0.05, Number(e.beamLife) || 0.65), 2);
          const zSpin = round(Number(e.spin) || 0, 2);
          const zLength = Math.max(1, Number(e.length) || 1000);
          const zWidth = Math.max(2, Number(e.width) || 14);
          const zOffX = round(Number(e.offsetX) || 0, 2);
          const zOffY = round(Number(e.offsetY) || 0, 2);
          const zColor = e.color || '#fb7185';
          const a = { t: round(fireTime, 2), do: 'laser' };
          if (wantKey(e, 'count', zCount)) a.count = zCount;
          if (wantKey(e, 'arc', zArc)) a.arc = zArc;
          if (wantKey(e, 'angle', zAngle)) a.angle = zAngle;
          if (wantKey(e, 'aim', zAim)) a.aim = zAim;
          if (wantKey(e, 'telegraph', zTele)) a.telegraph = zTele;
          if (wantKey(e, 'beamLife', zLife)) a.beam_life = zLife;
          if (wantKey(e, 'spin', zSpin)) a.spin = zSpin;
          if (wantKey(e, 'length', zLength)) a.length = zLength;
          if (wantKey(e, 'width', zWidth)) a.width = zWidth;
          if (wantKey(e, 'offsetX', zOffX)) a.offset_x = zOffX;
          if (wantKey(e, 'offsetY', zOffY)) a.offset_y = zOffY;
          if (wantKey(e, 'color', zColor)) a.color = zColor;
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'path') {
          if (charge > 0 && !chargeWarned) {
            chargeWarned = true;
            warnings.push({ level: 'warn', text: label + '：path 不支持蓄力，已忽略 charge' });
          }
          const relPts = D.normalizePath(e.path);
          const worldPts = relPts.map(function (p) {
            return toTarget({ x: bossW.x + offX + p[0], y: bossW.y + offY + p[1] }, target);
          });
          const pCount = Math.max(1, Math.round(Number(e.count) || 8));
          const pSpacing = Math.max(1, Math.round((Number(e.spacing) || 30) * pathSpacingScale));
          const pLife = Math.max(0.1, Number(e.life) || 10);
          const a = {
            t: round(fireTime, 2),
            do: 'path',
            points: worldPts.map(function (p) { return [p.x, p.y]; })
          };
          if (wantKey(e, 'count', pCount)) a.count = pCount;
          if (wantKey(e, 'spacing', pSpacing)) a.spacing = pSpacing;
          /* 勾了"速度用敌人基础值"就不写 speed，轨迹弹跟着 bullet_speed 走 */
          if (!e.speedAuto) a.speed = speed;
          if (wantKey(e, 'life', pLife)) a.life = pLife;
          mergeExtra(a, extras);
          actions.push(a);
        } else if (e.type === 'hammer') {
          if (charge > 0 && !chargeWarned) {
            chargeWarned = true;
            warnings.push({ level: 'warn', text: label + '：hammer 不支持蓄力，已忽略 charge' });
          }
          const hShape = ['rect', 'circle', 'ellipse', 'polygon'].indexOf(e.shape) >= 0 ? e.shape : 'rect';
          const w = Math.max(8, Math.round(Number(e.w) || 96));
          const h = Math.max(8, Math.round(Number(e.h) || 64));
          const hTele = round(Math.max(0, Number(e.telegraph) || 0), 2);
          const hDamage = Math.max(1, Math.round(Number(e.damage) || 2));
          const a = { t: round(fireTime, 2), do: 'hammer' };
          if (wantKey(e, 'shape', hShape)) a.shape = hShape;
          if (wantKey(e, 'telegraph', hTele)) a.telegraph = hTele;
          if (wantKey(e, 'damage', hDamage)) a.damage = hDamage;
          if (!e.aim) {
            const tgt = toTarget({ x: bossW.x + offX, y: bossW.y + offY }, target);
            a.x = tgt.x;
            a.y = tgt.y;
          }
          if (hShape === 'circle') {
            const r = Math.max(1, Math.round(Number(e.r) || Math.min(w, h) * 0.5));
            if (wantKey(e, 'r', r)) a.r = r;
          } else if (hShape === 'polygon') {
            /* 多边形没有默认值，不写 points 游戏会退回矩形，所以这里总是写 */
            a.points = (Array.isArray(e.points) ? e.points : [])
              .filter(function (p) { return Array.isArray(p) && p.length >= 2; })
              .map(function (p) { return [round(Number(p[0]) || 0, 1), round(Number(p[1]) || 0, 1)]; });
          } else {
            if (wantKey(e, 'w', w)) a.w = w;
            if (wantKey(e, 'h', h)) a.h = h;
          }
          mergeExtra(a, extras);
          actions.push(a);
        }
      }
    }

    actions.sort(function (a, b) { return a.t - b.t; });
    if (actions.length > MAX_ACTIONS) {
      const before = actions.length;
      const step = Math.ceil(actions.length / MAX_ACTIONS);
      const kept = actions.filter(function (_, i) { return i % step === 0; });
      actions.length = 0;
      for (const a of kept) actions.push(a);
      warnings.push({ level: 'warn', text: baseLabel + '：动作太多（' + before + ' 条），已抽样成 ' + actions.length + ' 条' });
    }
    /* 段级特殊动作（swap / knock / arena）：不参与预览，按原样带回导出 */
    const rawActions = Array.isArray(pattern.rawActions) ? pattern.rawActions : [];
    for (const r of rawActions) {
      if (!r || typeof r !== 'object') continue;
      const t = Number(r.t);
      if (!Number.isFinite(t) || typeof r.do !== 'string' || !r.do) continue;
      const copy = JSON.parse(JSON.stringify(r));
      copy.t = round(t, 2);
      actions.push(copy);
    }
    actions.sort(function (a, b) { return a.t - b.t; });
    return actions;
  }

  /* ---------------- 生成 DATA / GDScript / JSON ---------------- */

  /* accent：导入时把原始浮点记在 accentExact 里；颜色没被改过就原样写回，
   * 免得来回过一遍 8 位色值把 Color(0.902, 0.302, 0.302) 改成别的数。 */
  function accentValue(g, accentHex) {
    const ex = g && g.accentExact;
    if (ex && typeof ex === 'object' &&
        Number.isFinite(Number(ex.r)) && Number.isFinite(Number(ex.g)) && Number.isFinite(Number(ex.b))) {
      const hex = isHex(ex.hex) ? String(ex.hex).toLowerCase()
        : colorToHex({ r: Number(ex.r), g: Number(ex.g), b: Number(ex.b) });
      if (hex === String(accentHex).toLowerCase()) {
        const out = {
          __gd: 'Color',
          r: Number(ex.r), g: Number(ex.g), b: Number(ex.b),
          a: ex.a === undefined ? 1 : Number(ex.a)
        };
        if (isHex(ex.hex)) out.hex = String(ex.hex).toLowerCase();
        return out;
      }
    }
    return Object.assign({ __gd: 'Color', a: 1 }, hexToColor(accentHex));
  }

  function buildData(encounter, opts) {
    opts = opts || {};
    const target = opts.target || TARGET;
    const warnings = [];
    const g = encounter.godot || {};
    const id = String(g.id || encounter.id || 'enemy');
    const kind = ['normal', 'elite', 'boss'].indexOf(g.kind) >= 0 ? g.kind : kindFromEncounter(encounter.kind);
    const accentHex = isHex(g.accent) ? g.accent : (isHex(encounter.theme) ? encounter.theme : accentForKind(kind));
    const modules = [];
    let actionCount = 0;
    for (const p of encounter.patterns) {
      const acts = buildActions(p, target, warnings, p.name);
      const pos = toTarget(p.boss || D.BOSS, target);
      let spawn = null;
      if (p.spawnOn === true && p.playerSpawn) {
        const sx = Number(p.playerSpawn.x);
        const sy = Number(p.playerSpawn.y);
        if (Number.isFinite(sx) && Number.isFinite(sy)) {
          spawn = {
            x: D.clamp(sx, D.PLAYER.minX, D.PLAYER.maxX),
            y: D.clamp(sy, D.PLAYER.minY, D.PLAYER.maxY)
          };
        }
      }
      modules.push({
        name: p.name, note: p.note || '', pos: pos, script: acts,
        once: p.once === true, spawnOn: spawn !== null, playerSpawn: spawn
      });
      actionCount += acts.length;
    }
    if (modules.length && modules.every(function (m) { return m.once; })) {
      warnings.push({ level: 'warn', text: id + '：所有段落都勾了"一次性"，放完之后这只敌人就没有弹幕了' });
    }
    const requires = Array.isArray(g.requires) ? g.requires.map(String).filter(Boolean) : [];
    const rounds = [];
    const rawRounds = Array.isArray(g.rounds) && g.rounds.length ? g.rounds
      : (Array.isArray(g.routes) && g.routes.length ? g.routes : [[0]]);
    let droppedRounds = 0;
    for (const r of rawRounds) {
      if (!Array.isArray(r)) continue;
      const nums = r.map(Number);
      const round = nums.filter(function (n) { return Number.isInteger(n) && n >= 0 && n < modules.length; });
      droppedRounds += nums.length - round.length;
      rounds.push(round);
    }
    if (droppedRounds) {
      warnings.push({ level: 'warn', text: id + '：回合表里有 ' + droppedRounds + ' 个段号越界（一共 ' + modules.length + ' 段），导出时已丢掉' });
    }
    if (!rounds.length) rounds.push([0]);
    const stats = (g.stats && typeof g.stats === 'object' && !Array.isArray(g.stats)) ? g.stats : {};
    const rawOnce = g.roundOnce !== undefined ? g.roundOnce
      : (g.round_once !== undefined ? g.round_once : stats.round_once);
    const rawModes = g.roundModes !== undefined ? g.roundModes
      : (g.round_modes !== undefined ? g.round_modes : stats.round_modes);
    const roundOnce = normalizeRoundOnce(rawOnce, rounds.length);
    const roundModes = normalizeRoundModes(rawModes, rounds.length);
    const roundOnceDefined = g.roundOnceDefined === true ||
      Object.prototype.hasOwnProperty.call(g, 'round_once') ||
      Object.prototype.hasOwnProperty.call(stats, 'round_once');
    const roundModesDefined = g.roundModesDefined === true ||
      Object.prototype.hasOwnProperty.call(g, 'round_modes') ||
      Object.prototype.hasOwnProperty.call(stats, 'round_modes');

    const data = {};
    data.name = String(g.name || encounter.name || id);
    data.kind = kind;
    data.accent = accentValue(g, accentHex);
    data.hp = Math.max(1, Math.round(Number.isFinite(Number(g.hp)) ? Number(g.hp) : 40));
    data.mode = g.mode === 'chase' ? 'chase' : 'loop';
    data.after_player_turn = g.afterPlayerTurn === 'player_reset' ? 'player_reset' : 'boss_swap';
    data.field = String(g.field || defaultField(kind));
    if (requires.length) data.requires = requires;
    Object.keys(stats).sort().forEach(function (k) {
      const v = stats[k];
      if (k === 'round_once' || k === 'round_modes') return;
      if (v === undefined || v === null) return;
      if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') data[k] = v;
    });
    data.modules = modules.map(function (m) {
      const out = { pos: { __gd: 'Vector2', x: m.pos.x, y: m.pos.y } };
      if (m.once) out.once = true;
      if (m.spawnOn && m.playerSpawn) out.player_spawn = { __gd: 'Vector2', x: m.playerSpawn.x, y: m.playerSpawn.y };
      out.script = m.script;
      return out;
    });
    data.rounds = rounds;
    if (roundOnceDefined || roundOnce.some(Boolean)) {
      data.round_once = roundOnce.map(function (v) { return v ? 'true' : 'false'; }).join(',');
    }
    if (roundModesDefined || roundModes.some(Boolean)) data.round_modes = roundModes.join(',');

    return {
      id: id,
      data: data,
      modules: modules,
      warnings: warnings,
      actionCount: actionCount,
      accentHex: accentHex
    };
  }

  function dataToJson(data) {
    function val(v) {
      if (Array.isArray(v)) return v.map(val);
      if (v && typeof v === 'object') {
        if (v.__gd === 'Vector2') return [v.x, v.y];
        if (v.__gd === 'Color') return colorToHex(v);
        if (v.__call) return { [v.__call]: (v.args || []).map(val) };
        const o = {};
        for (const k of Object.keys(v)) o[k] = val(v[k]);
        return o;
      }
      return v;
    }
    return val(data);
  }

  function fmtNum(n) {
    if (!Number.isFinite(n)) return '0';
    if (Number.isInteger(n)) return String(n);
    return String(Number(n.toFixed(4)));
  }
  function gdInline(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return fmtNum(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(gdInline).join(', ') + ']';
    if (v.__gd === 'Vector2') return 'Vector2(' + fmtNum(v.x) + ', ' + fmtNum(v.y) + ')';
    if (v.__gd === 'Color') {
      if (typeof v.hex === 'string') return 'Color("' + v.hex + '")';
      let s = 'Color(' + fmtNum(v.r) + ', ' + fmtNum(v.g) + ', ' + fmtNum(v.b);
      if (v.a !== undefined && Number(v.a) !== 1) s += ', ' + fmtNum(v.a);
      return s + ')';
    }
    /* 其它 GDScript 构造调用（Rect2 / PackedVector2Array …）原样写回去 */
    if (v.__call) return String(v.__call) + '(' + (v.args || []).map(gdInline).join(', ') + ')';
    if (typeof v === 'object') {
      return '{' + Object.keys(v).map(function (k) { return '"' + k + '": ' + gdInline(v[k]); }).join(', ') + '}';
    }
    return String(v);
  }
  function fmtAction(a) {
    const keys = [];
    for (const k of ACTION_KEY_ORDER) {
      if (Object.prototype.hasOwnProperty.call(a, k) && a[k] !== undefined && a[k] !== null) keys.push(k);
    }
    Object.keys(a).sort().forEach(function (k) {
      if (ACTION_KEY_ORDER.indexOf(k) >= 0) return;
      if (k.charAt(0) === '_') return;
      if (a[k] === undefined || a[k] === null) return;
      keys.push(k);
    });
    return '{' + keys.map(function (k) { return '"' + k + '": ' + gdInline(a[k]); }).join(', ') + '}';
  }

  function formatEnemyFile(encounter, opts) {
    opts = opts || {};
    const built = buildData(encounter, opts);
    const data = built.data;
    const lines = [];
    lines.push('extends RefCounted');
    lines.push('## ' + data.name + ' —— 由弹幕工坊生成');
    lines.push('## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 回合。');
    lines.push('## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。');
    lines.push('## 工坊导入时不保留手写注释；段备注会重新写成每段前面的 # 行。');
    const note = (encounter.note || '').replace(/\r?\n/g, ' ').trim();
    if (note) lines.push('# 备注：' + note);
    lines.push('');
    lines.push('const DATA := {');
    lines.push('\t"name": ' + JSON.stringify(data.name) + ',');
    lines.push('\t"kind": ' + JSON.stringify(data.kind) + ',');
    lines.push('\t"accent": ' + gdInline(data.accent) + ',');
    lines.push('\t"hp": ' + data.hp + ',');
    lines.push('\t"mode": ' + JSON.stringify(data.mode) + ',');
    lines.push('\t"after_player_turn": ' + JSON.stringify(data.after_player_turn) + ',');
    lines.push('\t"field": ' + JSON.stringify(data.field) + ',');
    if (data.requires) lines.push('\t"requires": ' + gdInline(data.requires) + ',');
    for (const k of Object.keys(data)) {
      if (['name', 'kind', 'accent', 'hp', 'mode', 'after_player_turn', 'field', 'requires', 'modules', 'rounds'].indexOf(k) >= 0) continue;
      lines.push('\t' + JSON.stringify(k) + ': ' + gdInline(data[k]) + ',');
    }
    lines.push('\t"modules": [');
    built.modules.forEach(function (m, mi) {
      lines.push('\t\t# ' + (m.name || ('第 ' + (mi + 1) + ' 段')).replace(/\r?\n/g, ' '));
      const mNote = String(m.note || '').replace(/\r?\n/g, ' ').trim();
      if (mNote) lines.push('\t\t# 备注：' + mNote);
      lines.push('\t\t{');
      lines.push('\t\t\t"pos": Vector2(' + m.pos.x + ', ' + m.pos.y + '),');
      if (m.once) lines.push('\t\t\t"once": true,');
      if (m.spawnOn && m.playerSpawn) {
        lines.push('\t\t\t"player_spawn": Vector2(' + fmtNum(m.playerSpawn.x) + ', ' + fmtNum(m.playerSpawn.y) + '),');
      }
      lines.push('\t\t\t"script": [');
      for (const a of m.script) lines.push('\t\t\t\t' + fmtAction(a) + ',');
      lines.push('\t\t\t],');
      lines.push('\t\t},');
    });
    lines.push('\t],');
    lines.push('\t"rounds": ' + gdInline(data.rounds) + ',');
    lines.push('}');
    return {
      id: built.id,
      data: built.data,
      text: lines.join('\n') + '\n',
      warnings: built.warnings,
      actionCount: built.actionCount
    };
  }

  function formatDataJson(encounter, opts) {
    const built = buildData(encounter, opts);
    return { id: built.id, text: JSON.stringify(dataToJson(built.data), null, 2), warnings: built.warnings, actionCount: built.actionCount };
  }

  function formatAllJson(encounters, opts) {
    const out = {};
    const warnings = [];
    let actionCount = 0;
    for (const enc of encounters) {
      const built = buildData(enc, opts);
      out[built.id] = dataToJson(built.data);
      for (const w of built.warnings) warnings.push(w);
      actionCount += built.actionCount;
    }
    return { text: JSON.stringify(out, null, 2), warnings: warnings, actionCount: actionCount, count: encounters.length };
  }

  /* 命令行/测试用：把一组 .gd 文本导入成 encounters */
  function importEnemyFiles(files) {
    const encounters = [];
    const warnings = [];
    for (const f of files) {
      try {
        const data = parseEnemyFile(f.text);
        const enc = encounterFromData(data, f.id);
        for (const w of (enc.importWarnings || [])) warnings.push(w);
        delete enc.importWarnings;
        encounters.push(enc);
      } catch (err) {
        warnings.push({ level: 'skip', text: (f.id || '未知文件') + '：解析失败 ' + (err && err.message ? err.message : err) });
      }
    }
    return { encounters: encounters, warnings: warnings };
  }

  return {
    TARGET: TARGET,
    SPEEDS: SPEEDS,
    ENEMY_KEYS: ENEMY_KEYS,
    ACTION_LABELS: ACTION_LABELS,
    parseEnemyFile: parseEnemyFile,
    encounterFromData: encounterFromData,
    actionToEmitter: actionToEmitter,
    buildActions: buildActions,
    buildData: buildData,
    dataToJson: dataToJson,
    formatEnemyFile: formatEnemyFile,
    formatDataJson: formatDataJson,
    formatAllJson: formatAllJson,
    importEnemyFiles: importEnemyFiles,
    toTarget: toTarget,
    toWorkshop: toWorkshop,
    colorToHex: colorToHex,
    hexToColor: hexToColor,
    defaultField: defaultField,
    accentForKind: accentForKind,
    parseDataText: parseEnemyFile,
    parseRoundOnce: parseRoundOnce,
    parseRoundModes: parseRoundModes,
    normalizeRoundOnce: normalizeRoundOnce,
    normalizeRoundModes: normalizeRoundModes
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = DanmakuScriptGen;
