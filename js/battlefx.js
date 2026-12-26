'use strict';
// ═════════════════════════ 戰鬥演出：粒子、刀光、傷害數字、鏡頭 ═════════════════════════
// 全部用程式繪製，不依賴圖片。BattleScene 每個「戰鬥格」呼叫一次 update()，
// 繪製時先 applyCam() 再畫場景，粒子分成地面層（layer 0）與前景層（layer 1）。
const Ease = {
  out: t => 1 - (1 - t) * (1 - t),
  out3: t => 1 - Math.pow(1 - t, 3),
  in2: t => t * t,
  io: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
};
const lerp = (a, b, t) => a + (b - a) * t;
const frand = (a, b) => a + Math.random() * (b - a);
// 各屬性的配色：亮 → 主色 → 暗
const EL_FX = {
  fire: ['#fff1b8', '#ff9a3c', '#d8421e'], water: ['#eafcff', '#6fd0ff', '#2f7fd8'], wind: ['#f2fff0', '#8fe8a8', '#3fae7a'],
  earth: ['#fff0cf', '#d9a45a', '#8a5a2e'], none: ['#ffffff', '#c9a6ff', '#7a4fd8'], phys: ['#ffffff', '#cfe6ff', '#7fa8e8'],
  heal: ['#f4fff0', '#8ff0a0', '#3fbf78'], gold: ['#fffbe0', '#f4c542', '#d88a1e'], dark: ['#f0e0ff', '#a070e0', '#4a2f8a']
};
const CAM_Y = 300;                 // 鏡頭縮放的中心高度（大約是地面）
const CAM_BASE = 1.03;             // 基本放大一點點，震動時邊緣才不會露出空白

class BattleFx {
  constructor() {
    this.ps = []; this.nums = []; this.t = 0;
    this.cam = { x: 0, y: 0, z: CAM_BASE, tx: 0, ty: 0, tz: CAM_BASE, k: 0.16 };
    this.shakeT = 0; this.shakeP = 0; this.flashA = 0; this.flashC = '#fff'; this.dim = 0; this.dimT = 0;
  }
  // ───────── 更新 ─────────
  update() {
    this.t++;
    const c = this.cam; c.x += (c.tx - c.x) * c.k; c.y += (c.ty - c.y) * c.k; c.z += (c.tz - c.z) * c.k;
    if (this.shakeT > 0) this.shakeT--;
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - 0.09);
    this.dim += (this.dimT - this.dim) * 0.25;
    const ps = this.ps; let n = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.delay > 0) { p.delay--; ps[n++] = p; continue; }
      p.t++; if (p.t >= p.life) continue;
      p.x += p.vx; p.y += p.vy; p.vy += p.g; if (p.drag !== 1) { p.vx *= p.drag; p.vy *= p.drag; } p.rot += p.vr;
      if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -0.4; p.vx *= 0.7; }
      ps[n++] = p;
    }
    ps.length = n;
    n = 0; for (const q of this.nums) { if (q.delay > 0) { q.delay--; this.nums[n++] = q; continue; } if (++q.t < q.life) this.nums[n++] = q; } this.nums.length = n;
  }
  add(type, x, y, o) {
    const p = Object.assign({ type, x, y, vx: 0, vy: 0, g: 0, drag: 1, rot: 0, vr: 0, t: 0, life: 20, size: 4, col: '#fff', layer: 1, delay: 0, a: 1 }, o);
    if (this.ps.length < 900) this.ps.push(p); return p;
  }
  // ───────── 鏡頭 ─────────
  camTo(x, y, z, k) { const c = this.cam; c.tz = Math.max(CAM_BASE, z || CAM_BASE); const lim = W / 2 * (1 - 1 / c.tz); c.tx = clamp(x || 0, -lim, lim); c.ty = clamp(y || 0, -40 * (c.tz - 1) * 4, 40 * (c.tz - 1) * 4); if (k) c.k = k; }
  camReset(k) { this.camTo(0, 0, CAM_BASE, k || 0.16); }
  camFocus(wx, wy, z, k) { this.camTo((wx - W / 2) * 0.55, (wy - CAM_Y) * 0.35, z, k); }   // 讓某個場上座標靠近畫面中央
  camPunch(z) { this.cam.z += z; }                                                        // 瞬間推近，之後自己彈回
  applyCam(ctx) {
    const c = this.cam; let sx = 0, sy = 0;
    if (this.shakeT > 0) { const m = this.shakeP * this.shakeT / 12; sx = Math.sin(this.t * 2.3) * m; sy = Math.cos(this.t * 2.9) * m * 0.7; }
    ctx.translate(W / 2 + sx, CAM_Y + sy); ctx.scale(c.z, c.z); ctx.translate(-W / 2 - c.x, -CAM_Y - c.y);
  }
  shake(p, t) { if (p >= this.shakeP || this.shakeT <= 0) { this.shakeP = p; this.shakeT = t || 10; } }
  flash(a, col) { this.flashA = Math.max(this.flashA, a); this.flashC = col || '#fff'; }

  // ───────── 特效配方 ─────────
  // 命中火花：星芒 + 放射火花 + 衝擊環
  hitSpark(x, y, o) {
    o = o || {}; const c = EL_FX[o.el] || EL_FX.phys, big = o.big ? 1.5 : 1, dir = o.dir || 0;
    this.add('star', x, y, { life: 9, size: 22 * big, col: c[0], rot: frand(0, 1.5) });
    this.add('ring', x, y, { life: 12, size: 8, r1: 34 * big, col: c[1], w: 3 });
    for (let i = 0; i < 10 * big; i++) { const a = frand(0, 6.283), s = frand(2.5, 7) * big; this.add('spark', x, y, { vx: Math.cos(a) * s + dir * 2.5, vy: Math.sin(a) * s - 0.5, g: 0.18, drag: 0.9, life: 10 + rnd(8), size: frand(6, 12), col: i % 3 ? c[1] : c[0] }); }
    for (let i = 0; i < 4; i++) this.add('dot', x + frand(-8, 8), y + frand(-8, 8), { vx: frand(-1, 1) + dir, vy: frand(-2, 0), life: 14 + rnd(8), size: frand(3, 6), col: c[0] });
  }
  // 弧形刀光。dir：面向（-1 朝左）。kind：'h' 橫斬、'v' 縱斬、'u' 上撩、'x' 交叉
  slash(x, y, o) {
    o = o || {}; const c = EL_FX[o.el] || EL_FX.phys, d = o.dir || 1, kind = o.kind || 'h', r = o.r || 34, life = o.life || 9;
    const mk = (a0, a1, rr_, tilt) => this.add('slash', x, y, { life, size: rr_, a0, a1, tilt: tilt || 0, flip: d, col: c[0], col2: c[1], w: o.w || 11 });
    if (kind === 'h') mk(-2.3, 0.7, r, 0.25);
    else if (kind === 'v') mk(-1.9, 1.3, r * 1.05, 1.35);
    else if (kind === 'u') mk(1.6, -1.5, r, 1.1);
    else if (kind === 'x') { mk(-2.2, 0.9, r, 0.8); const p = mk(2.2, -0.9, r, -0.8); p.delay = 3; }
    else if (kind === 'spin') { mk(-3.1, 3.1, r * 1.25, 0.12); }
  }
  // 衝刺揚塵
  dust(x, y, dir, n) { for (let i = 0; i < (n || 5); i++) this.add('puff', x + frand(-6, 6), y + frand(-3, 1), { vx: -dir * frand(0.3, 1.6), vy: frand(-0.9, -0.1), drag: 0.94, life: 14 + rnd(10), size: frand(5, 10), col: 'rgba(255,250,235,0.55)', layer: 0 }); }
  // 地面魔法陣（施法者腳下）
  circle(x, y, el, life) { const c = EL_FX[el] || EL_FX.none; this.add('rune', x, y, { life: life || 30, size: 30, col: c[1], col2: c[0], layer: 0 }); for (let i = 0; i < 8; i++) this.add('dot', x + frand(-24, 24), y + frand(-4, 4), { vy: frand(-1.8, -0.6), life: 18 + rnd(14), size: frand(2, 4), col: c[0], delay: rnd(14) }); }
  // 聚氣：光點往中心收攏
  gather(x, y, el, n) { const c = EL_FX[el] || EL_FX.none; for (let i = 0; i < (n || 12); i++) { const a = frand(0, 6.283), d = frand(34, 60), life = 12 + rnd(8); this.add('dot', x + Math.cos(a) * d, y + Math.sin(a) * d, { vx: -Math.cos(a) * d / life, vy: -Math.sin(a) * d / life, life, size: frand(2.5, 5), col: i % 2 ? c[0] : c[1], delay: rnd(6) }); } }
  // 飛行物（箭、魔彈）：life 格內從 (x0,y0) 飛到 (x1,y1)
  bolt(x0, y0, x1, y1, life, o) { o = o || {}; const c = EL_FX[o.el] || EL_FX.phys; return this.add('bolt', x0, y0, { x0, y0, x1, y1, life, size: o.size || 5, col: c[0], col2: c[1], arc: o.arc || 0, arrow: !!o.arrow }); }
  // 屬性爆發（魔法命中）
  burst(x, y, el, big) {
    const c = EL_FX[el] || EL_FX.none, k = big ? 1.4 : 1;
    this.add('ring', x, y, { life: 14, size: 6, r1: 44 * k, col: c[1], w: 4 }); this.add('glow', x, y, { life: 10, size: 46 * k, col: c[1] });
    if (el === 'fire') { for (let i = 0; i < 16 * k; i++) this.add('flame', x + frand(-14, 14) * k, y + frand(-4, 12), { vx: frand(-0.9, 0.9), vy: frand(-3.6, -1.4), drag: 0.97, life: 16 + rnd(12), size: frand(7, 13) * k, col: c[0], col2: c[1], col3: c[2], delay: rnd(5) }); for (let i = 0; i < 8; i++) this.add('spark', x, y, { vx: frand(-4, 4), vy: frand(-6, -1), g: 0.22, life: 14 + rnd(8), size: 7, col: c[0] }); }
    else if (el === 'water') { for (let i = 0; i < 5 * k; i++) this.add('spike', x + (i - 2 * k) * 11, y + 14, { life: 20, size: frand(26, 44) * k, col: c[0], col2: c[1], delay: i * 1.5 | 0, tilt: frand(-0.25, 0.25), layer: 1 }); for (let i = 0; i < 12; i++) this.add('dot', x + frand(-16, 16), y + frand(-10, 10), { vx: frand(-3, 3), vy: frand(-4.5, -1), g: 0.3, life: 16 + rnd(8), size: frand(2.5, 5), col: i % 2 ? c[0] : c[1] }); }
    else if (el === 'wind') { for (let i = 0; i < 4; i++) this.add('slash', x + frand(-8, 8), y + frand(-12, 8), { life: 10, size: frand(20, 34) * k, a0: frand(-3, 0), a1: frand(1, 3.6), tilt: frand(-0.6, 0.6), flip: i % 2 ? 1 : -1, col: c[0], col2: c[1], w: 7, delay: i * 2 }); for (let i = 0; i < 10; i++) { const a = frand(0, 6.283); this.add('spark', x, y, { vx: Math.cos(a) * 5, vy: Math.sin(a) * 3, drag: 0.9, life: 12 + rnd(6), size: 12, col: c[1] }); } }
    else if (el === 'earth') { for (let i = 0; i < 9 * k; i++) this.add('shard', x + frand(-18, 18), y + 12, { vx: frand(-3, 3), vy: frand(-7.5, -3), g: 0.45, vr: frand(-0.4, 0.4), life: 22 + rnd(8), size: frand(5, 10) * k, col: i % 2 ? c[1] : c[2], floor: y + 18 }); this.dust(x, y + 16, 0, 8); }
    else { for (let i = 0; i < 12 * k; i++) { const a = frand(0, 6.283), s = frand(2, 6); this.add('dot', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 0.9, life: 14 + rnd(10), size: frand(3, 6), col: i % 2 ? c[0] : c[1] }); } this.add('star', x, y, { life: 10, size: 28 * k, col: c[0] }); }
  }
  // 回復：光柱 + 上升的十字光點
  heal(x, y) { const c = EL_FX.heal; this.add('pillar', x, y, { life: 22, size: 26, col: c[1], h: 90 }); this.add('ring', x, y, { life: 16, size: 6, r1: 30, col: c[1], w: 3, flat: 0.35, layer: 0 }); for (let i = 0; i < 10; i++) this.add('plus', x + frand(-18, 18), y - frand(0, 30), { vy: frand(-1.8, -0.7), life: 20 + rnd(12), size: frand(4, 7), col: i % 2 ? c[0] : c[1], delay: rnd(8) }); }
  // 能力上升 / 下降：往上或往下流動的箭頭
  buff(x, y, col, down) { for (let i = 0; i < 6; i++) this.add('chev', x + frand(-16, 16), y - frand(4, 44), { vy: down ? 1.3 : -1.5, life: 20 + rnd(8), size: 6, col, down: !!down, delay: i * 2 }); this.add('ring', x, y, { life: 16, size: 8, r1: 28, col, w: 3, flat: 0.35, layer: 0 }); }
  // 狀態異常附著時的小爆點
  status(x, y, col) { this.add('ring', x, y, { life: 12, size: 4, r1: 22, col, w: 3 }); for (let i = 0; i < 6; i++) { const a = frand(0, 6.283); this.add('dot', x, y, { vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, drag: 0.9, life: 14, size: 4, col }); } }
  // 燃魂氣場：每格呼叫，持續冒出金色火焰
  aura(x, y, el, rate) { if (Math.random() > (rate || 0.5)) return; const c = EL_FX[el] || EL_FX.gold; this.add('flame', x + frand(-13, 13), y - frand(0, 10), { vx: frand(-0.3, 0.3), vy: frand(-2.4, -1.2), life: 16 + rnd(10), size: frand(5, 9), col: c[0], col2: c[1], col3: c[2], layer: rnd(2) }); }
  // 衝擊波（落地、重擊）
  shock(x, y, col, r) { this.add('ring', x, y, { life: 16, size: 8, r1: r || 60, col: col || '#fff', w: 4, flat: 0.32, layer: 0 }); this.dust(x - 10, y, -1, 4); this.dust(x + 10, y, 1, 4); }
  // 碎裂：把一張已畫好的圖切成三角碎片飛散。cv 是離屏畫布（ratio = 畫布像素 ÷ 邏輯像素）
  shatter(cv, x, y, w, h, ratio, o) {
    o = o || {}; const cols = o.cols || Math.max(4, Math.round(w / 16)), rows = o.rows || Math.max(4, Math.round(h / 16)), pw = w / cols, ph = h / rows, cx = x + w / 2, cy = y + h * 0.55;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) {
      const px = x + i * pw + pw / 2, py = y + j * ph + ph / 2, a = Math.atan2(py - cy, px - cx) + frand(-0.5, 0.5), s = frand(1.2, 4.6) * (o.pow || 1);
      this.add('piece', px, py, { cv, sx: i * pw * ratio, sy: j * ph * ratio, sw: pw * ratio, sh: ph * ratio, pw, ph, tri: k, vx: Math.cos(a) * s, vy: Math.sin(a) * s - frand(1, 3), g: 0.22, vr: frand(-0.3, 0.3), life: 26 + rnd(16), delay: rnd(3) });
    }
    for (let i = 0; i < 14; i++) { const a = frand(0, 6.283), s = frand(1, 5); this.add('dot', cx, cy, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, drag: 0.92, life: 18 + rnd(12), size: frand(2, 5), col: o.col || '#fff' }); }
    this.add('ring', cx, cy, { life: 14, size: 10, r1: Math.max(w, h) * 0.8, col: '#fff', w: 3 });
  }
  // 放射狀集中線（大招、靈光）
  lines(x, y, col, n) { for (let i = 0; i < (n || 18); i++) { const a = frand(0, 6.283); this.add('ray', x, y, { rot: a, life: 10 + rnd(8), size: frand(120, 260), r0: frand(40, 80), col: col || '#fff', w: frand(1.5, 4), delay: rnd(6) }); } }
  // 勝利時飄落的紙片
  confetti() { const cs = ['#f4c542', '#f0806f', '#56bdb5', '#fbf3dc', '#9fe8ff']; for (let i = 0; i < 40; i++) this.add('conf', frand(0, W), frand(-80, -10), { vx: frand(-0.6, 0.6), vy: frand(1.2, 2.8), vr: frand(-0.25, 0.25), life: 110 + rnd(60), size: frand(4, 7), col: pick(cs), delay: rnd(40), hud: true }); }

  // ───────── 傷害數字 ─────────
  // o: { color, size, tag(上方小字), delay, crit, total }
  num(x, y, s, o) { o = o || {}; this.nums.push({ x, y, s: String(s), t: 0, life: o.life || 52, delay: o.delay || 0, color: o.color || '#fff', size: o.size || 20, tag: o.tag, tagCol: o.tagCol, crit: !!o.crit }); }

  // ───────── 繪製 ─────────
  draw(ctx, layer, hud) {
    for (const p of this.ps) {
      if (p.delay > 0 || p.layer !== layer || !!p.hud !== !!hud) continue;
      const k = p.t / p.life, fade = 1 - k;
      ctx.save();
      switch (p.type) {
        case 'dot': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 1.6) * p.a; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.size * (0.4 + 0.6 * fade)), 0, 7); ctx.fill(); break;
        case 'glow': { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (0.6 + 0.6 * k)); g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = fade * 0.8; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + 0.6 * k), 0, 7); ctx.fill(); break; }
        case 'puff': ctx.globalAlpha = fade * 0.9; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + 0.7 * k), 0, 7); ctx.fill(); break;
        case 'spark': { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 1.5); const l = Math.hypot(p.vx, p.vy) || 1, len = p.size * fade + 2; ctx.strokeStyle = p.col; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / l * len, p.y - p.vy / l * len); ctx.stroke(); break; }
        case 'ring': { const r = lerp(p.size, p.r1, Ease.out(k)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade; ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(0.5, p.w * fade); ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, 7); ctx.stroke(); break; }
        case 'star': { const s = p.size * (k < 0.3 ? Ease.out(k / 0.3) : 1 - (k - 0.3) / 0.7 * 0.6); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 2); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; for (let i = 0; i < 2; i++) { ctx.rotate(i * Math.PI / 4); const s2 = i ? s * 0.55 : s; ctx.beginPath(); ctx.moveTo(-s2, 0); ctx.quadraticCurveTo(0, 0, 0, -s2); ctx.quadraticCurveTo(0, 0, s2, 0); ctx.quadraticCurveTo(0, 0, 0, s2); ctx.quadraticCurveTo(0, 0, -s2, 0); ctx.fill(); } break; }
        case 'slash': {
          // 揮出時弧線由起點掃到終點，之後尾端追上來變細消失
          const head = Ease.out3(Math.min(1, k / 0.45)), tail = Ease.in2(Math.max(0, (k - 0.25) / 0.75));
          const a0 = lerp(p.a0, p.a1, tail), a1 = lerp(p.a0, p.a1, head); if (Math.abs(a1 - a0) < 0.02) break;
          ctx.translate(p.x, p.y); ctx.scale(p.flip, 1); ctx.rotate(p.tilt); ctx.scale(1, 0.62);
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 2.2);
          const ccw = p.a1 < p.a0, r = p.size, w = p.w * (1 - tail * 0.5);
          ctx.beginPath(); ctx.arc(0, 0, r, a0, a1, ccw); ctx.arc(w * 0.9, 0, r - w * 0.15, a1, a0, !ccw); ctx.closePath();
          const g = ctx.createRadialGradient(0, 0, r - w, 0, 0, r + 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, p.col2); g.addColorStop(1, p.col); ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = p.col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, r, a0, a1, ccw); ctx.stroke(); break;
        }
        case 'shard': ctx.globalAlpha = Math.min(1, fade * 2.5); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(-p.size * 0.6, p.size * 0.5); ctx.lineTo(0, -p.size * 0.7); ctx.lineTo(p.size * 0.7, p.size * 0.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.stroke(); break;
        case 'flame': { const s = p.size * (1 - k * 0.75); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 1.8) * 0.9; ctx.fillStyle = k < 0.3 ? p.col : k < 0.65 ? p.col2 : p.col3; ctx.translate(p.x, p.y); ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.quadraticCurveTo(s, -s * 0.2, 0, s * 0.7); ctx.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.5); ctx.fill(); break; }
        case 'spike': { const h = p.size * (k < 0.25 ? Ease.back(k / 0.25) : 1), a = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, w = p.size * 0.2; ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.tilt); const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, p.col2); g.addColorStop(0.45, p.col); g.addColorStop(1, p.col2); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.3, -h * 0.75); ctx.lineTo(0, -h); ctx.lineTo(w * 0.45, -h * 0.6); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.stroke(); break; }
        case 'plus': { const s = p.size * (0.5 + 0.5 * fade); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fade * 2); ctx.fillStyle = p.col; ctx.fillRect(p.x - s, p.y - s * 0.3, s * 2, s * 0.6); ctx.fillRect(p.x - s * 0.3, p.y - s, s * 0.6, s * 2); break; }
        case 'chev': { ctx.globalAlpha = Math.min(1, fade * 2); ctx.strokeStyle = p.col; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const s = p.size, d = p.down ? -1 : 1; ctx.beginPath(); ctx.moveTo(p.x - s, p.y + s * 0.6 * d); ctx.lineTo(p.x, p.y - s * 0.6 * d); ctx.lineTo(p.x + s, p.y + s * 0.6 * d); ctx.stroke(); break; }
        case 'pillar': { const w = p.size * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8), g = ctx.createLinearGradient(0, p.y - p.h, 0, p.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, p.col); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, p.y - p.h, w, p.h); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(p.x - w / 6, p.y - p.h, w / 3, p.h); break; }
        case 'rune': { const a = k < 0.2 ? k / 0.2 : k > 0.75 ? (1 - k) / 0.25 : 1, r = p.size * (0.7 + 0.3 * Ease.out(Math.min(1, k * 4))); ctx.translate(p.x, p.y); ctx.scale(1, 0.34); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = p.col2; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, 7); ctx.stroke(); ctx.rotate(p.t * 0.09); ctx.beginPath(); for (let i = 0; i < 3; i++) { const q = i * 2.094; ctx.moveTo(Math.cos(q) * r, Math.sin(q) * r); ctx.lineTo(Math.cos(q + 2.094) * r, Math.sin(q + 2.094) * r); } ctx.stroke(); ctx.rotate(-p.t * 0.2); ctx.beginPath(); for (let i = 0; i < 3; i++) { const q = i * 2.094 + 1; ctx.moveTo(Math.cos(q) * r, Math.sin(q) * r); ctx.lineTo(Math.cos(q + 2.094) * r, Math.sin(q + 2.094) * r); } ctx.stroke(); break; }
        case 'bolt': {
          const pos = q => { const e = Math.min(1, Math.max(0, q)); return [lerp(p.x0, p.x1, e), lerp(p.y0, p.y1, e) - Math.sin(e * Math.PI) * p.arc]; };
          const [hx, hy] = pos(k), [tx, ty] = pos(k - 0.28);
          ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, p.col2); ctx.strokeStyle = g; ctx.lineWidth = p.size; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.strokeStyle = p.col; ctx.lineWidth = p.size * 0.4; ctx.beginPath(); const [mx, my] = pos(k - 0.1); ctx.moveTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
          if (!p.arrow) { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(hx, hy, p.size * 0.9, 0, 7); ctx.fill(); } break;
        }
        case 'ray': { const a = k < 0.3 ? k / 0.3 : fade / 0.7; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.55; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(p.r0, 0); ctx.lineTo(p.r0 + p.size, -p.w); ctx.lineTo(p.r0 + p.size, p.w); ctx.closePath(); ctx.fill(); break; }
        case 'piece': { ctx.globalAlpha = Math.min(1, fade * 2.2); ctx.translate(p.x, p.y); ctx.rotate(p.rot); const w = p.pw, h = p.ph; ctx.beginPath(); if (p.tri) { ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2); } else { ctx.moveTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); } ctx.closePath(); ctx.clip(); ctx.drawImage(p.cv, p.sx, p.sy, p.sw, p.sh, -w / 2, -h / 2, w, h); break; }
        case 'conf': ctx.globalAlpha = Math.min(1, fade * 4); ctx.translate(p.x + Math.sin(p.t * 0.08 + p.size) * 10, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t * 0.2 + p.size)); ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); break;
      }
      ctx.restore();
    }
  }
  drawNums(ctx) {
    for (const q of this.nums) {
      if (q.delay > 0) continue;
      const fadeAt = q.life - 14, a = q.t > fadeAt ? 1 - (q.t - fadeAt) / 14 : 1, drift = q.t > 16 ? (q.t - 16) * 0.35 : 0;
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.font = 'bold ' + q.size + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      if (!q.w) { q.cw = Array.from(q.s).map(ch => ctx.measureText(ch).width - (q.size > 22 ? 1 : 0.5)); q.w = q.cw.reduce((s, v) => s + v, 0); }
      let x = q.x - q.w / 2; const chars = Array.from(q.s);
      for (let i = 0; i < chars.length; i++) {
        const tt = q.t - i * 1.6; if (tt < 0) { x += q.cw[i]; continue; }
        // 每個字依序彈起：先放大衝上去，落回來時小彈一下
        const up = tt < 7 ? Ease.out(tt / 7) * 22 : 22 - Math.min(1, (tt - 7) / 6) * 8 + (tt < 19 ? Math.sin((tt - 13) / 6 * Math.PI) * -3 * (tt > 13 ? 1 : 0) : 0);
        const sc = 1 + Math.max(0, 1 - tt / 6) * (q.crit ? 1.1 : 0.7);
        ctx.save(); ctx.translate(x + q.cw[i] / 2, q.y - up - drift); ctx.scale(sc, sc);
        ctx.lineWidth = q.size > 22 ? 6 : 5; ctx.strokeStyle = COL.ink; ctx.strokeText(chars[i], 0, 0);
        if (q.crit) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.strokeText(chars[i], 0, 0); }
        ctx.fillStyle = q.color; ctx.fillText(chars[i], 0, 0); ctx.restore();
        x += q.cw[i];
      }
      if (q.tag && q.t > 2) { const s = 1 + Math.max(0, 1 - (q.t - 2) / 5) * 0.6; ctx.save(); ctx.translate(q.x, q.y - 22 - q.size * 0.9 - drift); ctx.scale(s, s); text(ctx, q.tag, 0, 0, { size: 11, bold: true, align: 'center', color: q.tagCol || '#ffd678', outline: COL.ink, ow: 4 }); ctx.restore(); }
      ctx.restore();
    }
  }
  drawFlash(ctx) {
    if (this.flashA > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, this.flashA); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }
}

// ───────── 技能演出表 ─────────
// m: melee 衝到目標前揮擊 / leap 躍起下劈 / sweep 衝進敵陣橫掃 / shot 原地射擊 / rain 從天而降 / cast 詠唱 / wave 音波
// cuts: 每一段攻擊的刀光（h 橫、v 縱、u 上撩、x 交叉、spin 迴旋、thrust 突刺、null 只有撞擊）
const SKILL_FX = {
  // act：劍技各自的打法（battle.js 的 swordAct）。只有我方角色會用到；沒有對應打法時照 m 的一般演出
  sw1: { m: 'melee', cuts: ['spin'], act: 'turn' }, sw2: { m: 'melee', cuts: ['h', 'u'], gap: 5, act: 'twin' }, sw3: { m: 'melee', cuts: ['thrust'], fast: true, act: 'gale' },
  sw4: { m: 'sweep', cuts: ['spin'], r: 72, act: 'wheel' }, sw5: { m: 'leap', cuts: ['v'], heavy: true, quake: true, act: 'star' },
  sw6: { m: 'melee', cuts: ['h', 'u', 'h', 'x', 'v'], gap: 4, heavy: true, el: 'gold', blur: true, act: 'dance' },
  bw1: { m: 'shot' }, bw2: { m: 'shot', el: 'dark' }, bw3: { m: 'rain' }, bw4: { m: 'shot', heavy: true, big: true },
  bw5: { m: 'shot', heavy: true, big: true, charge: 16, el: 'gold' }, bw6: { m: 'rain', hits: 3, heavy: true, el: 'gold' },
  st1: { m: 'melee', cuts: ['v'] }, st2: { m: 'melee', cuts: ['v'], quake: true }, st3: { m: 'sweep', cuts: ['spin'], r: 66 }, st4: { m: 'melee', cuts: ['x'] },
  st5: { m: 'leap', cuts: ['v'], heavy: true, el: 'gold' }, st6: { m: 'leap', cuts: ['v'], heavy: true, el: 'gold', high: true, quake: true },
  fi3: { m: 'cast', el: 'fire', heavy: true }, wa1: { m: 'cast', el: 'heal' }, wa3: { m: 'cast', el: 'heal' }, wi3: { m: 'cast', el: 'wind', heavy: true }, ea3: { m: 'cast', el: 'earth', heavy: true, quake: true },
  e_peck: { m: 'melee', cuts: [null], fast: true }, e_dust: { m: 'cast', el: 'dark' }, e_sink: { m: 'leap', cuts: [null], heavy: true, quake: true }, e_lull: { m: 'cast', el: 'none' },
  e_pinch: { m: 'melee', cuts: ['x'] }, e_toll: { m: 'wave', el: 'gold' }, e_drop: { m: 'leap', cuts: [null], heavy: true, high: true, quake: true },
  e_cough: { m: 'cast', el: 'dark' }, e_smog: { m: 'wave', el: 'none' }, e_bite: { m: 'melee', cuts: ['x'] }, e_rush: { m: 'melee', cuts: [null], fast: true }, e_soot: { m: 'cast', el: 'dark' },
  e_dive: { m: 'leap', cuts: [null], fast: true }, e_shovel: { m: 'melee', cuts: ['v'], heavy: true }, e_cinder: { m: 'wave', el: 'fire' }, e_stoke: { m: 'cast', el: 'fire' }, e_vent: { m: 'wave', el: 'water', heavy: true, quake: true },
  e_cap: { m: 'cast', el: 'none' }, e_pole: { m: 'melee', cuts: ['h'] }, e_bell: { m: 'melee', cuts: ['v'], heavy: true }, e_embers: { m: 'wave', el: 'none' }, e_rest: { m: 'cast', el: 'none' },      // 熄燈派：沒有顏色，沒有火光
  e_bolt: { m: 'shot' }, e_snare: { m: 'shot', el: 'dark' }, e_pike: { m: 'melee', cuts: ['h'], heavy: true }, e_reap: { m: 'sweep', cuts: ['spin'], r: 70 }, e_trip: { m: 'melee', cuts: ['v'], fast: true },
  e_fork: { m: 'melee', cuts: ['v'] }, e_thresh: { m: 'wave', el: 'none' }, e_scurry: { m: 'melee', cuts: ['x'], fast: true }, e_pilfer: { m: 'cast', el: 'dark' },
  e_sail: { m: 'cast', el: 'wind', heavy: true, quake: true }, e_rope: { m: 'cast', el: 'dark' }, e_straw: { m: 'cast', el: 'earth' }, e_husk: { m: 'wave', el: 'wind' }, e_gust: { m: 'wave', el: 'wind', heavy: true },
  e_gnaw: { m: 'melee', cuts: ['x'] }, e_glare: { m: 'cast', el: 'gold' }, e_knife: { m: 'melee', cuts: ['h'], fast: true }, e_veil: { m: 'cast', el: 'dark' },
  e_rod: { m: 'melee', cuts: ['v'], heavy: true }, e_shroud: { m: 'wave', el: 'none' }, e_dusk: { m: 'cast', el: 'dark', heavy: true }, e_hymn: { m: 'wave', el: 'none' },
  e_brand: { m: 'melee', cuts: ['v'], heavy: true, el: 'fire' }, e_sear: { m: 'cast', el: 'fire', heavy: true }, e_glory: { m: 'wave', el: 'fire' }, e_flood: { m: 'wave', el: 'gold' }, e_overload: { m: 'wave', el: 'fire', heavy: true, quake: true },
  e_tide: { m: 'cast', el: 'water', heavy: true }, e_horn: { m: 'wave', el: 'none' }, e_gather: { m: 'wave', el: 'gold' }, e_chain: { m: 'melee', cuts: ['h', 'v'], gap: 6, heavy: true }
};
const SWORD_ACTS = ['turn', 'twin', 'gale', 'wheel', 'star', 'dance'];
function skillFx(u, sid, sk) {
  const f = SKILL_FX[sid]; if (f) return f;
  if (sk.type === 'magic' || sk.magic) return { m: 'cast', el: sk.el || 'dark' };
  if (u.side === 'e') return { m: 'melee', cuts: [null] };
  const w = u.wtype(); return w === 'bow' ? { m: 'shot' } : { m: 'melee', cuts: [w === 'staff' ? 'v' : 'h'] };
}
