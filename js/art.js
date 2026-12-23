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
    case 'netman': {      // 被自己的漁網纏住的人
      const sw = Math.sin(t * 0.08) * 1.5;
      const body = () => { ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-17, -26, -5, -40 + sw); ctx.quadraticCurveTo(8, -46 + sw, 12, -32 + sw); ctx.quadraticCurveTo(15, -14, 11, 0); ctx.closePath(); };
      ctx.strokeStyle = 'rgba(200,210,180,0.6)'; ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-9, -22 + i * 5); ctx.quadraticCurveTo(-20, -8 + i * 2 + sw, -31, -1); ctx.stroke(); }
      ell(ctx, -31, -3, 3, 3, '#e0884f'); ell(ctx, -22, -2, 2.4, 2.4, '#e0884f');
      ctx.fillStyle = '#3d4f63'; body(); ctx.fill();
      ctx.save(); body(); ctx.clip(); ctx.strokeStyle = 'rgba(214,222,190,0.5)'; ctx.lineWidth = 1; for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 7, 0); ctx.lineTo(4 + i * 7, -48); ctx.moveTo(20 + i * 7, 0); ctx.lineTo(-4 + i * 7, -48); ctx.stroke(); } ctx.restore();
      ctx.fillStyle = '#8a7a52'; ctx.beginPath(); ctx.moveTo(-13, -36 + sw); ctx.lineTo(3, -50 + sw); ctx.lineTo(19, -35 + sw); ctx.closePath(); ctx.fill();
      ell(ctx, 6, -30 + sw, 2.8, 3.2, '#ffe9a8'); ell(ctx, 6.7, -30 + sw, 1.1, 1.6, '#1c2242');
      ctx.strokeStyle = '#33435a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(9, -24 + sw); ctx.lineTo(16, -9 + sw * 2); ctx.stroke(); ell(ctx, 16, -8 + sw * 2, 2.6, 2.6, '#9fb0c4');
      break;
    }
    case 'lampgran': {    // 提著熄掉的燈籠找人的老婦人
      const br = Math.sin(t * 0.07) * 1.5, sw = Math.sin(t * 0.05) * 0.12;
      for (let i = 0; i < 6; i++) ell(ctx, -30 + i * 12, -3 + Math.sin(t * 0.09 + i) * 2, 12, 6, 'rgba(58,50,92,0.6)');
      const g = ctx.createLinearGradient(0, -96, 0, 0); g.addColorStop(0, '#54477c'); g.addColorStop(1, '#2a2444');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-38, -50, -22, -78 + br); ctx.quadraticCurveTo(-6, -99 + br, 15, -85 + br); ctx.quadraticCurveTo(27, -72 + br, 22, -52); ctx.quadraticCurveTo(31, -24, 28, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a5a8c'; ctx.beginPath(); ctx.moveTo(-27, -62 + br); ctx.quadraticCurveTo(-4, -50 + br, 24, -59 + br); ctx.lineTo(20, -44 + br); ctx.quadraticCurveTo(-4, -35 + br, -31, -45 + br); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 9, -46 + br); ctx.lineTo(-25 + i * 9, -38 + br); ctx.stroke(); }
      ell(ctx, 10, -76 + br, 11, 12, '#15122a'); ell(ctx, 8, -77 + br, 1.8, 2.2, '#ffd9a0'); ell(ctx, 15, -77 + br, 1.6, 2, '#ffd9a0');
      ctx.strokeStyle = '#8f8296'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(27, -4); ctx.lineTo(41, -106); ctx.stroke();
      ell(ctx, 31, -46, 4.6, 4.2, '#cdbfae');
      ctx.save(); ctx.translate(41, -106); ctx.rotate(sw); ctx.strokeStyle = '#8f8296'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 5); ctx.lineTo(10, 13); ctx.stroke();
      ctx.fillStyle = '#625b7c'; rr(ctx, 2, 13, 16, 23, 6); ctx.fill(); ctx.fillStyle = '#3a3552'; ctx.fillRect(3, 12, 14, 3); ctx.fillRect(3, 34, 14, 3);
      ctx.strokeStyle = 'rgba(30,26,52,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(7, 15); ctx.lineTo(7, 34); ctx.moveTo(13, 15); ctx.lineTo(13, 34); ctx.stroke();
      ell(ctx, 10, 26, 2.2, 3, `rgba(255,170,90,${0.22 + 0.18 * Math.sin(t * 0.1)})`); ctx.restore();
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
const ENEMY_H = { blob: 30, crane: 34, moth: 36, anchor: 40, mist: 38, crab: 26, lucky: 30, netman: 48, bell: 116, lampgran: 104, vela: 84 };
// 區域燈（街燈）。lit = 已經點亮
function drawLampPost(ctx, x, y, lit, t) {
  ctx.fillStyle = '#2a2440'; ctx.fillRect(x - 3, y - 118, 6, 118); rr(ctx, x - 11, y - 8, 22, 8, 3); ctx.fill(); ctx.fillRect(x - 3, y - 120, 22, 4);
  if (lit) { ell(ctx, x + 18, y - 102, 46 + Math.sin(t * 0.07) * 3, 46, 'rgba(255,214,120,0.16)'); ell(ctx, x + 18, y - 102, 24, 24, 'rgba(255,224,150,0.22)'); }
  ctx.fillStyle = lit ? '#ffd678' : '#4a4666'; rr(ctx, x + 9, y - 116, 18, 26, 6); ctx.fill(); ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 2; ctx.stroke();
  if (lit) ell(ctx, x + 18, y - 102, 4, 7, '#fff6d8');
}
// 燈油店的攤子
function drawOilStall(ctx, x, y, t) {
  ctx.fillStyle = '#4a3a44'; ctx.fillRect(x - 52, y - 34, 104, 34); ctx.fillStyle = '#6e5038'; ctx.fillRect(x - 56, y - 40, 112, 8);
  ctx.fillStyle = '#3a2a36'; ctx.fillRect(x - 54, y - 112, 4, 74); ctx.fillRect(x + 50, y - 112, 4, 74);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f4efe2' : '#e6a04e'; ctx.beginPath(); ctx.moveTo(x - 60 + i * 20, y - 116); ctx.lineTo(x - 40 + i * 20, y - 116); ctx.lineTo(x - 42 + i * 20, y - 98); ctx.lineTo(x - 58 + i * 20, y - 98); ctx.closePath(); ctx.fill(); }
  ['#f4c542', '#e6a04e', '#f4c542', '#fbf3dc'].forEach((c, i) => { const jx = x - 38 + i * 24; ell(ctx, jx, y - 52, 13, 13, 'rgba(255,214,120,0.10)'); ctx.fillStyle = c; rr(ctx, jx - 7, y - 60, 14, 20, 5); ctx.fill(); ctx.fillStyle = '#5a4636'; ctx.fillRect(jx - 4, y - 64, 8, 5); });
  ell(ctx, x, y - 132, 26, 26, `rgba(255,214,120,${0.14 + Math.sin(t * 0.08) * 0.04})`); ctx.fillStyle = '#ffd678'; rr(ctx, x - 7, y - 142, 14, 20, 5); ctx.fill();
  panel(ctx, x - 26, y - 92, 52, 20, { r: 5 }); text(ctx, '燈油', x, y - 82, { size: 12, align: 'center', bold: true, color: COL.gold });
}
// 全黑頁面上的插圖（MessageScene 的 pic）
const PICS = {
  // 小孩用蠟筆畫的畫：提著燈籠的大人牽著一個小孩，天上有紙摺的月亮
  kid(ctx, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 178); ctx.rotate(-0.04);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-116, -84, 240, 176); ctx.fillStyle = '#f2ead6'; ctx.fillRect(-120, -88, 240, 176);
    ctx.strokeStyle = 'rgba(120,100,70,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(0, 88); ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.stroke();      // 摺痕
    const R = srand(41), wob = (x0, y0, x1, y1, n) => { ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i <= n; i++) { const u = i / n; ctx.lineTo(x0 + (x1 - x0) * u + (R() - 0.5) * 3, y0 + (y1 - y0) * u + (R() - 0.5) * 3); } ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#6f9a5c'; ctx.lineWidth = 4; wob(-104, 64, 104, 62, 14);                                                                 // 地面
    ctx.strokeStyle = '#e8b93a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(70, -52, 17, Math.PI * 0.32, Math.PI * 1.68); ctx.stroke(); ctx.beginPath(); ctx.arc(81, -52, 14, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke();   // 彎彎的月亮
    ctx.strokeStyle = '#7a5aa6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-34, -22, 11, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(-52, 46); ctx.lineTo(-16, 46); ctx.closePath(); ctx.stroke();
    wob(-48, 48, -48, 62, 3); wob(-22, 48, -22, 62, 3); wob(-40, 4, -66, 2, 5); wob(-28, 6, 0, 22, 5);
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2.5; wob(-66, 2, -70, -34, 5);
    ctx.strokeStyle = '#e8883a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-70, -44, 9, 0, 7); ctx.stroke(); ctx.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; wob(-70 + Math.cos(an) * 14, -44 + Math.sin(an) * 14, -70 + Math.cos(an) * 21, -44 + Math.sin(an) * 21, 2); }
    ctx.strokeStyle = '#4f86b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(14, 12, 8, 0, 7); ctx.stroke(); wob(14, 21, 14, 46, 4); wob(14, 46, 6, 62, 3); wob(14, 46, 22, 62, 3); wob(14, 28, 0, 22, 3); wob(14, 28, 28, 34, 3);
    ctx.strokeStyle = '#d0584a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-38, -20, 4, 0.3, 2.8); ctx.stroke(); ctx.beginPath(); ctx.arc(12, 14, 3, 0.3, 2.8); ctx.stroke();   // 笑臉
    ctx.restore();
  }
};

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
    // 點亮之後：對岸的窗戶亮起來。亮幾戶，看點亮那一刻還剩多少燈輝
    if (typeof G !== 'undefined' && G && G.sys.flags.boss_vela) {
      const R2 = srand(91), pct = G.sys.glow && G.sys.glow.harbor != null ? G.sys.glow.harbor : 50, n = Math.round(4 + pct / 100 * 36);
      for (let i = 0; i < 40; i++) { const wx = ((R2() * 760 - camX / 10) % 700 + 700) % 700 - 30, wy = 243 + R2() * 7, tw = 0.75 + 0.25 * Math.sin(Game.frame * 0.05 + i * 1.7); if (i >= n) continue; ctx.fillStyle = `rgba(255,214,130,${tw})`; ctx.fillRect(wx, wy, 3, 3); ctx.fillStyle = `rgba(255,214,130,${tw * 0.28})`; ctx.fillRect(wx, 255 + (wy - 243), 3, 9); }
    }
    // 燈籠串
    for (let i = -1; i < 6; i++) { const px = i * 220 - (camX * 0.55) % 220; ctx.fillStyle = '#2a2440'; ctx.fillRect(px - 3, 150, 6, 134); ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, 156); ctx.quadraticCurveTo(px + 110, 205, px + 220, 156); ctx.stroke(); for (let k = 1; k < 6; k++) { const u = k / 6, lx = px + 220 * u, ly = 156 + 49 * 2 * u * (1 - u) * 2 / 2 + 6; const c = ['#f4c542', '#f0806f', '#7fd6c8', '#fbf3dc'][(k + i + 8) % 4]; ell(ctx, lx, ly, 10, 10, 'rgba(255,220,150,0.16)'); ctx.fillStyle = c; rr(ctx, lx - 5, ly - 6, 10, 12, 4); ctx.fill(); } }
    floorBand(ctx, camX, '#9c7653', '#8a6648', '#6e5038', 64);
  } else if (theme === 'alley') {
    // 潮巷：窄巷和市場。區域燈點亮以前，店都關著、燈籠是暗的；點亮後整條巷子亮起來
    const lit = typeof G !== 'undefined' && G && G.sys.flags.boss_lampgran;
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#171a3c'); g.addColorStop(0.6, lit ? '#4a3f78' : '#2f2c58'); g.addColorStop(1, lit ? '#c98a6e' : '#474066'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    for (let i = 0; i < 30; i++) { const sx = (R() * 900 - camX / 16) % 700, sy = R() * 90, tw = 0.5 + 0.5 * Math.sin(Game.frame * 0.03 + i); ell(ctx, sx, sy, 1, 1, `rgba(255,248,220,${0.25 + tw * 0.4})`); }
    const mx = 170 - camX / 14; ell(ctx, mx, 46, 34, 34, 'rgba(255,240,200,0.08)'); ell(ctx, mx, 46, 24, 24, '#f3e8c8');
    ctx.fillStyle = '#20214a'; for (let i = 0; i < 9; i++) { const bx = i * 130 + R() * 40 - camX / 6 - 70, bh = 70 + R() * 70; ctx.fillRect(bx, 250 - bh, 100, bh + 34); ctx.beginPath(); ctx.moveTo(bx - 8, 250 - bh); ctx.lineTo(bx + 50, 226 - bh); ctx.lineTo(bx + 108, 250 - bh); ctx.fill(); }
    const pal = ['#d9705e', '#5fa8a0', '#d9a441'];
    for (let i = -1; i < 5; i++) {
      const sx = i * 210 - (camX * 0.8) % 210, k = ((i + Math.floor(camX * 0.8 / 210)) % 3 + 3) % 3;
      ctx.fillStyle = lit ? '#4a4274' : '#353058'; ctx.fillRect(sx + 6, 96, 198, 188);
      ctx.fillStyle = '#5c3f52'; ctx.beginPath(); ctx.moveTo(sx - 4, 100); ctx.lineTo(sx + 214, 100); ctx.lineTo(sx + 198, 76); ctx.lineTo(sx + 12, 76); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,14,36,0.35)'; ctx.lineWidth = 1; for (let c = 1; c < 9; c++) { ctx.beginPath(); ctx.moveTo(sx + 12 + c * 21, 76); ctx.lineTo(sx - 4 + c * 24, 100); ctx.stroke(); }
      [28, 142].forEach(wx => { if (lit) ell(ctx, sx + wx + 20, 130, 34, 30, 'rgba(255,214,120,0.10)'); ctx.fillStyle = lit ? '#ffd98a' : '#1b1a38'; rr(ctx, sx + wx, 112, 40, 36, 4); ctx.fill(); ctx.strokeStyle = '#2a2440'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + wx + 20, 112); ctx.lineTo(sx + wx + 20, 148); ctx.stroke(); });
      ctx.save(); if (!lit) ctx.globalAlpha = 0.45; for (let c = 0; c < 9; c++) { ctx.fillStyle = c % 2 ? '#f4efe2' : pal[k]; ctx.beginPath(); ctx.moveTo(sx + 14 + c * 20, 164); ctx.lineTo(sx + 34 + c * 20, 164); ctx.lineTo(sx + 32 + c * 20, 188); ctx.lineTo(sx + 12 + c * 20, 188); ctx.closePath(); ctx.fill(); } ctx.restore();
      if (lit) { ctx.fillStyle = '#1f1b3a'; ctx.fillRect(sx + 22, 188, 166, 50); ['#f0806f', '#7fd6c8', '#f4c542', '#c58fd6', '#fbf3dc', '#6aa8ff'].forEach((c, n) => { ctx.fillStyle = c; rr(ctx, sx + 32 + n * 26, 216 - (n % 2) * 6, 16, 22 + (n % 2) * 6, 4); ctx.fill(); }); }
      else { ctx.fillStyle = '#24213f'; ctx.fillRect(sx + 22, 188, 166, 50); ctx.strokeStyle = 'rgba(120,112,160,0.25)'; ctx.lineWidth = 1; for (let yy = 194; yy < 238; yy += 7) { ctx.beginPath(); ctx.moveTo(sx + 22, yy); ctx.lineTo(sx + 188, yy); ctx.stroke(); } }
      ctx.fillStyle = '#4a3a44'; ctx.fillRect(sx + 16, 238, 178, 46); ctx.fillStyle = '#5c4a52'; ctx.fillRect(sx + 12, 234, 186, 6);
    }
    for (let i = -1; i < 5; i++) { const px = i * 240 - (camX * 0.55) % 240; ctx.strokeStyle = '#1c1630'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, 30); ctx.quadraticCurveTo(px + 120, 78, px + 240, 30); ctx.stroke(); for (let n = 1; n < 6; n++) { const u = n / 6, lx = px + 240 * u, ly = 30 + 48 * 2 * u * (1 - u) + 6; if (lit) ell(ctx, lx, ly, 11, 11, 'rgba(255,220,150,0.18)'); ctx.fillStyle = lit ? ['#f4c542', '#f0806f', '#7fd6c8', '#fbf3dc'][(n + i + 8) % 4] : '#4a4666'; rr(ctx, lx - 5, ly - 6, 10, 12, 4); ctx.fill(); } }
    floorBand(ctx, camX, '#6d6787', '#57526f', '#3f3a56', 56);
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
  const pal = { tower: ['#a69cc0', '#6f6788', '#4c4660'], alley: ['#b8684e', '#5d5378', '#3a3254'] }[theme] || ['#d0a878', '#a07850', '#6e5038'], top = pal[0], side = pal[1], line = pal[2];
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
  if (plus) { rr(ctx, x - 16, y + 22, 32, 13, 6); ctx.fillStyle = COL.gold; ctx.fill(); text(ctx, (plus > 0 ? '+' : '−') + Math.abs(plus), x, y + 28.5, { size: 10, align: 'center', bold: true, color: COL.navy }); }
  // 亮度名稱；下回合會改變時寫成「明亮→微光」
  const chg = o.next != null && o.next !== L, s = LIGHT.names[L] + (chg ? '→' + LIGHT.names[o.next] : ''), w = chg ? 68 : 40, px = Math.max(3, x - w / 2);
  rr(ctx, px, y + 38, w, 16, 8); ctx.fillStyle = 'rgba(20,16,40,0.9)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = LIGHT.col[chg ? o.next : L]; ctx.stroke();
  text(ctx, s, px + w / 2, y + 46, { size: 10, align: 'center', bold: true, color: LIGHT.col[chg ? o.next : L] });
}
function drawDust(ctx, x, y, r) { ctx.save(); ctx.translate(x, y); ctx.rotate(Game.frame * 0.03); ctx.fillStyle = '#9fe8ff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.fill(); ell(ctx, 0, 0, r * 0.3, r * 0.3, '#fff'); ctx.restore(); }
