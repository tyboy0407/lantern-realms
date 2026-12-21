'use strict';
// ═════════════════════════ 程式繪製的原創美術 ═════════════════════════
function srand(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function ell(ctx, x, y, rx, ry, c) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
function shadow(ctx, x, y, w, a) { ell(ctx, x, y, w, w * 0.28, `rgba(20,16,40,${a == null ? 0.28 : a})`); }

// ───────── Q 版角色（原點在腳底中央，預設面向右） ─────────
function drawChibi(ctx, x, y, L, o) {
  o = o || {};
  if (L.art && Art.sprite(ctx, L.art, x, y, o)) return;
  const s = o.scale || 1, dir = o.dir || 1, pose = POSE_FALLBACK[o.pose] || o.pose || 'stand', f = o.frame || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.flash) ctx.filter = 'brightness(2.4)';
  if (pose === 'down') { ctx.translate(-14, -6); ctx.rotate(-Math.PI / 2 * 0.92); }
  let sq = 1, lean = 0, la = 0, bob = 0;
  if (pose === 'walk') { la = Math.sin(f * 0.38) * 4; bob = -Math.abs(Math.sin(f * 0.38)) * 1.5; }
  if (pose === 'crouch') sq = 0.72;
  if (pose === 'attack') lean = 0.18;
  if (pose === 'kick') lean = 0.55;
  if (pose === 'jump') la = 3;
  ctx.rotate(lean); ctx.scale(1, sq); ctx.translate(0, bob);
  // 長髮/馬尾（後層）
  if (L.style === 'long') { ctx.fillStyle = L.hair2; rr(ctx, -13, -44, 12, 30, 6); ctx.fill(); }
  if (L.style === 'tail') { ctx.fillStyle = L.hair2; ctx.beginPath(); ctx.ellipse(-14, -34 + Math.sin(f * 0.2) * 1, 4, 10, 0.5, 0, 7); ctx.fill(); }
  if (L.acc === 'scarf') { ctx.fillStyle = L.cloth2; ctx.beginPath(); ctx.moveTo(-4, -27); ctx.quadraticCurveTo(-16, -30 + Math.sin(f * 0.25) * 2, -22, -22 + Math.sin(f * 0.25) * 3); ctx.lineTo(-20, -18); ctx.quadraticCurveTo(-12, -24, -4, -22); ctx.fill(); }
  if (L.coat) { ctx.fillStyle = L.coat; ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(-14, -2); ctx.lineTo(10, -2); ctx.lineTo(8, -26); ctx.fill(); }
  // 腳
  ctx.fillStyle = L.boots;
  if (pose === 'kick') { ctx.fillRect(-7, -10, 5, 8); ctx.save(); ctx.translate(3, -9); ctx.rotate(-0.9); ctx.fillRect(0, 0, 5, 13); ctx.restore(); }
  else { rr(ctx, -6 + la * 0.7, -9 + Math.max(0, -la) * 0.5, 5, 9 - Math.max(0, -la) * 0.5, 2); ctx.fill(); rr(ctx, 1 - la * 0.7, -9 + Math.max(0, la) * 0.5, 5, 9 - Math.max(0, la) * 0.5, 2); ctx.fill(); }
  // 身體
  ctx.fillStyle = L.cloth; rr(ctx, -8, -27, 16, 19, 5); ctx.fill();
  ctx.fillStyle = L.cloth2; ctx.fillRect(-8, -13, 16, 3);
  // 手 + 武器
  const wpn = o.weapon;
  ctx.save(); ctx.translate(5, -21); ctx.rotate(pose === 'attack' ? -0.9 : pose === 'walk' ? Math.sin(f * 0.38) * 0.4 : 0.15);
  if (wpn === 'sword') { ctx.fillStyle = '#dfe8f2'; ctx.fillRect(3, -1.5, 20, 3); ctx.fillStyle = '#b98b3a'; ctx.fillRect(1, -4, 3, 8); }
  if (wpn === 'staff') { ctx.fillStyle = '#8a6a44'; ctx.fillRect(-4, -1, 26, 2.5); ell(ctx, 23, 0, 4, 4, '#ffd9f2'); ell(ctx, 23, 0, 2, 2, '#fff'); }
  if (wpn === 'bow') { ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(4, 0, 11, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = '#f4f0e6'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(8, 10); ctx.stroke(); }
  if (wpn === 'lamp') { ctx.fillStyle = '#6b5a3a'; ctx.fillRect(-2, -1, 20, 2.5); ell(ctx, 20, 5, 6, 7, 'rgba(255,214,120,0.9)'); ell(ctx, 20, 5, 11, 12, 'rgba(255,214,120,0.25)'); }
  ctx.fillStyle = L.skin; ell(ctx, 2, 0, 3, 3, L.skin);
  ctx.restore();
  // 頭
  ell(ctx, 0, -37, 11, 10.5, L.skin);
  ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(0, -39, 11.5, Math.PI * 0.95, Math.PI * 2.08); ctx.quadraticCurveTo(9, -36, 5, -40); ctx.quadraticCurveTo(0, -36, -4, -40); ctx.quadraticCurveTo(-8, -36, -11.5, -37); ctx.fill();
  ctx.fillStyle = L.hair; ctx.fillRect(-11.5, -40, 4, 8);
  if (L.acc === 'hood') { ctx.fillStyle = L.cloth; ctx.beginPath(); ctx.arc(-1, -39, 12.5, Math.PI * 0.75, Math.PI * 1.95); ctx.lineTo(4, -45); ctx.quadraticCurveTo(-4, -44, -9, -30); ctx.fill(); }
  if (L.acc === 'ribbon') { ctx.fillStyle = L.cloth2; ctx.beginPath(); ctx.moveTo(-6, -49); ctx.lineTo(-15, -55); ctx.lineTo(-14, -45); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, -49); ctx.lineTo(2, -56); ctx.lineTo(2, -46); ctx.fill(); ell(ctx, -6, -49, 2.5, 2.5, L.cloth2); }
  if (L.acc === 'cap') { ctx.fillStyle = L.cloth2; ctx.beginPath(); ctx.ellipse(0, -46, 14, 4, 0, 0, 7); ctx.fill(); rr(ctx, -9, -54, 18, 9, 4); ctx.fill(); ell(ctx, 4, -50, 2.5, 2.5, '#ffd678'); }
  // 眼睛
  if (pose === 'down') { ctx.strokeStyle = L.eye; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, -36); ctx.lineTo(4, -36); ctx.moveTo(6, -36); ctx.lineTo(9, -36); ctx.stroke(); }
  else { ell(ctx, 2.5, -36, 1.6, 2.8, L.eye); ell(ctx, 8, -36, 1.4, 2.6, L.eye); ell(ctx, 3, -37, 0.6, 0.9, '#fff'); ell(ctx, 5, -32, 2.2, 1.2, 'rgba(240,128,111,0.45)'); }
  ctx.restore();
}
// 半身像（狀態面板用），圓形裁切
function drawBust(ctx, cx, cy, r, L, o) {
  o = o || {};
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#39427a'); g.addColorStop(1, '#6a5a9a'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (o.dead) ctx.filter = 'grayscale(1) brightness(0.6)';
  if (L.art && Art.face(ctx, L.art, o.exp, cx, cy, r)) { ctx.restore(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = o.ring || COL.gold; ctx.stroke(); return; }
  const k = r / 34; ctx.translate(cx, cy + 6 * k); ctx.scale(k, k);
  if (L.style === 'long') { ctx.fillStyle = L.hair2; rr(ctx, -27, -22, 54, 70, 20); ctx.fill(); }
  if (L.style === 'tail') { ctx.fillStyle = L.hair2; ctx.beginPath(); ctx.ellipse(25, 6, 8, 22, -0.3, 0, 7); ctx.fill(); }
  ctx.fillStyle = L.cloth; rr(ctx, -24, 20, 48, 40, 14); ctx.fill();
  if (L.acc === 'scarf') { ctx.fillStyle = L.cloth2; rr(ctx, -19, 16, 38, 11, 5); ctx.fill(); }
  else { ctx.fillStyle = L.cloth2; ctx.fillRect(-24, 30, 48, 4); }
  ctx.fillStyle = L.skin; ctx.fillRect(-5, 12, 10, 10);
  ell(ctx, 0, -4, 22, 21, L.skin);
  ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(0, -8, 23, Math.PI, Math.PI * 2); ctx.quadraticCurveTo(18, -2, 12, -12); ctx.quadraticCurveTo(4, -2, -3, -13); ctx.quadraticCurveTo(-12, -2, -23, -6); ctx.fill();
  ctx.fillRect(-23, -10, 6, 16); ctx.fillRect(17, -10, 6, 16);
  if (L.acc === 'hood') { ctx.fillStyle = L.cloth; ctx.beginPath(); ctx.arc(0, -8, 26, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(18, -18); ctx.quadraticCurveTo(0, -26, -18, -18); ctx.fill(); }
  if (L.acc === 'ribbon') { ctx.fillStyle = L.cloth2; ctx.beginPath(); ctx.moveTo(12, -28); ctx.lineTo(28, -38); ctx.lineTo(27, -20); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -28); ctx.lineTo(-2, -40); ctx.lineTo(0, -22); ctx.fill(); ell(ctx, 12, -28, 4, 4, L.cloth2); }
  if (o.dead) { ctx.strokeStyle = L.eye; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-4, 0); ctx.moveTo(4, 0); ctx.lineTo(12, 0); ctx.stroke(); }
  else { ell(ctx, -8, 0, 3.2, 5, L.eye); ell(ctx, 8, 0, 3.2, 5, L.eye); ell(ctx, -7, -2, 1.2, 1.8, '#fff'); ell(ctx, 9, -2, 1.2, 1.8, '#fff'); ell(ctx, -13, 7, 4, 2.2, 'rgba(240,128,111,0.5)'); ell(ctx, 13, 7, 4, 2.2, 'rgba(240,128,111,0.5)'); ctx.strokeStyle = '#b0574a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 8, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = o.ring || COL.gold; ctx.stroke();
}

// ───────── 敵人（原點在腳底中央，預設面向右） ─────────
const VELA_LOOK = { hair: '#e8eef6', hair2: '#b9c6d8', style: 'long', cloth: '#27406b', cloth2: '#e6b450', boots: '#1c2242', skin: '#f4e0d2', acc: 'cap', eye: '#56bdb5', coat: '#1f3156' };
function drawEnemy(ctx, kind, x, y, o) {
  o = o || {}; const t = o.t || 0, s = o.scale || 1, dir = o.dir || 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.flash) ctx.filter = 'brightness(2.4)';
  const bob = Math.sin(t * 0.12) * 2;
  switch (kind) {
    case 'blob': {
      const w = 13 + Math.sin(t * 0.15) * 1.2, h = 22 - Math.sin(t * 0.15) * 1.5;
      ctx.fillStyle = '#2b2f6b'; ctx.beginPath(); ctx.moveTo(0, -h - 8); ctx.bezierCurveTo(w, -h + 4, w + 3, 0, 0, 0); ctx.bezierCurveTo(-w - 3, 0, -w, -h + 4, 0, -h - 8); ctx.fill();
      ell(ctx, -4, -16, 3, 5, 'rgba(255,255,255,0.35)'); ell(ctx, 3, -10, 2.2, 3.2, '#fff'); ell(ctx, 9, -10, 2, 3, '#fff'); ell(ctx, 3.6, -10, 1, 1.6, '#1c2242'); ell(ctx, 9.4, -10, 1, 1.6, '#1c2242');
      break;
    }
    case 'crane': {
      ctx.translate(0, -8 + bob); const fl = Math.sin(t * 0.3) * 8;
      ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.moveTo(-18, -2); ctx.lineTo(4, -6); ctx.lineTo(18, -20); ctx.lineTo(8, 0); ctx.lineTo(-4, 4); ctx.fill();
      ctx.fillStyle = '#e2dccb'; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-10, -22 - fl); ctx.lineTo(8, -4); ctx.fill();
      ctx.fillStyle = '#fbf8ee'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(4, -24 + fl); ctx.lineTo(10, -3); ctx.fill();
      ctx.fillStyle = COL.coral; ctx.beginPath(); ctx.moveTo(18, -20); ctx.lineTo(24, -19); ctx.lineTo(17, -16); ctx.fill(); ell(ctx, 14, -15, 1.2, 1.2, '#1c2242');
      break;
    }
    case 'moth': {
      ctx.translate(0, -12 + bob); const fl = Math.abs(Math.sin(t * 0.35));
      ctx.fillStyle = 'rgba(244,236,214,0.85)'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-20, -18 - fl * 8); ctx.lineTo(-14, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(20, -18 - fl * 8); ctx.lineTo(14, 4); ctx.fill();
      ell(ctx, 0, -4, 16, 16, 'rgba(255,200,110,0.22)'); ctx.fillStyle = '#f2a65a'; rr(ctx, -6, -14, 12, 18, 5); ctx.fill(); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-6, -15, 12, 2.5); ctx.fillRect(-6, 2, 12, 2.5);
      ell(ctx, 0, -5, 3, 5, '#fff3c4'); ell(ctx, 2, -9, 1.2, 1.6, '#1c2242'); ell(ctx, 5, -9, 1.2, 1.6, '#1c2242');
      break;
    }
    case 'anchor': {
      ctx.strokeStyle = '#6f86a6'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -6); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -14, 13, 0.15, Math.PI - 0.15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(8, -26); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, -34, 4.5, 0, 7); ctx.stroke(); ell(ctx, 2, -18, 4, 4.5, '#fff'); ell(ctx, 3, -18, 1.8, 2.4, '#1c2242');
      break;
    }
    case 'mist': {
      ctx.translate(0, -14 + bob); ctx.globalAlpha *= 0.82;
      ell(ctx, 0, -6, 18, 14, '#dfe6f5'); ell(ctx, -12, 0, 10, 9, '#dfe6f5'); ell(ctx, 12, 1, 11, 9, '#dfe6f5'); ell(ctx, 0, 8, 12, 6 + Math.sin(t * 0.2) * 2, '#cfd8ee');
      ell(ctx, 1, -8, 2.6, 4, '#3b3f7a'); ell(ctx, 9, -8, 2.4, 3.8, '#3b3f7a'); ell(ctx, 5, -1, 2, 2.6, '#3b3f7a');
      break;
    }
    case 'crab': {
      ctx.fillStyle = '#8a5a4a'; for (let i = -1; i <= 1; i += 2) { ctx.fillRect(i * 12 - 2, -6, 4, 6); ctx.fillRect(i * 6 - 2, -5, 4, 5); }
      ctx.fillStyle = '#b4735c'; ctx.beginPath(); ctx.arc(0, -8, 16, Math.PI, 0); ctx.lineTo(16, -5); ctx.lineTo(-16, -5); ctx.fill();
      ctx.fillStyle = '#d9d2c4'; [-9, 0, 9].forEach(px => ell(ctx, px, -15, 1.8, 1.8, '#d9d2c4'));
      const c = Math.sin(t * 0.2) * 0.2; ctx.fillStyle = '#c98470'; ctx.save(); ctx.translate(17, -12); ctx.rotate(-0.6 + c); rr(ctx, 0, -5, 12, 9, 4); ctx.fill(); ctx.restore(); ctx.save(); ctx.translate(-15, -11); ctx.rotate(0.5 - c); rr(ctx, -10, -4, 10, 8, 4); ctx.fill(); ctx.restore();
      ell(ctx, 5, -10, 2, 2.6, '#fff'); ell(ctx, 11, -10, 2, 2.6, '#fff'); ell(ctx, 5.6, -10, 1, 1.4, '#1c2242'); ell(ctx, 11.6, -10, 1, 1.4, '#1c2242');
      break;
    }
    case 'lucky': {
      ctx.translate(0, -14 + bob); ell(ctx, 0, 0, 16, 16, 'rgba(255,220,120,0.25)');
      ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-20, -8 + Math.sin(t * 0.4) * 3); ctx.lineTo(-20, 8 - Math.sin(t * 0.4) * 3); ctx.fill();
      ell(ctx, 6, -2, 2, 2.4, '#fff'); ell(ctx, 6.6, -2, 1, 1.3, '#1c2242'); ell(ctx, -1, -3, 4, 2, 'rgba(255,255,255,0.5)');
      break;
    }
    case 'bell': {
      const sw = Math.sin(t * 0.06) * 0.05; ctx.rotate(sw);
      ctx.fillStyle = '#5b6f8f'; ctx.fillRect(-34, -14, 10, 14); ctx.fillRect(24, -14, 10, 14);
      const g = ctx.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, '#9a7440'); g.addColorStop(0.5, '#e2bd6c'); g.addColorStop(1, '#8a6436');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-44, -12); ctx.quadraticCurveTo(-36, -30, -30, -70); ctx.quadraticCurveTo(-26, -104, 0, -106); ctx.quadraticCurveTo(26, -104, 30, -70); ctx.quadraticCurveTo(36, -30, 44, -12); ctx.fill();
      ctx.fillStyle = '#7a5a30'; rr(ctx, -46, -16, 92, 8, 4); ctx.fill(); ctx.fillRect(-30, -74, 60, 4);
      ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -110, 8, 0, 7); ctx.stroke();
      ell(ctx, 8, -50, 9, 11, '#1c2242'); ell(ctx, 26, -50, 6, 10, '#1c2242'); ell(ctx, 9, -50, 4, 5, '#ffd678'); ell(ctx, 26, -50, 3, 4.5, '#ffd678');
      ctx.fillStyle = '#1c2242'; ctx.fillRect(4, -32, 28, 3);
      ell(ctx, 0, -6 + Math.sin(t * 0.06) * 2, 7, 7, '#5b4a2a');
      break;
    }
    case 'vela': {
      ctx.restore(); ctx.save();
      ell(ctx, x + dir * 22 * s, y - 20 * s, 26 * s, 26 * s, 'rgba(120,220,210,0.12)');
      ctx.restore(); drawChibi(ctx, x, y, VELA_LOOK, { scale: 1.55 * s, dir, frame: t, weapon: 'lamp', flash: o.flash, alpha: o.alpha, pose: o.pose }); return;
    }
  }
  ctx.restore();
}
const ENEMY_H = { blob: 30, crane: 34, moth: 36, anchor: 40, mist: 38, crab: 26, lucky: 30, bell: 116, vela: 84 };

// ───────── 背景 ─────────
function drawBackdrop(ctx, theme, camX, seed) {
  const R = srand(seed || 7);
  if (theme === 'pier') {
    const g = ctx.createLinearGradient(0, 0, 0, 262); g.addColorStop(0, '#1f2552'); g.addColorStop(0.55, '#5f558f'); g.addColorStop(1, '#f2a78d'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 262);
    for (let i = 0; i < 46; i++) { const sx = (R() * 900 - camX / 16) % 700, sy = R() * 170, tw = 0.5 + 0.5 * Math.sin(Game.frame * 0.03 + i); ell(ctx, sx, sy, 1.1, 1.1, `rgba(255,248,220,${0.3 + tw * 0.5})`); }
    const mx = 470 - camX / 14; ell(ctx, mx, 92, 62, 62, 'rgba(255,240,200,0.10)'); ell(ctx, mx, 92, 46, 46, '#fbf0cf'); ctx.strokeStyle = 'rgba(200,170,120,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx - 46, 92); ctx.lineTo(mx + 46, 92); ctx.moveTo(mx - 20, 51); ctx.lineTo(mx + 26, 130); ctx.stroke();
    ctx.fillStyle = '#3a3c78'; for (let i = 0; i < 7; i++) { const bx = i * 190 + R() * 60 - camX / 8 - 40, bh = 30 + R() * 46; ctx.fillRect(bx, 250 - bh, 3, bh); ctx.beginPath(); ctx.moveTo(bx + 3, 250 - bh); ctx.lineTo(bx + 34, 250 - bh * 0.35); ctx.lineTo(bx + 3, 250 - bh * 0.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx - 26, 246); ctx.lineTo(bx + 34, 246); ctx.lineTo(bx + 24, 256); ctx.lineTo(bx - 18, 256); ctx.fill(); }
    const sg = ctx.createLinearGradient(0, 252, 0, 284); sg.addColorStop(0, '#3f6f93'); sg.addColorStop(1, '#27456e'); ctx.fillStyle = sg; ctx.fillRect(0, 252, W, 32);
    ctx.strokeStyle = 'rgba(255,220,180,0.35)'; ctx.lineWidth = 1; for (let i = 0; i < 16; i++) { const lx = (R() * 760 + Game.frame * 0.15 - camX / 6) % 700 - 30, ly = 256 + R() * 24; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 14 + R() * 20, ly); ctx.stroke(); }
    // 燈籠串
    for (let i = -1; i < 6; i++) { const px = i * 220 - (camX * 0.55) % 220; ctx.fillStyle = '#2a2440'; ctx.fillRect(px - 3, 150, 6, 134); ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, 156); ctx.quadraticCurveTo(px + 110, 205, px + 220, 156); ctx.stroke(); for (let k = 1; k < 6; k++) { const u = k / 6, lx = px + 220 * u, ly = 156 + 49 * 2 * u * (1 - u) * 2 / 2 + 6; const c = ['#f4c542', '#f0806f', '#7fd6c8', '#fbf3dc'][(k + i + 8) % 4]; ell(ctx, lx, ly, 10, 10, 'rgba(255,220,150,0.16)'); ctx.fillStyle = c; rr(ctx, lx - 5, ly - 6, 10, 12, 4); ctx.fill(); } }
    floorBand(ctx, camX, '#9c7653', '#8a6648', '#6e5038', 64);
  } else if (theme === 'tower') {
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#2c2442'); g.addColorStop(1, '#5a4672'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    ctx.strokeStyle = 'rgba(20,14,36,0.35)'; ctx.lineWidth = 1; for (let r = 0; r < 12; r++) { const yy = r * 24; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); for (let c = -1; c < 12; c++) { const xx = c * 64 + (r % 2) * 32 - (camX * 0.8) % 64; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + 24); ctx.stroke(); } }
    for (let i = -1; i < 5; i++) { const wx = i * 260 + 90 - (camX * 0.8) % 260; ctx.fillStyle = '#1f2552'; ctx.beginPath(); ctx.moveTo(wx - 34, 214); ctx.lineTo(wx - 34, 110); ctx.quadraticCurveTo(wx, 60, wx + 34, 110); ctx.lineTo(wx + 34, 214); ctx.fill(); ell(ctx, wx + 8, 122, 14, 14, '#fbf0cf'); for (let k = 0; k < 5; k++) ell(ctx, wx - 24 + R() * 48, 100 + R() * 90, 1, 1, 'rgba(255,248,220,0.7)'); ctx.strokeStyle = '#7a6494'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx - 34, 214); ctx.lineTo(wx - 34, 110); ctx.quadraticCurveTo(wx, 60, wx + 34, 110); ctx.lineTo(wx + 34, 214); ctx.closePath(); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx, 76); ctx.lineTo(wx, 214); ctx.stroke(); }
    for (let i = -1; i < 5; i++) { const lx = i * 260 + 220 - (camX * 0.8) % 260; ctx.strokeStyle = '#1c1630'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 70); ctx.stroke(); ell(ctx, lx, 80, 22, 22, 'rgba(255,214,120,0.15)'); ctx.fillStyle = '#f4c542'; rr(ctx, lx - 7, 70, 14, 18, 5); ctx.fill(); }
    floorBand(ctx, camX, '#7b7391', '#6a6280', '#4c4660', 48);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#5a3f36'); g.addColorStop(1, '#8a6248'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 14; i++) ctx.fillRect(i * 70 - (camX * 0.9) % 70, 0, 2, 284);
    const wx = 430 - camX * 0.9; ctx.fillStyle = '#1f2552'; rr(ctx, wx - 60, 70, 120, 110, 10); ctx.fill(); ell(ctx, wx + 20, 110, 20, 20, '#fbf0cf'); ctx.strokeStyle = '#c9a36a'; ctx.lineWidth = 6; rr(ctx, wx - 60, 70, 120, 110, 10); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx, 70); ctx.lineTo(wx, 180); ctx.moveTo(wx - 60, 125); ctx.lineTo(wx + 60, 125); ctx.stroke();
    const sx = 150 - camX * 0.9; ctx.fillStyle = '#6e4a34'; ctx.fillRect(sx - 80, 120, 170, 8); ctx.fillRect(sx - 80, 190, 170, 8);
    ['#f0806f', '#56bdb5', '#f4c542', '#c58fd6', '#fbf3dc', '#6aa8ff'].forEach((c, i) => { ctx.fillStyle = c; rr(ctx, sx - 72 + i * 26, 96 + (i % 2) * 4, 16, 24 - (i % 2) * 4, 4); ctx.fill(); ell(ctx, sx - 64 + i * 26, 104, 12, 12, 'rgba(255,220,150,0.10)'); });
    ['#9aa0c0', '#e6b450', '#f0806f', '#7fe08a'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(sx - 70 + i * 40, 168, 26, 22); });
    for (let i = 0; i < 3; i++) { const lx = 80 + i * 240 - camX * 0.9; ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 40); ctx.stroke(); ell(ctx, lx, 52, 30, 30, 'rgba(255,214,120,0.14)'); ctx.fillStyle = '#ffd678'; rr(ctx, lx - 8, 40, 16, 22, 6); ctx.fill(); }
    floorBand(ctx, camX, '#b08660', '#9c7653', '#6e5038', 80);
    ctx.fillStyle = 'rgba(240,128,111,0.55)'; rr(ctx, 250 - camX, 300, 240, 46, 20); ctx.fill(); ctx.strokeStyle = 'rgba(251,243,220,0.6)'; ctx.lineWidth = 2; rr(ctx, 258 - camX, 306, 224, 34, 14); ctx.stroke();
  }
}
function floorBand(ctx, camX, c1, c2, c3, plank) {
  const g = ctx.createLinearGradient(0, 284, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 284, W, H - 284);
  ctx.fillStyle = c3; ctx.fillRect(0, 284, W, 3);
  ctx.strokeStyle = 'rgba(40,24,20,0.22)'; ctx.lineWidth = 1;
  for (let i = -1; i < W / plank + 2; i++) { const x0 = i * plank - (camX % plank); ctx.beginPath(); ctx.moveTo(x0 + (284 - 300) * 0.2, 284); ctx.lineTo(x0 - 60, H); ctx.stroke(); }
  [300, 322, 350, 386, 430].forEach(yy => { ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); });
}
// 高起的地面（木箱/石台）。g = 30 格高度陣列
function drawBlocks(ctx, g, camX, theme) {
  const top = theme === 'tower' ? '#a69cc0' : '#d0a878', side = theme === 'tower' ? '#6f6788' : '#a07850', line = theme === 'tower' ? '#4c4660' : '#6e5038';
  for (let i = 0; i < g.length; i++) {
    const h = g[i]; if (!h) continue; const x = i * TILE - camX; if (x < -TILE || x > W) continue;
    ctx.fillStyle = side; ctx.fillRect(x, GROUND_Y - h, TILE, h + 10);
    ctx.fillStyle = top; ctx.fillRect(x, GROUND_Y - h - 8, TILE, 10);
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, GROUND_Y - h - 7.5, TILE - 1, h + 17);
    for (let yy = GROUND_Y - h + 14; yy < GROUND_Y + 6; yy += 16) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + TILE, yy); ctx.stroke(); }
  }
}
// 魔力燈球（左上角 HUD）
// 燈油（全隊共用的魔力）：畫成一盞燈籠，火焰大小跟著亮度分四段。
// o: { light 這回合的亮度（沒給就照燈油算）, next 預估下回合的亮度, jump 亮度剛改變後經過的格數 }
function drawManaOrb(ctx, x, y, mana, plus, o) {
  o = o || {}; const L = o.light != null ? o.light : lightTier(mana), f = Game.frame, jp = o.jump != null && o.jump >= 0 && o.jump < 26 ? Math.sin(o.jump / 26 * Math.PI) : 0;
  ctx.fillStyle = '#b98b3a'; rr(ctx, x - 9, y - 35, 18, 7, 3); ctx.fill(); rr(ctx, x - 11, y + 26, 22, 6, 3); ctx.fill();          // 燈籠的蓋子與底座
  ell(ctx, x, y, 29, 29, COL.navy);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.clip();
  const g = ctx.createRadialGradient(x, y - 6, 0, x, y - 6, 34); g.addColorStop(0, `rgba(255,214,120,${[0.9, 0.62, 0.34, 0.1][L] + jp * 0.1})`); g.addColorStop(0.6, `rgba(240,140,70,${[0.42, 0.26, 0.12, 0.03][L]})`); g.addColorStop(1, 'rgba(40,30,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30, y - 30, 60, 60);
  const fh = [31, 23, 14, 6][L] * (1 + jp * 0.4), fw = [12, 10, 7, 3.5][L], fy = y + 5, sway = Math.sin(f * 0.23) * 1.6 + Math.sin(f * 0.41) * 1.1;
  const flame = (k, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - fw * k, fy); ctx.quadraticCurveTo(x - fw * 1.15 * k, fy - fh * 0.5 * k, x + sway * k, fy - fh * k); ctx.quadraticCurveTo(x + fw * 1.15 * k, fy - fh * 0.5 * k, x + fw * k, fy); ctx.quadraticCurveTo(x, fy + 5 * k, x - fw * k, fy); ctx.fill(); };
  flame(1, L === 3 ? '#b0623a' : '#ff9d3c'); flame(0.58, L === 3 ? '#e09a5a' : '#fff3c4');
  ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = COL.gold; ctx.beginPath(); ctx.arc(x, y, 28, 0, 7); ctx.stroke();
  text(ctx, String(mana), x, y + 13, { size: 16, align: 'center', bold: true, outline: COL.navy, ow: 4 });
  if (plus != null) { rr(ctx, x - 16, y + 22, 32, 13, 6); ctx.fillStyle = COL.gold; ctx.fill(); text(ctx, '+' + plus, x, y + 28.5, { size: 10, align: 'center', bold: true, color: COL.navy }); }
  // 亮度名稱；下回合會改變時寫成「明亮→微光」
  const chg = o.next != null && o.next !== L, s = LIGHT.names[L] + (chg ? '→' + LIGHT.names[o.next] : ''), w = chg ? 68 : 40, px = Math.max(3, x - w / 2);
  rr(ctx, px, y + 38, w, 16, 8); ctx.fillStyle = 'rgba(20,16,40,0.9)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = LIGHT.col[chg ? o.next : L]; ctx.stroke();
  text(ctx, s, px + w / 2, y + 46, { size: 10, align: 'center', bold: true, color: LIGHT.col[chg ? o.next : L] });
}
function drawDust(ctx, x, y, r) { ctx.save(); ctx.translate(x, y); ctx.rotate(Game.frame * 0.03); ctx.fillStyle = '#9fe8ff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.fill(); ell(ctx, 0, 0, r * 0.3, r * 0.3, '#fff'); ctx.restore(); }
