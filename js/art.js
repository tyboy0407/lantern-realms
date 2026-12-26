'use strict';
// ═════════════════════════ 程式繪製的原創美術 ═════════════════════════
function srand(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function ell(ctx, x, y, rx, ry, c) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
function shadow(ctx, x, y, w, a) { ell(ctx, x, y, w, w * 0.28, `rgba(20,16,40,${a == null ? 0.28 : a})`); }

// ───────── Q 版角色（原點在腳底中央，預設面向右） ─────────
function drawChibi(ctx, x, y, L, o) {
  o = o || {};
  if (L.art && Art.sprite(ctx, L.art, x, y, o)) return;
  let pose = o.pose || 'stand'; while (POSE_FALLBACK[pose]) pose = POSE_FALLBACK[pose];
  const s = o.scale || 1, dir = o.dir || 1, f = o.frame || 0;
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
  if (wpn === 'xbow') { ctx.fillStyle = '#6a5236'; ctx.fillRect(0, -1.5, 19, 3); ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(11, 0, 9, -1.25, 1.25); ctx.stroke(); ctx.strokeStyle = '#d8d8d0'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(14, -8.5); ctx.lineTo(14, 8.5); ctx.stroke(); }
  if (wpn === 'spear') { ctx.fillStyle = '#6a5236'; ctx.fillRect(-14, -1.2, 44, 2.4); ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.moveTo(29, -3.4); ctx.lineTo(40, 0); ctx.lineTo(29, 3.4); ctx.fill(); ctx.fillStyle = '#a8442e'; ctx.fillRect(25, -2, 4, 4); }
  if (wpn === 'snuff') { ctx.fillStyle = '#7a6244'; ctx.fillRect(-12, -1.1, 42, 2.2); ctx.fillStyle = '#b89a4a'; ctx.beginPath(); ctx.moveTo(28, -1.6); ctx.lineTo(37, -5.5); ctx.lineTo(37, 5.5); ctx.lineTo(28, 1.6); ctx.fill(); ctx.fillStyle = '#8a7030'; ctx.fillRect(36, -5.5, 1.6, 11); }      // 熄燈派的長柄滅燭罩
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
// 戰鬥中的姿勢名稱 → 薇菈動作表上的四格
const VELA_POSE = { cast: 'cast', hurt: 'hurt', dash: 'attack', windup: 'attack', attack: 'attack', attack2: 'attack', atk1: 'attack', atk2: 'attack', atk3: 'attack', toll2: 'cast' };
const VELA_LOOK = { hair: '#e8eef6', hair2: '#b9c6d8', style: 'long', cloth: '#27406b', cloth2: '#e6b450', boots: '#1c2242', skin: '#f4e0d2', acc: 'cap', eye: '#56bdb5', coat: '#1f3156' };
// 有美術圖的雜魚：圖本身是一張靜態圖，用位移、擠壓、傾斜做出動作。
// h 畫面上的高度；lift 離地高度；bob 上下飄；squish 一脹一縮；hop 一跳一跳；tilt 左右微微傾斜；flap 拍翅（橫向縮放）；scuttle 左右碎步；glow 身上的光暈
// lean 出招、被打時身體傾斜的幅度（沒寫是 1；大隻的動得少）；lights 圖上會發光的點 [橫向比例, 縱向比例, 半徑, 顏色, 亮度]，施法時更亮
// wings 拆出來拍動的翅膀 [部位名, 翅膀伸出去的方向, 拍動的時間差, 往下拍的角度]；flutter 像飛蟲一樣不規則地晃；wave 整個身體像霧一樣飄（尾巴擺得最大）
// parts 拆出來各自晃的部位 { n 部位名, back 畫在本體後面, idle [幅度, 速度, 時間差], windup／attack／dash 那個動作時的角度, cast 施法時抖動的幅度, hurt 被打時甩動的程度, twitch [每幾格, 持續幾格, 幅度] 偶爾抽動一下, land 只在落地的瞬間出現 }
//   角度正的是順時針（面向右的時候是往後）
// motes 身邊飄的小東西 { n 幾顆, per 一輪幾格, c 顏色, mode fall 往下滴／rise 往上飄／twinkle 閃一下, x [左, 右]、y [上, 下] 出現的範圍（圖的比例）, r 大小, dist 移動的距離 }
const ENEMY_SPR = {
  netman: { h: 66, squish: 0.02, tilt: 0.03, wave: [3.2, 2.4, 0.09, 3.2], lights: [[0.828, 0.287, 8, '255,226,140', 0.3]] },
  lampgran: { h: 114, squish: 0.012, tilt: 0.018, lean: 0.55, parts: [{ n: 'lantern', idle: [0.1, 0.055, 0], windup: 0.42, attack: -0.7, dash: 0.3, cast: 0.2, hurt: 0.03 }],
    lights: [[0.601, 0.209, 3.5, '255,196,120', 0.35], [0.628, 0.209, 3.5, '255,196,120', 0.35], [0.905, 0.515, 11, '255,150,70', 0.4, 'lantern']],
    motes: { n: 5, per: 130, c: '168,138,214', mode: 'rise', x: [0.05, 0.6], y: [0.9, 0.99], r: 4.5, dist: 16 } },
  blob: { h: 34, squish: 0.07, motes: { n: 2, per: 110, c: '34,36,84', mode: 'fall', x: [0.25, 0.75], y: [0.45, 0.6], r: 2.2, dist: 14 } },
  crane: { h: 40, lift: 8, bob: 3, tilt: 0.05, parts: [{ n: 'wingF', back: true, idle: [0.2, 0.15, 0.5], windup: 0.2, dash: -0.3, attack: -0.15 }, { n: 'wingR', back: true, idle: [-0.2, 0.15, 0.5], windup: -0.2, dash: 0.3, attack: 0.15 }, { n: 'wingB', idle: [0.17, 0.15, 0], windup: 0.26, dash: -0.5, attack: -0.2, hurt: 0.02 }] },
  moth: { h: 44, lift: 8, bob: 2, flutter: 3.5, glow: 'rgba(255,200,110,0.30)', wings: [['wingL', 2.99, 0.9, 0.34], ['wingU', -2.37, 0, 0.5]], motes: { n: 3, per: 80, c: '255,214,140', mode: 'fall', x: [0.2, 0.5], y: [0.75, 0.95], r: 1.3, dist: 16 } },
  anchor: { h: 46, hop: 5, parts: [{ n: 'rope', idle: [0.3, 0.26, -1.2], windup: -0.4, dash: 0.6, attack: -0.5, hurt: 0.05 }, { n: 'dust', land: true }] },
  mist: { h: 40, lift: 6, bob: 3, tilt: 0.03, alpha: 0.9, wave: [3.6, 1.4, 0.17, 4.4] },
  crab: { h: 32, scuttle: 1.6, squish: 0.03, parts: [{ n: 'claw', idle: [0.06, 0.1, 0], twitch: [170, 18, 0.24], windup: -0.6, attack: 0.5, dash: -0.3, hurt: 0.02 }] },
  lucky: { h: 36, lift: 10, bob: 4, tilt: 0.05, glow: 'rgba(255,220,120,0.30)', wave: [3, 1.5, 0.2, 4], motes: { n: 5, per: 60, c: '255,240,170', mode: 'twinkle', x: [-0.05, 1.05], y: [0.0, 1.0], r: 3.2, dist: 0 } }
};
// 拆開的部位現在該轉到哪個角度。pt 是這個姿勢擺了幾格：出手是從蓄力的位置甩過去，甩過頭再彈回一點
function partAngle(p, P, t, pt, kb) {
  let a = p.idle ? Math.sin(t * p.idle[1] + (p.idle[2] || 0)) * p.idle[0] : 0; const ez = 1 - Math.pow(1 - Math.min(1, pt / 4), 2);
  if (P === 'windup' && p.windup != null) a = p.windup * ez;
  else if ((P === 'attack' || P === 'attack2') && p.attack != null) { const w = p.windup || 0, q = Math.min(1, pt / 3); a = w + (p.attack - w) * q * q + (pt > 3 ? Math.exp(-(pt - 3) * 0.25) * Math.cos((pt - 3) * 0.9) * 0.2 * Math.sign(p.attack - w) : 0); }
  else if ((P === 'dash' || P === 'spin') && p.dash != null) a = p.dash * ez;
  else if (P === 'cast' && p.cast) a = Math.sin(t * 0.55) * p.cast;
  else if (p.twitch && (t % p.twitch[0]) < p.twitch[1]) a += Math.sin((t % p.twitch[0]) / p.twitch[1] * Math.PI * 4) * p.twitch[2];
  if (Math.abs(kb) > 2 && p.hurt) a += kb * p.hurt;
  return a;
}
// 身邊飄的小東西（墨滴、亮粉、霧氣、水珠）。位置用時間算出來，不用另外記
function drawMotes(ctx, f, h, m, t) {
  const k = h / f.h, fr = v => v - Math.floor(v);
  for (let i = 0; i < m.n; i++) {
    const ph = t + i * m.per / m.n + i * 7, cyc = Math.floor(ph / m.per), q = (ph % m.per) / m.per, h1 = fr(Math.sin(cyc * 12.9898 + i * 78.233) * 43758.5453), h2 = fr(Math.sin(cyc * 39.346 + i * 11.135) * 24634.633);
    const x = ((m.x[0] + (m.x[1] - m.x[0]) * h1) * f.w - f.ax) * k; let y = -h + (m.y[0] + (m.y[1] - m.y[0]) * h2) * h; const al = Math.sin(q * Math.PI);
    if (m.mode === 'fall') { const g = Math.max(0, q - 0.35) / 0.65; y += g * g * m.dist; const grow = Math.min(1, q / 0.35), a2 = q > 0.92 ? (1 - q) / 0.08 : 1; ell(ctx, x, y, m.r * 0.75 * grow, m.r * (0.8 + g * 0.5) * grow, `rgba(${m.c},${a2.toFixed(2)})`); }      // 先在原地長大，再滴下去
    else if (m.mode === 'rise') { const r = m.r * (0.6 + q * 0.9); ell(ctx, x + Math.sin(q * 5 + i) * 3, y - q * m.dist, r * 1.5, r, `rgba(${m.c},${(al * 0.4).toFixed(2)})`); }
    else { const r = m.r * al; ctx.fillStyle = `rgba(${m.c},${al.toFixed(2)})`; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); }      // 四角星
  }
}
const BELL_ART_H = 130;
// 敵人頭頂的高度（生命條、傷害數字的位置）：有美術圖時照圖的大小
function enemyH(kind) {
  if (kind === 'bell' && Art.enemyFrame('bell')) return BELL_ART_H + 8;
  const m = ENEMY_SPR[kind]; return m && Art.enemyFrame(kind) ? m.h + (m.lift || 0) : (ENEMY_H[kind] || 30);
}
function drawEnemyArt(ctx, kind, t, o) {
  const m = ENEMY_SPR[kind], f = m && Art.enemyFrame(kind); if (!f) return false;
  const P = o.pose, kb = o.kb || 0, cast = P === 'cast';
  let x = 0, y = -(m.lift || 0) + (m.bob ? Math.sin(t * 0.12) * m.bob : 0), sx = 1, sy = 1;
  if (m.hop) { const k = Math.abs(Math.sin(t * 0.13)); y -= k * m.hop; const q = (1 - k) * 0.06; sx += q; sy -= q; }      // 落地的瞬間壓扁一點
  if (m.squish) { const q = Math.sin(t * 0.15) * m.squish; sx += q; sy -= q; }
  if (m.scuttle) x = Math.sin(t * 0.3) * m.scuttle;
  const pt = o.pt == null ? 99 : o.pt, act = P === 'windup' || P === 'dash' || P === 'spin' || P === 'attack' || P === 'attack2', mvk = P === 'dash' ? 1 : Math.min(1, Math.abs(o.mv || 0));      // mvk：正在移動的程度（地圖上追人、戰鬥中衝出去）
  if (m.flutter && !act) { x += (Math.sin(t * 0.07) + Math.sin(t * 0.19 + 1) * 0.5) * m.flutter; y += Math.cos(t * 0.11) * m.flutter * 0.7; }
  if (o.alert > 0) y -= Math.sin(Math.min(1, o.alert / 14) * Math.PI) * 7;      // 發現人的時候跳一下
  ctx.translate(x, y); if (m.alpha) ctx.globalAlpha *= m.alpha;
  if (m.glow) { const r = m.h * 0.7, g = ctx.createRadialGradient(0, -m.h * 0.45, 2, 0, -m.h * 0.45, r); g.addColorStop(0, m.glow); g.addColorStop(1, m.glow.replace(/[\d.]+\)$/, '0)')); ctx.fillStyle = g; ctx.fillRect(-r, -m.h * 0.45 - r, r * 2, r * 2); }      // 柔和的光暈
  if (m.tilt) { ctx.translate(0, -m.h / 2); ctx.rotate(Math.sin(t * 0.09) * m.tilt); ctx.translate(0, m.h / 2); }
  // 戰鬥中的動作：蓄力往後仰、衝出去和出手往前傾、被打往後歪
  const lean = ((P === 'windup' ? -0.13 : P === 'dash' ? 0.1 : P === 'attack' || P === 'attack2' ? 0.2 : 0) + (o.mv ? Math.max(-1, Math.min(1, o.mv)) * 0.1 : 0) + (Math.abs(kb) > 2 ? Math.max(-0.22, Math.min(0.22, kb * 0.016)) : 0)) * (m.lean || 1);
  if (lean) { ctx.translate(0, -m.h * 0.3); ctx.rotate(lean); ctx.translate(0, m.h * 0.3); }
  if (cast) ctx.translate(0, -2 - Math.sin(t * 0.3) * 1.5);
  if (P === 'spin') { ctx.translate(0, -m.h / 2); ctx.rotate(Math.min(1, pt / 12) * Math.PI * 2); ctx.translate(0, m.h / 2); }      // 整隻轉一圈甩過去
  ctx.scale(sx, sy);
  const pa = m.parts && f.parts ? m.parts.map(p => partAngle(p, P, t, pt, kb)) : null, landed = m.hop ? Math.abs(Math.sin(t * 0.13)) < 0.3 && !act : false;
  const part = (p, i) => { if (p.land ? landed : true) Art.enemyPart(ctx, kind, p.n, m.h, pa[i]); };
  if (pa) m.parts.forEach((p, i) => { if (p.back) part(p, i); });
  if (m.wave) {
    // 像霧、魚尾、漁網一樣飄：頭幾乎不動，越往尾巴擺得越大。移動的時候擺得更快、身體拉長。wave = [幅度, 往尾巴加大的程度, 速度, 波長]
    const [wa, wp, ws, wk] = m.wave, amp = wa * (1 + mvk * 0.7), w = ws + mvk * 0.12; ctx.scale(1 + mvk * 0.1, 1 - mvk * 0.05);
    Art.enemyWave(ctx, kind, m.h, u => Math.pow(1 - u, wp) * amp * Math.sin(t * w - (1 - u) * wk), amp);
  } else Art.enemy(ctx, kind, m.h);
  if (pa) m.parts.forEach((p, i) => { if (!p.back) part(p, i); });
  if (m.motes && !o.small) drawMotes(ctx, f, m.h, m.motes, t);
  if (m.wings && f.parts) {
    // 翅膀：往下拍的同時往身體收。蓄力時張到最開停住，俯衝時收起來，施法時慢慢大幅拍動
    for (const [name, axis, ph, down] of m.wings) {
      const q = P === 'windup' ? 0 : P === 'dash' ? 0.85 : P === 'attack' || P === 'attack2' ? 0.15 : 0.5 - 0.5 * Math.cos(t * (cast ? 0.4 : 0.8) + ph);
      Art.enemyPart(ctx, kind, name, m.h, -down * q + (P === 'windup' ? 0.12 : 0), { axis, len: 1 - 0.34 * q });
    }
  }
  if (m.glow && cast) { const r = m.h * (0.8 + 0.15 * Math.sin(t * 0.4)), g = ctx.createRadialGradient(0, -m.h * 0.4, 2, 0, -m.h * 0.4, r); g.addColorStop(0, m.glow.replace(/[\d.]+\)$/, '0.55)')); g.addColorStop(1, m.glow.replace(/[\d.]+\)$/, '0)')); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-r, -m.h * 0.4 - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; }
  if (m.lights) {
    const k = m.h / f.h; ctx.globalCompositeOperation = 'lighter';
    for (const [u, v, r, c, a, on] of m.lights) {
      let x0 = (u * f.w - f.ax) * k, y0 = -m.h + v * m.h;
      if (on && pa) { const i = m.parts.findIndex(p => p.n === on), q = f.parts[on], cx = (q.px - f.ax) * k, cy = -m.h + q.py * k, co = Math.cos(pa[i]), si = Math.sin(pa[i]), dx = x0 - cx, dy = y0 - cy; x0 = cx + dx * co - dy * si; y0 = cy + dx * si + dy * co; }      // 長在部位上的光跟著部位轉
      const rr2 = r * (cast ? 1.9 : 1), al = Math.min(1, (a + 0.12 * Math.sin(t * 0.11 + u * 9) * Math.sin(t * 0.037)) * (cast ? 2 : 1));
      const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, rr2); g.addColorStop(0, `rgba(${c},${al.toFixed(2)})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x0 - rr2, y0 - rr2, rr2 * 2, rr2 * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  return true;
}
// 潮鐘守衛（美術圖版）：一口浮在半空的古鐘。動作和程式畫的版本一樣，套在整張圖上；眼睛的光和裂縫另外疊上去。
// o.pose 戰鬥中的動作，o.kb 被打退的量，o.z 離地高度，o.hpk 剩下的生命比例，o.fall 倒下的進度
function drawBellArt(ctx, o, t) {
  const f = Art.enemyFrame('bell'), H = BELL_ART_H, k = H / f.h, W = f.w * k, X = u => (u * f.w - f.ax) * k, Y = v => -H + v * H;      // X、Y：圖上的比例位置 → 畫面座標
  const P = o.pose, kb = o.kb || 0, hurt = Math.min(1, Math.abs(kb) / 9), hpk = o.hpk == null ? 1 : o.hpk, fall = o.fall || 0, air = (o.z || 0) > 2;
  let lift = 7 + Math.sin(t * 0.07) * 3, rot = Math.sin(t * 0.05) * 0.06, sx = 1, sy = 1, ring = false, pv = -H * 0.92;      // pv：轉動的軸心。平常是頂上的吊環，像掛著的鐘在晃
  if (P === 'toll1' || P === 'windup') rot = 0.24;                                                     // 蓄力：像鐘擺一樣整個往後拉
  else if (P === 'toll2') { ring = true; rot = Math.sin(t * 1.15) * 0.17; }                            // 鐘鳴：猛力擺動
  else if (P === 'dash') { rot = 0.14; pv = -H * 0.5; }
  else if (P === 'attack' || P === 'attack2') { rot = 0.3; pv = -H * 0.5; }                            // 側身撞過去／砸落著地
  else if (P === 'jump' && air) { rot = 0.06; sx = 0.93; sy = 1.08; }
  if (fall > 0) {
    // 倒下：先落到地上，再往後傾倒，最後沉下去
    const e = Math.min(1, fall), ang = 1.15 * e * e * e - (fall > 1 && fall < 1.25 ? Math.sin((fall - 1) / 0.25 * Math.PI) * 0.05 : 0);
    lift *= Math.max(0, 1 - fall * 3); rot = 0; if (fall > 1.4) ctx.translate(0, (fall - 1.4) / 0.6 * 22);
    ctx.translate(-W * 0.34, 0); ctx.rotate(-ang); ctx.translate(W * 0.34, 0);
  } else if (hurt > 0.15) { rot += kb * 0.013; ctx.translate(Math.sin(t * 2.6) * hurt * 1.6, 0); }     // 被打：歪一下、抖幾下，像被敲響
  ctx.translate(0, -lift); ctx.translate(0, pv); ctx.rotate(rot); ctx.translate(0, -pv); ctx.scale(sx, sy);
  if (ring) for (const dx of [-7, 7]) { ctx.save(); ctx.globalAlpha *= 0.22; ctx.translate(dx * Math.sin(t * 1.15 + 1), 0); Art.enemy(ctx, 'bell', H); ctx.restore(); }      // 震動的殘影
  Art.enemy(ctx, 'bell', H);
  // 鐘舌和兩條鎖鏈是另外拆出來的，各自掛著晃。aL 後面那條鎖鏈、aR 前面那條（出拳的手）、aC 鐘舌；正的角度是往後（順時針）
  const pt = o.pt == null ? 99 : o.pt, ez = n => { const q = Math.min(1, pt / n); return 1 - (1 - q) * (1 - q); };
  let aL = Math.sin(t * 0.05 - 1.2) * 0.09 - rot * 0.8, aR = Math.sin(t * 0.05 - 0.8) * 0.09 - rot * 0.8, aC = Math.sin(t * 0.07 - 0.9) * 0.13 - rot;      // 平常：身體晃過去，掛著的東西慢半拍跟上
  if (fall > 0) { const e = Math.min(1, fall), ang = 1.15 * e * e * e; aL = ang * 0.7; aR = ang * 1.0; aC = ang * 0.9 + Math.sin(t * 0.2) * 0.1 * Math.max(0, 1 - fall); }      // 倒下：身體往後倒，鎖鏈和鐘舌還是往下垂
  else if (P === 'toll1') { aC = -0.5 * ez(6); aL = aR = -0.16 * ez(6); }                             // 鐘鳴前：鐘舌拉到一邊
  else if (P === 'toll2') { aC = -Math.sin(t * 1.15 - 0.7) * 0.6; aL = Math.sin(t * 1.15 - 1.6) * 0.2; aR = Math.sin(t * 1.15 - 2.1) * 0.2; }      // 鐘鳴：鐘舌來回猛敲
  else if (P === 'windup') { aR = 0.85 * ez(5); aL = -0.25 * ez(5); aC = 0.3 * ez(5); }               // 出拳前：前面那隻錨往後拉
  else if (P === 'attack' || P === 'attack2') { const q = Math.min(1, pt / 3), back = pt > 3 ? Math.exp(-(pt - 3) * 0.25) * Math.cos((pt - 3) * 0.9) * 0.22 : 0; aR = 0.85 + (-1.0 - 0.85) * q * q + back; aL = 0.55 * ez(4); aC = -0.4 * ez(3) + back; }      // 出拳：錨甩到正前方，甩過頭再彈回一點
  else if (P === 'dash') { aR = 0.5 * ez(4); aL = 0.4 * ez(4); aC = 0.35 * ez(4); }                   // 衝出去：全部往後拖
  else if (P === 'jump' && air) { aR = -0.55 * ez(6); aL = 0.6 * ez(6); aC = 0.1; }                   // 跳起來：兩隻錨往兩邊張開
  if (!fall && hurt > 0.15) { aR += kb * 0.03; aL += kb * 0.035; aC += Math.sin(t * 2.6) * hurt * 0.45; }
  const parts = () => { Art.enemyPart(ctx, 'bell', 'chainL', H, aL); Art.enemyPart(ctx, 'bell', 'chainR', H, aR); Art.enemyPart(ctx, 'bell', 'clapper', H, aC); };
  // 裂縫：從鐘緣原本的缺口往上裂。生命剩一半時出現，剩四分之一時再往上、再分一道岔。縫裡透出來的光忽明忽暗
  if (hpk <= 0.5) {
    const gl = fall ? Math.max(0, 1 - fall * 1.5) : 0.5 + 0.4 * Math.sin(t * 0.83) * Math.sin(t * 0.31);
    const path = () => { ctx.beginPath(); ctx.moveTo(X(0.365), Y(0.505)); ctx.lineTo(X(0.345), Y(0.455)); ctx.lineTo(X(0.385), Y(0.405)); ctx.lineTo(X(0.355), Y(0.345)); ctx.lineTo(X(0.40), Y(0.29)); ctx.lineTo(X(0.375), Y(0.235));
      if (hpk <= 0.25) { ctx.lineTo(X(0.41), Y(0.19)); ctx.lineTo(X(0.39), Y(0.15)); ctx.moveTo(X(0.385), Y(0.405)); ctx.lineTo(X(0.44), Y(0.395)); ctx.lineTo(X(0.47), Y(0.355)); } };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#10201c'; ctx.lineWidth = 3; path(); ctx.stroke();
    ctx.strokeStyle = `rgba(140,255,240,${Math.max(0, gl).toFixed(2)})`; ctx.lineWidth = 1.1; path(); ctx.stroke();
  }
  // 眼睛：鐘裡那兩點光就是他的燈火。偶爾眨眼；被打時瞇起來；裂開之後忽明忽暗；倒下時慢慢熄掉
  {
    const blink = !fall && (t % 230) < 6, squint = !fall && hurt > 0.25;
    let lit = hpk <= 0.5 ? 0.6 + 0.4 * Math.sin(t * 0.83) * Math.sin(t * 0.31) : 1; if (fall) lit = Math.max(0, 1 - fall * 1.5); if (blink || squint) lit = 0;
    const eyes = [[0.557, 0.535, 0.047, 0.052], [0.655, 0.542, 0.04, 0.046]];
    if (lit > 0.5) for (const [u, v, a, b] of eyes) ell(ctx, X(u), Y(v), a * W * 1.7, b * H * 1.7, `rgba(120,255,240,${(0.07 + 0.05 * Math.sin(t * 0.08)).toFixed(3)})`);
    if (lit < 1) for (const [u, v, a, b] of eyes) ell(ctx, X(u), Y(v), a * W, b * H, `rgba(9,36,40,${(1 - lit).toFixed(2)})`);
    if (squint) { ctx.strokeStyle = '#8ff5e6'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(0.525), Y(0.52)); ctx.lineTo(X(0.585), Y(0.545)); ctx.moveTo(X(0.685), Y(0.525)); ctx.lineTo(X(0.63), Y(0.548)); ctx.stroke(); }
  }
  parts();      // 最後畫：鐘舌晃過去時會擋到眼睛
  if (!fall) drawMotes(ctx, f, H, { n: 3, per: 90, c: '120,200,240', mode: 'fall', x: [0.25, 0.75], y: [0.62, 0.7], r: 1.8, dist: 34 }, t);      // 滴下來的海水
}
function drawEnemy(ctx, kind, x, y, o) {
  o = o || {}; const t = o.t || 0, s = o.scale || 1, dir = o.dir || 1;
  // o.turn：地圖上轉身的過程（−1 朝左 ～ 1 朝右），中間會扁掉再翻面
  const face = o.turn == null ? dir : (Math.abs(o.turn) < 0.12 ? (o.turn < 0 ? -0.12 : 0.12) : o.turn);
  ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.flash) ctx.filter = 'brightness(2.4)';
  const bob = Math.sin(t * 0.12) * 2;
  // 綁著緞帶的燈蛾（暫代圖）：就是一般的燈蛾，小一點，觸角上多一條天藍色的緞帶
  if (kind === 'ribbonmoth' && !Art.enemyFrame('ribbonmoth')) {
    ctx.restore(); drawEnemy(ctx, 'moth', x, y, Object.assign({}, o, { scale: s * 0.86 }));
    const m = ENEMY_SPR.moth, art = m && Art.enemyFrame('moth'), P = o.pose, act = P === 'windup' || P === 'dash' || P === 'spin' || P === 'attack' || P === 'attack2', k = s * 0.86;
    let rx = 0, ry = art ? -(m.lift + m.h * 0.86) + Math.sin(t * 0.12) * m.bob : -30 + Math.sin(t * 0.12) * 2;
    if (art && m.flutter && !act) { rx += (Math.sin(t * 0.07) + Math.sin(t * 0.19 + 1) * 0.5) * m.flutter; ry += Math.cos(t * 0.11) * m.flutter * 0.7; }
    ctx.save(); ctx.translate(x, y); ctx.scale(face * k, k); if (o.alpha != null) ctx.globalAlpha = o.alpha; ctx.translate(rx + (art ? 9 : 4), ry);
    const sw = Math.sin(t * 0.09) * 2.2; ctx.strokeStyle = '#6fc4f0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-9 - sw, 4, -13 - sw, 15); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-12 - sw, -3, -19 - sw * 1.3, 5); ctx.stroke();
    ell(ctx, -3, -2.5, 3.4, 2.6, '#9adcf8'); ell(ctx, 3, -2.5, 3.4, 2.6, '#9adcf8'); ell(ctx, 0, -1.5, 2, 2, '#6fc4f0');
    ctx.restore(); return;
  }
  if (drawEnemyArt(ctx, kind, t, o)) { ctx.restore(); return; }      // 有美術圖的雜魚用圖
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
    case 'snuffer': case 'sain': {   // 熄燈派（暫代圖）：灰藍斗篷，臉看得一清二楚。腰上掛著一盞蓋著銅蓋、沒有點的燈
      const sn = kind === 'sain', P = o.pose, hit = Math.abs(o.kb || 0) > 2;
      const pose = o.lie === 'down' ? 'down' : P === 'attack' || P === 'attack2' || P === 'dash' ? 'attack' : P === 'windup' || hit ? 'crouch' : Math.abs(o.mv || 0) > 0.1 ? 'walk' : 'stand';
      drawChibi(ctx, 0, 0, sn ? NPC_LOOK.sain : NPC_LOOK.snuffer, { pose, frame: sn ? t * 0.6 : t, weapon: o.lie === 'down' ? null : 'snuff', scale: sn ? 1.16 : 1, dir: 1 });
      if (!o.lie) { const k = sn ? 1.16 : 1; ell(ctx, -7 * k, -11 * k, 3.4, 4.2, 'rgba(44,52,66,0.95)'); ctx.fillStyle = '#b89a4a'; ctx.fillRect(-10.5 * k, -16.5 * k, 7, 2.4); }
      break;
    }
    case 'hunter': case 'gale': {   // 鐵柵鎮的人（暫代圖：直接用小人畫）。lie：被打倒以後躺著（down）或跪著（kneel）
      const gl = kind === 'gale', P = o.pose, hit = Math.abs(o.kb || 0) > 2;
      const pose = o.lie === 'down' ? 'down' : o.lie === 'kneel' ? 'crouch' : P === 'attack' || P === 'attack2' || P === 'dash' || P === 'cast' ? 'attack' : P === 'windup' || hit ? 'crouch' : Math.abs(o.mv || 0) > 0.1 ? 'walk' : 'stand';
      drawChibi(ctx, 0, 0, gl ? NPC_LOOK.gale : NPC_LOOK.hunter, { pose, frame: t, weapon: o.lie === 'down' ? null : gl ? 'spear' : 'xbow', scale: gl ? 1.16 : 1, dir: 1 });
      if (!gl && !o.lie) { ell(ctx, -7, -11, 3.6, 4.2, 'rgba(60,70,80,0.9)'); ell(ctx, -7, -10.5, 2.3, 2.8, 'rgba(159,232,255,0.95)'); }      // 腰上的星屑罐
      break;
    }
    case 'scarecrow': {   // 稻草哨兵：守著麥田的農夫。只有一根木樁當腳
      const sw = Math.sin(t * 0.06) * 0.05;
      ctx.fillStyle = '#6a4e34'; ctx.fillRect(-2, -18, 4, 18);
      ctx.save(); ctx.translate(0, -16); ctx.rotate(sw);
      ctx.strokeStyle = '#6a4e34'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(17, -17); ctx.stroke();
      ctx.strokeStyle = '#d9b85a'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(-23 - i, -13 + i * 2.5); ctx.moveTo(17, -17); ctx.lineTo(21 + i, -12 + i * 2.5); ctx.stroke(); }
      ctx.fillStyle = '#7a5a3c'; ctx.beginPath(); ctx.moveTo(-9, -22); ctx.lineTo(9, -22); ctx.lineTo(12, 2); ctx.lineTo(-12, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c4630'; ctx.fillRect(-4, -9, 6, 6);
      ctx.strokeStyle = '#d9b85a'; ctx.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 3.2, 2); ctx.lineTo(i * 3.7, 8 + (i & 1) * 2); ctx.stroke(); }
      ell(ctx, 1, -30, 8, 8.5, '#c9a878'); ell(ctx, 4, -31, 1.8, 2.2, '#2a1c14'); ell(ctx, -1, -31, 1.6, 2, '#2a1c14'); ell(ctx, 4, -31, 0.8, 1, '#e6a04e');
      ctx.strokeStyle = '#5c4630'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2, -26); ctx.lineTo(6, -26); ctx.stroke();
      ctx.fillStyle = '#b8964a'; ctx.beginPath(); ctx.ellipse(1, -36, 15, 3.5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, -36); ctx.quadraticCurveTo(1, -49, 8, -36); ctx.fill();
      ctx.strokeStyle = '#6a4e34'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(19, 6); ctx.lineTo(21, -38); ctx.stroke();
      ctx.strokeStyle = '#9aa0ac'; ctx.lineWidth = 1.5; ctx.beginPath(); [-4, 0, 4].forEach(k => { ctx.moveTo(21 + k, -38); ctx.lineTo(21 + k, -47); }); ctx.moveTo(17, -38); ctx.lineTo(25, -38); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'ashrat': {      // 灰穗鼠：饑荒時偷糧的人。懷裡抱著一小袋麥子
      const run = Math.sin(t * 0.3) * 1.5, blink = Math.sin(t * 0.07) > 0.93;
      ctx.strokeStyle = '#b8a090'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-13, -6); ctx.quadraticCurveTo(-24, -3 + run, -28, -12); ctx.stroke();
      ctx.fillStyle = '#6e695f'; ctx.fillRect(-9, -4, 3, 4 + run * 0.4); ctx.fillRect(2, -4, 3, 4 - run * 0.4);
      ctx.fillStyle = '#8a8478'; ctx.beginPath(); ctx.ellipse(-2, -9, 13, 8, -0.1, 0, 7); ctx.fill();
      ell(ctx, 11, -12, 7, 6, '#8a8478'); ctx.fillStyle = '#8a8478'; ctx.beginPath(); ctx.moveTo(15, -15); ctx.lineTo(23, -10); ctx.lineTo(15, -7); ctx.fill();
      ell(ctx, 8, -18, 3, 3.5, '#9a9488'); ell(ctx, 8, -18, 1.6, 2, '#c9a0a0'); ell(ctx, 23, -10, 1.3, 1.3, '#3a2a2a');
      ell(ctx, 14, -13, 1.5, blink ? 0.4 : 1.6, '#e6a04e');
      ctx.fillStyle = '#c9a878'; ctx.beginPath(); ctx.ellipse(6, -5, 5.5, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#a8865a'; ctx.fillRect(4.5, -11.5, 3, 2.5);
      ctx.strokeStyle = '#6e695f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(11, -7); ctx.lineTo(4, -3); ctx.stroke();
      break;
    }
    case 'millguard': {   // 風車守：被吊在風車上示眾的人。手腕綁在葉片上，跟著風車轉；出招的時候風車轉得很快
      const P = o.pose, act = P === 'cast' || P === 'attack' || P === 'attack2' || P === 'windup', br = Math.sin(t * 0.05) * 1.5;
      const rot = t * 0.012 + (act ? Math.min(o.pt == null ? 0 : o.pt, 44) * 0.2 : 0);
      ctx.scale(1.3, 1.3);
      ctx.fillStyle = '#6a6058'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-15, -86); ctx.lineTo(15, -86); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a423c'; ctx.lineWidth = 1.5; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 1.8, -i * 17); ctx.lineTo(24 - i * 1.8, -i * 17); ctx.stroke(); }
      ctx.fillStyle = '#2a2420'; rr(ctx, -6, -24, 12, 24, 5); ctx.fill();
      ctx.fillStyle = '#4a423c'; ctx.beginPath(); ctx.moveTo(-19, -86); ctx.quadraticCurveTo(0, -112, 19, -86); ctx.closePath(); ctx.fill();
      // 垂在塔身前面的身體：稻草和黑霧
      ctx.fillStyle = '#3a3038'; ctx.beginPath(); ctx.moveTo(0, -94 + br); ctx.quadraticCurveTo(24, -78, 15, -46 + br); ctx.quadraticCurveTo(9, -30, 17, -16); ctx.quadraticCurveTo(3, -26, 1, -48 + br); ctx.quadraticCurveTo(-7, -70, 0, -94 + br); ctx.fill();
      ctx.strokeStyle = '#d9b85a'; ctx.lineWidth = 1.2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(7 + i * 2, -40 + br); ctx.lineTo(9 + i * 3, -24 + Math.sin(t * 0.1 + i) * 2); ctx.stroke(); }
      // 葉片，還有綁在上面的兩條手臂
      ctx.save(); ctx.translate(6, -92); ctx.rotate(rot);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2); ctx.strokeStyle = '#7a6a58'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -60); ctx.stroke();
        ctx.strokeStyle = '#8a7a66'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 1; k <= 5; k++) { ctx.moveTo(0, -12 - k * 9); ctx.lineTo(13, -12 - k * 9); } ctx.moveTo(13, -20); ctx.lineTo(13, -58); ctx.stroke();
        ctx.fillStyle = 'rgba(150,146,138,0.55)'; ctx.beginPath(); ctx.moveTo(1, -22); ctx.lineTo(12, -22); ctx.lineTo(12, -42 - (i % 2) * 10); ctx.lineTo(1, -52); ctx.fill();
      }
      ctx.strokeStyle = '#3a3038'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.moveTo(0, 0); ctx.lineTo(42, 0); ctx.stroke();
      ctx.strokeStyle = '#c9a878'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -42); ctx.lineTo(4, -42); ctx.moveTo(42, -4); ctx.lineTo(42, 4); ctx.stroke();
      ctx.restore();
      ell(ctx, 8, -98 + br, 10, 11, '#c9a878'); ell(ctx, 13, -100 + br, 2.4, 3, '#2a1c14'); ell(ctx, 6, -100 + br, 2, 2.6, '#2a1c14'); ell(ctx, 13, -100 + br, 1.1, 1.4, '#e6a04e');
      ctx.strokeStyle = '#5c4630'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(5, -93 + br); ctx.lineTo(15, -93 + br); ctx.stroke();
      break;
    }
    case 'cough': {       // 咳影：外環的工人。駝著背，摀著嘴，咳出來的是煤灰
      const sw = Math.sin(t * 0.08) * 1.5, c = Math.sin(t * 0.21) > 0.55 ? 2 : 0;
      ctx.translate(c, 0);
      ctx.fillStyle = '#4a4640'; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-18, -22, -8, -36 + sw); ctx.quadraticCurveTo(4, -44 + sw, 13, -34 + sw); ctx.quadraticCurveTo(14, -16, 10, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b6258'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -32 + sw); ctx.lineTo(-3, -6); ctx.moveTo(6, -34 + sw); ctx.lineTo(7, -6); ctx.stroke();
      ell(ctx, 10, -40 + sw, 8, 8, '#3a3632'); ctx.fillStyle = '#5c5248'; ctx.beginPath(); ctx.ellipse(11, -46 + sw, 9, 3.5, 0.1, 0, 7); ctx.fill(); ctx.fillRect(12, -47 + sw, 10, 2.5);
      ell(ctx, 14, -40 + sw, 2.2, 2.6, '#ffd9a0');
      ctx.strokeStyle = '#3a3632'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -27 + sw); ctx.lineTo(16, -34 + sw); ctx.stroke();
      for (let i = 0; i < 4; i++) { const u = (t * 0.02 + i * 0.25) % 1; ell(ctx, 20 + u * 18, -36 + sw - u * 10 + Math.sin(i * 2 + t * 0.05) * 2, 2 + u * 4, 2 + u * 3, `rgba(40,36,34,${0.5 * (1 - u)})`); }
      break;
    }
    case 'geardog': {     // 齒輪犬：工廠的看門人。肩上的齒輪一直在轉
      const run = Math.sin(t * 0.3) * 3;
      [[-15, run], [-7, -run], [8, -run], [15, run]].forEach(([lx, o]) => { ctx.fillStyle = '#474b58'; ctx.fillRect(lx - 2, -12, 4, 12 - Math.max(0, o)); });
      ctx.strokeStyle = '#8a8f9c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -22); for (let i = 1; i <= 5; i++) ctx.lineTo(-20 - i * 3, -22 - i * 2 + (i % 2 ? 3 : -3)); ctx.stroke();
      ctx.fillStyle = '#7a8090'; rr(ctx, -20, -26, 38, 16, 7); ctx.fill();
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-14, -26, 4, 16); ctx.fillRect(5, -26, 4, 16);
      ctx.save(); ctx.translate(-4, -23); ctx.rotate(t * 0.1); ctx.fillStyle = '#c9a35a'; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-2, -10, 4, 5); } ell(ctx, 0, 0, 7, 7, '#c9a35a'); ell(ctx, 0, 0, 3, 3, '#3a3530'); ctx.restore();
      ctx.fillStyle = '#565b68'; ctx.beginPath(); ctx.moveTo(15, -33); ctx.lineTo(18, -43); ctx.lineTo(23, -33); ctx.fill();
      ctx.fillStyle = '#6a7080'; rr(ctx, 13, -35, 18, 15, 5); ctx.fill(); ctx.fillStyle = '#565b68'; rr(ctx, 26, -29, 12, 8, 3); ctx.fill();
      { const jaw = 1.5 + Math.sin(t * 0.15) * 1.5; ctx.fillStyle = '#474b58'; rr(ctx, 24, -20 + jaw, 13, 4, 2); ctx.fill(); ctx.fillStyle = '#e8e2d0'; for (let i = 0; i < 3; i++) ctx.fillRect(27 + i * 3.5, -21 + jaw, 2, 2); }
      ell(ctx, 24, -29, 5, 5, 'rgba(255,138,90,0.25)'); ell(ctx, 24, -29, 2.6, 2.6, '#ff8a5a');
      break;
    }
    case 'fluecrow': {    // 煙囪鴉：掃煙囪的工人。腳上還綁著一段繩子
      ctx.translate(0, -14 + bob); const fl = Math.sin(t * 0.28);
      for (let i = 0; i < 3; i++) { const u = (t * 0.03 + i / 3) % 1; ell(ctx, -14 - u * 16, 4 + u * 8, 1.5 + u * 2.5, 1.5 + u * 2.5, `rgba(30,28,30,${0.45 * (1 - u)})`); }
      ctx.strokeStyle = '#b8a27a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-3, 12, 2 + Math.sin(t * 0.1) * 2, 18); ctx.stroke();
      ctx.fillStyle = '#26232e'; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.quadraticCurveTo(-22, -16 - fl * 14, -30, -2 - fl * 10); ctx.quadraticCurveTo(-16, -2, -4, 4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-23, 5); ctx.lineTo(-21, -2); ctx.fill();
      ctx.fillStyle = '#34303e'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, -0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#26232e'; ctx.beginPath(); ctx.moveTo(2, -4); ctx.quadraticCurveTo(10, -22 - fl * 12, 22, -14 - fl * 12); ctx.quadraticCurveTo(12, -4, 4, 4); ctx.fill();
      ell(ctx, 11, -6, 6.5, 6, '#34303e'); ctx.fillStyle = '#c9a35a'; ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(25, -5); ctx.lineTo(16, -3); ctx.fill();
      ell(ctx, 13, -7, 1.8, 1.8, '#ffd678');
      break;
    }
    case 'boiler': {      // 鍋爐守：全身是鍋爐的巨漢，到死都在添煤
      const br = Math.sin(t * 0.06) * 1.5, glow = 0.55 + 0.25 * Math.sin(t * 0.13), arm = Math.sin(t * 0.07) * 4;
      ctx.fillStyle = '#3a3440'; rr(ctx, -30, -22, 20, 22, 5); ctx.fill(); rr(ctx, 10, -22, 20, 22, 5); ctx.fill();
      ctx.fillStyle = '#4a4450'; ctx.fillRect(-38, -128 + br, 12, 60); ctx.fillStyle = '#2e2a34'; ctx.fillRect(-41, -132 + br, 18, 6);
      for (let i = 0; i < 4; i++) { const u = (t * 0.012 + i / 4) % 1; ell(ctx, -32 - u * 14, -136 + br - u * 40, 6 + u * 10, 5 + u * 8, `rgba(60,56,60,${0.5 * (1 - u)})`); }
      ctx.strokeStyle = '#4a3c38'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-40, -92 + br); ctx.lineTo(-48, -60 + br); ctx.stroke();
      { const g = ctx.createLinearGradient(-44, 0, 44, 0); g.addColorStop(0, '#5a4a44'); g.addColorStop(0.5, '#8a6e5a'); g.addColorStop(1, '#4a3c38'); ctx.fillStyle = g; rr(ctx, -44, -104 + br, 88, 86, 26); ctx.fill(); }
      ctx.strokeStyle = '#3a2e2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-42, -80 + br); ctx.lineTo(42, -80 + br); ctx.moveTo(-42, -36 + br); ctx.lineTo(42, -36 + br); ctx.stroke();
      for (let i = 0; i < 7; i++) { ell(ctx, -36 + i * 12, -80 + br, 1.8, 1.8, '#c9a35a'); ell(ctx, -36 + i * 12, -36 + br, 1.8, 1.8, '#c9a35a'); }
      ell(ctx, 9, -57 + br, 32, 26, `rgba(255,150,70,${0.18 * glow})`); ctx.fillStyle = '#2a2024'; rr(ctx, -8, -71 + br, 34, 27, 6); ctx.fill();
      ctx.fillStyle = `rgba(255,${Math.round(130 + 60 * glow)},60,${0.75 + 0.25 * glow})`; rr(ctx, -4, -67 + br, 26, 19, 4); ctx.fill();
      ctx.strokeStyle = '#2a2024'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-4 + i * 6.5, -67 + br); ctx.lineTo(-4 + i * 6.5, -48 + br); ctx.stroke(); }
      ell(ctx, -26, -58 + br, 8, 8, '#e8e2d0'); ctx.strokeStyle = '#3a2e2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-26, -58 + br, 8, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(-26, -58 + br); ctx.lineTo(-26 + Math.cos(-2.4 + glow * 1.6) * 6, -58 + br + Math.sin(-2.4 + glow * 1.6) * 6); ctx.stroke();
      ell(ctx, 6, -114 + br, 13, 12, '#3a3440'); ctx.fillStyle = '#5c5248'; ctx.beginPath(); ctx.ellipse(8, -123 + br, 14, 5, 0.05, 0, 7); ctx.fill(); ctx.fillRect(10, -125 + br, 16, 3);
      ell(ctx, 10, -114 + br, 3, 3.4, '#ffb070'); ell(ctx, 17, -114 + br, 2.4, 3, '#ffb070');
      ctx.strokeStyle = '#4a3c38'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(38, -92 + br); ctx.lineTo(54, -62 + br + arm); ctx.stroke();
      ctx.save(); ctx.translate(54, -60 + br + arm); ctx.rotate(-0.5 + Math.sin(t * 0.07) * 0.12);
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(8, 36); ctx.stroke();
      ctx.fillStyle = '#9aa0ac'; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(20, 36); ctx.lineTo(22, 56); ctx.quadraticCurveTo(10, 64, -2, 54); ctx.closePath(); ctx.fill(); ell(ctx, 10, 46, 6, 4, '#2a2428');
      ctx.restore();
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
      if (Art.enemyFrame('bell')) { drawBellArt(ctx, o, t); break; }      // 有美術圖就用圖，動作套在圖上；下面是圖還沒載好時的程式畫版本
      // 潮鐘守衛：一座長了腳的鐘。o.pose 是戰鬥中的動作，o.kb 被打退的量，o.z 離地高度，o.hpk 剩下的生命比例，o.fall 倒下的進度
      const P = o.pose, kb = o.kb || 0, hurt = Math.min(1, Math.abs(kb) / 9), hpk = o.hpk == null ? 1 : o.hpk, fall = o.fall || 0, air = (o.z || 0) > 2;
      let rot = Math.sin(t * 0.06) * 0.07, sx = 1, sy = 1, legs = 0, ring = false, mouth = 0;
      if (P === 'toll1' || P === 'windup') { rot = -0.24; mouth = 1; }                                    // 往後仰，蓄力
      else if (P === 'toll2') { ring = true; rot = Math.sin(t * 1.15) * 0.14; mouth = 2; }               // 鐘鳴：整座鐘猛力擺動
      else if (P === 'dash') { rot = 0.15; legs = 1; }
      else if (P === 'attack' || P === 'attack2') { rot = 0.27; legs = 1; mouth = 2; }                   // 側身用鐘緣撞過去／砸落著地
      else if (P === 'jump' && air) { rot = 0.07; sx = 0.92; sy = 1.1; legs = -1; }                      // 跳起來：鐘身拉長、腳縮起來
      if (fall > 0) {
        // 倒下：以後腳為軸慢慢往後傾，倒地時輕輕彈一下；之後沉下去
        const k = Math.min(1, fall), ang = (Math.PI / 2 - 0.1) * k * k * k - (fall > 1 && fall < 1.25 ? Math.sin((fall - 1) / 0.25 * Math.PI) * 0.05 : 0);
        if (fall > 1.4) ctx.translate(0, (fall - 1.4) / 0.6 * 18);
        ctx.translate(-44, 0); ctx.rotate(-ang); ctx.translate(44, 0); rot = 0; legs = 0; mouth = 0;
      } else if (hurt > 0.15) { rot += kb * 0.013; ctx.translate(Math.sin(t * 2.6) * hurt * 1.6, 0); }   // 被打：歪一下、抖幾下，像被敲響
      ctx.rotate(rot); ctx.scale(sx, sy);
      const body = () => { ctx.beginPath(); ctx.moveTo(-44, -12); ctx.quadraticCurveTo(-36, -30, -30, -70); ctx.quadraticCurveTo(-26, -104, 0, -106); ctx.quadraticCurveTo(26, -104, 30, -70); ctx.quadraticCurveTo(36, -30, 44, -12); ctx.closePath(); };
      if (ring) { ctx.save(); ctx.strokeStyle = 'rgba(255,224,150,0.35)'; ctx.lineWidth = 2; for (const dx of [-5, 5]) { ctx.save(); ctx.translate(dx * Math.sin(t * 1.15 + 1), 0); ctx.scale(1.05, 1.02); body(); ctx.stroke(); ctx.restore(); } ctx.restore(); }
      // 腳：平常站著，衝撞和著地時張開撐地，跳起來時縮短
      ctx.fillStyle = '#5b6f8f';
      if (legs > 0) { ctx.fillRect(-40, -14, 10, 14); ctx.fillRect(30, -14, 10, 14); ctx.fillRect(-44, -3, 14, 3); ctx.fillRect(30, -3, 14, 3); }
      else if (legs < 0) { ctx.fillRect(-32, -14, 10, 8); ctx.fillRect(22, -14, 10, 8); }
      else { ctx.fillRect(-34, -14, 10, 14); ctx.fillRect(24, -14, 10, 14); }
      const g = ctx.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, '#9a7440'); g.addColorStop(0.5, '#e2bd6c'); g.addColorStop(1, '#8a6436');
      ctx.fillStyle = g; body(); ctx.fill();
      // 鐘舌：跟著鐘身的擺動慢半拍
      { const cx = fall ? -4 : ring ? Math.sin(t * 1.15 - 1.2) * 15 : (P === 'toll1' || P === 'windup') ? -10 : Math.sin(t * 0.06 - 1.1) * 7 + kb * 0.5; ell(ctx, cx, -5, 7, 7, '#5b4a2a'); ell(ctx, cx - 2, -7, 2.2, 2.2, 'rgba(255,230,170,0.35)'); }
      ctx.fillStyle = '#7a5a30'; rr(ctx, -46, -16, 92, 8, 4); ctx.fill(); ctx.fillRect(-30, -74, 60, 4);
      ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -110, 8, 0, 7); ctx.stroke();
      // 裂縫：生命剩一半時出現在鐘的背面，剩四分之一時再裂開一道。縫裡透出來的光忽明忽暗
      if (hpk <= 0.5) {
        const gl = fall ? Math.max(0, 1 - fall * 1.5) : 0.45 + 0.35 * Math.sin(t * 0.83) * Math.sin(t * 0.31), path = () => { ctx.beginPath(); ctx.moveTo(-17, -98); ctx.lineTo(-10, -85); ctx.lineTo(-18, -73); ctx.lineTo(-8, -60); ctx.lineTo(-14, -47); if (hpk <= 0.25) { ctx.lineTo(-5, -36); ctx.lineTo(-11, -24); ctx.moveTo(-18, -73); ctx.lineTo(-27, -64); ctx.lineTo(-24, -54); } };
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#3a2812'; ctx.lineWidth = 3.2; path(); ctx.stroke();
        ctx.strokeStyle = `rgba(255,214,120,${Math.max(0, gl).toFixed(2)})`; ctx.lineWidth = 1.2; path(); ctx.stroke();
      }
      // 眼睛：裡面的光就是他的燈火。偶爾眨眼、往隊伍那邊看；被打時瞇起來；裂開之後忽明忽暗；倒下時慢慢熄掉
      {
        const blink = !fall && (t % 230) < 6, squint = !fall && hurt > 0.25, look = 1 + Math.sin(t * 0.013) * 1.3;
        let lit = hpk <= 0.5 ? 0.62 + 0.38 * Math.sin(t * 0.83) * Math.sin(t * 0.31) : 1; if (fall) lit = Math.max(0, 1 - fall * 1.5);
        if (squint) { ctx.strokeStyle = '#1c2242'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, -56); ctx.lineTo(13, -50); ctx.lineTo(2, -44); ctx.moveTo(31, -56); ctx.lineTo(22, -50); ctx.lineTo(31, -44); ctx.stroke(); }
        else if (blink || (fall >= 0.7)) { ctx.fillStyle = '#1c2242'; ctx.fillRect(0, -51, 17, 3); ctx.fillRect(21, -51, 11, 3); }
        else {
          ell(ctx, 8, -50, 9, 11, '#1c2242'); ell(ctx, 26, -50, 6, 10, '#1c2242');
          if (lit > 0.02) { ctx.save(); ctx.globalAlpha *= Math.min(1, lit + 0.1); ell(ctx, 8 + look, -50, 4 * (0.6 + 0.4 * lit), 5 * (0.6 + 0.4 * lit), '#ffd678'); ell(ctx, 25 + look, -50, 3 * (0.6 + 0.4 * lit), 4.5 * (0.6 + 0.4 * lit), '#ffd678'); ctx.restore(); }
        }
      }
      if (mouth === 2) ell(ctx, 18, -30, 11, 6, '#1c2242'); else if (mouth === 1) { ctx.fillStyle = '#1c2242'; ctx.fillRect(10, -32, 16, 3); } else { ctx.fillStyle = '#1c2242'; ctx.fillRect(4, -32, 28, 3); }
      break;
    }
    case 'minebug': {     // 礦燈蟲：頭上還戴著礦燈的礦工。燈一直亮著
      const wk = Math.sin(t * 0.25) * 2, lg = 0.6 + 0.4 * Math.sin(t * 0.09);
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      [-11, -1, 9].forEach((lx, i) => { const o2 = i % 2 ? wk : -wk; ctx.beginPath(); ctx.moveTo(lx, -8); ctx.lineTo(lx + o2 - 3, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lx + 4, -8); ctx.lineTo(lx + 7 - o2, 0); ctx.stroke(); });
      ctx.fillStyle = '#4a3a2e'; ctx.beginPath(); ctx.ellipse(-2, -9, 19, 20, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2e241c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-2, -29); ctx.lineTo(-2, -9); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-21, -9); ctx.lineTo(17, -9); ctx.stroke();
      ell(ctx, -10, -21, 5, 3, 'rgba(255,255,255,0.12)');
      ell(ctx, 18, -13, 7.5, 7, '#2e2a28');
      ctx.fillStyle = '#c9a35a'; ctx.beginPath(); ctx.ellipse(18, -16, 8.5, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillRect(9, -17, 19, 2.5);
      ell(ctx, 25, -22, 17, 17, `rgba(255,224,140,${0.16 * lg})`); ell(ctx, 25, -22, 4.2, 4.2, '#fff3c4'); ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(25, -22, 4.2, 0, 7); ctx.stroke();
      ell(ctx, 21, -11.5, 1.7, 1.9, '#ffd678'); ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(23, -8); ctx.lineTo(28, -6); ctx.stroke();
      break;
    }
    case 'cultist': case 'deacon': {      // 歸暗派：黑袍、蓋起來的燈。越虔誠，臉越模糊（信徒 1 級、執事 2 級）
      const dc = kind === 'deacon', k = dc ? 1.5 : 1, sw = Math.sin(t * 0.07) * 1.2, c1 = dc ? '#1e1a26' : '#2a2630', c2 = dc ? '#2c2636' : '#38323e';
      ctx.scale(k, k);
      ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-12, -24, -7, -36 + sw); ctx.lineTo(8, -36 + sw); ctx.quadraticCurveTo(13, -20, 14, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(2, -34 + sw); ctx.lineTo(6, 0); ctx.lineTo(14, 0); ctx.quadraticCurveTo(13, -20, 8, -36 + sw); ctx.fill();
      if (dc) { ctx.fillStyle = '#6a5a7a'; ctx.fillRect(-3, -34 + sw, 3, 32); }
      ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(1, -42 + sw, 10, 11, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -46 + sw); ctx.quadraticCurveTo(-15, -34 + sw, -8, -29 + sw); ctx.lineTo(1, -33 + sw); ctx.fill();
      ell(ctx, 4, -41 + sw, 6.5, 7.5, '#14121a');
      drawBlurFace(ctx, 4.5, -41 + sw, 4.6, dc ? 2 : 1, t);
      ctx.strokeStyle = c2; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -28 + sw); ctx.lineTo(15, -21 + sw); ctx.stroke();
      if (dc) { ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(17, -46 + sw); ctx.lineTo(17, 0); ctx.stroke(); ctx.strokeStyle = '#8a8296'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(17, -51 + sw, 5, 0, 7); ctx.stroke(); }      // 杖頭是一個空的燈圈
      else { ctx.strokeStyle = '#6a6470'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(16, -18 + sw, 3.5, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#4a4650'; rr(ctx, 12, -18 + sw, 8, 10, 2); ctx.fill(); ctx.fillStyle = '#16141a'; ctx.fillRect(13, -16 + sw, 6, 6); }      // 蓋著黑布的礦燈
      break;
    }
    case 'priest': {      // 歸暗派司祭：黑袍上披著一條灰白的長帶，手上的長杖頂端是一盆燒得很旺的火。臉只剩輪廓（3 級）
      const k = 1.62, sw = Math.sin(t * 0.06) * 1.2, fl = 0.75 + 0.25 * Math.sin(t * 0.31), c1 = '#17141e', c2 = '#262130';
      ctx.scale(k, k);
      ell(ctx, 19, -56 + sw, 22, 22, `rgba(255,190,90,${0.14 * fl})`);
      ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-13, -26, -8, -38 + sw); ctx.lineTo(9, -38 + sw); ctx.quadraticCurveTo(15, -20, 16, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(3, -36 + sw); ctx.lineTo(7, 0); ctx.lineTo(16, 0); ctx.quadraticCurveTo(15, -20, 9, -38 + sw); ctx.fill();
      ctx.fillStyle = '#b8b0a4'; ctx.fillRect(-6, -36 + sw, 3.5, 34); ctx.fillRect(4, -36 + sw, 3.5, 30); ctx.fillStyle = '#8a8278'; ctx.fillRect(-6, -8, 3.5, 2); ctx.fillRect(4, -12, 3.5, 2);      // 長帶
      ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(1, -45 + sw, 10.5, 12, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -52 + sw); ctx.lineTo(1, -62 + sw); ctx.lineTo(9, -52 + sw); ctx.fill();      // 尖頂的兜帽
      ctx.beginPath(); ctx.moveTo(-8, -49 + sw); ctx.quadraticCurveTo(-16, -36 + sw, -8, -31 + sw); ctx.lineTo(1, -35 + sw); ctx.fill();
      ell(ctx, 4, -44 + sw, 6.5, 7.5, '#0e0c14'); drawBlurFace(ctx, 4.5, -44 + sw, 4.8, 3, t);
      ctx.strokeStyle = c2; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(7, -30 + sw); ctx.lineTo(17, -24 + sw); ctx.stroke();
      ctx.strokeStyle = '#4a3c30'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(19, -50 + sw); ctx.lineTo(19, 0); ctx.stroke();
      ctx.fillStyle = '#6a5a4a'; ctx.beginPath(); ctx.moveTo(13, -55 + sw); ctx.lineTo(25, -55 + sw); ctx.lineTo(22, -49 + sw); ctx.lineTo(16, -49 + sw); ctx.closePath(); ctx.fill();      // 火盆
      { const fh = 11 * fl, fx2 = 19 + Math.sin(t * 0.23) * 1.2; ctx.fillStyle = '#ff9d3c'; ctx.beginPath(); ctx.moveTo(14, -55 + sw); ctx.quadraticCurveTo(13, -60 + sw, fx2, -56 - fh + sw); ctx.quadraticCurveTo(25, -60 + sw, 24, -55 + sw); ctx.fill();
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(16.5, -55 + sw); ctx.quadraticCurveTo(16, -58 + sw, fx2, -56 - fh * 0.55 + sw); ctx.quadraticCurveTo(22, -58 + sw, 21.5, -55 + sw); ctx.fill(); }
      break;
    }
    case 'vela': {
      ctx.restore(); ctx.save();
      { const art = Art.hasPose('vela', 'stand'), still = !VELA_POSE[o.pose];      // 燈的光暈：美術圖的站姿把燈提在身後的手上，位置和程式畫的不一樣；揮燈、舉燈時圖上自己有光
        if (!art) ell(ctx, x + dir * 22 * s, y - 20 * s, 26 * s, 26 * s, 'rgba(120,220,210,0.12)');
        else if (still) ell(ctx, x - dir * 15 * s, y - 16 * s, 22 * s, 22 * s, 'rgba(255,214,120,0.14)'); }
      ctx.restore();
      // 有美術圖就用圖（站、揮燈、舉燈、受傷四個姿勢）；圖還沒載好才退回程式畫的
      if (Art.sprite(ctx, 'vela', x, y, { pose: VELA_POSE[o.pose] || 'stand', scale: ENEMY_H.vela / SPRITE_H * s, dir, frame: t, flash: o.flash, alpha: o.alpha })) return;
      drawChibi(ctx, x, y, VELA_LOOK, { scale: 1.55 * s, dir, frame: t, weapon: 'lamp', flash: o.flash, alpha: o.alpha, pose: o.pose }); return;
    }
  }
  ctx.restore();
}
// 模糊的臉：1 輕微（五官還在，但對不準）、2 看不清五官、3 只剩輪廓
function drawBlurFace(ctx, x, y, r, lv, t) {
  if (lv >= 3) { ell(ctx, x, y, r, r * 1.1, 'rgba(200,190,180,0.10)'); return; }
  for (let i = 0; i < 4; i++) ell(ctx, x + Math.cos(i * 1.7 + t * 0.05) * lv * 1.3, y + Math.sin(i * 2.3 + t * 0.04) * lv, r, r * 1.1, `rgba(226,204,184,${lv === 1 ? 0.34 : 0.2})`);
  if (lv === 1) { const j = Math.sin(t * 0.11) * 0.9; ell(ctx, x - r * 0.1 + j, y - 1, 1.6, 1.1, 'rgba(60,50,60,0.3)'); ell(ctx, x + r * 0.5 - j, y - 0.6, 1.5, 1.1, 'rgba(60,50,60,0.3)'); }
}
// 地上的一頁經文
function drawPage(ctx, x, y, t) {
  ell(ctx, x, y - 10, 22, 13, `rgba(230,230,255,${0.10 + Math.sin(t * 0.1) * 0.04})`);
  ctx.save(); ctx.translate(x, y - 8 + Math.sin(t * 0.08)); ctx.rotate(-0.18); ctx.fillStyle = '#e8e4d8'; ctx.fillRect(-9, -6, 18, 12);
  ctx.strokeStyle = '#8a8478'; ctx.lineWidth = 0.8; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-6, -3 + i * 3); ctx.lineTo(i === 2 ? 0 : 6, -3 + i * 3); ctx.stroke(); } ctx.restore();
}
const ENEMY_H = { snuffer: 52, sain: 60, ribbonmoth: 40, hunter: 52, gale: 60, scarecrow: 62, ashrat: 24, millguard: 196, minebug: 34, cultist: 54, deacon: 82, priest: 100, blob: 30, crane: 34, moth: 36, anchor: 40, mist: 38, crab: 26, lucky: 30, netman: 48, cough: 48, geardog: 44, fluecrow: 40, bell: 116, lampgran: 104, boiler: 134, vela: 84 };
// 區域燈（街燈）。lit = 已經點亮
// 鐵柵獵場的藤蔓後面：燒完的火堆，和倒在旁邊的歸暗派傳教者。背上是鐵柵鎮的弩箭，胸口是灰穗原的草叉
function drawPreacher(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ell(ctx, -70, -2, 26, 6, '#4a4642'); ell(ctx, -70, -4, 16, 4, '#6a6660'); ctx.strokeStyle = '#2a2624'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-86, -3); ctx.lineTo(-58, -9); ctx.moveTo(-82, -9); ctx.lineTo(-56, -3); ctx.stroke();
  shadow(ctx, 0, 2, 34, 0.22);
  ctx.fillStyle = '#221e2a'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-26, -15, -4, -15); ctx.quadraticCurveTo(22, -14, 34, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2838'; ctx.beginPath(); ctx.moveTo(4, -14); ctx.quadraticCurveTo(22, -12, 34, 0); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
  ell(ctx, -30, -7, 9, 8, '#221e2a'); ell(ctx, -33, -6, 5, 5, '#14121a');
  ctx.strokeStyle = '#7a6a52'; ctx.lineWidth = 1.6; for (const ax of [6, 16]) { ctx.beginPath(); ctx.moveTo(ax, -13); ctx.lineTo(ax + 5, -31); ctx.stroke(); ctx.fillStyle = '#a8442e'; ctx.beginPath(); ctx.moveTo(ax + 5, -31); ctx.lineTo(ax + 1, -26); ctx.lineTo(ax + 8, -27); ctx.fill(); }
  ctx.strokeStyle = '#6a5236'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(-24, -44); ctx.stroke();
  ell(ctx, -16, -3, 4, 3, '#cdb89c'); ctx.fillStyle = '#f0ead8'; ctx.fillRect(-21, -5, 7, 5);
  ctx.restore();
}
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
// 煤鐘城的燈油街：湯攤、燈油攤、雜貨攤排成一排，上面掛滿油燈（x = 燈油攤的位置）
function drawStreet(ctx, x, y, t) {
  for (let i = -3; i <= 3; i++) { const lx = x + i * 74 + 37, ly = y - 168 + Math.abs(i) * 3; ell(ctx, lx, ly, 20, 20, `rgba(255,214,120,${0.13 + Math.sin(t * 0.06 + i) * 0.03})`); ctx.fillStyle = ['#f4c542', '#f0a060', '#fbf3dc'][(i + 6) % 3]; rr(ctx, lx - 5, ly - 7, 10, 14, 4); ctx.fill(); ctx.fillStyle = '#3a2a36'; ctx.fillRect(lx - 3, ly - 10, 6, 3); }
  ctx.strokeStyle = '#2a2030'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 190, y - 176); ctx.quadraticCurveTo(x + 37, y - 150, x + 264, y - 176); ctx.stroke();
  // 湯攤
  { const sx = x - 150; ctx.fillStyle = '#5a4034'; ctx.fillRect(sx - 44, y - 32, 88, 32); ctx.fillStyle = '#7a5a3e'; ctx.fillRect(sx - 48, y - 38, 96, 8);
    ctx.fillStyle = '#3a2a36'; ctx.fillRect(sx - 46, y - 104, 4, 68); ctx.fillRect(sx + 42, y - 104, 4, 68);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#f4efe2' : '#c0503e'; ctx.beginPath(); ctx.moveTo(sx - 50 + i * 20, y - 108); ctx.lineTo(sx - 30 + i * 20, y - 108); ctx.lineTo(sx - 32 + i * 20, y - 92); ctx.lineTo(sx - 48 + i * 20, y - 92); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#2e2a34'; rr(ctx, sx - 20, y - 58, 40, 22, 8); ctx.fill(); ctx.fillStyle = '#e8c88a'; ctx.beginPath(); ctx.ellipse(sx, y - 57, 17, 4, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 3; i++) { const u = (t * 0.015 + i / 3) % 1; ell(ctx, sx - 8 + i * 8 + Math.sin(t * 0.05 + i) * 3, y - 62 - u * 30, 4 + u * 5, 3 + u * 4, `rgba(255,250,235,${0.32 * (1 - u)})`); }
    panel(ctx, sx - 22, y - 88, 44, 20, { r: 5 }); text(ctx, '熱湯', sx, y - 78, { size: 12, align: 'center', bold: true, color: COL.gold }); }
  // 雜貨攤（裝飾）
  { const sx = x + 190; ctx.fillStyle = '#463a4e'; ctx.fillRect(sx - 40, y - 30, 80, 30); ctx.fillStyle = '#6e5a70'; ctx.fillRect(sx - 44, y - 36, 88, 8);
    ctx.fillStyle = '#3a2a36'; ctx.fillRect(sx - 42, y - 100, 4, 66); ctx.fillRect(sx + 38, y - 100, 4, 66);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#f4efe2' : '#5fa8a0'; ctx.beginPath(); ctx.moveTo(sx - 44 + i * 22, y - 104); ctx.lineTo(sx - 22 + i * 22, y - 104); ctx.lineTo(sx - 24 + i * 22, y - 88); ctx.lineTo(sx - 42 + i * 22, y - 88); ctx.closePath(); ctx.fill(); }
    ['#9aa6b8', '#c9a35a', '#d98a6a', '#8fb8a0'].forEach((c, i) => { ctx.fillStyle = c; rr(ctx, sx - 34 + i * 18, y - 50 - (i % 2) * 4, 12, 14 + (i % 2) * 4, 3); ctx.fill(); }); }
  drawOilStall(ctx, x, y, t);
}
// 煙霧房間：整個畫面是濃煙，只在主角身邊留一小圈看得見的地方。a = 濃度 0–1
function drawSmoke(ctx, cx, cy, t, a) {
  const g = ctx.createRadialGradient(cx, cy, 58, cx, cy, 170); g.addColorStop(0, 'rgba(72,66,56,0)'); g.addColorStop(0.55, `rgba(72,66,56,${0.78 * a})`); g.addColorStop(1, `rgba(66,60,52,${0.95 * a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const R = srand(53);
  for (let i = 0; i < 16; i++) { const bx = R() * (W + 240), by = 60 + R() * 300, sp = 0.12 + R() * 0.25, r = 46 + R() * 50, x = ((bx + t * sp) % (W + 240)) - 120, d = Math.hypot(x - cx, by - cy); if (d < 110) continue; ell(ctx, x, by + Math.sin(t * 0.01 + i) * 8, r, r * 0.5, `rgba(150,140,118,${0.10 * a})`); }
}
// 黑霧藤蔓：從地面一路長到天花板，把路堵死。burn 0–1 是被分火燒掉的進度
function drawVine(ctx, x, y, t, burn) {
  const R = srand(77), a = 1 - burn; ctx.save(); ctx.lineCap = 'round';
  ell(ctx, x, y - 4, 40, 10, `rgba(10,8,20,${0.5 * a})`);
  for (let i = 0; i < 9; i++) {
    const ox = (R() - 0.5) * 44, ph = R() * 6, w = 3 + R() * 5, top = -20 - burn * (y + 40) * (0.5 + R() * 0.5);
    ctx.strokeStyle = `rgba(${18 + i * 2},${14 + i},${30 + i * 3},${a})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + ox, y + 4);
    for (let yy = y - 24; yy > top; yy -= 24) ctx.lineTo(x + ox + Math.sin(yy * 0.045 + ph + t * 0.03) * (10 + i), yy);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) { const yy = y - 20 - R() * (y - 30), xx = x + (R() - 0.5) * 50 + Math.sin(t * 0.04 + i) * 3; ell(ctx, xx, yy, 5 + R() * 4, 3 + R() * 3, `rgba(26,20,44,${0.9 * a})`); if (i % 4 === 0) ell(ctx, xx, yy, 1.6, 1.6, `rgba(170,150,255,${(0.35 + 0.3 * Math.sin(t * 0.09 + i)) * a})`); }
  if (burn > 0) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const u = (burn * 1.6 + R()) % 1, yy = y - R() * (y - 20) - u * 40, xx = x + (R() - 0.5) * 56; ell(ctx, xx, yy, 5 * (1 - u) + 1, 7 * (1 - u) + 1, `rgba(255,${150 + R() * 80 | 0},70,${0.8 * (1 - burn) * (1 - u)})`); } ell(ctx, x, y - 90, 70, 150, `rgba(255,170,80,${0.22 * Math.sin(burn * Math.PI)})`); }
  ctx.restore();
}
// 全黑頁面上的插圖（MessageScene 的 pic）
const PICS = {
  // 超載：副燈先爆出一陣強光
  flare(ctx, a) {
    const f = Game.frame, cx = W / 2, cy = 168, k = 0.85 + 0.15 * Math.sin(f * 0.5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 300); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.25, `rgba(255,244,200,${0.85 * a * k})`); g.addColorStop(0.6, `rgba(255,200,110,${0.35 * a})`); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 320);
    ctx.strokeStyle = `rgba(255,250,230,${0.5 * a})`; for (let i = 0; i < 14; i++) { const an = i * Math.PI / 7 + f * 0.01, r1 = 50, r2 = 170 + (i % 3) * 50; ctx.lineWidth = 2 + (i % 2) * 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2); ctx.stroke(); }
    ctx.restore(); ctx.fillStyle = '#0a0818'; ctx.fillRect(0, 306, W, H - 306);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#1a1420'; rr(ctx, cx - 16, cy - 26, 32, 52, 10); ctx.fill(); ctx.restore();      // 光裡面，燈罩的影子
  },
  // 超載：強光之後是一大股黃灰色的濃煙，燈燒毀了。半個街區的窗戶暗掉
  plume(ctx, a) {
    const f = Game.frame, R = srand(23); ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#221e1a'); g.addColorStop(1, '#5a4a34'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 300);
    ctx.fillStyle = '#17130f'; for (let i = 0; i < 16; i++) { const bx = i * 42 - 10, bh = 26 + R() * 46; ctx.fillRect(bx, 300 - bh, 38, bh); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { if (R() < 0.35) continue; ctx.fillStyle = i < 8 ? '#231d18' : '#ffd98a'; ctx.fillRect(bx + 5 + c * 11, 300 - bh + 6 + r * 12, 5, 6); } ctx.fillStyle = '#17130f'; }
    ctx.fillStyle = '#120f0c'; ctx.beginPath(); ctx.moveTo(296, 300); ctx.lineTo(306, 60); ctx.lineTo(334, 60); ctx.lineTo(344, 300); ctx.fill(); ctx.fillRect(300, 48, 40, 14);
    ell(ctx, 320, 38, 26, 26, 'rgba(255,220,150,0.35)'); ell(ctx, 320, 38, 11, 13, '#ffe9b0');      // 塔頂的熔爐之燈還亮著
    for (let i = 0; i < 26; i++) { const u = (f * 0.0035 + i / 26) % 1, x = 300 - u * 210 + Math.sin(i * 2.1 + f * 0.01) * 16, y = 190 - u * 190 + Math.cos(i * 1.3) * 14, r = 16 + u * 62; ell(ctx, x, y, r, r * 0.7, `rgba(${150 - u * 30 | 0},${138 - u * 30 | 0},${92 - u * 20 | 0},${0.5 * (1 - u * 0.75)})`); }
    ell(ctx, 300, 192, 7, 9, '#2a2018');      // 燒毀的副燈
    ctx.restore(); ctx.fillStyle = '#0a0818'; ctx.fillRect(0, 300, W, H - 300);
  },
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
// 有美術圖的背景。一張圖切成上半（牆、天空）和地板：地板跟角色一起捲動，上半照 BG_PAR 的比例慢慢跟著動（越遠的景動得越少）
const BG_PAR = { pier: 0.25, tower: 0.7, hub: 0.85 }, FLOOR_Y = 284;
// 橫向接圖：一張正的接一張左右反的，接縫的地方才不會斷
function tileMirror(ctx, im, off, y, dw, dh) {
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  for (let k = Math.floor(off / dw); k * dw - off < W; k++) {
    const x = Math.round(k * dw - off);
    if (k % 2) { ctx.save(); ctx.translate(x + dw, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, dw + 1, dh); ctx.restore(); }
    else ctx.drawImage(im, x, y, dw + 1, dh);
  }
}
function drawBackdropArt(ctx, theme, camX) {
  const b = typeof BG_ART !== 'undefined' && BG_PAR[theme] && BG_ART[theme]; if (!b) return false;
  const wall = Art.get(b.wall.file), fl = Art.get(b.floor.file); if (!wall || !fl) return false;      // 圖還沒載好就退回程式畫的
  const dw = Math.round(b.wall.w * FLOOR_Y / b.wall.h), off = camX * BG_PAR[theme];
  tileMirror(ctx, wall, off, 0, dw, FLOOR_Y);
  if (theme === 'pier' && typeof G !== 'undefined' && G && G.sys.flags.boss_vela) {
    // 點亮之後：對岸的窗戶亮起來。亮幾戶，看點亮那一刻還剩多少燈輝。位置是原圖上兩邊的岸
    const R2 = srand(91), pct = G.sys.glow && G.sys.glow.harbor != null ? G.sys.glow.harbor : 50, n = Math.round(4 + pct / 100 * 36), k = FLOOR_Y / (b.src.floor - b.src.top);
    for (let i = 0; i < 40; i++) {
      const r = R2(), u = r < 0.3 ? r / 0.3 * 0.11 : r < 0.45 ? 0.705 + (r - 0.3) / 0.15 * 0.06 : 0.80 + (r - 0.45) / 0.55 * 0.2, v = 560 + R2() * 12, tw = 0.75 + 0.25 * Math.sin(Game.frame * 0.05 + i * 1.7);
      if (i >= n) continue; ctx.fillStyle = `rgba(255,214,130,${tw})`; ctx.fillRect(Math.round(u * dw - off), Math.round((v - b.src.top) * k), 2, 2);
    }
  }
  tileMirror(ctx, fl, camX, FLOOR_Y, Math.round(b.floor.w * (H - FLOOR_Y) / b.floor.h), H - FLOOR_Y);
  return true;
}
// 封面還在下載：這段時間標題畫面只顯示「載入中」，不先畫沒有封面時的舊版標題
function coverPending() { const b = typeof BG_ART !== 'undefined' && BG_ART.cover; return !!b && Art.pending(b.file); }
function drawLoading(ctx, t) {
  ctx.fillStyle = '#0d0f1c'; ctx.fillRect(0, 0, W, H);
  const k = 0.55 + 0.45 * Math.sin(t * 0.12); ell(ctx, 320, 226, 26 + k * 4, 26 + k * 4, `rgba(244,197,66,${(0.08 + k * 0.08).toFixed(2)})`); ell(ctx, 320, 226, 5, 7, `rgba(255,236,170,${(0.6 + k * 0.4).toFixed(2)})`);
  text(ctx, '載入中' + '．'.repeat(1 + Math.floor(t / 20) % 3), 320, 270, { size: 13, align: 'center', color: COL.cream });
}
// 遊戲封面：比畫面寬一點，慢慢左右平移
function drawCover(ctx, t) {
  const b = typeof BG_ART !== 'undefined' && BG_ART.cover, im = b && Art.get(b.file); if (!im) return false;
  const dw = b.w * H / b.h; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, -(dw - W) / 2 * (1 + Math.sin((t || 0) * 0.004)), 0, dw, H); return true;
}
function drawBackdrop(ctx, theme, camX, seed) {
  if (drawBackdropArt(ctx, theme, camX)) return;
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
  } else if (theme === 'ash') {
    // 灰穗原・枯麥田：沒有星星的灰藍夜空，底下是一整片枯黃的麥子。麥田燈點亮以後（boss_millguard）路燈亮起來，麥稈裡冒出一點綠
    const lit = typeof G !== 'undefined' && G && G.sys.flags.boss_millguard;
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#1a2030'); g.addColorStop(0.6, '#363e4e'); g.addColorStop(1, '#5c5c58'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(160,160,160,${0.04 + i * 0.02})`; ctx.fillRect(0, 148 + i * 22, W, 14); }
    // 很遠的地方：穀倉燈台的一點光
    { const tx = 470 - camX / 20; ell(ctx, tx, 184, 64, 24, 'rgba(255,214,130,0.10)'); ctx.fillStyle = '#2c2a2a'; ctx.fillRect(tx - 13, 176, 26, 24); ctx.beginPath(); ctx.moveTo(tx - 17, 177); ctx.lineTo(tx, 160); ctx.lineTo(tx + 17, 177); ctx.fill(); ell(ctx, tx, 171, 2.6, 3, '#ffd98a'); }
    ctx.fillStyle = '#6a6042'; ctx.fillRect(0, 198, W, 86); ctx.fillStyle = '#82764c'; ctx.fillRect(0, 218, W, 66);
    // 不轉的風車
    for (let i = 0; i < 3; i++) {
      const wx = i * 330 + 80 + R() * 80 - camX / 7, wh = 66 + R() * 22; ctx.fillStyle = '#34322f'; ctx.beginPath(); ctx.moveTo(wx - 12, 222); ctx.lineTo(wx - 6, 222 - wh); ctx.lineTo(wx + 6, 222 - wh); ctx.lineTo(wx + 12, 222); ctx.fill();
      ctx.save(); ctx.translate(wx, 222 - wh); ctx.rotate(0.5 + i * 0.9); ctx.strokeStyle = '#34322f'; ctx.lineWidth = 2.5; for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke(); ctx.fillStyle = 'rgba(52,50,47,0.7)'; ctx.fillRect(1, -32, 7, 20 - (k % 2) * 9); } ctx.restore();
    }
    // 茅草頂的穀倉
    for (let i = 0; i < 5; i++) { const bx = i * 210 + R() * 90 - camX / 4 - 60, bw = 50 + R() * 26; ctx.fillStyle = '#463e34'; ctx.fillRect(bx, 232, bw, 30); ctx.fillStyle = '#5a4e36'; ctx.beginPath(); ctx.moveTo(bx - 5, 234); ctx.lineTo(bx + bw / 2, 214); ctx.lineTo(bx + bw + 5, 234); ctx.fill(); }
    // 近景：柵欄、路燈、麥稈
    for (let i = -1; i < 4; i++) {
      const sx = i * 250 - (camX * 0.8) % 250, lx = sx + 120;
      ctx.fillStyle = '#463c32'; for (let k = 0; k < 5; k++) ctx.fillRect(sx + k * 50, 258, 4, 26); ctx.fillRect(sx, 265, 250, 3);
      if (lit) ell(ctx, lx, 196, 74, 62, 'rgba(255,214,120,0.10)');
      ctx.fillStyle = '#463c32'; ctx.fillRect(lx - 2, 198, 4, 86); rr(ctx, lx - 6, 184, 12, 15, 3); ctx.fillStyle = lit ? '#ffd98a' : '#34343c'; ctx.fill(); ctx.strokeStyle = '#463c32'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      const wx = ((i * 37.7 + R() * 24 - camX * 0.9) % (W + 40) + W + 40) % (W + 40) - 20, h = 14 + R() * 18, bend = (R() - 0.3) * 9, green = lit && i % 6 === 0;
      ctx.strokeStyle = green ? '#7fae5a' : i % 3 ? '#b8a050' : '#9a8644'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx, 285); ctx.quadraticCurveTo(wx + bend * 0.3, 285 - h * 0.6, wx + bend, 285 - h); ctx.stroke();
      if (!green) { ctx.fillStyle = '#c9b060'; ctx.beginPath(); ctx.ellipse(wx + bend, 285 - h, 1.6, 3.6, bend * 0.08, 0, 7); ctx.fill(); }
    }
    floorBand(ctx, camX, '#8a7a56', '#5c503e', '#463c30', 64);
  } else if (theme === 'hunt') {
    // 灰穗原・鐵柵獵場：兩個燈境中間的荒地。比麥田更冷的灰藍夜空，鏽掉的鐵絲網，高腳的瞭望台。
    // 休戰以後（boss_gale）瞭望台上的信號燈亮起來
    const lit = typeof G !== 'undefined' && G && G.sys.flags.boss_gale;
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#161c2c'); g.addColorStop(0.6, '#2e3646'); g.addColorStop(1, '#4a4c52'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(150,156,170,${0.04 + i * 0.02})`; ctx.fillRect(0, 150 + i * 20, W, 12); }
    // 地平線上的兩個聚落：一邊是穀倉燈台的黃光，一邊是鐵柵鎮更小的一點紅光
    { const ax = 110 - camX / 22; ell(ctx, ax, 190, 54, 18, 'rgba(255,214,130,0.09)'); ctx.fillStyle = '#26262a'; ctx.fillRect(ax - 11, 182, 22, 18); ctx.beginPath(); ctx.moveTo(ax - 15, 183); ctx.lineTo(ax, 168); ctx.lineTo(ax + 15, 183); ctx.fill(); ell(ctx, ax, 178, 2.2, 2.6, '#ffd98a');
      const ix = 540 - camX / 22; ell(ctx, ix, 192, 40, 13, 'rgba(230,130,100,0.08)'); ctx.fillStyle = '#24242a'; for (let k = -4; k <= 4; k++) { ctx.fillRect(ix + k * 7 - 2, 184 - (k % 2 ? 3 : 0), 4, 16); } ell(ctx, ix, 186, 1.6, 2, '#e8a080'); }
    ctx.fillStyle = '#4e4a46'; ctx.fillRect(0, 198, W, 86); ctx.fillStyle = '#5e5850'; ctx.fillRect(0, 220, W, 64);
    // 枯樹和石堆
    for (let i = 0; i < 4; i++) { const tx = i * 260 + R() * 120 - camX / 6, th = 24 + R() * 16; ctx.strokeStyle = '#2e2c2c'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, 224); ctx.lineTo(tx + 2, 224 - th); ctx.moveTo(tx + 1, 224 - th * 0.5); ctx.lineTo(tx - 9, 224 - th * 0.9); ctx.moveTo(tx + 2, 224 - th * 0.7); ctx.lineTo(tx + 10, 224 - th * 1.1); ctx.stroke(); }
    // 高腳瞭望台
    for (let i = 0; i < 3; i++) {
      const wx = i * 380 + 150 + R() * 60 - camX / 3.2, top = 150 + R() * 14;
      ctx.strokeStyle = '#34302e'; ctx.lineWidth = 3; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(wx - 16, 262); ctx.lineTo(wx - 10, top + 24); ctx.moveTo(wx + 16, 262); ctx.lineTo(wx + 10, top + 24); ctx.moveTo(wx - 14, 244); ctx.lineTo(wx + 12, 214); ctx.moveTo(wx + 14, 244); ctx.lineTo(wx - 12, 214); ctx.stroke();
      ctx.fillStyle = '#3c3632'; ctx.fillRect(wx - 17, top + 16, 34, 9); ctx.fillStyle = '#34302e'; ctx.fillRect(wx - 15, top + 2, 2.5, 15); ctx.fillRect(wx + 12.5, top + 2, 2.5, 15); ctx.beginPath(); ctx.moveTo(wx - 21, top + 3); ctx.lineTo(wx, top - 9); ctx.lineTo(wx + 21, top + 3); ctx.fill();
      if (lit) ell(ctx, wx, top + 10, 46, 40, 'rgba(255,214,120,0.11)');
      rr(ctx, wx - 3.5, top + 5, 7, 9, 2); ctx.fillStyle = lit ? '#ffd98a' : '#2a2a32'; ctx.fill(); ctx.strokeStyle = '#34302e'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    // 近景：歪掉的鐵樁、兩道鐵絲網（有幾段被剪開）、乾草
    for (let i = -1; i < 4; i++) {
      const sx = i * 260 - (camX * 0.8) % 260;
      for (let k = 0; k < 5; k++) { const px = sx + k * 52, tilt = ((k * 7 + 3) % 5 - 2) * 0.05; ctx.save(); ctx.translate(px, 284); ctx.rotate(tilt); ctx.fillStyle = '#4a3c36'; ctx.fillRect(-2, -34, 4, 34); ctx.restore(); }
      ctx.strokeStyle = '#7a4a3a'; ctx.lineWidth = 1.1;
      for (let k = 0; k < 5; k++) { if (k === 2) continue;      // 被剪開的一段
        const x0 = sx + k * 52, x1 = x0 + 52; for (const wy of [257, 268]) { ctx.beginPath(); ctx.moveTo(x0, wy); ctx.quadraticCurveTo((x0 + x1) / 2, wy + 3, x1, wy); ctx.stroke(); for (let b = 1; b < 4; b++) { const bx = x0 + b * 13, by = wy + 2; ctx.beginPath(); ctx.moveTo(bx - 2, by - 2); ctx.lineTo(bx + 2, by + 2); ctx.moveTo(bx + 2, by - 2); ctx.lineTo(bx - 2, by + 2); ctx.stroke(); } } }
      ctx.beginPath(); ctx.moveTo(sx + 104, 257); ctx.quadraticCurveTo(sx + 112, 270, sx + 108, 282); ctx.moveTo(sx + 156, 268); ctx.quadraticCurveTo(sx + 150, 276, sx + 153, 283); ctx.stroke();      // 剪斷的鐵絲垂下來
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const wx = ((i * 71.3 + R() * 40 - camX * 0.9) % (W + 40) + W + 40) % (W + 40) - 20, h = 6 + R() * 9, bend = (R() - 0.5) * 7; ctx.strokeStyle = i % 2 ? '#857a5e' : '#6e664e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(wx, 285); ctx.quadraticCurveTo(wx + bend * 0.3, 285 - h * 0.6, wx + bend, 285 - h); ctx.stroke(); }
    floorBand(ctx, camX, '#7c7266', '#524a42', '#3c3430', 64);
  } else if (theme === 'coal' || theme === 'coalst') {
    // 煤鐘城外環：全遊戲最髒的天空。遠處是熔爐之塔的光，照不到這裡。coalst 是燈油街（近景換成亮著燈的店面）
    const street = theme === 'coalst', lit = typeof G !== 'undefined' && G && G.sys.flags.boss_boiler;
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#2a2622'); g.addColorStop(0.55, '#4f4436'); g.addColorStop(1, '#8a6a44'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    // 熔爐之塔與它的光
    { const tx = 520 - camX / 18; const hg = ctx.createRadialGradient(tx, 150, 10, tx, 150, 260); hg.addColorStop(0, 'rgba(255,196,110,0.50)'); hg.addColorStop(0.4, 'rgba(255,170,90,0.16)'); hg.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 284);
      ctx.fillStyle = '#3a2f2a'; ctx.beginPath(); ctx.moveTo(tx - 26, 262); ctx.lineTo(tx - 16, 96); ctx.lineTo(tx + 16, 96); ctx.lineTo(tx + 26, 262); ctx.fill(); ctx.fillRect(tx - 22, 84, 44, 14);
      ell(ctx, tx, 74, 30, 30, 'rgba(255,220,150,0.30)'); ell(ctx, tx, 74, 13, 15, '#ffe9b0'); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#ffd98a'; ctx.fillRect(tx - 6, 116 + i * 28, 12, 6); } }
    // 遠處的煙囪和煙
    for (let i = 0; i < 8; i++) { const bx = i * 150 + R() * 70 - camX / 9 - 60, bh = 80 + R() * 90, bw = 14 + R() * 10; ctx.fillStyle = '#332c28'; ctx.fillRect(bx, 262 - bh, bw, bh); ctx.fillRect(bx - 3, 262 - bh, bw + 6, 5);
      for (let k = 0; k < 4; k++) { const u = (Game.frame * 0.004 + k / 4 + i * 0.13) % 1; ell(ctx, bx + bw / 2 - u * 46, 256 - bh - u * 60, 10 + u * 22, 7 + u * 14, `rgba(58,52,46,${0.55 * (1 - u)})`); } }
    ctx.fillStyle = '#2c2622'; for (let i = 0; i < 10; i++) { const bx = i * 120 + R() * 40 - camX / 6 - 70, bh = 36 + R() * 50; ctx.fillRect(bx, 262 - bh, 96, bh + 22); }
    // 近景
    for (let i = -1; i < 5; i++) {
      const sx = i * 230 - (camX * 0.8) % 230, k = ((i + Math.floor(camX * 0.8 / 230)) % 3 + 3) % 3;
      if (street) {      // 燈油街：亮著燈的店面
        ctx.fillStyle = '#5a4638'; ctx.fillRect(sx + 6, 104, 218, 180); ctx.fillStyle = '#7a4a34'; ctx.beginPath(); ctx.moveTo(sx - 4, 108); ctx.lineTo(sx + 234, 108); ctx.lineTo(sx + 216, 82); ctx.lineTo(sx + 14, 82); ctx.closePath(); ctx.fill();
        [30, 96, 162].forEach(wx => { ell(ctx, sx + wx + 18, 150, 34, 32, 'rgba(255,214,120,0.12)'); ctx.fillStyle = '#ffd98a'; rr(ctx, sx + wx, 128, 36, 44, 4); ctx.fill(); ctx.strokeStyle = '#3a2a26'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + wx + 18, 128); ctx.lineTo(sx + wx + 18, 172); ctx.moveTo(sx + wx, 150); ctx.lineTo(sx + wx + 36, 150); ctx.stroke(); });
        ctx.fillStyle = '#4a382e'; ctx.fillRect(sx + 6, 196, 218, 88);
      } else if (k === 2) {      // 輸送帶
        ctx.fillStyle = '#3a342e'; ctx.fillRect(sx + 20, 150, 8, 134); ctx.fillRect(sx + 196, 190, 8, 94);
        ctx.strokeStyle = '#4a433c'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(sx + 10, 150); ctx.lineTo(sx + 214, 190); ctx.stroke(); ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 10, 144); ctx.lineTo(sx + 214, 184); ctx.stroke();
        for (let n = 0; n < 5; n++) { const u = ((Game.frame * 0.004 + n / 5) % 1), cx2 = sx + 10 + u * 204, cy2 = 144 + u * 40 - 6; ctx.fillStyle = '#1c1a1a'; rr(ctx, cx2 - 7, cy2 - 5, 14, 9, 3); ctx.fill(); }
      } else {      // 半塌的工人宿舍：外環燈點亮以前窗戶是黑的
        const h = k ? 150 : 120; ctx.fillStyle = '#4a3f38'; ctx.fillRect(sx + 10, 284 - h - 40, 200, h + 40);
        ctx.fillStyle = '#3a312c'; ctx.beginPath(); ctx.moveTo(sx + 10, 284 - h - 40); ctx.lineTo(sx + 70, 284 - h - 58); ctx.lineTo(sx + 96, 284 - h - 34); ctx.lineTo(sx + 150, 284 - h - 52); ctx.lineTo(sx + 210, 284 - h - 40); ctx.lineTo(sx + 210, 284 - h - 28); ctx.lineTo(sx + 10, 284 - h - 28); ctx.fill();
        ctx.strokeStyle = 'rgba(20,16,14,0.3)'; ctx.lineWidth = 1; for (let yy = 284 - h - 20; yy < 284; yy += 12) { ctx.beginPath(); ctx.moveTo(sx + 10, yy); ctx.lineTo(sx + 210, yy); ctx.stroke(); }
        for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 4; c++) { const wx = sx + 26 + c * 46, wy = 284 - h - 10 + r2 * 54, on = lit && ((c + r2 + i + 8) % 3 !== 0); if (on) ell(ctx, wx + 12, wy + 14, 22, 20, 'rgba(255,214,120,0.10)'); ctx.fillStyle = on ? '#ffd98a' : '#1f1b1a'; rr(ctx, wx, wy, 24, 28, 3); ctx.fill(); ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 2; ctx.stroke(); }
      }
    }
    // 壞掉的路燈（外環燈點亮後會亮）
    if (!street) for (let i = -1; i < 4; i++) { const lx = i * 300 + 150 - (camX * 0.8) % 300; ctx.fillStyle = '#26211e'; ctx.fillRect(lx - 2, 170, 4, 114); ctx.fillRect(lx - 2, 168, 18, 4); if (lit) ell(ctx, lx + 14, 182, 26, 26, 'rgba(255,214,120,0.16)'); ctx.fillStyle = lit ? '#ffd678' : '#4a443e'; rr(ctx, lx + 8, 172, 12, 16, 4); ctx.fill(); }
    // 一層薄薄的煙
    for (let i = 0; i < 6; i++) { const x0 = ((R() * 900 + Game.frame * (0.1 + R() * 0.12) - camX * 0.3) % 860 + 860) % 860 - 110, y0 = 120 + R() * 140; ell(ctx, x0, y0, 90 + R() * 60, 14 + R() * 10, `rgba(120,108,90,${street ? 0.05 : 0.10})`); }
    floorBand(ctx, camX, street ? '#8a735e' : '#6a6058', street ? '#74604e' : '#564d46', '#3a332e', 52);
  } else if (theme === 'mine') {
    // 深層礦坑：岩壁、坑木和礦車軌道。掛著的礦燈在礦坑燈點亮以前是暗的
    const lit = typeof G !== 'undefined' && G && G.sys.flags.boss_deacon;
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#16141c'); g.addColorStop(0.6, '#2a2630'); g.addColorStop(1, '#3a3438'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    ctx.strokeStyle = 'rgba(90,82,92,0.35)'; ctx.lineWidth = 2; for (let r = 0; r < 7; r++) { const yy = 30 + r * 38; ctx.beginPath(); for (let xx = -40; xx <= W + 40; xx += 40) { const y2 = yy + Math.sin((xx + camX * 0.3) * 0.012 + r * 1.7) * 9; if (xx === -40) ctx.moveTo(xx, y2); else ctx.lineTo(xx, y2); } ctx.stroke(); }
    for (let i = 0; i < 36; i++) { const sx = ((R() * 900 - camX * 0.3) % 760 + 760) % 760 - 40, sy = 20 + R() * 240, tw = 0.5 + 0.5 * Math.sin(Game.frame * 0.04 + i * 2.1); ell(ctx, sx, sy, 1.2, 1.2, `rgba(160,190,220,${0.10 + tw * 0.18})`); }      // 煤層裡的碎光
    for (let i = 0; i < 5; i++) { const bx = i * 260 + R() * 80 - camX * 0.3 - 60; ctx.fillStyle = '#0e0c12'; ctx.beginPath(); ctx.moveTo(bx, 262); ctx.lineTo(bx + 6, 196); ctx.quadraticCurveTo(bx + 40, 168, bx + 74, 196); ctx.lineTo(bx + 80, 262); ctx.fill(); ctx.strokeStyle = '#4a3c30'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx + 2, 262); ctx.lineTo(bx + 6, 194); ctx.lineTo(bx + 74, 194); ctx.lineTo(bx + 78, 262); ctx.stroke(); }      // 遠處的支道
    for (let i = -1; i < 5; i++) {
      const sx = i * 220 - (camX * 0.8) % 220, k = ((i + Math.floor(camX * 0.8 / 220)) % 3 + 3) % 3;
      ctx.fillStyle = '#4a3a2c'; ctx.fillRect(sx, 40, 14, 244); ctx.fillStyle = '#5a4634'; ctx.fillRect(sx - 14, 40, 248, 14); ctx.fillStyle = '#3a2c22'; ctx.fillRect(sx, 54, 14, 3);
      ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx + 14, 96); ctx.lineTo(sx + 52, 54); ctx.stroke();
      const lx = sx + 120, ly = 84; ctx.strokeStyle = '#1c1820'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, 54); ctx.lineTo(lx, ly - 8); ctx.stroke();
      if (lit) ell(ctx, lx, ly, 34, 34, 'rgba(255,214,120,0.14)'); ctx.fillStyle = lit ? '#ffd678' : '#3a3640'; rr(ctx, lx - 6, ly - 8, 12, 16, 4); ctx.fill(); ctx.fillStyle = '#1c1820'; ctx.fillRect(lx - 4, ly - 11, 8, 4);
      if (k === 1) { ctx.save(); ctx.translate(sx + 172, 268); ctx.rotate(-0.25); ctx.fillStyle = '#4a4650'; ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, -26); ctx.lineTo(20, 0); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a2630'; ctx.lineWidth = 2; ctx.stroke(); ell(ctx, -12, 4, 6, 6, '#2a2630'); ell(ctx, 12, 4, 6, 6, '#2a2630'); ctx.restore(); }      // 翻倒的礦車
      else if (k === 2) { ctx.fillStyle = '#3a2c22'; ctx.fillRect(sx + 60, 120, 64, 40); for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 4; c++) { ctx.fillStyle = (c + r2 + i + 9) % 3 ? '#8a7a5a' : '#2a2018'; ctx.fillRect(sx + 66 + c * 14, 126 + r2 * 16, 10, 10); } }      // 名牌板：下坑的人把名牌掛上去，上來再拿走。有幾格是空的
    }
    ctx.fillStyle = '#3a2c22'; for (let i = -1; i < 24; i++) ctx.fillRect(i * 32 - (camX % 32) + 10, 276, 8, 8);
    ctx.fillStyle = '#6a6672'; ctx.fillRect(0, 274, W, 3); ctx.fillRect(0, 280, W, 2);      // 礦車軌道
    floorBand(ctx, camX, '#4a444a', '#38343a', '#242026', 48);
  } else if (theme === 'ctower') {
    // 熔爐之塔：鉚釘鐵板、管線和一直在轉的齒輪。到處是從熔爐之燈漏下來的光，亮得刺眼
    const f = Game.frame, g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#6a4630'); g.addColorStop(0.5, '#9a6a40'); g.addColorStop(1, '#c08a50'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    ctx.strokeStyle = 'rgba(50,30,20,0.28)'; ctx.lineWidth = 1; for (let c = -1; c < 9; c++) { const xx = c * 96 - (camX * 0.5) % 96; ctx.strokeRect(xx, -2, 96, 144); ctx.strokeRect(xx, 142, 96, 144); for (let k = 0; k < 4; k++) { ell(ctx, xx + 6 + (k % 2) * 84, 6 + (k > 1 ? 130 : 0), 1.6, 1.6, 'rgba(50,30,20,0.4)'); ell(ctx, xx + 6 + (k % 2) * 84, 148 + (k > 1 ? 130 : 0), 1.6, 1.6, 'rgba(50,30,20,0.4)'); } }
    // 升降梯井（遠景）
    for (let i = -1; i < 4; i++) { const ex = i * 420 + 250 - (camX * 0.5) % 420; ctx.fillStyle = 'rgba(40,24,16,0.55)'; ctx.fillRect(ex - 30, 0, 60, 284); ctx.strokeStyle = 'rgba(255,214,140,0.25)'; ctx.lineWidth = 1; for (let yy = (f * 0.4) % 28 - 28; yy < 284; yy += 28) { ctx.beginPath(); ctx.moveTo(ex - 30, yy); ctx.lineTo(ex + 30, yy + 28); ctx.moveTo(ex + 30, yy); ctx.lineTo(ex - 30, yy + 28); ctx.stroke(); } ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 6, 0); ctx.lineTo(ex - 6, 284); ctx.moveTo(ex + 6, 0); ctx.lineTo(ex + 6, 284); ctx.stroke(); }
    // 透光的長窗
    for (let i = -1; i < 5; i++) { const wx = i * 280 + 60 - (camX * 0.8) % 280; const hg = ctx.createRadialGradient(wx, 120, 6, wx, 120, 130); hg.addColorStop(0, 'rgba(255,236,170,0.55)'); hg.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = hg; ctx.fillRect(wx - 130, 0, 260, 260); ctx.fillStyle = '#fff0c0'; rr(ctx, wx - 9, 60, 18, 120, 8); ctx.fill(); ctx.strokeStyle = '#4a2e1e'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 2; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wx - 9, 60 + k * 30); ctx.lineTo(wx + 9, 60 + k * 30); ctx.stroke(); } }
    // 管線
    [[36, 12], [214, 9]].forEach(([py, pw], n) => { ctx.fillStyle = n ? '#5a3c2a' : '#4a3022'; ctx.fillRect(0, py, W, pw); ctx.fillStyle = 'rgba(255,220,160,0.22)'; ctx.fillRect(0, py + 1, W, 2); for (let i = -1; i < 6; i++) { const jx = i * 170 + n * 60 - (camX * 0.8) % 170; ctx.fillStyle = '#3a2418'; ctx.fillRect(jx, py - 3, 10, pw + 6); if ((i + n) % 2 === 0) { const u = (f * 0.012 + i * 0.3) % 1; ell(ctx, jx + 5 + Math.sin(u * 6) * 4, py - 6 - u * 26, 5 + u * 9, 4 + u * 7, `rgba(255,244,220,${0.3 * (1 - u)})`); } } });
    // 齒輪
    for (let i = -1; i < 4; i++) { const gx = i * 330 + 170 - (camX * 0.8) % 330, gy = 150, big = (i + 9) % 2; [[0, 0, big ? 44 : 34, 1], [big ? 58 : 46, 30, 22, -1.7]].forEach(([dx, dy, r, sp]) => { ctx.save(); ctx.translate(gx + dx, gy + dy); ctx.rotate(f * 0.012 * sp); ctx.fillStyle = '#3e281c'; for (let k = 0; k < 10; k++) { ctx.rotate(Math.PI / 5); ctx.fillRect(-4, -r - 6, 8, 10); } ell(ctx, 0, 0, r, r, '#4e3424'); ell(ctx, 0, 0, r * 0.62, r * 0.62, '#6a482e'); ell(ctx, 0, 0, r * 0.2, r * 0.2, '#2a1a12'); ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.6); ctx.stroke(); } ctx.restore(); }); }
    floorBand(ctx, camX, '#a8805a', '#8a6646', '#4a3424', 40);
    ctx.fillStyle = 'rgba(60,36,22,0.25)'; for (let i = -1; i < 44; i++) ctx.fillRect(i * 16 - (camX % 16), 287, 8, 3);
  } else if (theme === 'ctop') {
    // 塔頂：熔爐之燈。全大陸最亮的一盞，天空被它照成黃灰色。底下的城，有一半的窗戶是暗的（副燈超載之後）
    const f = Game.frame, out = typeof G !== 'undefined' && G && G.sys.flags.ev_overload, lx = 850 - camX, ly = 150, pul = 0.9 + 0.1 * Math.sin(f * 0.07);
    const g = ctx.createLinearGradient(0, 0, 0, 284); g.addColorStop(0, '#4a4234'); g.addColorStop(0.6, '#8a7450'); g.addColorStop(1, '#c8a468'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    for (let i = 0; i < 7; i++) { const x0 = ((R() * 900 + f * (0.06 + R() * 0.08) - camX * 0.2) % 860 + 860) % 860 - 110, y0 = 20 + R() * 110; ell(ctx, x0, y0, 110 + R() * 70, 16 + R() * 12, 'rgba(70,62,48,0.28)'); }
    // 底下的城
    for (let i = 0; i < 26; i++) { const bx = i * 44 - 60 - camX * 0.25, bh = 20 + R() * 44, dark = out && i < 12; ctx.fillStyle = '#3a3026'; ctx.fillRect(bx, 262 - bh, 40, bh + 22); for (let r2 = 0; r2 < 3; r2++) for (let c = 0; c < 3; c++) { if (R() < 0.3) continue; ctx.fillStyle = dark ? '#2a221c' : '#ffd98a'; ctx.fillRect(bx + 6 + c * 11, 262 - bh + 6 + r2 * 12, 5, 6); } }
    if (out) for (let k = 0; k < 6; k++) { const u = (f * 0.003 + k / 6) % 1; ell(ctx, 150 - camX * 0.25 - u * 60, 236 - u * 150, 14 + u * 44, 10 + u * 30, `rgba(140,128,88,${0.32 * (1 - u)})`); }
    // 欄杆
    ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, 252, W, 5); for (let i = -1; i < 22; i++) ctx.fillRect(i * 34 - (camX % 34), 252, 4, 32);
    // 熔爐之燈
    { const hg = ctx.createRadialGradient(lx, ly, 20, lx, ly, 420); hg.addColorStop(0, `rgba(255,246,210,${0.85 * pul})`); hg.addColorStop(0.3, 'rgba(255,214,130,0.34)'); hg.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 300);
      ctx.fillStyle = '#3a2618'; ctx.beginPath(); ctx.moveTo(lx - 70, 284); ctx.lineTo(lx - 46, 232); ctx.lineTo(lx + 46, 232); ctx.lineTo(lx + 70, 284); ctx.fill(); ctx.fillRect(lx - 56, 222, 112, 12); ctx.fillRect(lx - 50, 62, 100, 12); ctx.beginPath(); ctx.moveTo(lx - 40, 62); ctx.lineTo(lx, 30); ctx.lineTo(lx + 40, 62); ctx.fill();
      ell(ctx, lx, ly, 76, 80, 'rgba(255,236,170,0.55)'); ell(ctx, lx, ly, 60, 72, '#ffe9b0'); ell(ctx, lx, ly + 6, 30, 46 * pul, '#fffbe8');
      ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 5; [-44, 0, 44].forEach(dx => { ctx.beginPath(); ctx.moveTo(lx + dx, 72); ctx.quadraticCurveTo(lx + dx * 1.5, ly, lx + dx, 224); ctx.stroke(); }); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(lx, ly, 62, 12, 0, 0, 7); ctx.stroke(); }
    floorBand(ctx, camX, '#b08c62', '#8e6e4c', '#4a3424', 40);
  } else if (theme === 'granary' || theme === 'gtop') {
    // 灰穗原・穀倉燈台：巨大穀倉的裡面。豐穰之燈被熄掉了，所以是暗的、很安靜；重新點亮以後（star_ash）整間變暖。
    // gtop 是頂樓：房間最右邊站著豐穰之燈
    const lit = typeof G !== 'undefined' && G && G.sys.flags.star_ash, top = theme === 'gtop', f = Game.frame;
    const g = ctx.createLinearGradient(0, 0, 0, 284); if (lit) { g.addColorStop(0, '#4a3a26'); g.addColorStop(1, '#8a6c40'); } else { g.addColorStop(0, '#1a1c24'); g.addColorStop(1, '#3a3630'); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, 284);
    // 木板牆：板縫裡透進來的夜色
    ctx.strokeStyle = lit ? 'rgba(40,26,14,0.35)' : 'rgba(10,10,14,0.4)'; ctx.lineWidth = 1; for (let i = -1; i < 30; i++) { const x0 = i * 26 - (camX * 0.6) % 26; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, 284); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const x0 = ((i * 113 + R() * 60 - camX * 0.6) % 760 + 760) % 760 - 60, y0 = 30 + R() * 150, h0 = 30 + R() * 50; ctx.fillStyle = 'rgba(96,116,150,0.5)'; ctx.fillRect(x0, y0, 2, h0); }
    // 後面的穀箱：幾乎是空的，只剩箱底一點麥子
    for (let i = -1; i < 5; i++) { const bx = i * 230 + 40 - (camX * 0.7) % 230; ctx.fillStyle = lit ? '#6a5030' : '#2c2a28'; ctx.fillRect(bx, 176, 150, 108); ctx.fillStyle = lit ? '#3c2c18' : '#17171a'; ctx.fillRect(bx + 8, 184, 134, 100); ctx.fillStyle = lit ? '#d9bc6a' : '#6e684e'; ctx.beginPath(); ctx.moveTo(bx + 8, 284); ctx.quadraticCurveTo(bx + 60, 262, bx + 142, 278); ctx.lineTo(bx + 142, 284); ctx.fill();
      ctx.strokeStyle = lit ? '#4a3620' : '#1e1e22'; ctx.lineWidth = 2; ctx.strokeRect(bx, 176, 150, 108); ctx.beginPath(); ctx.moveTo(bx, 212); ctx.lineTo(bx + 150, 212); ctx.moveTo(bx, 248); ctx.lineTo(bx + 150, 248); ctx.stroke(); }
    // 大柱子和橫樑，樑上倒吊著一排麥捆
    ctx.fillStyle = lit ? '#5a4226' : '#24221f'; ctx.fillRect(0, 46, W, 12); ctx.fillRect(0, 118, W, 7);
    for (let i = -1; i < 4; i++) { const px0 = i * 300 + 130 - (camX * 0.85) % 300; ctx.fillStyle = lit ? '#4e3a22' : '#1e1c1a'; ctx.fillRect(px0 - 11, 0, 22, 284); ctx.fillStyle = lit ? '#6a5030' : '#2a2824'; ctx.fillRect(px0 - 11, 0, 5, 284);
      ctx.strokeStyle = lit ? '#4e3a22' : '#1e1c1a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px0, 100); ctx.lineTo(px0 + 44, 56); ctx.moveTo(px0, 100); ctx.lineTo(px0 - 44, 56); ctx.stroke(); }
    for (let i = -1; i < 14; i++) { const sx = i * 62 + 20 - (camX * 0.85) % 62, sw = Math.sin(f * 0.012 + i) * 1.2, sh = 22 + (i * 37 % 11); ctx.strokeStyle = lit ? '#3a2a18' : '#151517'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, 58); ctx.lineTo(sx + sw, 68); ctx.stroke();
      ctx.fillStyle = lit ? '#e0c070' : '#6a6450'; ctx.beginPath(); ctx.moveTo(sx + sw - 3, 68); ctx.lineTo(sx + sw + 3, 68); ctx.lineTo(sx + sw * 2 + 9, 68 + sh); ctx.lineTo(sx + sw * 2 - 9, 68 + sh); ctx.fill(); ctx.fillStyle = lit ? '#8a6c3a' : '#3a382e'; ctx.fillRect(sx + sw - 4, 74, 8, 2.5); }
    // 靠牆的梯子
    for (let i = 0; i < 3; i++) { const lx0 = i * 420 + 290 - camX * 0.85; ctx.strokeStyle = lit ? '#7a5c34' : '#2e2c28'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx0, 284); ctx.lineTo(lx0 + 22, 124); ctx.moveTo(lx0 + 20, 284); ctx.lineTo(lx0 + 42, 124); ctx.stroke(); ctx.lineWidth = 2; for (let r2 = 0; r2 < 8; r2++) { const yy = 270 - r2 * 19, dx = (284 - yy) * 22 / 160; ctx.beginPath(); ctx.moveTo(lx0 + dx, yy); ctx.lineTo(lx0 + 20 + dx, yy); ctx.stroke(); } }
    if (top) {
      // 豐穰之燈：木桶一樣的底座，麥粒形的玻璃罩，黃銅箍。熄掉的時候玻璃是清的、暗的，沒有煙，也沒有壞
      const lx = LAMP_TILE * TILE + 46 - camX, ly = 150, pul = 0.92 + 0.08 * Math.sin(f * 0.05);
      if (lit) { const hg = ctx.createRadialGradient(lx, ly, 20, lx, ly, 460); hg.addColorStop(0, `rgba(255,236,170,${0.7 * pul})`); hg.addColorStop(0.35, 'rgba(255,206,110,0.26)'); hg.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 300); }
      ctx.fillStyle = lit ? '#7a5a30' : '#2e2a26'; ctx.beginPath(); ctx.moveTo(lx - 62, 284); ctx.lineTo(lx - 52, 226); ctx.lineTo(lx + 52, 226); ctx.lineTo(lx + 62, 284); ctx.fill(); ctx.fillStyle = lit ? '#4a4a50' : '#1c1c20'; ctx.fillRect(lx - 60, 240, 120, 5); ctx.fillRect(lx - 62, 266, 124, 5);
      ell(ctx, lx, ly, 56, 82, lit ? '#ffe9b0' : 'rgba(54,62,76,0.92)'); if (lit) { ell(ctx, lx, ly, 70, 92, 'rgba(255,236,170,0.4)'); ell(ctx, lx, ly + 8, 22, 46 * pul, '#fffbe8'); } else { ell(ctx, lx - 16, ly - 26, 10, 26, 'rgba(150,166,190,0.16)'); ctx.fillStyle = '#17171a'; ctx.fillRect(lx - 2, ly + 30, 4, 44); }
      ctx.strokeStyle = lit ? '#9a7a30' : '#5c5034'; ctx.lineWidth = 4; [-38, 0, 38].forEach(dx => { ctx.beginPath(); ctx.moveTo(lx + dx * 0.4, 66); ctx.quadraticCurveTo(lx + dx * 1.6, ly, lx + dx * 0.5, 230); ctx.stroke(); }); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(lx, ly, 57, 10, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = lit ? '#9a7a30' : '#5c5034'; ctx.beginPath(); ctx.moveTo(lx - 30, 70); ctx.lineTo(lx, 40); ctx.lineTo(lx + 30, 70); ctx.fill(); ctx.fillRect(lx - 46, 222, 92, 8);
    } else if (lit) { const hg = ctx.createLinearGradient(0, 0, 0, 200); hg.addColorStop(0, 'rgba(255,220,140,0.22)'); hg.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 200); }
    if (!lit) { ctx.fillStyle = 'rgba(16,20,34,0.22)'; ctx.fillRect(0, 0, W, 284); }
    if (lit) floorBand(ctx, camX, '#b89868', '#8e7248', '#553f26', 72); else floorBand(ctx, camX, '#6e6658', '#4c463c', '#2c2824', 72);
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
  const pal = { tower: ['#a69cc0', '#6f6788', '#4c4660'], alley: ['#b8684e', '#5d5378', '#3a3254'], coal: ['#8a7f70', '#5a5048', '#36302c'], ash: ['#c9a860', '#9a7e44', '#6a5630'], hunt: ['#8e8478', '#655c52', '#423a34'], granary: ['#a08a62', '#6e5a3c', '#443624'], gtop: ['#a08a62', '#6e5a3c', '#443624'], mine: ['#6a6268', '#46414a', '#2a2630'], coalst: ['#a08468', '#6a5646', '#3a302a'], ctower: ['#b08a60', '#7a5a40', '#4a3424'], ctop: ['#b08a60', '#7a5a40', '#4a3424'] }[theme] || ['#d0a878', '#a07850', '#6e5038'], top = pal[0], side = pal[1], line = pal[2];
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
  // 麥麥綁在提把上的緞帶（第三章）
  if (typeof G !== 'undefined' && G && G.sys.flags.ribbon) {
    const sw = Math.sin(f * 0.07) * 2; ctx.strokeStyle = '#6fc4f0'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 8, y - 33); ctx.quadraticCurveTo(x + 20 + sw, y - 30, x + 23 + sw, y - 16); ctx.moveTo(x + 8, y - 33); ctx.quadraticCurveTo(x + 24 + sw, y - 38, x + 31 + sw * 1.4, y - 28); ctx.stroke();
    ell(ctx, x + 8, y - 33, 3.2, 3.2, '#9adcf8');
    if (G.sys.flags.ribbon2) {      // 第二條緞帶：並在一起
      const s2 = Math.sin(f * 0.07 + 0.9) * 2; ctx.beginPath(); ctx.moveTo(x + 6, y - 31); ctx.quadraticCurveTo(x + 15 + s2, y - 25, x + 17 + s2, y - 11); ctx.moveTo(x + 6, y - 31); ctx.quadraticCurveTo(x + 22 + s2, y - 31, x + 28 + s2 * 1.4, y - 20); ctx.stroke();
      ell(ctx, x + 6, y - 31, 3, 3, '#9adcf8');
    }
  }
  text(ctx, String(mana), x, y + 13, { size: 16, align: 'center', bold: true, outline: COL.navy, ow: 4 });
  if (plus) { rr(ctx, x - 16, y + 22, 32, 13, 6); ctx.fillStyle = COL.gold; ctx.fill(); text(ctx, (plus > 0 ? '+' : '−') + Math.abs(plus), x, y + 28.5, { size: 10, align: 'center', bold: true, color: COL.navy }); }
  // 亮度名稱；下回合會改變時寫成「明亮→微光」
  // 超載戰（o.over）：燈油到過亮線以上寫「過亮」，照目前的指令回合結束會到頂就寫「→超載」，底下多一格超載線
  const ov = o.over, boom = ov && ov.boom, nm = ov && ov.hot ? '過亮' : LIGHT.names[L];
  const chg = !boom && o.next != null && o.next !== L, s = nm + (boom ? '→超載' : chg ? '→' + LIGHT.names[o.next] : ''), w = chg || boom ? 68 : 40, px = Math.max(3, x - w / 2);
  const col = boom ? (Math.floor(f / 8) % 2 ? '#fff3c4' : '#ff8a7a') : ov && ov.hot ? '#fff3c4' : LIGHT.col[chg ? o.next : L];
  if (ov && ov.hot) { ctx.strokeStyle = `rgba(255,250,230,${0.5 + 0.4 * Math.sin(f * 0.25)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 32, 0, 7); ctx.stroke(); }
  rr(ctx, px, y + 38, w, 16, 8); ctx.fillStyle = 'rgba(20,16,40,0.9)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = col; ctx.stroke();
  text(ctx, s, px + w / 2, y + 46, { size: 10, align: 'center', bold: true, color: col });
  if (ov) { const s2 = `超載 ${ov.cap}`; rr(ctx, 3, y + 57, 70, 15, 7); ctx.fillStyle = 'rgba(20,16,40,0.9)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#ff8a7a'; ctx.stroke(); text(ctx, s2 + (ov.proj != null ? `（→${ov.proj}）` : ''), 38, y + 65, { size: 9, align: 'center', bold: true, color: '#ffb0a0' }); }
}
function drawDust(ctx, x, y, r) { ctx.save(); ctx.translate(x, y); ctx.rotate(Game.frame * 0.03); ctx.fillStyle = '#9fe8ff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.fill(); ell(ctx, 0, 0, r * 0.3, r * 0.3, '#fff'); ctx.restore(); }
