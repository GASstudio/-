/* =========================================================
 * 弹幕工坊 · Canvas 渲染层
 * 只读取 sim 的状态，不改它。
 * ========================================================= */
const DanmakuRender = (function () {
  'use strict';
  const D = Danmaku;
  const ARENA = D.ARENA;
  const BOSS = D.BOSS;
  const PLAYER = D.PLAYER;
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;

  function rgba(hex, a) {
    let h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    if (h.length !== 6) h = 'ffffff';
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(ARENA.w * dpr);
    canvas.height = Math.round(ARENA.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sprites = new Map();

    function bulletSprite(color, r, kind) {
      const key = color + '|' + r.toFixed(1) + '|' + (kind || 0);
      let s = sprites.get(key);
      if (s) return s;
      const glow = Math.max(6, r * 1.9);
      const size = Math.ceil((r + glow) * 2);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const cx = size / 2;
      /* 高弹从头顶过去（打不到站在地上的玩家），画得虚一点；穿透弹加一圈亮环 */
      const bodyAlpha = kind === 2 ? 0.55 : 1;

      // 外圈柔光
      const halo = g.createRadialGradient(cx, cx, r * 0.5, cx, cx, r + glow);
      halo.addColorStop(0, rgba(color, 0.5 * bodyAlpha));
      halo.addColorStop(0.35, rgba(color, 0.22 * bodyAlpha));
      halo.addColorStop(1, rgba(color, 0));
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cx, r + glow, 0, TAU);
      g.fill();

      // 实心弹体
      g.fillStyle = rgba(color, bodyAlpha);
      g.beginPath();
      g.arc(cx, cx, r, 0, TAU);
      g.fill();

      // 侧上方高光 + 中央白芯，读起来才像“弹”
      if (kind !== 2) {
        const hi = g.createRadialGradient(cx - r * 0.35, cx - r * 0.35, 0, cx, cx, r);
        hi.addColorStop(0, 'rgba(255,255,255,0.98)');
        hi.addColorStop(0.42, 'rgba(255,255,255,0.72)');
        hi.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hi;
        g.beginPath();
        g.arc(cx, cx, r, 0, TAU);
        g.fill();
      }

      g.strokeStyle = 'rgba(255,255,255,' + (kind === 2 ? 0.45 : 0.5) + ')';
      g.lineWidth = Math.max(0.8, r * 0.14);
      if (kind === 2) g.setLineDash([2.5, 2.5]);
      g.beginPath();
      g.arc(cx, cx, Math.max(1, r - 0.7), 0, TAU);
      g.stroke();
      g.setLineDash([]);

      if (kind === 1) {
        g.strokeStyle = 'rgba(255,255,255,0.95)';
        g.lineWidth = Math.max(1.2, r * 0.24);
        g.beginPath();
        g.arc(cx, cx, r + 1.6, 0, TAU);
        g.stroke();
      }

      s = { c: c, half: size / 2 };
      sprites.set(key, s);
      if (sprites.size > 160) {
        const first = sprites.keys().next().value;
        sprites.delete(first);
      }
      return s;
    }

    function drawBackground(t) {
      const bg = ctx.createRadialGradient(ARENA.w / 2, BOSS.y + 60, 40, ARENA.w / 2, ARENA.h / 2, ARENA.w * 0.78);
      bg.addColorStop(0, '#141a2e');
      bg.addColorStop(0.55, '#0b0f1c');
      bg.addColorStop(1, '#06080f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, ARENA.w, ARENA.h);

      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.055)';
      ctx.lineWidth = 1;
      const step = 60;
      ctx.beginPath();
      for (let x = step; x < ARENA.w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, ARENA.h);
      }
      for (let y = step; y < ARENA.h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(ARENA.w, y + 0.5);
      }
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = 'rgba(148, 197, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, ARENA.w - 2, ARENA.h - 2);
      ctx.restore();

      // 一点低频呼吸光，避免画面太死
      const pulse = 0.035 + Math.sin(t * 1.1) * 0.015;
      const g2 = ctx.createRadialGradient(ARENA.w / 2, BOSS.y, 10, ARENA.w / 2, BOSS.y, 260);
      g2.addColorStop(0, 'rgba(129,140,248,' + pulse + ')');
      g2.addColorStop(1, 'rgba(129,140,248,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, ARENA.w, ARENA.h);
    }

    function drawBoss(sim) {
      const color = sim.pattern ? sim.pattern.color || '#8b5cf6' : '#8b5cf6';
      const t = sim.time;
      const x = sim.boss ? sim.boss.x : BOSS.x;
      const y = sim.boss ? sim.boss.y : BOSS.y;

      ctx.save();
      const halo = ctx.createRadialGradient(x, y, 4, x, y, 96);
      halo.addColorStop(0, rgba(color, 0.35));
      halo.addColorStop(0.4, rgba(color, 0.12));
      halo.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 96, 0, TAU);
      ctx.fill();

      ctx.translate(x, y);

      // 三层旋转刻度环
      for (let i = 0; i < 3; i++) {
        const r = 34 + i * 12;
        const spin = t * (0.55 + i * 0.32) * (i % 2 ? -1 : 1);
        const dash = 4 + i * 3;
        ctx.save();
        ctx.rotate(spin);
        ctx.strokeStyle = rgba(color, 0.5 - i * 0.1);
        ctx.lineWidth = i === 1 ? 2 : 1.4;
        ctx.setLineDash([dash, 9 + i * 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // 六边形核心
      const core = ctx.createRadialGradient(0, -6, 2, 0, 0, 30);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.35, rgba(color, 0.95));
      core.addColorStop(1, rgba(color, 0.08));
      ctx.fillStyle = core;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = t * 0.4 + i * TAU / 6;
        const px = Math.cos(a) * 25;
        const py = Math.sin(a) * 25;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rgba(color, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();

      // 中心竖瞳
      ctx.fillStyle = 'rgba(10,12,22,0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 11, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.9);
      ctx.beginPath();
      ctx.arc(0, -5, 2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    function drawBullets(sim) {
      const b = sim.bullets;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < b.length; i++) {
        const o = b[i];
        const s = bulletSprite(o.color, Math.round(o.r * 2) / 2, o.kind || 0);
        ctx.drawImage(s.c, o.x - s.half, o.y - s.half);
      }
      ctx.restore();
    }

    /* 压场后的弹幕盒：盒外压暗，盒子描边（和游戏里 arena.gd 的 bounds 一致） */
    function drawBounds(sim) {
      const b = sim.bounds;
      if (!b) return;
      if (b.x === 0 && b.y === 0 && b.w === ARENA.w && b.h === ARENA.h) return;
      ctx.save();
      ctx.fillStyle = 'rgba(4, 6, 12, 0.62)';
      ctx.beginPath();
      ctx.rect(0, 0, ARENA.w, ARENA.h);
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, Math.max(0, b.w - 2), Math.max(0, b.h - 2));
      ctx.restore();
    }

    /* 蓄力预览线：线 = 实际弹道（方向在蓄力开始时就锁死了） */
    function drawCharge(sim) {
      const groups = sim.chargePreview ? sim.chargePreview() : [];
      if (!groups.length) return;
      ctx.save();
      for (const g of groups) {
        const pulse = 0.4 + 0.4 * Math.abs(Math.sin(sim.time * 18));
        ctx.strokeStyle = rgba(g.color, pulse * (0.3 + 0.7 * g.k));
        ctx.lineWidth = g.kind === 2 ? 1.2 : 1.7;
        ctx.setLineDash([10, 8]);
        for (const ln of g.lines) {
          ctx.beginPath();
          ctx.moveTo(ln.x, ln.y);
          ctx.lineTo(ln.x + ln.dx * ln.len, ln.y + ln.dy * ln.len);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* 闪电：预警时画一条窄的雷柱区，落雷时画折线闪电。
       l.x/l.y 是起点，l.angle 是方向（度），l.length 是长度；支持斜雷。 */
    function drawLightningBolt(l) {
      const h = l.length;
      const w = Math.max(8, l.width);
      const rad = (Number.isFinite(Number(l.angle)) ? Number(l.angle) : 90) * Math.PI / 180;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(rad);
      if (l.t < l.telegraph) {
        const k = l.telegraph > 0 ? Math.min(1, l.t / l.telegraph) : 1;
        const blink = 0.3 + 0.45 * Math.abs(Math.sin(l.t * 24));
        ctx.fillStyle = rgba(l.color, 0.06 + 0.05 * k);
        ctx.fillRect(0, -w / 2, h, w);
        ctx.strokeStyle = rgba(l.color, blink * (0.35 + k * 0.5));
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 8]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(h, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = rgba(l.color, 0.7 * (0.35 + k * 0.5));
        ctx.beginPath();
        ctx.arc(h, 0, 4 + k * 4, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }
      const left = (l.telegraph + l.life) - l.t;
      const fade = Math.min(1, left / 0.12) * Math.min(1, (l.t - l.telegraph) / 0.06 + 0.3);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(l.color, 0.11 * fade);
      ctx.fillRect(0, -w / 2, h, w);
      let s = (Math.floor(l.t * 120) * 2654435761 + Math.floor(l.x * 17) + Math.floor(l.y * 31)) >>> 0;
      function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
      const steps = 16;
      for (let pass = 0; pass < 3; pass++) {
        const amp = [w * 0.32, w * 0.52, w * 0.18][pass];
        const pts = [];
        for (let j = 0; j <= steps; j++) {
          const xx = h * j / steps;
          const off = (j === 0 || j === steps) ? 0 : (rnd() * 2 - 1) * amp;
          pts.push([xx, off]);
        }
        ctx.strokeStyle = pass === 1 ? rgba(l.color, 0.35 * fade) : rgba('#ffffff', (pass === 0 ? 0.75 : 0.95) * fade);
        ctx.lineWidth = pass === 1 ? Math.max(4, w * 0.45) : Math.max(1.2, w * 0.16);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rgba('#ffffff', 0.8 * fade);
      ctx.beginPath();
      ctx.arc(h, 0, Math.max(4, w * 0.22), 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    /* 重锤预警：画受击形状 + 上方锤子；落地后画一圈余波 */
    function drawHammer(l) {
      const wait = l.wait || 0;
      const slam = l.slam || 0.12;
      const shape = l.shape || 'rect';
      const w = l.w || 96;
      const h = l.h || 64;
      const r = l.r || Math.min(w, h) * 0.5;

      function shapePath(k) {
        ctx.beginPath();
        if (shape === 'circle') {
          ctx.arc(0, 0, r * k, 0, TAU);
        } else if (shape === 'ellipse') {
          ctx.ellipse(0, 0, w * 0.5 * k, h * 0.5 * k, 0, 0, TAU);
        } else if (shape === 'polygon' && Array.isArray(l.points) && l.points.length >= 3) {
          for (let i = 0; i < l.points.length; i++) {
            const p = l.points[i];
            if (i === 0) ctx.moveTo(p[0] * k, p[1] * k); else ctx.lineTo(p[0] * k, p[1] * k);
          }
          ctx.closePath();
        } else {
          ctx.rect(-w * 0.5 * k, -h * 0.5 * k, w * k, h * k);
        }
      }

      function drawIcon(y) {
        ctx.save();
        ctx.translate(0, y);
        ctx.fillStyle = rgba(l.color, 0.95);
        ctx.fillRect(-24, -54, 48, 18);
        ctx.fillStyle = rgba('#f5ead0', 0.95);
        ctx.fillRect(-3, -36, 6, 36);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(l.x, l.y);
      if (l.t < l.telegraph) {
        const k = wait > 0 ? Math.min(1, l.t / wait) : 1;
        const blink = 0.3 + 0.45 * Math.abs(Math.sin(l.t * 24));
        shapePath(1);
        ctx.fillStyle = rgba(l.color, 0.08 + 0.05 * k);
        ctx.fill();
        ctx.strokeStyle = rgba(l.color, 0.75 + 0.25 * blink);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        shapePath(Math.max(0.18, 1 - k * 0.82));
        ctx.strokeStyle = rgba('#ffffff', 0.35);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        let hy;
        if (l.t < wait) hy = -64 + Math.sin(l.t * 5) * 3;
        else {
          const p = Math.min(1, (l.t - wait) / slam);
          hy = -64 * (1 - p * p);
        }
        drawIcon(hy);
        ctx.restore();
        return;
      }
      const after = Math.max(0, l.t - l.telegraph);
      const fade = Math.max(0, 1 - after / (l.life || 0.22));
      shapePath(1 + 0.22 * (1 - fade));
      ctx.fillStyle = rgba(l.color, 0.28 * fade);
      ctx.fill();
      ctx.strokeStyle = rgba(l.color, 0.9 * fade);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawIcon(0);
      ctx.restore();
    }

    function drawLasers(sim) {
      const list = sim.lasers;
      if (!list.length) return;
      ctx.save();
      for (let i = 0; i < list.length; i++) {
        const l = list[i];
        if (l.kind === 'lightning') { drawLightningBolt(l); continue; }
        if (l.kind === 'hammer') { drawHammer(l); continue; }
        const rad = l.angle * Math.PI / 180;
        const ex = l.x + Math.cos(rad) * l.length;
        const ey = l.y + Math.sin(rad) * l.length;

        if (l.t < l.telegraph) {
          const k = l.telegraph > 0 ? l.t / l.telegraph : 1;
          const blink = 0.28 + 0.42 * Math.abs(Math.sin(l.t * 26));
          ctx.strokeStyle = rgba(l.color, blink * (0.45 + k * 0.55));
          ctx.lineWidth = 1.5 + k * 2;
          ctx.setLineDash([9, 7]);
          ctx.beginPath();
          ctx.moveTo(l.x, l.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = rgba(l.color, 0.8);
          ctx.beginPath();
          ctx.arc(l.x, l.y, 3 + k * 3, 0, TAU);
          ctx.fill();
          continue;
        }

        const left = (l.telegraph + l.life) - l.t;
        const fade = Math.min(1, left / (l.fade || 0.14)) * Math.min(1, (l.t - l.telegraph) / 0.08 + 0.25);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(l.color, 0.18 * fade);
        ctx.lineWidth = l.width * 1.9;
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(ex, ey); ctx.stroke();

        ctx.strokeStyle = rgba(l.color, 0.55 * fade);
        ctx.lineWidth = l.width;
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(ex, ey); ctx.stroke();

        ctx.strokeStyle = rgba('#ffffff', 0.9 * fade);
        ctx.lineWidth = Math.max(1.5, l.width * 0.28);
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(ex, ey); ctx.stroke();

        ctx.fillStyle = rgba('#ffffff', 0.85 * fade);
        ctx.beginPath();
        ctx.arc(l.x, l.y, 6, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }

    function drawPlayer(sim, opts) {
      const p = sim.player;
      const blink = sim.invuln > 0 ? (Math.sin(sim.time * 40) * 0.5 + 0.5) * 0.55 + 0.45 : 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = blink;

      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
      halo.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
      halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, TAU);
      ctx.fill();

      // 机体
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, 8);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 10);
      ctx.lineTo(-4, 5);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      const body = ctx.createLinearGradient(0, -13, 0, 10);
      body.addColorStop(0, '#ffffff');
      body.addColorStop(0.55, '#7dd3fc');
      body.addColorStop(1, '#2563eb');
      ctx.fillStyle = body;
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 判定点
      if (opts.hitbox !== false) {
        ctx.fillStyle = 'rgba(255, 59, 92, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, PLAYER.r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // 冲刺次数（游戏里 dash_count 从 3 开始）
      const charges = PLAYER.dashCharges || 3;
      const left = sim.dashCount != null ? sim.dashCount : charges;
      for (let i = 0; i < charges; i++) {
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 19, 2.4, 0, TAU);
        ctx.fillStyle = i < left ? 'rgba(186, 230, 253, 0.95)' : 'rgba(148, 163, 184, 0.35)';
        ctx.fill();
      }
      ctx.restore();
    }

    function polyline(pts) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
    }

    function drawOverlay(sim, opts) {
      const boss = sim.boss || BOSS;

      // 正在画的线
      if (opts.drawStroke && opts.drawStroke.length) {
        const pts = opts.drawStroke;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
        ctx.lineWidth = 10;
        polyline(pts);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        polyline(pts);
        ctx.stroke();
        ctx.setLineDash([]);
        const last = pts[pts.length - 1];
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(last.x, last.y, 4.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // 选中轨迹的编辑点
      const pe = opts.pathEmitter;
      if (pe && Array.isArray(pe.path) && pe.path.length > 1) {
        const ox = boss.x + (pe.offsetX || 0);
        const oy = boss.y + (pe.offsetY || 0);
        const pts = pe.path.map(function (p) { return { x: ox + p[0], y: oy + p[1] }; });
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(pe.color, 0.22);
        ctx.lineWidth = 8;
        polyline(pts);
        ctx.stroke();
        ctx.strokeStyle = rgba(pe.color, 0.85);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 5]);
        polyline(pts);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < pts.length; i++) {
          const active = i === opts.pathActive;
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, active ? 7 : 5, 0, TAU);
          ctx.fillStyle = i === 0 ? rgba(pe.color, 0.95) : 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = active ? '#ffffff' : rgba('#ffffff', 0.75);
          ctx.lineWidth = active ? 2.2 : 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 角度手柄：拖它直接改发射角
      const ae = opts.angleEmitter;
      if (ae) {
        const rad = ae.angle * DEG;
        const r = 96;
        const ex = boss.x + Math.cos(rad) * r;
        const ey = boss.y + Math.sin(rad) * r;
        ctx.save();
        ctx.strokeStyle = rgba(ae.color, 0.65);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, TAU);
        ctx.fillStyle = rgba(ae.color, 0.9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '11px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
        ctx.fillText(Math.round(ae.angle) + '°', ex + 12, ey + 4);
        ctx.restore();
      }

      // 玩家出生点：这一段开始时玩家站的位置（可拖）
      const sp = opts.spawn;
      if (sp && Number.isFinite(Number(sp.x)) && Number.isFinite(Number(sp.y))) {
        ctx.save();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.95)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 13, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(sp.x - 6, sp.y);
        ctx.lineTo(sp.x + 6, sp.y);
        ctx.moveTo(sp.x, sp.y - 6);
        ctx.lineTo(sp.x, sp.y + 6);
        ctx.stroke();
        ctx.font = '11px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = 'rgba(167, 243, 208, 0.95)';
        ctx.fillText('出生', sp.x + 17, sp.y + 4);
        ctx.restore();
      }

      // 敌人可拖动提示
      if (opts.tool === 'move') {
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 7]);
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, 45, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        const ticks = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
        ctx.lineWidth = 1.6;
        for (const t of ticks) {
          const cx = boss.x + t[0] * 45;
          const cy = boss.y + t[1] * 45;
          ctx.beginPath();
          ctx.moveTo(cx - t[0] * 6, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy - t[1] * 6);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function draw(sim, opts) {
      opts = opts || {};
      ctx.save();
      ctx.clearRect(0, 0, ARENA.w, ARENA.h);

      if (sim.shake > 0) {
        ctx.translate((Math.random() * 2 - 1) * sim.shake * 8, (Math.random() * 2 - 1) * sim.shake * 8);
      }

      drawBackground(sim.time);
      drawBounds(sim);
      drawBoss(sim);
      drawCharge(sim);
      drawLasers(sim);
      drawBullets(sim);
      drawPlayer(sim, opts);
      ctx.restore();

      drawOverlay(sim, opts);

      if (sim.flash > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 70, 90, ' + (sim.flash * 0.15).toFixed(3) + ')';
        ctx.fillRect(0, 0, ARENA.w, ARENA.h);
        ctx.restore();
      }
    }

    return { draw: draw, ctx: ctx, sprites: sprites };
  }

  return { create: create, rgba: rgba };
})();
