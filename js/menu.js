'use strict';
// ═════════════════════════ 標題與各種選單 ═════════════════════════
let Field = null;
function startField(intro) { Voice.preload(G.party); Field = new FieldScene(); Scenes.reset(Field); Field.placeT = 150; if (intro) Scenes.push(new MessageScene(intro)); }
function dim(ctx, a) { ctx.fillStyle = `rgba(16,12,30,${a == null ? 0.9 : a})`; ctx.fillRect(0, 0, W, H); }
function helpBar(ctx, s) { panel(ctx, 10, 8, 620, 32, { r: 14 }); text(ctx, s || '', 26, 24, { size: 13 }); }
function goldBox(ctx, x, y) { panel(ctx, x, y, 130, 30, { r: 15 }); drawDust(ctx, x + 20, y + 15, 8); text(ctx, String(G.gold), x + 118, y + 15, { size: 15, bold: true, align: 'right', color: '#9fe8ff' }); }
const instName = i => (WEAPONS[i.id] || ARMORS[i.id]).name + (i.plus ? ` +${i.plus}` : '');
const itemData = id => WEAPONS[id] || ARMORS[id] || ITEMS[id];
function lrActor(cur) { const n = G.party.length; if (Input.rep('left')) { SE.cursor(); return (cur + n - 1) % n; } if (Input.rep('right')) { SE.cursor(); return (cur + 1) % n; } return cur; }
// 開場文字 INTRO 在 story.js

class TitleScene {
  constructor() { this.i = 0; this.t = 0; }
  items() { return [{ label: '新遊戲', id: 'new' }, { label: '繼續', id: 'load', dim: ![1, 2, 3, 4, 5, 6].some(s => Save.read(s)) }, { label: '快速讀取（自動存檔）', id: 'auto', dim: !Save.read('auto') }]; }
  update() {
    this.t++; if (coverPending()) return;      // 封面載好之前不接受操作，也不先放音樂
    BGM.play('title', 0.2);
    const it = this.items(); this.i = moveCursor(this.i, it.length);
    if (Input.rep('left')) { SE.cursor(); this.i = (this.i + it.length - 1) % it.length; } if (Input.rep('right')) { SE.cursor(); this.i = (this.i + 1) % it.length; }      // 有封面時選項排成一橫列
    if (Input.press('ok')) {
      const c = it[this.i]; if (c.dim) { SE.buzz(); return; } SE.ok();
      if (c.id === 'new') { newGame(); startField(INTRO); }
      else if (c.id === 'auto') { if (Save.load('auto')) startField(); }
      else Scenes.push(new SaveScene('load'));
    }
  }
  draw(ctx) {
    if (coverPending()) return drawLoading(ctx, this.t);
    if (drawCover(ctx, this.t)) return this.drawOnCover(ctx);
    drawBackdrop(ctx, 'pier', this.t * 0.3 % 2000, 3);      // 沒有封面圖（或載入失敗）時的備用標題
    ell(ctx, 320, 140, 230, 70, 'rgba(28,34,66,0.55)');
    Art.bust(ctx, 'noa', 'normal', 532, 500, 400);
    text(ctx, '燈境物語', 320, 124, { size: 54, bold: true, align: 'center', color: '#fff3c4', outline: COL.ink, ow: 8 });
    text(ctx, 'L A N T E R N   R E A L M S', 320, 168, { size: 13, bold: true, align: 'center', color: COL.gold, outline: COL.ink, ow: 4 });
    text(ctx, '— 橫向探索 × 靈光回合戰鬥　玩法雛型 —', 320, 196, { size: 12, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
    panel(ctx, 210, 262, 220, 96); drawList(ctx, 236, 274, 180, this.items(), this.i, { rh: 26, size: 16 });
    text(ctx, '↑↓ 選擇　Z / Enter 確定　X / Esc 取消', 320, 452, { size: 11, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
    const vc = Voice.credits(); if (vc.length) text(ctx, '語音　' + vc.map(c => /[:：]/.test(c) ? c : 'VOICEVOX:' + c).join('　'), 320, 470, { size: 10, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
  }
}

// 有封面圖時的標題畫面：標題放在天空的空位，選項在最下面排成一列，不擋到三個人的臉
TitleScene.prototype.drawOnCover = function (ctx) {
  const tg = ctx.createRadialGradient(336, 96, 20, 336, 96, 250); tg.addColorStop(0, 'rgba(24,22,66,0.55)'); tg.addColorStop(1, 'rgba(24,22,66,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 260);
  const bg = ctx.createLinearGradient(0, 360, 0, H); bg.addColorStop(0, 'rgba(18,16,44,0)'); bg.addColorStop(0.45, 'rgba(18,16,44,0.72)'); bg.addColorStop(1, 'rgba(18,16,44,0.92)'); ctx.fillStyle = bg; ctx.fillRect(0, 360, W, H - 360);
  text(ctx, '燈境物語', 336, 82, { size: 56, bold: true, align: 'center', color: '#fff3c4', outline: COL.ink, ow: 8 });
  text(ctx, 'L A N T E R N   R E A L M S', 336, 127, { size: 13, bold: true, align: 'center', color: COL.gold, outline: COL.ink, ow: 4 });
  text(ctx, '— 橫向探索 × 靈光回合戰鬥　玩法雛型 —', 336, 152, { size: 12, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
  const it = this.items(), ws = it.map(c => 34 + c.label.length * 17), gap = 12; let x = (W - ws.reduce((a, b) => a + b, 0) - gap * (it.length - 1)) / 2;
  it.forEach((c, k) => {
    const sel = k === this.i, w = ws[k], y = 406 - (sel ? Math.abs(Math.sin(this.t * 0.08)) * 2 : 0);
    panel(ctx, x, y, w, 34, { r: 17, alpha: sel ? 0.96 : 0.8, fill: sel ? COL.navy2 : COL.navy, stroke: sel ? '#fff3c4' : 'rgba(230,180,80,0.6)' });
    text(ctx, c.label, x + w / 2, y + 17, { size: 16, bold: sel, align: 'center', color: c.dim ? COL.dim : sel ? '#fff3c4' : COL.cream });
    x += w + gap;
  });
  text(ctx, '←→ 選擇　Z / Enter 確定', 320, 452, { size: 11, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
  const vc = Voice.credits(); if (vc.length) text(ctx, '語音　' + vc.map(c => /[:：]/.test(c) ? c : 'VOICEVOX:' + c).join('　'), 320, 469, { size: 10, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
};

class MainMenu {
  constructor() { this.i = 0; this.overlay = true; }
  items() { return this.allItems().filter(Boolean); }
  allItems() { return [{ label: '地圖移動', help: '前往已開放的地圖或回到小屋（會回復全員）', go: () => new MapSelectScene() }, { label: '晶石', help: '裝備或升級晶石。晶石決定能用的武技、魔法與被動效果', go: () => new GemScene() }, { label: '道具', help: '查看消耗品、素材、配方與庫存裝備', go: () => new ItemScene() }, { label: '裝備', help: '更換武器、防具、飾品', go: () => new EquipScene() }, TACTICS_ON && { label: '戰術', help: '設定最多 3 個戰術。戰鬥中輪到隊長時可用 ←→ 切換', go: () => new TacticsScene() }, { label: '狀態', help: '查看能力值、熟練度與已學會的技能', go: () => new StatusScene() }, { label: '手記', help: '點燈人手記：這個世界、戰鬥的要點，還有遇過的怪物', go: () => new JournalScene() }, { label: '存檔', help: '把目前進度寫入存檔格', go: () => new SaveScene('save') }, { label: '讀檔', help: '讀取存檔', go: () => new SaveScene('load') }, { label: '設定', help: '調整戰鬥演出的速度', go: () => new SettingsScene() }, { label: '回標題', help: '回到標題畫面（未存檔的進度會保留在自動存檔）', go: null }]; }
  update() {
    const it = this.items(); this.i = moveCursor(this.i, it.length);
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); return; }
    if (Input.press('ok')) { SE.ok(); const c = it[this.i]; if (c.go) Scenes.push(c.go()); else Scenes.push(new ConfirmScene('要回到標題畫面嗎？', () => { Save.auto(); Scenes.reset(new TitleScene()); })); }
  }
  draw(ctx) {
    dim(ctx, 0.45); const it = this.items(); helpBar(ctx, it[this.i].help);
    Art.bust(ctx, G.party[0], 'normal', 376, 374, 322); goldBox(ctx, 500, 48);
    panel(ctx, 14, 48, 150, it.length * 26 + 18); drawList(ctx, 36, 58, 118, it, this.i, { rh: 26, size: 15 });
    partyActors().forEach((a, i) => drawStatusPanel(ctx, 12 + i * 208, 376, a));
  }
}

class MapSelectScene {
  // 開放的燈境不只一座時，←→ 切換。預設停在上次出發的那一座；新的燈境剛開放時停在新的
  constructor() {
    this.overlay = true; this.worlds = Object.keys(WORLDS).filter(worldOpen);
    const here = MAPS[G.loc.map], cur = here.hub ? (this.worlds.includes(G.sys.world) ? G.sys.world : this.worlds[this.worlds.length - 1]) : here.world;
    this.w = Math.max(0, this.worlds.indexOf(cur)); this.setWorld(); this.i = Math.max(0, this.list.indexOf(G.loc.map));
  }
  get world() { return this.worlds[this.w]; }
  setWorld() { this.list = ['hub'].concat(WORLDS[this.world].maps.filter(mapOpen)); this.i = Math.min(this.list.length - 1, 1); }
  update() {
    this.i = moveCursor(this.i, this.list.length);
    if (this.worlds.length > 1) { const d = Input.press('left') ? -1 : Input.press('right') ? 1 : 0; if (d) { SE.cursor(); this.w = (this.w + d + this.worlds.length) % this.worlds.length; this.setWorld(); } }
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); return; }
    if (Input.press('ok')) { SE.ok(); const id = this.list[this.i], m = MAPS[id]; recoverAll(); if (!m.hub) { G.sys.mana = Math.min(MAX_MANA, m.manaBase + rnd(9)); G.sys.world = m.world; } Scenes.stack = [Field]; Field.mapId = null; Field.loadRoom(id, m.entrance, m.hub ? 20 : 26, -1); }
  }
  draw(ctx) {
    const many = this.worlds.length > 1, wid = this.world, w = WORLDS[wid], kb = w.boss && (!w.bossSeen || G.sys.flags[w.bossSeen]) ? w.boss : null, kl = w.bossLabel || '掌燈人';      // bossSeen：見到那個人以前，不顯示他的強弱
    dim(ctx); helpBar(ctx, (many ? '←→ 切換燈境。' : '選擇目的地。') + '出發時全員回復，燈油也會重新添到該地圖的起始量。');
    panel(ctx, 14, 48, 612, 92);
    text(ctx, (many ? '◀ ' : '') + w.name + (many ? ' ▶' : ''), 36, 76, { size: 24, bold: true, color: w.color || COL.coral }); text(ctx, `掌燈人：${w.keeper}　星燈：${w.lantern}`, 36, 108, { size: 12, color: COL.dim });
    if (many) text(ctx, `${this.w + 1} / ${this.worlds.length}`, 36, 128, { size: 10, color: COL.dim });
    text(ctx, '燈輝（世界的價值）', 300, 70, { size: 11, color: COL.gold }); gauge(ctx, 300, 82, 200, 10, G.sys.worth[wid] / 999, COL.gold); text(ctx, worthPct(wid) + '%', 610, 86, { size: 18, bold: true, align: 'right' });
    ctx.fillStyle = COL.navy; [25, 50, 75].forEach(p => ctx.fillRect(300 + p * 2 - 1, 80, 2, 14));          // 四段的分界
    if (kb) {
      const lv = keeperLevel(wid), done = G.sys.flags['boss_' + kb]; text(ctx, done ? (w.bossLabel ? (G.sys.flags.star_ash ? '燈已經重新點亮' : '燈還沒有點亮') : '掌燈人已擊敗') : kl + '：', 300, 114, { size: 13, color: '#ffb0a0' }); if (!done) { const kx = 300 + (kl.length + 1) * 13 + 6; text(ctx, KEEPER.names[lv], kx, 114, { size: 14, bold: true, color: KEEPER.col[lv] }); text(ctx, lv ? `再擊退 ${Math.ceil((G.sys.worth[wid] - KEEPER.min[lv] * 10 + 1) / 20)} 隻會變弱` : '已經是最弱', kx + 42, 114, { size: 11, color: COL.dim }); }
      text(ctx, done ? `點亮時的燈輝 ${G.sys.glow && G.sys.glow[wid] != null ? G.sys.glow[wid] : '—'}%` : w.bossLabel ? `燈輝越低，${ENEMIES[kb].name}越弱；但點亮時這裡也越暗、星屑越少` : '燈輝越低，掌燈人越弱；但點亮時港口也越暗、星屑越少', 610, 130, { size: 10, align: 'right', color: COL.dim });
    } else { text(ctx, w.note || '', 300, 114, { size: 13, color: '#ffb0a0' }); text(ctx, '打倒的怪物越多，這一帶的燈輝越低', 610, 130, { size: 10, align: 'right', color: COL.dim }); }
    panel(ctx, 14, 150, 300, 200);
    drawList(ctx, 36, 164, 264, this.list.map(id => { const m = MAPS[id]; return { label: (G.sys.cleared[id] ? '✓ ' : '　') + m.name, right: m.hub ? '據點' : `敵Rank ${mapRank(id) + 1}` }; }), this.i, { rh: 28, size: 16 });
    const m = MAPS[this.list[this.i]]; panel(ctx, 326, 150, 300, 200);
    text(ctx, m.name, 346, 176, { size: 17, bold: true, color: '#fff3c4' });
    if (m.hub) { ['可以使用工作台製作、強化裝備，', '並查看已獲得的星燈特權。', '回到小屋時全員回復。'].forEach((l, k) => text(ctx, l, 346, 210 + k * 22, { size: 13 })); }
    else { [['起始燈油', `${m.manaBase}〜${m.manaBase + 8}`], ['起始亮度', [...new Set([lightTier(m.manaBase), lightTier(m.manaBase + 8)])].map(t => LIGHT.names[t]).join('〜')], ['燈油消耗', mapBurn(this.list[this.i]) ? `−${mapBurn(this.list[this.i])} / 回合` : '不會減少'], ['探索率', exploreRate(this.list[this.i]) + '%'], ['出沒', m.enemies.map(e => ENEMIES[e[0]].name).join('・')]].forEach((r, k) => { text(ctx, r[0], 346, 206 + k * 25, { size: 12, color: COL.gold }); text(ctx, r[1], 612, 206 + k * 25, { size: 13, align: 'right' }); }); }
    goldBox(ctx, 496, 360);
  }
}

// 設定：每一列是一個選項，←→ 切換。之後要加新的設定，在 rows() 多加一列就好
class SettingsScene {
  constructor() { this.overlay = true; this.i = 0; }
  rows() {
    return [{ label: '戰鬥演出速度', opts: BSPEED_NAME, get: () => battleSpeed(), set: v => { G.sys.bspd = v; }, help: ['角色和敵人行動時，照原本的速度演出。', '行動演出加快到大約 2 倍。下指令的時候不受影響。'] }];
  }
  update() {
    const rows = this.rows(); this.i = moveCursor(this.i, rows.length); const r = rows[this.i], n = r.opts.length, v = r.get();
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); return; }
    const d = Input.rep('left') ? -1 : (Input.rep('right') || Input.press('ok')) ? 1 : 0;
    if (d) { r.set((v + d + n) % n); SE.cursor(); }
  }
  draw(ctx) {
    dim(ctx); const rows = this.rows(), cur = rows[this.i]; helpBar(ctx, cur.help[cur.get()] + '　←→ 切換　X 返回');
    const h = 62 + rows.length * 44; panel(ctx, 90, 140, 460, h); text(ctx, '設定', 114, 166, { size: 17, bold: true, color: '#fff3c4' });
    rows.forEach((r, k) => {
      const y = 208 + k * 44, sel = k === this.i, v = r.get();
      if (sel) text(ctx, '▶', 112, y, { size: 12, color: COL.gold });
      text(ctx, r.label, 130, y, { size: 15, bold: sel });
      r.opts.forEach((o, j) => { const x = 300 + j * 116, on = j === v; rr(ctx, x, y - 15, 104, 30, 15); ctx.fillStyle = on ? COL.gold : COL.navy2; ctx.fill(); if (sel && on) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff3c4'; ctx.stroke(); } text(ctx, o, x + 52, y, { size: 15, bold: on, align: 'center', color: on ? COL.navy : COL.dim }); });
    });
  }
}
class GemScene {
  constructor() { this.overlay = true; this.mode = 'top'; this.i = 0; this.ai = 0; this.si = 0; this.ki = 0; this.ui = 0; this.msg = ''; }
  stock() { return Object.keys(G.gems).filter(g => !gemHolder(g)); }
  update() {
    const a = partyActors()[this.ai];
    if (this.mode === 'top') { this.i = moveCursor(this.i, 2); if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); } else if (Input.press('ok')) { SE.ok(); this.mode = this.i === 0 ? 'slots' : 'up'; } return; }
    if (this.mode === 'slots') {
      this.ai = lrActor(this.ai); this.si = moveCursor(this.si, GEM_SLOTS);
      if (Input.press('cancel')) { SE.cancel(); this.mode = 'top'; } else if (Input.press('ok')) { SE.ok(); this.mode = 'stock'; this.ki = 0; } return;
    }
    if (this.mode === 'stock') {
      const st = this.stock(), n = st.length + 1; this.ki = moveCursor(this.ki, n);
      if (Input.press('cancel')) { SE.cancel(); this.mode = 'slots'; }
      else if (Input.press('ok')) { SE.ok(); a.gems[this.si] = this.ki < st.length ? st[this.ki] : null; this.mode = 'slots'; }
      return;
    }
    const ids = Object.keys(G.gems); this.ui = moveCursor(this.ui, ids.length);
    if (Input.press('cancel')) { SE.cancel(); this.mode = 'top'; this.msg = ''; }
    else if (Input.press('ok')) {
      const id = ids[this.ui], d = GEMS[id], lv = G.gems[id];
      if (lv >= d.max) { SE.buzz(); this.msg = '已經是最高等級'; } else if (G.gold < d.cost[lv - 1]) { SE.buzz(); this.msg = '星屑不足'; }
      else { G.gold -= d.cost[lv - 1]; G.gems[id]++; SE.get(); this.msg = `${d.name} 升到 Lv${G.gems[id]}！`; const got = refreshGemUnlocks(); if (got.length) this.msg += `　新晶石：${got.map(g => GEMS[g].name).join('、')}`; }
    }
  }
  gemItem(g) { return { label: `◆ ${GEMS[g].name} Lv${G.gems[g]}`, color: GEM_CAT[GEMS[g].cat].color }; }
  draw(ctx) {
    dim(ctx); const a = partyActors()[this.ai]; let help = '裝備晶石：每人 4 格。升級晶石：消耗星屑提升等級。';
    goldBox(ctx, 496, 48);
    if (this.mode === 'top') { panel(ctx, 14, 48, 170, 76); drawList(ctx, 38, 60, 136, [{ label: '裝備晶石' }, { label: '升級晶石' }], this.i, { rh: 26, size: 16 }); helpBar(ctx, help); return; }
    if (this.mode === 'up') {
      const ids = Object.keys(G.gems); panel(ctx, 14, 86, 400, 380);
      drawList(ctx, 36, 100, 366, ids.map(g => { const d = GEMS[g], lv = G.gems[g], h = gemHolder(g); return { label: `◆ ${d.name} Lv${lv}` + (h ? `（${h.name}）` : ''), color: GEM_CAT[d.cat].color, right: lv >= d.max ? 'MAX' : d.cost[lv - 1], dim: lv < d.max && G.gold < d.cost[lv - 1] }; }), this.ui, { max: 14, rh: 25 });
      const d = GEMS[ids[this.ui]]; panel(ctx, 424, 86, 202, 150); text(ctx, GEM_CAT[d.cat].name + '晶石', 440, 106, { size: 11, color: GEM_CAT[d.cat].color, bold: true }); wrapText(ctx, d.desc, 440, 130, 172, 20, 13); if (d.val) text(ctx, '效果值 ' + d.val.join(' / '), 440, 218, { size: 11, color: COL.dim });
      helpBar(ctx, this.msg || 'Z：升級（右側數字為所需星屑）　X：返回'); return;
    }
    panel(ctx, 14, 86, 300, 250); drawBust(ctx, 70, 138, 40, ACTORS[a.id].look); text(ctx, a.name, 126, 122, { size: 18, bold: true }); text(ctx, `武器：${instName(a.weapon)}（${WTYPES[actorWType(a)].name}）`, 126, 148, { size: 12, color: COL.dim }); text(ctx, '◀ ▶ 切換角色', 126, 168, { size: 11, color: COL.gold });
    text(ctx, 'EQUIP', 34, 200, { size: 11, bold: true, color: COL.gold });
    drawList(ctx, 40, 214, 262, a.gems.map(g => g ? this.gemItem(g) : { label: '— — — — — —', dim: true }), this.mode === 'slots' ? this.si : -1, { rh: 28, size: 16 });
    const st = this.stock(); panel(ctx, 326, 86, 300, 380); text(ctx, 'STOCK', 346, 104, { size: 11, bold: true, color: COL.gold });
    drawList(ctx, 352, 118, 262, st.map(g => this.gemItem(g)).concat([{ label: '（卸下）', dim: true }]), this.mode === 'stock' ? this.ki : -1, { max: 13, rh: 25 });
    const cur = this.mode === 'stock' ? st[this.ki] : a.gems[this.si]; helpBar(ctx, cur ? GEMS[cur].desc : (this.mode === 'stock' ? '把這一格清空' : '空格。按 Z 從庫存選擇晶石'));
  }
}
function wrapText(ctx, s, x, y, w, lh, size, color) { ctx.font = (size || 13) + 'px ' + FONT; const o = color ? { size, color } : { size }; let line = '', yy = y; for (const ch of s) { if (ctx.measureText(line + ch).width > w) { text(ctx, line, x, yy, o); line = ch; yy += lh; } else line += ch; } if (line) text(ctx, line, x, yy, o); return yy; }

class ItemScene {
  constructor() { this.overlay = true; this.tab = 0; this.i = 0; this.pick = -1; this.msg = ''; }
  tabs() { return ['消耗品', '素材', '配方', '武器', '防具']; }
  rows() {
    switch (this.tab) {
      case 0: return G.bag.map(id => ({ label: ITEMS[id].name, right: ITEMS[id].desc, id }));
      case 1: return MAT_KEYS.map(k => ({ label: MATS[k], right: G.mats[k] + ' 個' }));
      case 2: return G.recipes.map(r => ({ label: itemData(r).name, right: 'Rank ' + itemData(r).rank }));
      case 3: return G.weapons.map(w => ({ label: instName(w), right: `攻擊 ${weaponAtk(w)}　鍛鍊Lv${w.flv}` }));
      default: return G.armors.map(w => ({ label: instName(w), right: `物防 ${armorDef(w)[0]} 魔防 ${armorDef(w)[1]}` }));
    }
  }
  update() {
    if (this.pick >= 0) {
      this.pick = moveCursor(this.pick, G.party.length);
      if (Input.press('cancel')) { SE.cancel(); this.pick = -1; }
      else if (Input.press('ok')) { const a = partyActors()[this.pick], it = ITEMS[G.bag[this.i]]; if ((it.hp && a.hp >= a.mhp) || (it.sp && a.sp >= a.msp) || it.cure) { SE.buzz(); this.msg = '現在用不到'; } else { if (it.hp) a.hp = Math.min(a.mhp, a.hp + it.hp); if (it.sp) a.sp = Math.min(a.msp, a.sp + it.sp); G.bag.splice(this.i, 1); SE.heal(); this.msg = `${a.name} 使用了 ${it.name}`; this.pick = -1; this.i = Math.max(0, Math.min(this.i, G.bag.length - 1)); } }
      return;
    }
    if (Input.rep('left')) { this.tab = (this.tab + 4) % 5; this.i = 0; SE.cursor(); } if (Input.rep('right')) { this.tab = (this.tab + 1) % 5; this.i = 0; SE.cursor(); }
    const r = this.rows(); this.i = moveCursor(this.i, r.length);
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); } else if (Input.press('ok') && this.tab === 0 && r.length) {
      const it = ITEMS[G.bag[this.i]];
      if (it.oil) {          // 燈油瓶：直接倒進隊伍的燈裡，不用選人。在小屋用不到（出發時燈油會重添）
        if (MAPS[G.loc.map].hub || G.sys.mana >= MAX_MANA) { SE.buzz(); this.msg = MAPS[G.loc.map].hub ? '在小屋用不到：出發時燈油會重新添滿' : '燈已經滿了'; }
        else { addMana(it.oil); G.bag.splice(this.i, 1); SE.heal(); this.msg = `使用了 ${it.name}（燈油 ${G.sys.mana}）`; this.i = Math.max(0, Math.min(this.i, G.bag.length - 1)); }
      } else { SE.ok(); this.pick = 0; this.msg = ''; }
    }
  }
  draw(ctx) {
    dim(ctx); helpBar(ctx, this.msg || ['戰鬥道具欄（最多 8 格，整袋直接帶進戰鬥）。Z：使用', '素材：擊退敵人或在地圖上採集取得，用於製作', '已學會的配方。可在小屋的工作台製作', '庫存中的武器', '庫存中的防具與飾品'][this.tab]);
    this.tabs().forEach((t, k) => { rr(ctx, 14 + k * 92, 48, 86, 26, 10); ctx.fillStyle = k === this.tab ? COL.gold : COL.navy; ctx.fill(); text(ctx, t, 57 + k * 92, 61, { size: 13, bold: true, align: 'center', color: k === this.tab ? COL.navy : COL.cream }); });
    const r = this.rows(); panel(ctx, 14, 82, 612, 286);
    if (r.length) drawList(ctx, 38, 96, 576, r, this.pick >= 0 ? -1 : this.i, { max: 10, rh: 26 }); else text(ctx, '（沒有東西）', 320, 220, { size: 14, align: 'center', color: COL.dim });
    if (this.tab === 0) text(ctx, `${G.bag.length} / ${MAX_BAG}`, 612, 356, { size: 11, align: 'right', color: COL.dim });
    partyActors().forEach((a, i) => drawStatusPanel(ctx, 12 + i * 208, 376, a, { active: this.pick === i }));
  }
}

class EquipScene {
  constructor() { this.overlay = true; this.ai = 0; this.si = 0; this.li = -1; }
  slots(a) { return [{ k: 'weapon', name: '武器', inst: a.weapon }, { k: 'body', name: '防具', inst: a.body }, { k: 'acc', name: '飾品', inst: a.acc }]; }
  cands(a) { const k = this.slots(a)[this.si].k; return k === 'weapon' ? G.weapons : G.armors.filter(x => ARMORS[x.id].slot === k); }
  update() {
    const a = partyActors()[this.ai];
    if (this.li >= 0) {
      const c = this.cands(a); this.li = moveCursor(this.li, c.length);
      if (Input.press('cancel')) { SE.cancel(); this.li = -1; }
      else if (Input.press('ok') && c.length) { const k = this.slots(a)[this.si].k, nw = c[this.li], pool = k === 'weapon' ? G.weapons : G.armors; pool.splice(pool.indexOf(nw), 1); if (a[k]) pool.push(a[k]); a[k] = nw; SE.get(); this.li = -1; }
      return;
    }
    this.ai = lrActor(this.ai); this.si = moveCursor(this.si, 3);
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); } else if (Input.press('ok')) { if (this.cands(a).length) { SE.ok(); this.li = 0; } else SE.buzz(); }
  }
  desc(inst) { if (!inst) return ''; const w = WEAPONS[inst.id]; if (w) return `攻擊 ${weaponAtk(inst)}` + (w.crit ? `　爆擊 ${w.crit[0]}% / +${w.crit[1]}%` : '') + `　鍛鍊Lv${inst.flv}`; const d = ARMORS[inst.id], f = armorDef(inst); return `物防 ${f[0]}　魔防 ${f[1]}` + (d.note ? `　${d.note}` : '') + `　鍛鍊Lv${inst.flv}`; }
  draw(ctx) {
    dim(ctx); const a = partyActors()[this.ai], sl = this.slots(a), c = this.cands(a);
    helpBar(ctx, this.li >= 0 ? this.desc(c[this.li]) : '◀▶ 切換角色　Z：更換裝備（武技需要對應武器系統的晶石）');
    panel(ctx, 14, 48, 300, 316); drawBust(ctx, 70, 100, 40, ACTORS[a.id].look); text(ctx, a.name, 126, 84, { size: 18, bold: true }); text(ctx, ACTORS[a.id].title, 126, 108, { size: 12, color: COL.dim });
    drawList(ctx, 40, 156, 262, sl.map(s => ({ label: `${s.name}　${s.inst ? instName(s.inst) : '—'}` })), this.li >= 0 ? -1 : this.si, { rh: 30, size: 15 });
    [['攻擊力', weaponAtk(a.weapon)], ['物理防禦', actorPDef(a)], ['魔法防禦', actorMDef(a)], ['戰鬥力', actorPower(a)]].forEach((r, k) => { text(ctx, r[0], 40, 268 + k * 22, { size: 12, color: COL.gold }); text(ctx, String(r[1]), 296, 268 + k * 22, { size: 14, align: 'right', bold: true }); });
    panel(ctx, 326, 48, 300, 316); text(ctx, '庫存', 346, 66, { size: 11, bold: true, color: COL.gold });
    if (c.length) drawList(ctx, 352, 80, 262, c.map(x => ({ label: instName(x), right: WEAPONS[x.id] ? weaponAtk(x) : armorDef(x).join('/') })), this.li, { max: 10, rh: 26 }); else text(ctx, '（沒有可更換的裝備）', 476, 200, { size: 13, align: 'center', color: COL.dim });
    partyActors().forEach((q, i) => drawStatusPanel(ctx, 12 + i * 208, 376, q, { active: i === this.ai }));
  }
}

class TacticsScene {
  constructor() { this.overlay = true; this.si = 0; this.li = -1; }
  update() {
    const own = G.sys.tactics;
    if (this.li >= 0) { this.li = moveCursor(this.li, own.length); if (Input.press('cancel')) { SE.cancel(); this.li = -1; } else if (Input.press('ok')) { const t = own[this.li], eq = G.sys.tacEquip, j = eq.indexOf(t); if (j >= 0) eq[j] = eq[this.si]; eq[this.si] = t; SE.get(); this.li = -1; } return; }
    this.si = moveCursor(this.si, 3);
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); } else if (Input.press('ok')) { SE.ok(); this.li = 0; }
  }
  draw(ctx) {
    dim(ctx); const eq = G.sys.tacEquip, own = G.sys.tactics, cur = this.li >= 0 ? own[this.li] : eq[this.si];
    helpBar(ctx, TACTICS[cur].desc);
    panel(ctx, 14, 48, 300, 150); text(ctx, '裝備中的戰術（戰鬥中輪到隊長時 ←→ 切換）', 32, 68, { size: 11, bold: true, color: COL.gold });
    drawList(ctx, 40, 84, 262, eq.map((t, k) => ({ label: `${k + 1}.　${TACTICS[t].name}`, right: k === G.sys.tac ? '使用中' : '' })), this.li >= 0 ? -1 : this.si, { rh: 30, size: 16 });
    panel(ctx, 326, 48, 300, 316); text(ctx, '持有的戰術', 346, 68, { size: 11, bold: true, color: COL.gold });
    drawList(ctx, 352, 84, 262, own.map(t => ({ label: TACTICS[t].name, right: eq.includes(t) ? 'E' : '' })), this.li, { rh: 28, size: 15 });
    panel(ctx, 14, 208, 300, 156); ['・戰術是全隊的被動陣型。', '・隊長倒下時全部失效。', '・擊敗持有戰術的頭目可以取得新戰術。'].forEach((l, k) => text(ctx, l, 32, 234 + k * 24, { size: 12 }));
  }
}

class StatusScene {
  constructor() { this.overlay = true; this.ai = 0; }
  update() { this.ai = lrActor(this.ai); if (Input.press('cancel') || Input.press('ok')) { SE.cancel(); Scenes.pop(); } }
  draw(ctx) {
    dim(ctx); const a = partyActors()[this.ai], d = ACTORS[a.id]; helpBar(ctx, '◀▶ 切換角色。沒有等級與經驗值：戰鬥中每次行動都有機會讓能力成長。');
    panel(ctx, 14, 48, 300, 418); drawBust(ctx, 74, 106, 46, d.look); text(ctx, a.name, 136, 86, { size: 20, bold: true }); text(ctx, d.title, 136, 112, { size: 12, color: COL.dim }); text(ctx, `戰鬥力 ${actorPower(a)}`, 136, 134, { size: 13, color: COL.gold });
    text(ctx, '生命', 34, 176, { size: 12, color: COL.hp }); text(ctx, `${a.hp} / ${a.mhp}`, 296, 176, { size: 15, align: 'right', bold: true }); gauge(ctx, 34, 186, 262, 5, a.hp / a.mhp, COL.hp);
    text(ctx, '精神', 34, 208, { size: 12, color: COL.sp }); text(ctx, `${a.sp} / ${a.msp}`, 296, 208, { size: 15, align: 'right', bold: true }); gauge(ctx, 34, 218, 262, 5, a.sp / a.msp, COL.sp);
    STAT_KEYS.forEach((k, i) => { const x = 34 + (i % 2) * 136, y = 248 + Math.floor(i / 2) * 26; text(ctx, STAT_NAMES[k], x, y, { size: 13, color: COL.gold }); text(ctx, String(a.stats[k]), x + 116, y, { size: 16, align: 'right', bold: true }); });
    text(ctx, '裝備', 34, 336, { size: 11, bold: true, color: COL.gold }); [a.weapon, a.body, a.acc].forEach((e, k) => text(ctx, e ? instName(e) : '—', 34, 358 + k * 20, { size: 13 }));
    text(ctx, '晶石', 170, 336, { size: 11, bold: true, color: COL.gold }); a.gems.forEach((g, k) => text(ctx, g ? `${GEMS[g].name} Lv${G.gems[g]}` : '—', 170, 358 + k * 20, { size: 13, color: g ? GEM_CAT[GEMS[g].cat].color : COL.dim }));
    panel(ctx, 326, 48, 300, 170); text(ctx, '熟練度', 346, 68, { size: 11, bold: true, color: COL.gold });
    Object.keys(a.prof).forEach((k, i) => { const x = 346 + (i % 2) * 140, y = 92 + Math.floor(i / 2) * 28, nm = WTYPES[k] ? WTYPES[k].name : EL_NAMES[k] + '魔法'; text(ctx, nm, x, y, { size: 13 }); text(ctx, 'Lv' + profLv(a, k), x + 122, y, { size: 13, align: 'right', bold: true }); gauge(ctx, x, y + 10, 122, 3, (a.prof[k] % 1000) / 1000, COL.teal); });
    panel(ctx, 326, 228, 300, 238); text(ctx, `已學會的武技（${WTYPES[actorWType(a)].name}）　靈光可學會更多`, 346, 248, { size: 11, bold: true, color: COL.gold });
    ARTS_BY_W[actorWType(a)].forEach((s, k) => { const has = a.skills.includes(s); text(ctx, has ? SKILLS[s].name : '？？？', 352, 274 + k * 24, { size: 14, color: has ? COL.cream : COL.dim }); if (has) text(ctx, `威力${SKILLS[s].pow}　精神${SKILLS[s].cost}`, 612, 274 + k * 24, { size: 11, align: 'right', color: COL.dim }); });
    const mg = usableMagic(a); if (mg.length) text(ctx, '魔法：' + mg.map(s => SKILLS[s].name).join('・'), 346, 446, { size: 12, color: '#9fc8ff' });
  }
}

class SaveScene {
  constructor(mode) { this.overlay = true; this.mode = mode; this.i = 0; this.msg = ''; this.slots = mode === 'load' ? ['auto', 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]; }
  update() {
    this.i = moveCursor(this.i, this.slots.length);
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); return; }
    if (Input.press('ok')) { const s = this.slots[this.i]; if (this.mode === 'save') { if (Save.write(s)) { SE.get(); this.msg = `已存到存檔 ${s}`; } else { SE.buzz(); this.msg = '存檔失敗（瀏覽器不允許寫入）'; } } else if (Save.read(s)) { SE.ok(); Save.load(s); startField(); } else SE.buzz(); }
  }
  draw(ctx) {
    if (!G && !drawCover(ctx, 0)) drawBackdrop(ctx, 'pier', 0, 3); dim(ctx); helpBar(ctx, this.msg || (this.mode === 'save' ? '選擇要寫入的存檔格' : '選擇要讀取的存檔（切換房間時會自動存檔）'));
    this.slots.forEach((s, k) => { const d = Save.read(s), y = 50 + k * 58, sel = k === this.i; panel(ctx, 60, y, 520, 52, { stroke: sel ? '#fff3c4' : COL.gold, fill: sel ? COL.navy2 : COL.navy }); text(ctx, s === 'auto' ? '自動存檔' : '存檔 ' + s, 82, y + 26, { size: 15, bold: true, color: sel ? '#fff3c4' : COL.gold }); if (d) { text(ctx, `${d.info.leader}　${d.info.place}`, 190, y + 18, { size: 14 }); text(ctx, `遊玩時間 ${d.info.time}` + (d.info.clear ? '　★已取得潮汐之燈' : ''), 190, y + 38, { size: 11, color: COL.dim }); d.info.party.forEach((id, j) => drawBust(ctx, 480 + j * 36, y + 26, 15, ACTORS[id].look)); } else text(ctx, '— 沒有資料 —', 190, y + 26, { size: 13, color: COL.dim }); });
  }
}

class CraftScene {
  constructor() { this.overlay = true; this.tab = 0; this.i = 0; this.msg = ''; }
  equips() { const out = []; partyActors().forEach(a => { out.push({ inst: a.weapon, w: true, owner: a.name }); out.push({ inst: a.body, w: false, owner: a.name }); if (a.acc) out.push({ inst: a.acc, w: false, owner: a.name }); }); G.weapons.forEach(i => out.push({ inst: i, w: true })); G.armors.forEach(i => out.push({ inst: i, w: false })); return out; }
  update() {
    if (Input.rep('left') || Input.rep('right')) { this.tab ^= 1; this.i = 0; this.msg = ''; SE.cursor(); }
    if (Input.press('cancel')) { SE.cancel(); Scenes.pop(); return; }
    if (this.tab === 0) {
      this.i = moveCursor(this.i, G.recipes.length);
      if (Input.press('ok')) { const id = G.recipes[this.i]; if (!canCraft(id)) { SE.buzz(); this.msg = itemData(id).name + '：素材、星屑不足，或道具欄已滿'; } else { const r = doCraft(id); SE.get(); this.msg = `製作了 ${itemData(id).name}！` + (r.up ? `　製作 Lv 提升到 ${G.sys.craftLv}（成本降低）` : ''); } }
    } else {
      const e = this.equips(); this.i = moveCursor(this.i, e.length);
      if (Input.press('ok')) { const x = e[this.i], cost = forgeCost(x.inst, x.w); if (x.inst.plus >= x.inst.flv) { SE.buzz(); this.msg = '鍛鍊 Lv 不足。在戰鬥中使用這件裝備來累積鍛鍊度'; } else if (G.gold < cost) { SE.buzz(); this.msg = '星屑不足'; } else { G.gold -= cost; x.inst.plus++; SE.get(); this.msg = `強化成功！→ ${instName(x.inst)}`; } }
    }
  }
  draw(ctx) {
    dim(ctx); helpBar(ctx, this.msg || (this.tab === 0 ? '◀▶ 切換分頁　Z：製作（兩種素材 + 星屑）' : '【鍛火之燈】鍛鍊 Lv 高於強化數的裝備可以強化 +1'));
    ['製作', '強化'].forEach((t, k) => { rr(ctx, 14 + k * 92, 48, 86, 26, 10); ctx.fillStyle = k === this.tab ? COL.gold : COL.navy; ctx.fill(); text(ctx, t, 57 + k * 92, 61, { size: 13, bold: true, align: 'center', color: k === this.tab ? COL.navy : COL.cream }); });
    goldBox(ctx, 496, 46); text(ctx, `製作 Lv${G.sys.craftLv}` + (G.sys.craftLv < 6 ? `（${G.sys.craftExp}/${CRAFT_EXP_NEED[G.sys.craftLv]}）` : ''), 484, 61, { size: 12, align: 'right', color: COL.gold });
    panel(ctx, 14, 82, 330, 384);
    if (this.tab === 0) {
      drawList(ctx, 38, 96, 294, G.recipes.map(r => ({ label: itemData(r).name, right: 'R' + itemData(r).rank, dim: !canCraft(r) })), this.i, { max: 14, rh: 25 });
      const id = G.recipes[this.i], info = recipeInfo(id), d = itemData(id); panel(ctx, 354, 82, 272, 384); text(ctx, d.name, 374, 108, { size: 18, bold: true, color: '#fff3c4' });
      const st = WEAPONS[id] ? `${WTYPES[d.type].name}　攻擊 ${d.atk}` + (d.crit ? `　爆擊 ${d.crit[0]}%/+${d.crit[1]}%` : '') : ARMORS[id] ? `${d.slot === 'acc' ? '飾品' : '防具'}　物防 ${d.def[0]}　魔防 ${d.def[1]}` : d.desc; text(ctx, st, 374, 136, { size: 12 }); if (d.note) text(ctx, d.note, 374, 156, { size: 12, color: COL.teal });
      text(ctx, '需要素材', 374, 192, { size: 11, bold: true, color: COL.gold });
      info.need.forEach(([k, n], j) => { const ok = G.mats[k] >= n; text(ctx, MATS[k], 380, 216 + j * 26, { size: 14 }); text(ctx, `${G.mats[k]} / ${n}`, 608, 216 + j * 26, { size: 14, align: 'right', bold: true, color: ok ? '#8ff0a0' : '#ff9a8a' }); });
      text(ctx, '需要星屑', 380, 276, { size: 14 }); text(ctx, `${G.gold} / ${info.cost}`, 608, 276, { size: 14, align: 'right', bold: true, color: G.gold >= info.cost ? '#8ff0a0' : '#ff9a8a' });
      text(ctx, '持有素材', 374, 318, { size: 11, bold: true, color: COL.gold }); MAT_KEYS.forEach((k, j) => { text(ctx, MATS[k], 380 + (j % 2) * 122, 342 + Math.floor(j / 2) * 22, { size: 12, color: COL.dim }); text(ctx, String(G.mats[k]), 484 + (j % 2) * 122, 342 + Math.floor(j / 2) * 22, { size: 12, align: 'right' }); });
      if (info.kind === 'item') text(ctx, `道具欄 ${G.bag.length} / ${MAX_BAG}`, 608, 440, { size: 11, align: 'right', color: COL.dim });
    } else {
      const e = this.equips(); drawList(ctx, 38, 96, 294, e.map(x => ({ label: instName(x.inst) + (x.owner ? `（${x.owner}）` : ''), right: `Lv${x.inst.flv}`, dim: x.inst.plus >= x.inst.flv })), this.i, { max: 14, rh: 25 });
      const x = e[this.i]; panel(ctx, 354, 82, 272, 384); text(ctx, instName(x.inst), 374, 108, { size: 18, bold: true, color: '#fff3c4' });
      [['強化數', '+' + x.inst.plus], ['鍛鍊 Lv', x.inst.flv], ['鍛鍊度', `${x.inst.fpts} / 1000`], [x.w ? '攻擊力' : '物防/魔防', x.w ? weaponAtk(x.inst) : armorDef(x.inst).join(' / ')], ['強化費用', forgeCost(x.inst, x.w) + ' 星屑']].forEach((r, j) => { text(ctx, r[0], 380, 146 + j * 28, { size: 13, color: COL.gold }); text(ctx, String(r[1]), 608, 146 + j * 28, { size: 14, align: 'right', bold: true }); });
      gauge(ctx, 380, 300, 228, 6, x.inst.fpts / 1000, COL.teal); wrapText(ctx, '在戰鬥中使用裝備會累積鍛鍊度（每場戰鬥每個欄位只計前 2 次）。滿 1000 時鍛鍊 Lv+1，之後就能在這裡強化。', 374, 332, 236, 20, 12);
    }
  }
}

class LanternScene {
  constructor() { this.overlay = true; this.i = 0; }
  update() { const n = Object.keys(G.sys.priv).length; this.i = moveCursor(this.i, n); if (Input.press('cancel') || Input.press('ok')) { SE.cancel(); Scenes.pop(); } }
  draw(ctx) {
    dim(ctx); helpBar(ctx, '星燈帶來的特權。擊敗各世界的掌燈人可以取得對方的星燈。');
    const ks = Object.keys(G.sys.priv); panel(ctx, 14, 48, 250, 200); text(ctx, '持有的特權', 34, 68, { size: 11, bold: true, color: COL.gold });
    drawList(ctx, 40, 84, 212, ks.map(k => ({ label: PRIVS[k].name })), this.i, { rh: 30, size: 16 });
    const p = PRIVS[ks[this.i]]; panel(ctx, 276, 48, 350, 200); text(ctx, p.name, 296, 78, { size: 19, bold: true, color: '#fff3c4' }); text(ctx, `來源：${p.owner}`, 296, 104, { size: 12, color: COL.dim }); wrapText(ctx, p.desc, 296, 136, 310, 22, 14);
    panel(ctx, 14, 258, 612, 110); text(ctx, '紀錄', 34, 278, { size: 11, bold: true, color: COL.gold });
    [['戰鬥次數', G.sys.battles], ['擊退的敵人', G.sys.kills], ['世界敵 Rank', G.sys.rank], ['紙月港燈輝', Math.floor(G.sys.worth.harbor / 10) + '%']].forEach((r, k) => { text(ctx, r[0], 40 + (k % 2) * 300, 304 + Math.floor(k / 2) * 28, { size: 13 }); text(ctx, String(r[1]), 300 + (k % 2) * 300, 304 + Math.floor(k / 2) * 28, { size: 15, align: 'right', bold: true }); });
  }
}

// 點燈人手記：左邊條目、右邊內文。怪物要打倒過才會出現
// 有些頁面會不見（journalShown）：清單裡不列出來，頁碼照原本的順序，所以會跳號
class JournalScene {
  constructor() { this.overlay = true; this.i = 0; }
  vis() { return JOURNAL.map((e, k) => k).filter(k => journalShown(JOURNAL[k])); }
  update() {
    const vis = this.vis(), cur = vis[clamp(this.i, 0, vis.length - 1)], out = Input.press('cancel') || Input.press('ok');
    if (!out) this.i = moveCursor(clamp(this.i, 0, vis.length - 1), vis.length);
    // 經文：翻開看過之後，一離開那一頁它就消失
    const e = JOURNAL[cur]; let gone = null;
    if (e.scr && (out || vis[this.i] !== cur)) { gone = readScripture(e); this.i = Math.min(this.i, this.vis().length - 1); }
    if (out) { SE.cancel(); Scenes.pop(); }
    if (gone) Scenes.push(new MessageScene(gone));
  }
  draw(ctx) {
    dim(ctx); const all = JOURNAL, vis = this.vis(), sel = vis[clamp(this.i, 0, vis.length - 1)], known = JOURNAL.map(journalKnown), foes = JOURNAL.filter(e => e.cat === 'foe');
    this.drawPages(ctx, vis, sel, known, foes);
  }
  drawPages(ctx, vis, sel, known, foes) {
    helpBar(ctx, `點燈人手記　遭遇紀錄 ${foes.filter(e => foeKnown(e.id)).length} / ${foes.length}　↑↓ 選擇　X 返回`);
    panel(ctx, 14, 48, 214, 420);
    drawList(ctx, 26, 58, 192, vis.map(k => { const e = JOURNAL[k]; return { label: journalPage(k) + '　' + (known[k] ? (e.name || ENEMIES[e.id].name) : '？？？'), right: JOURNAL_CAT[known[k] && e.tag || e.cat].name, rcolor: JOURNAL_CAT[known[k] && e.tag || e.cat].color, dim: !known[k] }; }), clamp(this.i, 0, vis.length - 1), { rh: 25, size: 14, max: 16 });
    const e = JOURNAL[sel], ok = known[sel], cat = JOURNAL_CAT[ok && e.tag || e.cat]; panel(ctx, 238, 48, 388, 420);
    text(ctx, cat.name, 258, 70, { size: 11, bold: true, color: cat.color }); text(ctx, `第 ${+journalPage(sel)} 頁`, 608, 70, { size: 11, align: 'right', color: COL.dim });
    text(ctx, ok ? (e.name || ENEMIES[e.id].name) : '？？？', 258, 96, { size: 20, bold: true, color: '#fff3c4' });
    if (!ok) { text(ctx, '還沒有遇過。', 258, 136, { size: 14, color: COL.dim }); return; }
    let y = 132; for (const para of (typeof e.text === 'function' ? e.text() : e.text).split('\n')) y = wrapText(ctx, para, 258, y, 348, 22, 14) + 30;
    // 生前的痕跡：拿到「豐穰之燈」以後，每一種怪物的那一頁最底下多一行。金色的字，不是諾雅的筆跡
    if (e.cat === 'foe' && G.sys.priv.harvest && ENEMIES[e.id].past) { const py = Math.min(y + 2, 366); ctx.fillStyle = 'rgba(244,197,66,0.35)'; ctx.fillRect(258, py - 16, 348, 1); text(ctx, '生前', 258, py, { size: 11, bold: true, color: COL.gold }); wrapText(ctx, ENEMIES[e.id].past, 296, py, 310, 20, 14, '#ffe6a0'); }
    if (e.cat === 'foe') {
      const d = ENEMIES[e.id], el = d.el || {}, seen = (G.sys.elSeen || {})[e.id] || {}, ks = Object.keys(el).filter(k => EL_NAMES[k] && el[k] !== 100 && (G.sys.priv.tide || seen[k]));
      const w = ks.filter(k => el[k] > 100).map(k => EL_NAMES[k]), r = ks.filter(k => el[k] < 100).map(k => EL_NAMES[k]);
      text(ctx, '弱點', 258, 424, { size: 11, color: COL.gold }); text(ctx, w.length ? w.join('・') : '還不清楚', 292, 424, { size: 13 });
      text(ctx, '抵抗', 258, 446, { size: 11, color: COL.gold }); text(ctx, r.length ? r.join('・') : '還不清楚', 292, 446, { size: 13 });
      text(ctx, d.mortal ? `打倒 ${(G.sys.slain || {})[e.id] || 0} 人` : `${d.human ? '交手' : '擊退'} ${(G.sys.slain || {})[e.id] || (d.boss ? 1 : 0)} 次`, 420, 446, { size: 11, color: COL.dim });
      { const lt = lightTrait(d); if (lt) text(ctx, lt.name, 420, 424, { size: 12, bold: true, color: lt.color }); }
      const k = d.boss && !d.manSize ? 0.5 : 1.3; ctx.save(); ctx.translate(556, 448); ctx.scale(k, k); shadow(ctx, 0, 2, d.boss ? 40 : 16, 0.25); drawEnemy(ctx, d.draw, 0, 0, { t: Game.frame, dir: 1 }); ctx.restore();
    }
  }
}
