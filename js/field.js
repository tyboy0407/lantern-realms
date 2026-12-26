'use strict';
// ═════════════════════════ 橫向探索 ═════════════════════════
// 地圖是「一維格子」：角色只在 x 軸一格一格移動，高度由跳躍弧線 + 每格地面高度表現。
const JUMP = (() => { const d = [], c = [0]; for (let i = 0; i < 11; i++) d.push(10); d.push(5, 4, 3, 2, 1, 0, 0, -1, -2, -3, -4, -5); for (let i = 0; i < 11; i++) d.push(-10); d.forEach(v => c.push(c[c.length - 1] + v)); return c; })();   // 固定弧線：最高 125px
const WALK_SPD = 23 / 256 * TILE, RUN_SPD = 46 / 256 * TILE;
const STAIR_TILE = { L: 3, R: 26 };

class FieldScene {
  constructor() {
    this.p = { tile: 0, px: 0, alt: 0, dir: -1, jt: -1, jbase: 0, fall: 0, dbl: false, kick: false, kicked: false, stun: 0, crouch: false, frame: 0, moving: false, inv: 0, bounce: 0 };
    this.hist = []; this.symbols = []; this.pops = []; this.fade = 0; this.placeT = 0; this.manaT = 0; this.t = 0; this.busy = 0;
    this.loadRoom(G.loc.map, G.loc.room, G.loc.x, -1, true);
  }
  get map() { return MAPS[this.mapId]; }
  loadRoom(mapId, key, tile, dir, silent) {
    const newMap = this.mapId !== mapId;
    this.mapId = mapId; this.key = key; this.room = MAPS[mapId].rooms[key]; this.g = groundOf(this.room.g); this.gd = this.g;      // gd：畫面上的地面（藤蔓擋路時 g 會多一道牆，gd 不會）
    this.vineT = 0; if (this.vineHere()) { this.g = this.gd.slice(); this.g[this.room.vine.tile] = 999; }      // 黑霧藤蔓：還沒燒掉的時候，那一格過不去
    const p = this.p; p.tile = tile; p.px = tile * TILE + 16; p.alt = this.g[tile]; p.dir = dir; p.jt = -1; p.fall = 0; p.kick = false; p.kicked = false; p.dbl = false; p.stun = 0; p.moving = false; p.target = tile;
    G.loc = { map: mapId, room: key, x: tile };
    BGM.play(this.map.bgm, 0.3);
    this.hist = []; this.pops = []; this.troop = null; this.symbols = []; this.chestSym = null; this.bodies = [];      // bodies：這個房間裡被打倒的人。離開房間以前，他們都躺在那裡
    this.seed = (key.charCodeAt(0) * 31 + key.charCodeAt(2) * 17 + mapId.length * 101) | 0;
    if (!this.map.hub) {
      G.sys.explored[mapId + ':' + key] = true;
      this.genSymbols(); this.genPickups();
      if (this.room.boss && !G.sys.flags['boss_' + this.room.boss]) this.symbols.push({ kind: 'boss', id: this.room.boss, px: this.room.bossX * TILE + 16, alt: 0, dir: 1, t: 0 });
    }
    if (newMap) { this.placeT = 150; if (this.map.hub) recoverAll(); }
    // 夥伴加入事件：房間有 join 而且那個人還不在隊上，進房後先播對話再加入
    this.npc = null; this.pendJoin = null;
    if (this.room.join && !G.party.includes(this.room.join) && STORY.join[this.room.join]) { const nx = clamp(p.px + (p.px > 300 ? -84 : 84), 40, ROOM_TILES * TILE - 40); this.pendJoin = this.room.join; this.npc = { id: this.room.join, px: nx, alt: this.g[clamp(Math.round((nx - 16) / TILE), 0, ROOM_TILES - 1)], dir: nx < p.px ? 1 : -1 }; this.symbols = []; this.troop = null; this.busy = 26; }
    // 一次性的劇情事件：房間有 event，而且還沒發生過
    this.pendEv = null;
    this.evFoes = null;
    { const id = [].concat(this.room.event || []).find(i => { const e = STORY.events[i]; return e && !G.sys.flags['ev_' + i] && (!e.need || e.need()); }), ev = id && STORY.events[id];      // event 可以是一串：照順序，一次進房只發生一個
      if (ev && ev.foes) this.evFoes = ev.foes.map((f, i) => ({ id: f, px: (11 + i * 3) * TILE + 16, t: rnd(100) }));
      if (ev && !this.pendJoin) { const nx = clamp(p.px + (p.px > 300 ? -96 : 96), 40, ROOM_TILES * TILE - 40); this.pendEv = id; this.npc = ev.look ? { look: ev.look, scale: ev.scale, pose: ev.pose, weapon: ev.weapon, px: nx, alt: this.g[clamp(Math.round((nx - 16) / TILE), 0, ROOM_TILES - 1)], dir: nx < p.px ? 1 : -1 } : null; this.symbols = []; this.troop = null; this.busy = 26; } }
    // 第二章開頭：打倒薇菈之後第一次回到小屋，公會的信到了，緹可在門口等
    this.pendCh2 = !!(this.map.hub && G.sys.flags.boss_vela && !G.sys.flags.ch2_start);
    if (this.pendCh2) { this.busy = 30; if (!G.party.includes('tico')) this.npc = { id: 'tico', px: p.px - 96, alt: 0, dir: 1 }; }
    // 第三章開頭：守住熔爐之燈之後第一次回到小屋，公會的板車來接人
    this.pendCh3 = !!(this.map.hub && G.sys.flags.star_coal && !G.sys.flags.ch3_start && !this.pendCh2);
    if (this.pendCh3) { this.busy = 30; this.npc = { look: NPC_LOOK.guide, px: p.px - 96, alt: 0, dir: 1 }; }
    this.shop = this.room.type === 'shop' ? { px: 15 * TILE + 16, kind: this.room.shop || 'oil' } : null;      // kind：oil 潮巷的燈油店／street 煤鐘城的燈油街
    if (!silent) { this.fade = 12; Save.auto(); }
    this.camX = this.camTarget();
  }
  camTarget() { return clamp(this.p.px - 320, 0, ROOM_TILES * TILE - W); }
  neighbor(dx, dy) { const [x, y] = this.key.split(',').map(Number), k = (x + dx) + ',' + (y + dy); return this.map.rooms[k] ? k : null; }

  // ───────── 敵人符號的生成（每次進房間重新生成，離開再進來就會重生） ─────────
  genSymbols() {
    const r = this.room, m = this.map;
    if (r.type === 'entrance' || r.type === 'treasure' || r.type === 'boss' || r.type === 'shop' || r.type === 'event') return;
    if (!chance(99)) return;
    let n = 1; if (chance(50)) { n++; if (chance(20)) n++; } n = Math.min(n, G.party.length, 3);
    if (rnd(100) === 0) { this.chestSym = { px: (12 + rnd(6)) * TILE + 16 }; return; }                 // 隨機寶箱
    if (rnd(8) === 0 && !Game.noEmpty) return;                                                        // 空房
    let troop = [];
    if (rnd(Math.max(120 - G.sys.kills, 5)) === 0) troop = ['lucky'];                                 // 稀有敵
    else {
      const list = m.enemies.filter(([id]) => !(ENEMIES[id].until && G.sys.flags[ENEMIES[id].until]));      // until：那個旗標成立以後就不再出現（休戰後的獵人）
      const tot = list.reduce((s, e) => s + e[1], 0); for (let i = 0; i < n; i++) { let x = rnd(tot); for (const [id, w] of list) { if (x < w) { troop.push(id); break; } x -= w; } }
      if (troop.some(id => ENEMIES[id].mortal)) { const h = !!ENEMIES[troop[0]].mortal; troop = troop.filter(id => !!ENEMIES[id].mortal === h); }      // 獵人只跟獵人一組，不會和怪物站在一起
    }
    this.troop = troop;
    let lo = 8, hi = 21; const st = r.stairs || {}; const L = st.up === 'L' || st.down === 'L', R = st.up === 'R' || st.down === 'R';
    if (L && R) { lo = 13; hi = 16; } else if (L) lo = 14; else if (R) hi = 15;
    const xs = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    troop.forEach((id, i) => { const d = ENEMIES[id], tx = xs[i % xs.length]; this.symbols.push({ kind: 'enemy', id, px: tx * TILE + 16, alt: d.map.fly ? 40 + rnd(30) : this.g[tx], dir: 1, t: rnd(100), fast: chance(5), wait: 30 + rnd(40), hop: -1, hx: 0 }); });
  }
  // 採集點：每房最多 5 個，浮在空中要用跳的；採過後依累計戰鬥數再生
  genPickups() {
    const id = this.mapId + ':' + this.key; let st = G.sys.rooms[id];
    if (!st) {
      st = G.sys.rooms[id] = { picks: [] }; const n = this.room.type === 'boss' ? 0 : this.room.rich ? 5 : 2 + rnd(3), bias = this.map.matBias;
      for (let i = 0; i < n; i++) { const kind = chance(35) ? 'dust' : bias[Math.min(bias.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * bias.length))]; st.picks.push({ tx: 2 + rnd(26), h: rnd(6), kind, taken: null }); }
    } else for (const pk of st.picks) { if (pk.taken != null) { const since = G.sys.battles - pk.taken; if (since > 0 && chance(50) && chance(Math.min(100, since * 20))) pk.taken = null; } }
    this.picks = st.picks;
  }
  pickAlt(pk) { return this.g[pk.tx] + 22 + pk.h * 26; }

  // ───────── 更新 ─────────
  update() {
    this.t++; G.sys.frames++;
    BGM.play(this.map.bgm, 0.5);                 // 戰鬥結束回到地圖時接回場景音樂（已經在放就不會重來）
    if (this.fade > 0) this.fade--;
    if (this.placeT > 0) this.placeT--;
    this.pops.forEach(q => q.t++); this.pops = this.pops.filter(q => q.t < 60);
    if (this.vineT > 0) this.vineT--;
    if (this.busy > 0) { this.busy--; return; }
    if (this.pendJoin) { const id = this.pendJoin; this.pendJoin = null; this.busy = 2; Scenes.push(new MessageScene(STORY.join[id](), () => { this.npc = null; joinParty(id); SE.get(); this.popAt(clamp(this.p.px, 110, ROOM_TILES * TILE - 110), this.p.alt + 70, ACTORS[id].name + ' 加入了隊伍！', COL.gold); Save.auto(); })); return; }
    if (this.pendEv && STORY.events[this.pendEv].battle) { const id = this.pendEv, ev = STORY.events[id]; this.pendEv = null; this.busy = 2; Scenes.push(new MessageScene(ev.lines(), () => this.startBattle(ev.battle.slice(), false, null, id))); return; }
    if (this.pendEv) { const id = this.pendEv, ev = STORY.events[id]; this.pendEv = null; this.busy = 2; Scenes.push(new MessageScene(ev.lines(), () => { G.sys.flags['ev_' + id] = true; if (ev.done) { ev.done(); SE.heal(); } if (ev.got) { SE.get(); this.popAt(clamp(this.p.px, 110, ROOM_TILES * TILE - 110), this.p.alt + 70, ev.got, COL.gold); } Save.auto(); })); return; }
    if (this.pendCh2) {
      this.pendCh2 = false; this.busy = 2; const had = G.party.includes('tico');
      Scenes.push(new MessageScene(STORY.ch2Start(), () => {
        G.sys.flags.ch2_start = true; this.npc = null; let more = STORY.ch2Open();
        if (!had) { catchUp('tico'); joinParty('tico'); SE.get(); this.popAt(this.p.px, this.p.alt + 70, '緹可 加入了隊伍！', COL.gold); more = STORY.ch2Joined().concat(more); }
        Scenes.push(new MessageScene(more, () => Save.auto()));
      })); return;
    }
    if (this.pendCh3) {
      this.pendCh3 = false; this.busy = 2;
      Scenes.push(new MessageScene(STORY.ch3Start(), () => { G.sys.flags.ch3_start = true; this.npc = null; Scenes.push(new MessageScene(STORY.ch3Open(), () => Save.auto())); })); return;
    }
    const p = this.p, hub = !!this.map.hub, ground = p.jt < 0 && p.fall === 0 && !p.kick;
    if (p.inv > 0) p.inv--;
    // 選單 / 模式切換 / 全回復
    if (Input.press('cancel') && ground && !p.moving && !p.crouch) { SE.ok(); Scenes.push(new MainMenu()); return; }
    if (Input.press('shift')) { G.sys.dash = !G.sys.dash; SE.cursor(); this.popAt(p.px, p.alt + 70, G.sys.dash ? '奔跑模式' : '步行模式', COL.gold); }
    if (Input.press('ctrl')) this.fullHeal();
    this.updatePlayer();
    if (hub) { this.updateHub(); }
    else {
      this.updateSymbols(); this.checkPickups(); this.checkStairs(); this.checkChest();
    }
    G.loc.x = this.curTile();
    this.hist.push({ px: p.px, alt: p.alt, dir: p.dir, pose: this.pose() }); if (this.hist.length > 70) this.hist.shift();
    this.camX += (this.camTarget() - this.camX) * 0.25;
  }
  fullHeal() {
    if (this.map.hub) return;
    const hurt = partyActors().some(a => a.hp < a.mhp);
    if (G.sys.mana < 10 || !hurt) { SE.buzz(); this.popAt(this.p.px, this.p.alt + 70, G.sys.mana < 10 ? '燈油不足' : '生命已滿', '#c8c8e8'); return; }
    G.sys.mana -= 10; partyActors().forEach(a => a.hp = a.mhp); SE.heal(); this.popAt(this.p.px, this.p.alt + 70, '全員回復！（燈油 −10）', '#8ff0a0');
  }
  popAt(px, alt, s, color) { this.pops.push({ px, alt, s, color: color || '#fff', t: 0 }); }
  pose() { const p = this.p; return p.kick ? 'kick' : (p.jt >= 0 || p.fall) ? 'jump' : p.crouch ? 'crouch' : p.moving ? (G.sys.dash ? 'run' : 'walk') : 'stand'; }
  curTile() { return clamp(Math.round((this.p.px - 16) / TILE), 0, ROOM_TILES - 1); }

  updatePlayer() {
    const p = this.p, g = this.g; p.frame++;
    if (p.stun > 0) { p.stun--; return; }
    const air = p.jt >= 0 || p.fall > 0 || p.kick;
    // 俯衝踢：空中按 Z 或 ↓（需要「躍動的祝福」）
    if (air && !p.kick && !p.kicked && G.sys.priv.leap && (Input.press('ok') || Input.press('down'))) { p.kick = true; p.kicked = true; p.jt = -1; p.fall = 0; p.kt = 0; SE.jump(); }
    if (p.kick) {
      p.alt -= 16; p.kt++;
      const nx = p.px + p.dir * TILE / 3, nt = clamp(Math.round((nx - 16) / TILE), 0, ROOM_TILES - 1);
      if (nx > 16 && nx < ROOM_TILES * TILE - 16 && g[nt] <= p.alt + 16) p.px = nx;
      const ct = this.curTile(); if (p.alt <= g[ct]) { p.alt = g[ct]; p.kick = false; p.kicked = false; p.dbl = false; p.tile = p.target = ct; p.px = ct * TILE + 16; p.stun = 12; p.moving = false; SE.hit(); }
      return;
    }
    // 彈開（踢中敵人後向後彈 3 格）
    if (p.bounce > 0) { p.bounce--; const nx = p.px - p.dir * 6; if (nx > 16 && nx < ROOM_TILES * TILE - 16) p.px = nx; if (p.bounce === 0) { const ct = this.curTile(); p.tile = p.target = ct; p.px = ct * TILE + 16; p.kicked = false; p.dbl = false; if (p.alt > g[ct]) p.fall = 1; else p.alt = g[ct]; } return; }
    // 左右移動：一格一格走，移動途中不接受新的左右輸入
    const atTile = Math.abs(p.px - (p.target * TILE + 16)) < 0.01;
    if (atTile) {
      p.tile = p.target; p.moving = false;
      p.crouch = !air && Input.hold('down') && !this.stairDown();
      if (!p.crouch) {
        const d = Input.hold('left') ? -1 : Input.hold('right') ? 1 : 0;
        if (d) { p.dir = d; const nt = p.tile + d; if (nt < 0 || nt >= ROOM_TILES) this.edge(d); else if (g[nt] <= p.alt + 24) { p.target = nt; p.moving = true; } }
      }
    }
    if (p.moving) { const tx = p.target * TILE + 16, sp = G.sys.dash ? RUN_SPD : WALK_SPD; p.px += clamp(tx - p.px, -sp, sp); }
    // 跳躍（↑ 或 A）：固定弧線；按住會在落地後連跳
    const ct = this.curTile(), gh = g[ct];
    if (!air && !p.crouch && (Input.hold('up') || Input.hold('a'))) { p.jt = 0; p.jbase = p.alt; p.dbl = false; SE.jump(); }
    else if (air && p.jt >= 0 && !p.dbl && G.sys.priv.leap && (Input.press('up') || Input.press('a')) && p.jt > 4) { p.jt = 0; p.jbase = p.alt; p.dbl = true; SE.jump(); }   // 二段跳
    else if (p.fall > 0 && !p.dbl && G.sys.priv.leap && (Input.press('up') || Input.press('a'))) { p.jt = 0; p.jbase = p.alt; p.dbl = true; p.fall = 0; SE.jump(); }
    if (p.jt >= 0) {
      p.jt++; const prev = p.alt; p.alt = p.jbase + JUMP[Math.min(p.jt, JUMP.length - 1)];
      if (p.alt < prev && p.alt <= gh) { p.alt = gh; p.jt = -1; p.dbl = false; p.kicked = false; }
      else if (p.jt >= JUMP.length - 1) { p.jt = -1; if (p.alt > gh) p.fall = 10; else { p.alt = gh; p.dbl = false; p.kicked = false; } }
    } else if (p.fall > 0) { p.alt -= p.fall; p.fall = Math.min(14, p.fall + 1); if (p.alt <= gh) { p.alt = gh; p.fall = 0; p.dbl = false; p.kicked = false; } }
    else if (p.alt !== gh) { if (p.alt - gh >= 25) p.fall = 2; else p.alt = gh; }      // 小段差直接走過；大段差落下
  }
  edge(d) {
    const nk = this.neighbor(d, 0);
    if (this.map.hub) { if (d < 0) this.openMapSelect(); return; }
    if (this.relightHere()) { if (!this.asked) { this.asked = true; this.busy = 10; Scenes.push(new MessageScene(STORY.relitWait(), () => { this.asked = false; this.busy = 14; })); } return; }
    if (nk) { this.loadRoom(this.mapId, nk, d < 0 ? ROOM_TILES - 1 : 0, d); return; }
    if (this.room.type === 'entrance' && d > 0 && !this.asked) { this.asked = true; Scenes.push(new ConfirmScene('要離開這裡，回到點燈人小屋嗎？', () => { this.asked = false; this.goHub(); }, () => { this.asked = false; this.busy = 10; })); }
  }
  goHub(msg) { this.loadRoom('hub', '0,0', 20, -1); recoverAll(); if (msg) Scenes.push(new MessageScene(msg)); }
  openMapSelect() { if (this.asked) return; SE.ok(); Scenes.push(new MapSelectScene()); }
  stairDown() { const s = this.room.stairs; return s && s.down && Math.abs(this.p.tile - STAIR_TILE[s.down]) <= 1; }
  stairUp() { const s = this.room.stairs; return s && s.up && Math.abs(this.p.tile - STAIR_TILE[s.up]) <= 1; }
  checkStairs() {
    const p = this.p; if (p.jt >= 0 || p.fall || p.kick) return;
    if (this.stairUp() && Input.press('ok')) { SE.ok(); this.loadRoom(this.mapId, this.neighbor(0, -1), STAIR_TILE[this.room.stairs.up], p.dir); }
    else if (this.stairDown() && Input.press('down')) { SE.ok(); this.loadRoom(this.mapId, this.neighbor(0, 1), STAIR_TILE[this.room.stairs.down], p.dir); }
  }
  checkPickups() {
    const p = this.p;
    for (const pk of this.picks) {
      if (pk.taken != null) continue; const a = this.pickAlt(pk);
      if (Math.abs(p.px - (pk.tx * TILE + 16)) < 22 && a >= p.alt - 10 && a <= p.alt + 54) {
        pk.taken = G.sys.battles; const r = mapRank(this.mapId) + 1; SE.get();
        if (pk.kind === 'dust') { G.gold += r * 3; this.popAt(pk.tx * TILE + 16, a + 20, `星屑 +${r * 3}`, '#9fe8ff'); }
        else { addMat(pk.kind, r); this.popAt(pk.tx * TILE + 16, a + 20, `${MATS[pk.kind]} +${r}`, '#ffe9a8'); }
      }
    }
  }
  checkChest() {
    const p = this.p; if (!Input.press('ok') || p.jt >= 0 || p.fall) return;
    if (this.shop && Math.abs(p.px - this.shop.px) < 56) { this.oilShop(); return; }
    if (this.nearVine()) { this.burnVine(); return; }
    if (this.nearRelight()) { this.relight(); return; }
    if (this.pageHere() && Math.abs(p.px - (14 * TILE + 16)) < 44) { const n = this.room.page; G.sys.pages[n] = 1; SE.get(); Scenes.push(new MessageScene(STORY.pageGet(n), () => Save.auto())); return; }
    if (this.room.chest && !G.sys.chests[this.room.chest] && this.nearChest()) {
      const c = CHESTS[this.room.chest]; G.sys.chests[this.room.chest] = true; G.gold += c.gold; const got = c.recipes.filter(r => !G.recipes.includes(r)); got.forEach(r => G.recipes.push(r)); SE.get();
      Scenes.push(new MessageScene([c.text + `\n獲得星屑 ${c.gold}！`, '學會了新的配方：\n' + got.map(r => (WEAPONS[r] || ARMORS[r] || ITEMS[r]).name).join('、')]));
    } else if (this.chestSym && Math.abs(p.px - this.chestSym.px) < 44) {
      const pool = Object.keys(RECIPES).filter(r => !G.recipes.includes(r) && (WEAPONS[r] || ARMORS[r] || ITEMS[r]).rank <= mapRank(this.mapId) + 1); this.chestSym = null; SE.get();
      if (pool.length) { const r = pick(pool); G.recipes.push(r); Scenes.push(new MessageScene(`打開了漂流寶箱！\n學會了配方：${(WEAPONS[r] || ARMORS[r] || ITEMS[r]).name}`)); }
      else { G.gold += 80; Scenes.push(new MessageScene('打開了漂流寶箱！\n獲得星屑 80！')); }
    }
  }

  // 地上的經文：房間的事件都發生過之後才撿得到
  pageHere() { const n = this.room.page; return !!n && !(G.sys.pages || (G.sys.pages = {}))[n] && !this.evFoes && !this.pendEv && (!this.room.boss || !!G.sys.flags['boss_' + this.room.boss]); }
  // 黑霧藤蔓：房間有 vine 而且還沒燒掉。靠近按 Z：有「分火」就燒掉，沒有就只能看
  vineHere() { const v = this.room.vine; return !!v && !G.sys.flags['vine_' + v.id]; }
  nearVine() { const v = this.room.vine; return this.vineHere() && !this.vineT && Math.abs(this.p.px - (v.tile * TILE + 16)) < 76; }
  burnVine() {
    const v = this.room.vine;
    if (!G.sys.priv.fire) { SE.buzz(); Scenes.push(new MessageScene(STORY.vineLocked())); return; }
    this.vineT = 50; this.busy = 50; SE.tone(196, 0.5, 'sawtooth', 0.06, 420); G.sys.flags['vine_' + v.id] = true; this.g = this.gd;
    this.popAt(this.p.px, 90, '分火——藤蔓燒掉了', '#ffd678'); Save.auto();      // 藤蔓貼著房間邊緣，字標在主角頭上才不會被切掉
  }
  nearChest() { const p = this.p; return Math.abs(p.px - (14 * TILE + 16)) < 44 && Math.abs(p.alt - this.g[14]) < 30; }
  // 燈油店：第一次免費添滿，之後用星屑換燈油
  oilShop() {
    SE.ok(); const f = G.sys.flags, S = OIL_SHOP, x = this.shop.px, street = this.shop.kind === 'street', T = street ? STORY.street : STORY.oilShop;
    if (!street && !f.ev_oilshop) { Scenes.push(new MessageScene(STORY.oilShop.first(), () => { f.ev_oilshop = true; G.sys.mana = Math.max(G.sys.mana, S.first); SE.get(); this.popAt(x, 80, '燈油添滿了', COL.gold); Save.auto(); })); return; }
    const opts = [
      { label: `添燈油（+${S.add}）`, right: `${S.cost} 星屑`, go: () => {
        if (G.sys.mana >= S.cap) { Scenes.push(new MessageScene(T.full())); return; }
        if (G.gold < S.cost) { Scenes.push(new MessageScene(T.poor())); return; }
        G.gold -= S.cost; addMana(S.add); SE.get(); this.popAt(x, 80, `燈油 +${S.add}`, COL.gold);
      } },
      { label: '買燈油瓶（帶著走）', right: `${S.bottle} 星屑`, go: () => {
        if (G.bag.length >= MAX_BAG) { Scenes.push(new MessageScene(T.bagFull())); return; }
        if (G.gold < S.bottle) { Scenes.push(new MessageScene(T.poor())); return; }
        G.gold -= S.bottle; G.bag.push('i_oil'); SE.get(); this.popAt(x, 80, '買了燈油瓶', COL.gold);
      } }
    ];
    // 燈油街的湯：生命、精神回滿
    if (street) opts.push({ label: '喝一碗熱湯（全員回復）', right: `${OIL_STREET.soup} 星屑`, go: () => {
      if (G.gold < OIL_STREET.soup) { Scenes.push(new MessageScene(T.poor())); return; }
      G.gold -= OIL_STREET.soup; healParty(); SE.heal(); Scenes.push(new MessageScene(T.soup()));
    } });
    opts.push({ label: '離開' });
    Scenes.push(new ChoiceScene(`${street ? '燈油街' : '燈油店'}　持有星屑 ${G.gold}`, opts));
  }

  // ───────── 敵人符號 ─────────
  updateSymbols() {
    const p = this.p, g = this.g;
    for (const s of this.symbols) {
      s.t++; const dx = p.px - s.px; s.dir = dx >= 0 ? 1 : -1;
      // 還沒發現人的時候東張西望；第一次看到人會跳一下、頭上冒驚嘆號。轉身要花幾格（face 從 −1 滑到 1）
      const chasing = s.kind !== 'boss' && ENEMIES[s.id].map.route === 'approach' && s.wait <= 0;
      if (s.alert > 0) s.alert--; if (!s.seen && s.kind !== 'boss' && (Math.abs(dx) < 210 || chasing) && s.t > 20) { s.seen = true; s.alert = 34; s.wait = Math.max(s.wait || 0, 26); }
      if (!s.seen && s.kind !== 'boss') s.dir = (s.t + (s.look == null ? (s.look = rnd(300)) : s.look)) % 300 < 170 ? 1 : -1;
      s.face = s.face == null ? s.dir : s.face + clamp(s.dir - s.face, -0.22, 0.22);
      if (s.kind === 'boss') { if (Math.abs(dx) <= 96 && p.jt < 0 && !p.fall && !p.kick) { this.startBoss(s); return; } continue; }
      const d = ENEMIES[s.id].map, spd = d.spd * (s.fast ? 2.2 : 1);
      let mv = 0;
      if (d.route === 'approach') { if (s.wait > 0) s.wait--; else if (Math.abs(dx) > 6) mv = Math.sign(dx) * spd; }
      else if (d.route === 'flee') { if (G.sys.dash && Math.abs(dx) < 230) mv = -Math.sign(dx) * spd; }
      else if (d.route === 'hop') { if (s.hop < 0) { if (--s.wait <= 0) { s.hop = 0; s.hx = Math.sign(dx) * TILE / 20; } } else { s.hop++; mv = s.hx; if (s.hop >= 20) { s.hop = -1; s.wait = 50 + rnd(60); } } }
      s.mvk = (s.mvk || 0) + ((mv ? Math.sign(mv) * s.dir * Math.min(1, Math.abs(mv) / 1.2) : 0) - (s.mvk || 0)) * 0.15;      // 正在往前移動的程度，畫的時候身體會前傾
      if (mv) { const nx = s.px + mv, nt = Math.round((nx - 16) / TILE); if (d.route === 'flee' && (nt < 0 || nt >= ROOM_TILES)) { s.dead = true; continue; } if (nt >= 0 && nt < ROOM_TILES && (d.fly || g[nt] <= s.alt + 24 || s.hop >= 0)) s.px = nx; }
      const st = clamp(Math.round((s.px - 16) / TILE), 0, ROOM_TILES - 1);
      if (d.fly) { const tg = Math.max(g[st] + 34, 40 + p.alt * 0.6); s.alt += (tg - s.alt) * 0.03; }
      else s.alt = g[st] + (s.hop >= 0 ? Math.sin(s.hop / 20 * Math.PI) * 26 : 0);
      // 接觸判定（含高度，所以可以跳過敵人）
      if (p.inv <= 0 && Math.abs(dx) < d.hit[0] - 6 && Math.abs((p.alt + 16) - (s.alt + 14)) < d.hit[1]) { this.touch(s); return; }
    }
    this.symbols = this.symbols.filter(s => !s.dead);
  }
  touch(s) {
    const p = this.p, d = ENEMIES[s.id];
    if (p.kick) {
      // 踢中：我方平均戰鬥力高於對方就直接擊退，否則取得先制
      const ep = d.power * (0.6 + 0.2 * enemyRank(this.mapId, s.id));
      if (partyPower() > ep && !d.human) {       // 人不會被一腳踢散：踢中只是搶到先機
        s.dead = true; this.symbols = this.symbols.filter(x => x !== s); const r = enemyRank(this.mapId, s.id); G.gold += r * 5; G.sys.kills++; worthDown(this.map.world, 20);
        this.popAt(s.px, s.alt + 40, `擊退！星屑 +${r * 5}`, '#9fe8ff'); SE.hit(); p.kick = false; p.bounce = 16; p.jt = -1; p.fall = 0;
        if (this.troop) { const i = this.troop.indexOf(s.id); if (i >= 0) this.troop.splice(i, 1); }
        return;
      }
      p.kick = false; p.kicked = false; const ct = this.curTile(); p.tile = p.target = ct; p.px = ct * TILE + 16; p.alt = this.g[ct];
      this.startBattle(this.troop.slice(), true); return;
    }
    this.startBattle(this.troop.slice(), false);
  }
  startBattle(troop, pre, boss, ev) {
    const p = this.p; p.jt = -1; p.fall = 0; p.moving = false; p.target = p.tile = this.curTile(); p.px = p.tile * TILE + 16; p.alt = this.g[p.tile];
    Scenes.push(new BattleScene({ troop, mapId: this.mapId, pre, bg: this.room.bg || this.map.bg, camX: this.camX, seed: this.seed, noEscape: !!ev, onEnd: (res, info) => this.afterBattle(res, info, boss, ev) }));
  }
  startBoss(s) {
    const id = s.id, d = ENEMIES[id];
    const lines = id === 'bell' ? STORY.bellBefore() : id === 'lampgran' ? STORY.lampBefore() : id === 'boiler' ? STORY.boilerBefore() : id === 'deacon' ? STORY.deaconBefore() : id === 'priest' ? STORY.priestBefore() : id === 'millguard' ? STORY.millBefore() : id === 'gale' ? STORY.galeBefore() : id === 'sain' ? STORY.sainBefore().concat([`（目前灰穗原的燈輝 ${worthPct('ash')}%　→　賽恩：${KEEPER.names[keeperLevel('ash')]}）`]) : STORY.velaBefore().concat([`（目前紙月港的燈輝 ${worthPct('harbor')}%　→　薇菈：${KEEPER.names[keeperLevel('harbor')]}）`]);
    this.busy = 2; Scenes.push(new MessageScene(lines, () => this.startBattle([id].concat(d.escort || []), false, id)));      // escort：跟頭目一起上的部下
  }
  afterBattle(res, info, boss, evId) {
    const world = this.map.world; this.p.inv = 70; this.busy = 6;
    if (res === 'lose') { this.goHub(STORY.lose()); return; }
    // 被打倒的人留在原地（頭目戰裡倒下的部下，躺在頭目站的地方旁邊）
    if (res === 'win') { const dead = info.ids.filter(id => ENEMIES[id].mortal), own = boss && ENEMIES[boss].mortal && dead.includes(boss), men = own ? dead.filter(id => id !== boss) : dead;
      const at = boss ? this.symbols.filter(s => s.kind === 'boss').flatMap(s => [{ px: s.px - 46 }, { px: s.px + 52 }]) : this.symbols.filter(s => s.kind === 'enemy' && ENEMIES[s.id].mortal);
      if (own) { const s = this.symbols.find(q => q.kind === 'boss'); if (s) this.bodies.push({ px: s.px, id: boss, dir: 1 }); }      // 頭目自己也是會死的人（賽恩）：倒在他站的地方
      at.forEach((s, i) => { if (i < men.length) this.bodies.push({ px: s.px, id: boss ? men[i] : s.id, dir: s.dir || 1 }); }); }
    this.symbols = this.symbols.filter(s => s.kind === 'boss' && res !== 'win'); this.troop = null;
    if (res !== 'win') return;
    { const sl = G.sys.slain || (G.sys.slain = {}); info.ids.forEach(id => { sl[id] = (sl[id] || 0) + 1; }); }      // 手記：打倒過的怪物才會有條目
    // 事件裡的戰鬥：打贏了，這個事件才算發生過
    if (evId) { const ev = STORY.events[evId]; G.sys.flags['ev_' + evId] = true; this.evFoes = null; this.busy = 2; if (ev.after) Scenes.push(new MessageScene(ev.after(), () => { if (ev.done) ev.done(); Save.auto(); })); else { if (ev.done) ev.done(); Save.auto(); } }
    // 第一次打倒人
    if (!boss && !evId && info.ids.some(id => ENEMIES[id].mortal) && !G.sys.flags.first_kill) { G.sys.flags.first_kill = true; Scenes.push(new MessageScene(STORY.firstKill(info.ids.find(id => ENEMIES[id].mortal)), () => Save.auto())); }
    if (!boss) { const n = info.ids.filter(id => !ENEMIES[id].boss && !ENEMIES[id].human).length;      // 人類敵人不算擊退數，也不扣燈輝
 G.sys.kills += n; worthDown(world, 20 * n); return; }   // 每擊破一隻雜魚：燈輝 −2%
    G.sys.flags['boss_' + boss] = true;
    if (boss === 'bell') {
      clearMap('pier'); G.sys.priv.leap = true; G.sys.flags.badge = true;          // 區域頭目不提升世界 Rank，也不扣燈輝
      Scenes.push(new MessageScene(STORY.bellAfter().concat(['獲得特權【躍動的祝福】！\n・空中再按一次 ↑ 可以二段跳\n・空中按 Z 或 ↓ 可以俯衝踢', '用俯衝踢踢中比自己弱的敵人可以直接擊退；\n踢中較強的敵人則能搶得先機。', '戰鬥中也多了【追擊】：普通攻擊命中後，\n看準目標腳下的計時條按 Z，就能再補上一刀（最多兩次）。', '棧橋的燈亮了。留在這裡的怪物，會比之前強一些。\n新地圖【潮巷】開放了！', `紙月港的燈輝還剩 ${worthPct('harbor')}%。\n擊退的怪物越多，燈輝越低，掌燈人也越弱。\n但是燈輝，也是這座港還剩下的光。`])));
    } else if (boss === 'lampgran') {
      // 區域頭目：點亮潮巷燈，得到見心之燈
      clearMap('alley'); G.sys.priv.sight = true;
      Scenes.push(new MessageScene(STORY.lampAfter().concat(['獲得特權【見心之燈】！\n提燈婆留下的燈籠，還有一點餘溫。\n・戰鬥中看得見敵人接下來的意圖', '燈火明亮時看得到招式名，微光時只看得出類型；\n昏暗以下，就什麼都看不出來了。\n想看清楚敵人，就要把燈顧好。', '新地圖【霧笛燈塔】開放了！'])));
    } else if (boss === 'vela') {
      // 掌燈人：一章結束，世界 Rank +1。點亮時剩下的燈輝決定港口有多亮、拿到多少星屑
      const pct = worthPct(world), bonus = glowReward(pct);
      clearMap('tower'); G.sys.priv.tide = true; G.sys.rank++; (G.sys.glow || (G.sys.glow = {}))[world] = pct; G.gold += bonus;
      Scenes.push(new MessageScene(STORY.velaAfter().concat(['獲得星燈【潮汐之燈】！\n・戰鬥結束後自動回復全員生命\n・戰鬥中可以預見行動順序與敵人弱點'], STORY.harborEnd(), [`點亮紙月港時，燈輝還剩 ${pct}%。\n港口的人湊了 ${bonus} 星屑給你。`], STORY.ch1End())));
    } else if (boss === 'boiler') {
      // 第二章的區域頭目：點亮外環燈
      clearMap('coal_outer');
      Scenes.push(new MessageScene(STORY.boilerAfter().concat(['外環的燈亮了。留在這裡的怪物，會比之前強一些。', '新地圖【深層礦坑】開放了！'])));
    } else if (boss === 'deacon') {
      // 深層礦坑的區域頭目（人類）：他退走，點亮礦坑燈
      clearMap('coal_mine');
      Scenes.push(new MessageScene(STORY.deaconAfter().concat(['礦坑的燈亮了。留在這裡的怪物，會比之前強一些。', '新地圖【熔爐之塔】開放了！'])));
    } else if (boss === 'priest') {
      // 第二章的結尾：守住熔爐之燈（不是點亮）。世界 Rank +1，巴頓分火，公會提高收購價
      const pct = worthPct(world), bonus = glowReward(pct), p = this.p;
      clearMap('coal_tower'); G.sys.priv.fire = true; G.sys.flags.star_coal = true; G.sys.rank++; (G.sys.glow || (G.sys.glow = {}))[world] = pct; G.gold += bonus;
      this.npc = { look: NPC_LOOK.barton, scale: 1.22, px: clamp(p.px + 96, 40, ROOM_TILES * TILE - 40), alt: 0, dir: -1 };      // 站在隊伍和燈之間（同伴跟在隊長後面，站另一邊會被擋住）
      Scenes.push(new MessageScene(STORY.priestAfter().concat([`獲得特權【分火】！\n巴頓從熔爐之燈分了一點火給你。\n・可以燒掉擋路的黑霧藤蔓（靠近後按 Z）`, '黑霧藤蔓後面，通常藏著東西。\n紙月港的【潮巷】和【霧笛燈塔】，也各有一處被它堵住的地方。'], STORY.coalDeal(pct, bonus), STORY.ch2End()), () => { this.npc = null; Save.auto(); }));
    } else if (boss === 'millguard') {
      // 第三章的區域頭目：點亮麥田燈
      clearMap('ash_field');
      Scenes.push(new MessageScene(STORY.millAfter().concat(['麥田的燈亮了。留在這裡的怪物，會比之前強一些。', '新地圖【鐵柵獵場】開放了！'])));
    } else if (boss === 'gale') {
      // 鐵柵獵場的頭目（人類）：他停手，談成休戰，點亮獵場燈。men：這一戰打倒了幾個他的部下，之後的對話會不一樣
      const men = info.ids.filter(id => id === 'hunter').length, bx = this.room.bossX * TILE + 16;
      clearMap('ash_hunt'); G.sys.flags.gale_men = men; if (men) G.sys.flags.first_kill = true;
      this.npc = { look: NPC_LOOK.gale, scale: 1.12, px: bx, alt: 0, dir: 1, pose: 'crouch', weapon: 'spear' };
      Scenes.push(new MessageScene(STORY.galeAfter(men).concat(['獵場的燈亮了。留在這裡的怪物，會比之前強一些。\n鐵柵鎮的獵人，不會再對你放箭了。', '新地圖【穀倉燈台】開放了！']), () => { this.npc = null; Save.auto(); }));
    } else if (boss === 'sain') {
      // 穀倉燈台的頭目（人類）：他死了。說出真相一。燈還是暗的，要自己走到燈前面把它點起來（relight）
      G.sys.flags.first_kill = true;
      Scenes.push(new MessageScene(STORY.sainAfter().concat(['豐穰之燈還是暗的。\n走到燈的前面，按 Z 把它點起來。']), () => { G.sys.flags.truth1 = true; Save.auto(); }));
    }
    Save.auto();
  }
  // 豐穰之燈：打倒賽恩以後、重新點亮以前。這一步不能跳過：不點，就離不開頂樓
  relightHere() { return this.room.boss === 'sain' && !!G.sys.flags.boss_sain && !G.sys.flags.star_ash; }
  nearRelight() { return this.relightHere() && Math.abs(this.p.px - (LAMP_TILE * TILE + 16)) < 84; }
  relight() {
    const world = this.map.world, pct = worthPct(world), bonus = glowReward(pct), f = G.sys.flags;
    this.busy = 70; SE.tone(196, 0.9, 'sine', 0.07, 300); SE.heal();
    f.star_ash = true; f.truth1 = true; clearMap('ash_granary'); G.sys.priv.harvest = true; G.sys.rank++; (G.sys.glow || (G.sys.glow = {}))[world] = pct; G.gold += bonus;
    Scenes.push(new MessageScene(STORY.relit(pct, bonus).concat(['獲得星燈【豐穰之燈】！\n・手記裡每一種怪物，都多了一行「生前」'], STORY.badge(), STORY.relitEnd()), () => Save.auto()));
  }

  // ───────── 據點 ─────────
  hubObjs() { return [{ tx: 2, name: '出發', hint: 'Z：選擇目的地', act: () => this.openMapSelect() }, { tx: 9, name: '工作台', hint: 'Z：製作 / 強化', act: () => Scenes.push(new CraftScene()) }, { tx: 15, name: '星燈台', hint: 'Z：查看星燈特權', act: () => Scenes.push(new LanternScene()) }]; }
  nearObj() { const p = this.p; return this.hubObjs().find(o => Math.abs(p.tile - o.tx) <= 1); }
  updateHub() { const p = this.p; if (Input.press('ok') && p.jt < 0 && !p.fall && !p.moving) { const o = this.nearObj(); if (o) { SE.ok(); o.act(); } } }

  // ───────── 繪製 ─────────
  draw(ctx) {
    const cam = Math.round(this.camX), p = this.p, hub = !!this.map.hub, th = this.room.bg || this.map.bg;
    drawBackdrop(ctx, th, cam, this.seed);
    drawBlocks(ctx, this.gd, cam, th);
    const sy = alt => GROUND_Y - alt;
    if (hub) this.drawHub(ctx, cam);
    else {
      const st = this.room.stairs || {};
      if (st.up) this.drawStair(ctx, STAIR_TILE[st.up] * TILE + 16 - cam, true); if (st.down) this.drawStair(ctx, STAIR_TILE[st.down] * TILE + 16 - cam, false);
      if (this.room.type === 'entrance') { const x = ROOM_TILES * TILE - 30 - cam; panel(ctx, x - 26, 232, 52, 22, { r: 6 }); text(ctx, 'EXIT ▶', x, 243, { size: 10, align: 'center', color: COL.gold, bold: true }); ctx.fillStyle = COL.navy; ctx.fillRect(x - 2, 254, 4, 64); }
      if (this.room.chest) this.drawChest(ctx, 14 * TILE + 16 - cam, sy(this.g[14]), !!G.sys.chests[this.room.chest]);
      if (this.chestSym) this.drawChest(ctx, this.chestSym.px - cam, sy(0), false);
      for (const pk of this.picks) { if (pk.taken != null) continue; const x = pk.tx * TILE + 16 - cam, y = sy(this.pickAlt(pk)) + Math.sin(this.t * 0.08 + pk.tx) * 3; if (pk.kind === 'dust') drawDust(ctx, x, y, 8); else this.drawMat(ctx, x, y, pk.kind); }
      for (const s of this.symbols) {
        const x = s.px - cam, y = sy(s.alt), d = ENEMIES[s.id]; shadow(ctx, x, sy(this.g[clamp(Math.round((s.px - 16) / TILE), 0, 29)]) + 2, d.boss && !d.manSize ? 40 : 14, 0.22);
        if (d.escort) d.escort.forEach((id, i) => { const ex = x + (i ? 52 : -46); shadow(ctx, ex, y + 2, 14, 0.22); drawEnemy(ctx, ENEMIES[id].draw, ex, y, { t: s.t + 40 + i * 30, dir: s.dir }); });      // 站在頭目兩邊的部下
        drawEnemy(ctx, d.draw, x, y, d.boss ? { t: s.t, dir: s.dir } : { t: s.t, dir: s.dir, turn: s.face, mv: s.mvk, alert: s.alert });
        if (s.alert > 8 && !d.boss) { const k = Math.min(1, (34 - s.alert) / 5), ay = y - enemyH(d.draw) - 10 - k * 6; text(ctx, '!', x, ay, { size: 17, bold: true, align: 'center', color: '#ffe27a', outline: COL.ink, ow: 4 }); }
        if (!d.boss) { text(ctx, d.name, x, y + 12, { size: 10, align: 'center', color: s.fast ? '#ffb0a0' : '#fff', outline: COL.ink, ow: 3 }); }
      }
    }
    if (this.room.lamp) { const lx = this.room.lampX || 25; drawLampPost(ctx, lx * TILE + 16 - cam, sy(this.g[lx]), !!G.sys.flags[this.room.lamp], this.t); }
    if (this.room.deco === 'preacher') drawPreacher(ctx, 19 * TILE + 16 - cam, sy(this.g[19]));
    for (const b of this.bodies) { const x = b.px - cam, gy = sy(this.g[clamp(Math.round((b.px - 16) / TILE), 0, ROOM_TILES - 1)]); shadow(ctx, x - 10, gy + 2, 20, 0.2); drawEnemy(ctx, b.id, x, gy, { t: 0, dir: b.dir, lie: 'down' }); }
    if (this.evFoes) for (const f of this.evFoes) { const d = ENEMIES[f.id], x = f.px - cam; shadow(ctx, x, sy(0) + 2, d.boss ? 22 : 14, 0.22); drawEnemy(ctx, d.draw, x, sy(0), { t: this.t + f.t, dir: p.px >= f.px ? 1 : -1, small: true }); }
    if (this.pageHere()) drawPage(ctx, 14 * TILE + 16 - cam, sy(this.g[14]), this.t);
    if (this.room.vine && (this.vineHere() || this.vineT > 0)) drawVine(ctx, this.room.vine.tile * TILE + 16 - cam, sy(this.gd[this.room.vine.tile]), this.t, this.vineT > 0 ? 1 - this.vineT / 50 : 0);
    if (this.shop && this.shop.kind === 'street') { const x = this.shop.px - cam; drawStreet(ctx, x, sy(0), this.t); shadow(ctx, x + 84, sy(0) + 2, 12, 0.2); drawChibi(ctx, x + 84, sy(0), NPC_LOOK.vendor, { dir: p.px < this.shop.px + 84 ? -1 : 1, frame: this.t * 0.6, pose: 'stand' }); }
    else if (this.shop) { const x = this.shop.px - cam; drawOilStall(ctx, x, sy(0), this.t); if (!G.party.includes('tico')) { shadow(ctx, x + 84, sy(0) + 2, 12, 0.2); drawChibi(ctx, x + 84, sy(0), ACTORS.tico.look, { dir: p.px < this.shop.px + 84 ? -1 : 1, frame: this.t * 0.6, pose: 'stand' }); } }
    if (this.npc) { const n = this.npc, sc = n.scale || 1; shadow(ctx, n.px - cam, sy(n.alt) + 2, 12 * sc, 0.2); drawChibi(ctx, n.px - cam, sy(n.alt), n.look || ACTORS[n.id].look, { dir: n.dir, frame: this.t * 0.6, pose: n.pose || 'stand', weapon: n.weapon, scale: sc }); }
    // 同伴（純顯示，跟著隊長的移動軌跡）
    const others = G.party.slice(1);
    others.slice().reverse().forEach((id, k) => { const i = others.length - 1 - k, h = this.hist[this.hist.length - 1 - 13 * (i + 1)]; if (!h) return; shadow(ctx, h.px - cam, sy(this.g[clamp(Math.round((h.px - 16) / TILE), 0, 29)]) + 2, 12, 0.2); drawChibi(ctx, h.px - cam, sy(h.alt), ACTORS[id].look, { dir: h.dir, frame: (this.t + i * 7) * (G.sys.dash ? 1 : 0.6), pose: h.pose === 'kick' ? 'jump' : h.pose }); });
    const px = p.px - cam; shadow(ctx, px, sy(this.g[this.curTile()]) + 2, 13);
    if (!(p.inv > 0 && Math.floor(this.t / 3) % 2)) drawChibi(ctx, px, sy(p.alt), ACTORS[G.party[0]].look, { dir: p.dir, frame: p.frame * (G.sys.dash ? 1 : 0.6), pose: this.pose() });
    // 互動提示
    let hint = null;
    if (hub) { const o = this.nearObj(); if (o) hint = o.hint; }
    else { if (this.stairUp()) hint = 'Z：上樓'; if (this.stairDown()) hint = (hint ? hint + '　' : '') + '↓：下樓'; if ((this.room.chest && !G.sys.chests[this.room.chest] && this.nearChest()) || (this.chestSym && Math.abs(p.px - this.chestSym.px) < 44)) hint = 'Z：打開寶箱'; if (this.shop && Math.abs(p.px - this.shop.px) < 56) hint = this.shop.kind === 'street' ? 'Z：逛燈油街' : 'Z：添燈油'; if (this.pageHere() && Math.abs(p.px - (14 * TILE + 16)) < 44) hint = 'Z：撿起來'; if (this.nearVine()) hint = G.sys.priv.fire ? 'Z：用分火燒掉' : 'Z：調查'; if (this.nearRelight()) hint = 'Z：點燈'; }
    if (hint) { ctx.font = 'bold 12px ' + FONT; const w = ctx.measureText(hint).width + 20; rr(ctx, px - w / 2, sy(p.alt) - 82, w, 20, 10); ctx.fillStyle = 'rgba(28,34,66,0.9)'; ctx.fill(); text(ctx, hint, px, sy(p.alt) - 72, { size: 12, bold: true, align: 'center', color: COL.gold }); }
    for (const q of this.pops) { ctx.globalAlpha = q.t < 44 ? 1 : 1 - (q.t - 44) / 16; text(ctx, q.s, q.px - cam, sy(q.alt) - q.t * 0.6, { size: 13, bold: true, align: 'center', color: q.color, outline: COL.ink, ow: 3 }); ctx.globalAlpha = 1; }
    // 燈油少的時候，跑地圖也會跟著暗下來（以隊長為中心留一圈光）
    { const ta = hub ? 0 : LIGHT.dark[lightTier(G.sys.mana)] * 0.85; this.darkA = this.darkA == null ? ta : this.darkA + (ta - this.darkA) * 0.05;
      if (this.darkA > 0.01) { const cy = sy(p.alt) - 30, g = ctx.createRadialGradient(px, cy, 60, px, cy, 430); g.addColorStop(0, 'rgba(10,8,26,0)'); g.addColorStop(1, `rgba(10,8,26,${this.darkA})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
    // 煙霧房間：只看得見身邊一小圈
    { const ts = this.room.smoke ? 1 : this.room.smokeFlag && G.sys.flags[this.room.smokeFlag] ? 0.5 : 0; this.smokeA = this.smokeA == null ? ts : this.smokeA + (ts - this.smokeA) * 0.08; if (this.smokeA > 0.02) drawSmoke(ctx, px, sy(p.alt) - 30, this.t, this.smokeA); }
    this.drawHUD(ctx, hub);
    if (this.fade > 0) { ctx.fillStyle = `rgba(16,12,30,${this.fade / 12})`; ctx.fillRect(0, 0, W, H); }
  }
  drawStair(ctx, x, up) {
    ctx.fillStyle = '#241d3a'; ctx.beginPath(); ctx.moveTo(x - 22, GROUND_Y); ctx.lineTo(x - 22, GROUND_Y - 50); ctx.quadraticCurveTo(x, GROUND_Y - 76, x + 22, GROUND_Y - 50); ctx.lineTo(x + 22, GROUND_Y); ctx.fill(); ctx.strokeStyle = COL.gold; ctx.lineWidth = 2; ctx.stroke();
    const b = Math.sin(this.t * 0.12) * 3; ctx.fillStyle = COL.gold; ctx.beginPath(); if (up) { ctx.moveTo(x, GROUND_Y - 48 + b); ctx.lineTo(x - 9, GROUND_Y - 34 + b); ctx.lineTo(x + 9, GROUND_Y - 34 + b); } else { ctx.moveTo(x, GROUND_Y - 14 + b); ctx.lineTo(x - 9, GROUND_Y - 28 + b); ctx.lineTo(x + 9, GROUND_Y - 28 + b); } ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(230,180,80,${0.25 + i * 0.12})`; ctx.fillRect(x - 14 + i * 3, GROUND_Y - 6 - i * 6, 28 - i * 6, 3); }
  }
  drawChest(ctx, x, y, open) { ctx.fillStyle = '#7a4a2a'; rr(ctx, x - 16, y - 20, 32, 20, 4); ctx.fill(); ctx.fillStyle = open ? '#5a3a22' : '#a06a3a'; rr(ctx, x - 17, y - (open ? 34 : 28), 34, 12, 5); ctx.fill(); ctx.fillStyle = COL.gold; ctx.fillRect(x - 3, y - 18, 6, 8); if (!open) ell(ctx, x, y - 26, 20, 14, `rgba(255,220,120,${0.12 + Math.sin(this.t * 0.1) * 0.06})`); }
  drawMat(ctx, x, y, k) { const c = { ore: '#9aa6b8', branch: '#a67c52', thread: '#f4f0e6', powder: '#f0b0d0', hide: '#c98f5a', oil: '#f4c542' }[k]; ell(ctx, x, y, 12, 12, 'rgba(255,255,255,0.14)'); ctx.fillStyle = c; ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.5; if (k === 'ore') { ctx.beginPath(); ctx.moveTo(x - 7, y + 5); ctx.lineTo(x - 4, y - 6); ctx.lineTo(x + 5, y - 5); ctx.lineTo(x + 8, y + 5); ctx.closePath(); } else if (k === 'branch') { ctx.beginPath(); ctx.rect(x - 8, y - 2, 16, 4); } else if (k === 'thread') { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); } else if (k === 'oil') { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 8, y + 2, x, y + 7); ctx.quadraticCurveTo(x - 8, y + 2, x, y - 8); } else { rr(ctx, x - 6, y - 6, 12, 12, 3); } ctx.fill(); ctx.stroke(); }
  drawHub(ctx, cam) {
    for (const o of this.hubObjs()) {
      const x = o.tx * TILE + 16 - cam, y = GROUND_Y;
      if (o.name === '出發') { ctx.fillStyle = '#3a2a22'; rr(ctx, x - 26, y - 84, 52, 84, 22); ctx.fill(); ctx.fillStyle = '#1f2552'; rr(ctx, x - 20, y - 78, 40, 78, 18); ctx.fill(); ell(ctx, x + 6, y - 56, 6, 6, '#fbf0cf'); ell(ctx, x + 12, y - 38, 2.5, 2.5, COL.gold); }
      if (o.name === '工作台') { ctx.fillStyle = '#6e4a34'; ctx.fillRect(x - 34, y - 30, 68, 8); ctx.fillRect(x - 30, y - 22, 6, 22); ctx.fillRect(x + 24, y - 22, 6, 22); ctx.fillStyle = '#9aa6b8'; rr(ctx, x - 18, y - 42, 22, 12, 3); ctx.fill(); ctx.fillStyle = '#b98b3a'; ctx.fillRect(x + 8, y - 44, 4, 14); ctx.fillStyle = '#dfe8f2'; ctx.fillRect(x + 4, y - 48, 12, 5); }
      if (o.name === '星燈台') { ctx.fillStyle = '#4a3a5a'; ctx.fillRect(x - 5, y - 46, 10, 46); rr(ctx, x - 16, y - 8, 32, 8, 3); ctx.fill(); ell(ctx, x, y - 62, 30, 30, `rgba(255,214,120,${0.16 + Math.sin(this.t * 0.07) * 0.05})`); ctx.fillStyle = '#ffd678'; rr(ctx, x - 11, y - 76, 22, 30, 8); ctx.fill(); ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2; ctx.stroke(); ell(ctx, x, y - 60, 5, 8, '#fff6d8'); }
      rr(ctx, x - 24, y - 105, 48, 17, 8); ctx.fillStyle = 'rgba(28,34,66,0.78)'; ctx.fill();      // 背景是圖的時候，名字要有底才看得清楚
      text(ctx, o.name, x, y - 96, { size: 11, align: 'center', color: COL.cream, outline: COL.ink, ow: 3 });
    }
  }
  drawHUD(ctx, hub) {
    if (!hub) {
      drawManaOrb(ctx, 38, 38, G.sys.mana);
      rr(ctx, 74, 10, 84, 18, 9); ctx.fillStyle = 'rgba(28,34,66,0.88)'; ctx.fill(); text(ctx, G.sys.dash ? '奔跑模式' : '步行模式', 116, 19, { size: 11, align: 'center', bold: true, color: G.sys.dash ? COL.coral : COL.teal });
      // 世界徽章：燈輝與掌燈人戰力
      const w = WORLDS[this.map.world]; panel(ctx, 8, 398, 196, 74);
      text(ctx, w.name, 22, 416, { size: 15, bold: true, color: COL.coral }); text(ctx, `敵 Rank ${mapRank(this.mapId) + 1}`, 192, 416, { size: 11, align: 'right', color: COL.dim });
      text(ctx, '燈輝', 22, 438, { size: 11, color: COL.gold }); gauge(ctx, 54, 433, 96, 9, G.sys.worth[this.map.world] / 999, COL.gold); text(ctx, worthPct(this.map.world) + '%', 192, 438, { size: 12, align: 'right', bold: true });
      text(ctx, w.bossLabel && w.boss && G.sys.flags[w.bossSeen] ? `${w.bossLabel} ${ENEMIES[w.boss].name}` : `掌燈人 ${w.keeper}`, 22, 458, { size: 11, color: COL.dim }); { const kb = w.boss && (!w.bossSeen || G.sys.flags[w.bossSeen]) ? w.boss : null, beat = kb && G.sys.flags['boss_' + kb], lv = keeperLevel(this.map.world); text(ctx, !kb ? (w.where != null ? w.where : '在塔裡') : beat ? '已擊敗' : KEEPER.names[lv], 192, 458, { size: 12, align: 'right', bold: true, color: !kb ? COL.dim : beat ? '#ffb0a0' : KEEPER.col[lv] }); }
      // 小地圖
      const m = this.map, cw = 34, ch = 21, mw = m.cols * cw + 20, mh = m.rows * ch + 34, mx = W - mw - 8, my = H - mh - 8; panel(ctx, mx, my, mw, mh);
      text(ctx, m.name, mx + 12, my + 14, { size: 11, bold: true, color: COL.gold }); text(ctx, exploreRate(this.mapId) + '%', mx + mw - 10, my + 14, { size: 10, align: 'right', color: COL.dim });
      for (const k in m.rooms) { const [gx, gy] = k.split(',').map(Number), r = m.rooms[k], x = mx + 10 + gx * cw, y = my + 26 + gy * ch, seen = G.sys.explored[this.mapId + ':' + k]; rr(ctx, x + 1, y + 1, cw - 2, ch - 2, 4); ctx.fillStyle = k === this.key ? COL.gold : seen ? 'rgba(251,243,220,0.35)' : 'rgba(251,243,220,0.08)'; ctx.fill(); if (!seen) continue; const c = k === this.key ? COL.navy : COL.cream; if (r.type === 'entrance') text(ctx, 'EXIT', x + cw / 2, y + ch / 2, { size: 8, align: 'center', bold: true, color: c }); if (r.type === 'boss') text(ctx, G.sys.flags['boss_' + r.boss] ? '✓' : '★', x + cw / 2, y + ch / 2, { size: 11, align: 'center', color: k === this.key ? COL.navy : COL.coral }); if (r.chest && !G.sys.chests[r.chest]) text(ctx, '寶', x + cw / 2, y + ch / 2, { size: 10, align: 'center', bold: true, color: c }); if (r.stairs) text(ctx, (r.stairs.up ? '▲' : '') + (r.stairs.down ? '▼' : ''), x + cw - 8, y + ch / 2, { size: 8, align: 'center', color: c }); }
    } else { panel(ctx, 8, 8, 250, 30, { r: 15 }); drawDust(ctx, 28, 23, 8); text(ctx, String(G.gold), 44, 23, { size: 14, bold: true, color: '#9fe8ff' }); text(ctx, '←→ 移動　X 選單', 246, 23, { size: 11, align: 'right', color: COL.dim }); }
    if (this.placeT > 0) { const a = Math.min(1, this.placeT / 20, (150 - this.placeT) / 14); ctx.globalAlpha = Math.max(0, a); panel(ctx, 200, 70, 240, 44, { r: 22 }); text(ctx, this.map.name, 320, 92, { size: 19, bold: true, align: 'center', color: '#fff3c4' }); ctx.globalAlpha = 1; }
  }
}
