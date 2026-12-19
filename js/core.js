'use strict';
// ───────────────────────── 基礎常數與工具 ─────────────────────────
const W = 640, H = 480, TILE = 32, SCALE = 2;
const GROUND_Y = 318;            // 基準地面（角色腳底）的畫面 y
const ROOM_TILES = 30;           // 每個房間寬 30 格
const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC","Heiti TC",sans-serif';
const COL = { navy: '#1c2242', navy2: '#2b3363', cream: '#fbf3dc', gold: '#e6b450', coral: '#f0806f', teal: '#56bdb5', ink: '#2a2440', dim: '#9aa0c0', hp: '#f2706a', sp: '#5db8e8', os: '#f4c542' };

const rnd = n => Math.floor(Math.random() * n);
const chance = p => Math.random() * 100 < p;
const pick = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ───────────────────────── 輸入 ─────────────────────────
const KEYMAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyZ: 'ok', Space: 'ok', Enter: 'ok', KeyX: 'cancel', Escape: 'cancel',
  ShiftLeft: 'shift', ShiftRight: 'shift', ControlLeft: 'ctrl', ControlRight: 'ctrl', KeyA: 'a', KeyS: 's'
};
const KEYS = ['left', 'right', 'up', 'down', 'ok', 'cancel', 'shift', 'ctrl', 'a', 's'];
const Input = {
  _down: {}, _tap: {}, t: {},
  init() {
    addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (k) { if (!e.repeat && !this._down[k]) this._tap[k] = 1; this._down[k] = true; e.preventDefault(); } SE.unlock(); });   // _tap：就算在兩個畫格之間按下又放開也不會漏掉
    addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) { this._down[k] = false; e.preventDefault(); } });
    addEventListener('blur', () => { this._down = {}; });
  },
  update() {
    for (const k of KEYS) {
      if (this._tap[k]) { this.t[k] = 1; this._tap[k] = 0; }
      else this.t[k] = this._down[k] ? (this.t[k] || 0) + 1 : 0;
    }
  },
  hold(k) { return this.t[k] > 0; },
  press(k) { return this.t[k] === 1; },
  rep(k) { const t = this.t[k]; return t === 1 || (t > 18 && t % 5 === 0); },
  tap(k) { this._tap[k] = 1; }                // 測試用：模擬按一下
};

// ───────────────────────── 音效（WebAudio 簡易合成） ─────────────────────────
const SE = {
  ctx: null, mute: false,
  unlock() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } } else if (this.ctx.state === 'suspended') this.ctx.resume(); },   // 手機瀏覽器要在手勢中 resume 才有聲音
  tone(f, d, type, vol, slide, delay) {
    if (!this.ctx || this.mute || Game.fast) return;
    try {
      const t = this.ctx.currentTime + (delay || 0), o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
      g.gain.setValueAtTime(vol || 0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) { /* 忽略音效錯誤 */ }
  },
  cursor() { this.tone(900, 0.04, 'square', 0.025); },
  ok() { this.tone(660, 0.06, 'triangle', 0.06); this.tone(990, 0.08, 'triangle', 0.05, 0, 0.05); },
  cancel() { this.tone(420, 0.08, 'triangle', 0.05, -150); },
  buzz() { this.tone(140, 0.12, 'sawtooth', 0.04); },
  jump() { this.tone(380, 0.12, 'square', 0.03, 420); },
  hit() { this.tone(200, 0.09, 'sawtooth', 0.06, -120); },
  magic() { this.tone(520, 0.25, 'sine', 0.06, 700); },
  heal() { this.tone(700, 0.12, 'sine', 0.05); this.tone(1050, 0.18, 'sine', 0.05, 0, 0.1); },
  get() { this.tone(880, 0.06, 'triangle', 0.05); this.tone(1320, 0.12, 'triangle', 0.05, 0, 0.06); },
  spark() { [880, 1175, 1568, 2093].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.06, 0, i * 0.06)); },
  os() { this.tone(220, 0.5, 'sawtooth', 0.05, 900); },
  enc() { this.tone(300, 0.3, 'square', 0.04, 500); }
};

// ───────────────────────── 繪圖輔助 ─────────────────────────
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
// 繪本夜色風的視窗：深藍底、米色內框、金色角飾
function panel(ctx, x, y, w, h, o) {
  o = o || {};
  ctx.save();
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (o.alpha == null ? 0.93 : o.alpha);
  rr(ctx, x, y, w, h, o.r || 12); ctx.fillStyle = o.fill || COL.navy; ctx.fill();
  ctx.globalAlpha = ga;
  ctx.lineWidth = 2; ctx.strokeStyle = o.stroke || COL.gold; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(2, (o.r || 12) - 4)); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(251,243,220,0.35)'; ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, o) {
  o = o || {};
  ctx.font = (o.bold ? 'bold ' : '') + (o.size || 15) + 'px ' + FONT;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
  if (o.outline) { ctx.lineWidth = o.ow || 3; ctx.strokeStyle = o.outline; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = o.color || COL.cream; ctx.fillText(s, x, y);
}
function gauge(ctx, x, y, w, h, ratio, color, back) {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = back || 'rgba(0,0,0,0.45)'; ctx.fill();
  const ww = Math.max(0, Math.min(1, ratio)) * w;
  if (ww > 1) { rr(ctx, x, y, Math.max(h, ww), h, h / 2); ctx.fillStyle = color; ctx.fill(); }
}
// 游標清單。items: [{label, right, dim, color}]，回傳每列高度
function drawList(ctx, x, y, w, items, idx, o) {
  o = o || {}; const rh = o.rh || 24, max = o.max || items.length;
  const top = clamp(idx - Math.floor(max / 2), 0, Math.max(0, items.length - max));
  for (let i = top; i < Math.min(items.length, top + max); i++) {
    const it = items[i], yy = y + (i - top) * rh;
    if (i === idx && !o.noCursor) {
      rr(ctx, x, yy, w, rh - 2, 8); ctx.fillStyle = 'rgba(230,180,80,0.28)'; ctx.fill();
      const bob = Math.sin(Game.frame * 0.2) * 2;
      ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.moveTo(x - 4 + bob, yy + rh / 2 - 1); ctx.lineTo(x - 14 + bob, yy + rh / 2 - 7); ctx.lineTo(x - 14 + bob, yy + rh / 2 + 5); ctx.fill();
    }
    text(ctx, it.label, x + 8, yy + rh / 2 - 1, { size: o.size || 15, color: it.dim ? COL.dim : (it.color || COL.cream) });
    if (it.right != null) text(ctx, String(it.right), x + w - 8, yy + rh / 2 - 1, { size: o.size || 15, align: 'right', color: it.dim ? COL.dim : (it.rcolor || COL.cream) });
  }
  if (top > 0) text(ctx, '▲', x + w / 2, y - 6, { size: 10, align: 'center', color: COL.gold });
  if (top + max < items.length) text(ctx, '▼', x + w / 2, y + max * rh + 2, { size: 10, align: 'center', color: COL.gold });
}
function moveCursor(cur, n, cols) {            // 回傳新的索引（上下鍵）
  if (n <= 0) return 0;
  if (Input.rep('up')) { SE.cursor(); return (cur + n - 1) % n; }
  if (Input.rep('down')) { SE.cursor(); return (cur + 1) % n; }
  return cur;
}

// ───────────────────────── 協程（用 generator 排演出） ─────────────────────────
class Co {
  constructor(gen) { this.g = gen; this.wait = 0; this.done = false; this.result = undefined; }
  step() {
    if (this.done) return;
    if (this.wait > 0) { this.wait--; return; }
    const r = this.g.next();
    if (r.done) { this.done = true; this.result = r.value; return; }
    this.wait = Math.max(0, (r.value | 0) - 1);
  }
}
// 演出用等待：快轉（模擬測試）時縮成 1 幀
const wt = n => (Game.fast ? 1 : n);

// ───────────────────────── 場景堆疊 ─────────────────────────
const Scenes = {
  stack: [],
  top() { return this.stack[this.stack.length - 1]; },
  push(s) { this.stack.push(s); if (s.enter) s.enter(); return s; },
  pop(v) { const s = this.stack.pop(); if (s && s.leave) s.leave(); const t = this.top(); if (t && t.resume) t.resume(s, v); return s; },
  replace(s) { const o = this.stack.pop(); if (o && o.leave) o.leave(); this.stack.push(s); if (s.enter) s.enter(); return s; },
  reset(s) { this.stack = []; return this.push(s); },
  update() { const s = this.top(); if (s) s.update(); },
  draw(ctx) {
    let i = this.stack.length - 1;
    while (i > 0 && this.stack[i].overlay) i--;
    for (; i < this.stack.length; i++) this.stack[i].draw(ctx);
  }
};

// 通用訊息視窗（overlay）。lines: 字串陣列（每個元素一頁，可含 \n）
class MessageScene {
  constructor(pages, onDone, o) { this.pages = [].concat(pages); this.i = 0; this.onDone = onDone; this.overlay = true; this.t = 0; this.o = o || {}; }
  update() {
    this.t++; this.ft = (this.ft || 0) + 1;
    if (this.t > 8 && (Input.press('ok') || Input.press('cancel') || (Game.fast && this.t > 2))) {
      const pf = this.pages[this.i] && this.pages[this.i].face; SE.cursor(); this.i++; this.t = 0;
      const nf = this.pages[this.i] && this.pages[this.i].face; if (nf !== pf) this.ft = 0;
      if (this.i >= this.pages.length) { Scenes.pop(); if (this.onDone) this.onDone(); }
    }
  }
  draw(ctx) {
    const pg = this.pages[Math.min(this.i, this.pages.length - 1)], obj = pg && typeof pg === 'object', lines = String(obj ? pg.text : pg).split('\n');
    const h = 34 + lines.length * 24, y = this.o.top ? 60 : H - h - 118;
    let named = false;
    if (obj && pg.face) { const e = Math.min(1, (this.ft || 0) / 9), k = 1 - (1 - e) * (1 - e); named = Art.bust(ctx, pg.face, pg.exp, 146 - (1 - k) * 26, y + h - 4, 336, { alpha: k }); }
    panel(ctx, 60, y, 520, h);
    if (named) { const nm = ACTORS[pg.face].name; panel(ctx, 250, y - 15, 30 + nm.length * 16, 26, { r: 13, fill: COL.navy2 }); text(ctx, nm, 265, y - 2, { size: 14, bold: true, color: '#fff3c4' }); }
    lines.forEach((l, k) => text(ctx, l, 84, y + 28 + k * 24, { size: 16 }));
    if (Math.floor(Game.frame / 20) % 2) text(ctx, '▼', 560, y + h - 14, { size: 11, color: COL.gold, align: 'center' });
  }
}
// 是/否 確認
class ConfirmScene {
  constructor(msg, onYes, onNo) { this.msg = msg; this.onYes = onYes; this.onNo = onNo; this.i = 0; this.overlay = true; this.t = 0; }
  update() {
    this.t++;
    if (Input.rep('left') || Input.rep('right') || Input.rep('up') || Input.rep('down')) { this.i ^= 1; SE.cursor(); }
    if (this.t < 6) return;
    if (Input.press('ok')) { SE.ok(); Scenes.pop(); (this.i === 0 ? this.onYes : this.onNo) && (this.i === 0 ? this.onYes : this.onNo)(); }
    else if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); if (this.onNo) this.onNo(); }
  }
  draw(ctx) {
    const lines = this.msg.split('\n'), h = 70 + lines.length * 22;
    panel(ctx, 150, 150, 340, h);
    lines.forEach((l, k) => text(ctx, l, 320, 176 + k * 22, { size: 16, align: 'center' }));
    drawList(ctx, 200, 150 + h - 40, 90, [{ label: '是' }], this.i === 0 ? 0 : -1);
    drawList(ctx, 350, 150 + h - 40, 90, [{ label: '否' }], this.i === 1 ? 0 : -1);
  }
}

// ───────────────────────── 主迴圈 ─────────────────────────
const Game = {
  frame: 0, fast: false, manual: false, canvas: null, ctx: null, acc: 0, last: 0,
  init() {
    this.canvas = document.getElementById('game'); this.canvas.width = W * SCALE; this.canvas.height = H * SCALE;
    this.ctx = this.canvas.getContext('2d');
    Input.init();
    Scenes.reset(new TitleScene());
    const loop = ts => {
      if (!this.manual) {
        const dt = Math.min(100, ts - (this.last || ts)); this.last = ts; this.acc += dt;
        let n = 0; while (this.acc >= 1000 / 60 && n < 5) { this.step(1); this.acc -= 1000 / 60; n++; }
        if (n === 5) this.acc = 0;
      }
      this.render(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
  step(n) { for (let i = 0; i < (n || 1); i++) { Input.update(); Scenes.update(); this.frame++; } },
  render() { const c = this.ctx; c.setTransform(SCALE, 0, 0, SCALE, 0, 0); c.clearRect(0, 0, W, H); Scenes.draw(c); }
};
