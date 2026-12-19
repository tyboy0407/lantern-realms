'use strict';
// ═════════════════════════ 戰鬥 ═════════════════════════
// 流程：敵方先決定行動 → 我方全員輸入 → 依速度排序逐一執行 → 回合結束處理
class Battler {
  constructor(side) { this.side = side; this.states = {}; this.guard = false; this.osActive = false; this.ax = 0; this.tx = 0; this.flash = 0; this.shake = 0; this.fade = 1; this.pose = 'stand'; this.x = 0; this.y = 0; }
  get alive() { return this.hp > 0; }
  canAct() { return this.alive && !this.states.stun && !this.states.sleep; }
  has(s) { return !!this.states[s]; }
  stat(k) {
    let v = this.base(k);
    if (k === 'agi' && this.states.agiUp) v += 3;
    if (this.side === 'p' && Battle.tac().stat) v = v * (100 + Battle.tac().stat) / 100;
    return Math.max(1, v);
  }
  defAdj(v) { if (this.states.defUp) v += 12; if (this.states.defDown) v = Math.max(0, v - 12); return v; }
}
class ActorB extends Battler {
  constructor(a) { super('p'); this.a = a; this.look = ACTORS[a.id].look; }
  get name() { return this.a.name; } get hp() { return this.a.hp; } set hp(v) { this.a.hp = v; }
  get mhp() { return this.a.mhp; } get sp() { return this.a.sp; } set sp(v) { this.a.sp = v; }
  get os() { return this.a.os; } set os(v) { this.a.os = v; }
  base(k) { return this.a.stats[k]; }
  wtype() { return actorWType(this.a); } wAtk() { return weaponAtk(this.a.weapon); }
  pdef() { return this.defAdj(actorPDef(this.a)); } mdef() { return this.defAdj(actorMDef(this.a)); }
  prof(sk) { return profLv(this.a, sk.type === 'magic' ? sk.el : this.wtype()); }
  profDef() { return profLv(this.a, this.wtype()); }
  elRate(el) { let r = 100; [this.a.body, this.a.acc].forEach(e => { const d = e && ARMORS[e.id]; if (d && d.el && d.el[el]) r = r * d.el[el] / 100; }); return r; }
  resist(s) { let r = 0;[this.a.body, this.a.acc].forEach(e => { const d = e && ARMORS[e.id]; if (d && d.resist && d.resist[s]) r = Math.max(r, d.resist[s]); }); return r; }
  targetRate() { return 100 + gemVal(this.a, 'g_decoy'); }
  crit() { return WEAPONS[this.a.weapon.id].crit; }
}
class EnemyB extends Battler {
  constructor(id, rank, label) {
    super('e'); this.id = id; this.d = ENEMIES[id]; this.rank = rank; this.name = this.d.name + (label || '');
    this.mhp = Math.max(1, Math.round(this.d.hp * (rank - 1) * (rank >= 11 ? 1 : 0.75))); this.hp = this.mhp; this.os = 0; this.sp = 99;
  }
  base(k) { const v = this.d.stats[k]; return Math.round(v / 3 + v / 30 * this.rank); }
  wtype() { return 'sword'; } wAtk() { return this.d.weapon / 5 + this.d.weapon / 25 * this.rank; }
  pdef() { return this.defAdj(this.d.armor[0] / 10 + this.d.armor[0] / 22 * this.rank); } mdef() { return this.defAdj(this.d.armor[1] / 10 + this.d.armor[1] / 22 * this.rank); }
  prof() { return Math.floor(this.rank / 2); } profDef() { return Math.floor(this.rank / 2); }
  elRate(el) { return (this.d.el && this.d.el[el]) || 100; }
  resist(s) { return (this.d.resist && this.d.resist[s]) || 0; }
  targetRate() { return 100; } crit() { return null; }
}

// 傷害公式（與原作 Calculation 相同的結構）
function calcDamage(u, t, sk, o) {
  o = o || {};
  const magic = sk.type === 'magic' || !!sk.magic;
  let atk, def, ability;
  if (!magic) {
    atk = u.wAtk() + u.prof(sk) + 6;
    def = (t.pdef() * 2 + t.profDef() / 2) / 4;
    const st = WTYPES[u.wtype()].stat === 'dex' ? u.stat('dex') : u.stat('str');
    ability = Math.max(1, st + 5 - t.stat('vit') / 4);
  } else {
    atk = (u.side === 'p' ? u.stat('mag') * 1.5 : u.stat('mag')) + u.prof(sk) + 6;
    def = (t.mdef() * 2 + t.profDef() / 2) / 4;
    ability = Math.max(1, u.stat('mag') + 5 - t.stat('mag') / 4);
  }
  if (sk.heal) return Math.max(1, Math.round(atk / 2 * (u.stat('mag') + 5) * sk.pow / 100 * (95 + Math.random() * 10) / 100));
  let d = Math.max(1, atk - def) * ability / 2;
  d *= sk.pow / 100;
  if (o.weak) d /= 100;                                    // 魔力不足的魔法
  if (u.side === 'p') {                                     // 晶石威力補正
    if (sk.type === 'arts') d *= (100 + artsGemLv(u.a) * 10) / 100;
    if (sk.type === 'magic') d *= (100 + magicGemLv(u.a, sk.el) * 10) / 100;
  }
  d *= t.elRate(sk.el || (magic ? 'none' : 'phys')) / 100;  // 屬性相性
  if (u.osActive) d *= 1.5;                                 // 燃魂
  if (t.side === 'p') d *= 0.5;                             // 目標是我方 ×1/2
  if (u.side === 'e' && !magic && u.rank < 12) d *= 1.25;   // 敵物理 ×5/4
  let fl = 0; const tac = Battle.tac();
  if (u.side === 'p') fl += (tac.atk || 0) + gemVal(u.a, 'g_power');
  if (t.side === 'p') fl -= (tac.def || 0) + gemVal(t.a, 'g_ward');
  if (t.guard) fl -= 30;                                    // 防禦 −30%
  d *= Math.max(10, 100 + fl) / 100;
  if (o.k > 0) d *= Math.min(300, 100 + 10 * o.k) / 100;    // 連擊第 k 段
  let crit = false; const c = u.crit();
  if (c && !magic && rnd(100) < c[0]) { d *= (100 + c[1]) / 100; crit = true; }
  d *= (95 + Math.random() * 10) / 100;                     // ±5%
  if (t.side === 'p') { const th = Math.max(t.mhp / 3, 100); if (d > th) d = th + (d - th) * 0.2; if (!magic && d < t.mhp / 20) d = t.mhp / 20; }
  else { const th = 4000; if (d > th) d = th + (d - th) * 0.2; }
  return { dmg: Math.min(65535, Math.max(1, Math.round(d))), crit, magic };
}

const Battle = { cur: null, tac() { const b = this.cur; if (!b || !b.party[0].alive) return TACTICS.free; return TACTICS[G.sys.tacEquip[G.sys.tac]] || TACTICS.free; } };

class BattleScene {
  // o: {troop:[id], mapId, pre(先制), bg, camX, seed, onEnd(result, info), auto}
  constructor(o) {
    this.o = o; this.turn = 0; this.result = null; this.ui = {}; this.popups = []; this.banner = null; this.bubbles = []; this.t = 0;
    this.party = partyActors().map(a => new ActorB(a));
    const cnt = {}; o.troop.forEach(id => cnt[id] = (cnt[id] || 0) + 1); const seen = {};
    this.enemies = o.troop.map(id => { seen[id] = (seen[id] || 0) + 1; return new EnemyB(id, enemyRank(o.mapId, id), cnt[id] > 1 ? ' ' + 'ABCD'[seen[id] - 1] : ''); });
    this.bossKind = Math.max(0, ...this.enemies.map(e => e.d.boss || 0)); this.maxRank = Math.max(...this.enemies.map(e => e.rank));
    this.canEscape = !this.bossKind; this.canLose = true; this.escBonus = 0; this.killed = 0; this.last = {}; this.cnt = {}; this.forged = {};
    this.party.forEach((b, i) => { b.x = 446 + i * 38; b.y = 300 + i * 24; this.cnt[b.a.id] = { hp: 0, sp: 0, stat: 0 }; this.forged[b.a.id] = { w: 0, b: 0 }; });
    const pos = this.bossKind ? [[170, 342]] : [[214, 322], [128, 346], [150, 300], [66, 326]];
    this.enemies.forEach((e, i) => { const p = pos[i % pos.length]; e.x = p[0]; e.y = p[1]; });
    this.auto = !!o.auto || !!Game.autoBattle; this.order = [];
  }
  enter() { Battle.cur = this; SE.enc(); this.co = new Co(this.main()); }
  leave() { if (Battle.cur === this) Battle.cur = null; }
  all() { return this.party.concat(this.enemies); }
  alive(side) { return (side === 'p' ? this.party : this.enemies).filter(b => b.alive && !b.gone); }
  pop(b, s, color, big) { this.popups.push({ x: b.x + (rnd(17) - 8), y: b.y - (b.side === 'e' ? (ENEMY_H[b.d.draw] || 30) : 50), s: String(s), color: color || '#fff', t: 0, big }); }
  bubble(b, s) { const i = this.party.indexOf(b); if (i >= 0) this.bubbles.push({ i, s, t: 0, n: this.bubbles.filter(q => q.i === i && q.t < 60).length }); }
  say(s, n) { this.banner = { s, t: 0, life: n || 70 }; }

  update() {
    this.t++; G.sys.frames++;
    this.co.step();
    for (const b of this.all()) { b.ax += (b.tx - b.ax) * 0.35; if (b.flash > 0) b.flash--; if (b.shake > 0) b.shake--; if (!b.alive && b.side === 'e' && b.fade > 0) b.fade = Math.max(0, b.fade - 0.05); if (b.gone && b.fade > 0) b.fade = Math.max(0, b.fade - 0.08); }
    this.popups.forEach(p => p.t++); this.popups = this.popups.filter(p => p.t < 60);
    this.bubbles.forEach(p => p.t++); this.bubbles = this.bubbles.filter(p => p.t < 100);
    if (this.banner && ++this.banner.t > this.banner.life) this.banner = null;
    if (this.cutin && ++this.cutin.t > 52) this.cutin = null;
    if (this.co.done) { const r = this.result, info = { killed: this.killed, ids: this.enemies.filter(e => !e.alive).map(e => e.id) }; Scenes.pop(); if (this.o.onEnd) this.o.onEnd(r, info); }
  }

  *main() {
    yield wt(24);
    if (this.o.pre) { this.say('搶得先機！'); yield wt(40); }
    while (!this.result) {
      this.turn++;
      this.startTurn();
      yield* this.inputPhase();
      this.ui = {};
      if (this.result) break;
      const orders = this.makeOrders();
      yield* this.resolve(orders);
      if (!this.result) yield* this.turnEnd();
    }
    yield* this.finish();
  }

  startTurn() {
    for (const b of this.all()) { b.guard = false; b.osActive = false; }
    this.escFail = false; this.cmds = new Map();
    // 敵方行動在我方輸入之前就決定（可預見順序）
    this.eActs = [];
    for (const e of this.alive('e')) {
      if (e.os >= 100) { e.os = 0; e.osActive = true; this.pop(e, '燃魂！', COL.os, true); }
      let ap = e.d.ap, n = 0;
      while (ap > 0 && n < 4) {
        const opts = [['attack', e.d.rates.attack || 0]].concat(e.d.skills); if (e.d.rates.flee && this.turn > 1) opts.push(['flee', e.d.rates.flee]);
        let tot = opts.reduce((s, x) => s + x[1], 0), r = rnd(tot), sid = 'attack'; for (const [id, w] of opts) { if (r < w) { sid = id; break; } r -= w; }
        if (sid === 'flee') { this.eActs.push({ user: e, kind: 'flee', sid: 'attack', n }); break; }
        const sk = SKILLS[sid]; ap -= sk.ap || 100;
        this.eActs.push({ user: e, kind: 'skill', sid, target: this.pickTarget(), n }); n++;
      }
    }
    this.previewOrder();
  }
  pickTarget() { const c = this.alive('p'); if (!c.length) return null; let tot = c.reduce((s, b) => s + b.targetRate(), 0), r = rnd(tot); for (const b of c) { if (r < b.targetRate()) return b; r -= b.targetRate(); } return c[0]; }
  speedOf(act, first) {
    const u = act.user, sk = SKILLS[act.sid] || {}; let s = u.stat('agi') * 2 + rnd(10) + (sk.speed || 0);
    if (u.side === 'p') { const tac = Battle.tac(); s += (tac.speed || 0) - (tac.late ? 2000 : 0); if (this.o.pre && this.turn === 1) s += 1000; }
    else s = s * (100 - 20 * (act.n || 0)) / 100;
    return s;
  }
  previewOrder() {     // 行動順序預覽（需要「潮汐之燈」特權才會顯示）
    const l = this.eActs.map(a => ({ b: a.user, s: this.speedOf(a) })).concat(this.alive('p').filter(b => b.canAct()).map(b => ({ b, s: this.speedOf({ user: b, sid: 'attack' }) })));
    this.order = l.sort((a, b) => b.s - a.s).map(x => x.b);
  }
  makeOrders() {
    const list = this.eActs.slice();
    if (!this.escFail) for (const [b, c] of this.cmds) { if (c.kind === 'guard') { b.guard = true; continue; } list.push(Object.assign({ user: b }, c)); }
    list.forEach(a => a.speed = this.speedOf(a));
    list.sort((a, b) => b.speed - a.speed);
    this.order = list.map(a => a.user);
    return list;
  }

  // ───────── 指令輸入 ─────────
  *inputPhase() {
    const ps = this.party, nxt = (k, d) => { while (k >= 0 && k < ps.length && !ps[k].canAct()) k += d; return k; };
    let i = nxt(0, 1);
    while (i >= 0 && i < ps.length) {
      const b = ps[i];
      const r = this.auto ? this.autoCmd(b) : yield* this.cmdFor(b, i === 0);
      if (r === 'back') { const p = nxt(i - 1, -1); if (p >= 0) { i = p; this.cmds.delete(ps[i]); } continue; }
      if (r === 'repeat') { this.cmds = new Map(); for (const q of ps) if (q.canAct()) this.cmds.set(q, this.repeatCmd(q)); return; }
      if (r === 'end') return;
      this.cmds.set(b, r); this.last[b.a.id] = r; i = nxt(i + 1, 1);
    }
  }
  repeatCmd(b) {
    const l = this.last[b.a.id], en = this.alive('e');
    if (!l || l.kind !== 'skill') return l && l.kind === 'guard' ? { kind: 'guard' } : { kind: 'skill', sid: 'attack', target: en[0] };
    const sk = SKILLS[l.sid], c = Object.assign({}, l);
    if (sk.scope === 'one' && (!c.target || !c.target.alive)) c.target = en[0];
    return c;
  }
  autoCmd(b) {
    const a = b.a, en = this.alive('e'); if (b.os >= 100) this.doOS(b);
    const hurt = this.alive('p').filter(q => q.hp < q.mhp * 0.4)[0];
    if (hurt) { const k = G.bag.indexOf('i_hp'); if (k >= 0 && !this._autoItem) { this._autoItem = true; return { kind: 'item', bag: k, target: hurt }; } const heal = usableMagic(a).filter(s => SKILLS[s].heal && G.sys.mana >= skillCost(a, s))[0]; if (heal) return { kind: 'skill', sid: heal, target: hurt }; }
    this._autoItem = false;
    const mg = usableMagic(a).filter(s => SKILLS[s].pow > 0 && !SKILLS[s].heal && G.sys.mana >= skillCost(a, s) + 6);
    const ar = usableArts(a).filter(s => a.sp >= skillCost(a, s));
    const cands = (mg.length && a.stats.mag >= 8 && chance(55) ? mg : ar.length ? ar : ['attack']);
    const sid = pick(cands), tg = en.slice().sort((x, y) => x.hp - y.hp)[0];
    return { kind: 'skill', sid, target: tg };
  }
  doOS(b) { b.os = 0; b.osActive = true; b.hp = b.mhp; SE.os(); this.pop(b, '燃魂！', COL.os, true); b.flash = 14; if (!Game.fast && Art.hasBust(b.a.id)) this.cutin = { key: b.a.id, t: 0 }; }
  // 燃魂特寫：斜切的光帶裡滑入立繪（只有有立繪的角色才會出現）
  drawCutin(ctx) {
    const c = this.cutin; if (!c) return;
    const D = 52, t = c.t, a = t < 5 ? t / 5 : t > D - 8 ? (D - t) / 8 : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.beginPath(); ctx.moveTo(0, 168); ctx.lineTo(W, 104); ctx.lineTo(W, 262); ctx.lineTo(0, 326); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(28,34,66,0.96)'); g.addColorStop(0.55, 'rgba(63,74,140,0.96)'); g.addColorStop(1, 'rgba(240,160,80,0.96)'); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 9; i++) { const lx = ((i * 97 - t * 26) % 900 + 900) % 900 - 130, ly = 120 + i * 21; ctx.fillStyle = `rgba(255,243,196,${0.08 + (i % 3) * 0.05})`; ctx.fillRect(lx, ly - lx * 0.1, 150, 3); }
    const slide = Math.pow(1 - Math.min(1, t / 9), 2) * 170 - t * 0.5;
    Art.bust(ctx, c.key, 'battle', 452 + slide, 690, 640);
    ctx.restore();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 168); ctx.lineTo(W, 104); ctx.moveTo(0, 326); ctx.lineTo(W, 262); ctx.stroke();
    text(ctx, '燃魂！', 150 - Math.max(0, 9 - t) * 8, 236, { size: 46, bold: true, align: 'center', color: '#fff3c4', outline: COL.ink, ow: 7 });
    text(ctx, ACTORS[c.key].name, 150, 274, { size: 15, bold: true, align: 'center', color: COL.gold, outline: COL.ink, ow: 4 });
    ctx.restore();
  }
  *pick(n, start, set, extra) {
    let idx = clamp(start || 0, 0, Math.max(0, n - 1));
    for (;;) {
      set(idx); yield 1;
      const m = moveCursor(idx, n); if (m !== idx) { idx = m; continue; }
      if (Input.press('ok')) { SE.ok(); return idx; }
      if (Input.press('cancel')) { SE.cancel(); return -1; }
      if (extra) { const e = extra(idx); if (e !== undefined) return e; }
    }
  }
  *cmdFor(b, leader) {
    const a = b.a; let ci = this.last[a.id] ? (this.last[a.id].ci || 0) : 0;
    for (;;) {
      const arts = usableArts(a), magic = usableMagic(a);
      const cmds = [{ id: 'attack', label: '攻擊', help: '以武器攻擊敵方 1 體（有機會靈光一閃學會新武技）' }];
      if (arts.length) cmds.push({ id: 'arts', label: '武技', help: '消耗精神使用武技。連續出招可形成連擊' });
      if (magic.length) cmds.push({ id: 'magic', label: '魔法', help: '消耗隊伍共用的魔力施展魔法' });
      cmds.push({ id: 'guard', label: '防禦', help: '本回合受到的傷害−30%' });
      if (G.bag.length) cmds.push({ id: 'item', label: '道具', help: '使用戰鬥道具欄中的消耗品' });
      if (this.canEscape) cmds.push({ id: 'escape', label: '喝退', help: `威嚇敵人結束戰鬥（成功率 ${this.escRate()}%）。失敗則本回合無法行動` });
      const r = yield* this.pick(cmds.length, ci, i => { this.ui = { actor: b, cmd: { items: cmds, idx: i }, help: cmds[i].help + (b.os >= 100 ? '　【Ctrl：燃魂】' : ''), tacHint: leader }; }, () => {
        if (Input.press('shift')) { SE.ok(); return 'repeat'; }
        if (Input.press('ctrl')) { if (b.os >= 100) this.doOS(b); else SE.buzz(); }
        if (leader && (Input.press('left') || Input.press('right'))) { const n = G.sys.tacEquip.length; G.sys.tac = (G.sys.tac + (Input.press('right') ? 1 : n - 1)) % n; SE.cursor(); this.previewOrder(); this.say('戰術：' + Battle.tac().name, 50); }
      });
      if (r === 'repeat') return 'repeat';
      if (r === -1) return 'back';
      ci = r; const c = cmds[r].id;
      if (c === 'guard') return { kind: 'guard', ci };
      if (c === 'escape') { yield* this.tryEscape(); return 'end'; }
      if (c === 'attack') { const t = yield* this.pickTarget_('one', b, 'attack'); if (t !== -1) return { kind: 'skill', sid: 'attack', target: t, ci }; continue; }
      if (c === 'arts' || c === 'magic') {
        const list = c === 'arts' ? arts : magic; let si = 0;
        for (;;) {
          const items = list.map(s => { const sk = SKILLS[s], cost = skillCost(a, s), lack = c === 'arts' ? a.sp < cost : G.sys.mana < cost; return { label: sk.name, right: cost, dim: lack, sid: s, lack }; });
          const k = yield* this.pick(items.length, si, i => { const sk = SKILLS[items[i].sid]; this.ui = { actor: b, list: { title: c === 'arts' ? `武技（${WTYPES[actorWType(a)].name}）　消耗精神` : '魔法　消耗魔力', items, idx: i }, help: this.skillHelp(sk) + (items[i].lack ? (c === 'arts' ? '　※精神不足' : '　※魔力不足：效果極低') : '') }; });
          if (k === -1) break; si = k;
          if (c === 'arts' && items[k].lack) { SE.buzz(); continue; }
          const sk = SKILLS[items[k].sid], t = yield* this.pickTarget_(sk.scope, b, items[k].sid);
          if (t !== -1) return { kind: 'skill', sid: items[k].sid, target: t, ci };
        }
        continue;
      }
      if (c === 'item') {
        const items = G.bag.map(id => ({ label: ITEMS[id].name, id }));
        const k = yield* this.pick(items.length, 0, i => { this.ui = { actor: b, list: { title: '道具', items, idx: i }, help: ITEMS[items[i].id].desc }; });
        if (k === -1) continue;
        const t = yield* this.pickTarget_('ally', b, null);
        if (t !== -1) return { kind: 'item', bag: k, target: t, ci };
      }
    }
  }
  skillHelp(sk) { const cb = ['', '【連擊↕】', '【連擊↓起手】', '【連擊↑收尾】'][sk.combo || 0]; return (sk.pow ? `[威力]${sk.pow} ` : '') + cb + ' ' + (sk.desc || ''); }
  *pickTarget_(scope, b, sid) {
    if (scope === 'all' || scope === 'allies' || scope === 'self') return null;
    const list = scope === 'ally' ? this.party.filter(q => q.alive) : this.alive('e');
    if (!list.length) return -1;
    let st = 0; const l = this.last[b.a.id]; if (l && l.target) st = Math.max(0, list.indexOf(l.target));
    const k = yield* this.pick(list.length, st, i => { this.ui = { actor: b, target: { list, idx: i }, help: scope === 'ally' ? '選擇我方目標' : '選擇目標' + (G.sys.priv.tide && list[i].side === 'e' ? this.weakText(list[i]) : '') }; });
    return k === -1 ? -1 : list[k];
  }
  weakText(e) { const w = Object.keys(e.d.el || {}).filter(k => e.d.el[k] > 100).map(k => EL_NAMES[k]); return w.length ? `　弱點：${w.join('・')}` : ''; }
  escRate() { const ep = Math.max(...this.alive('e').map(e => e.d.power * (0.6 + 0.2 * e.rank))); let r = Math.round(80 * partyPower() / Math.max(1, ep - 10)) + this.escBonus; if (this.o.pre) r = 100; return r >= 100 ? (this.o.pre ? 100 : 95) : r; }
  *tryEscape() {
    this.ui = {};
    if (rnd(100) < this.escRate()) { this.result = 'escape'; return; }
    this.escBonus += 15; this.escFail = true; this.cmds = new Map(); this.say('喝退失敗…本回合無法行動！', 60); SE.buzz(); yield wt(50);
  }

  // ───────── 行動執行 ─────────
  *resolve(orders) {
    this.queue = orders;
    for (const b of this.party) if (b.guard) this.pop(b, '防禦', '#9fd0ff');
    yield wt(10);
    while (this.queue.length && !this.result) {
      const act = this.queue.shift();
      yield* this.perform(act);
      this.checkEnd();
    }
  }
  isComboSkill(act) { if (act.kind !== 'skill') return false; const s = SKILLS[act.sid]; return s.type !== 'normal' && s.pow > 0 && !s.heal && (s.scope === 'one' || s.scope === 'all') && (s.combo || 0) > 0; }
  affordable(act) { const u = act.user; if (u.side !== 'p') return true; const s = SKILLS[act.sid]; return s.type === 'arts' ? u.sp >= skillCost(u.a, act.sid) : true; }
  *perform(act) {
    const u = act.user;
    if (!u.alive || u.gone) return;
    if (!u.canAct()) { this.pop(u, u.has('sleep') ? 'Zzz…' : '無法行動', '#c8c8e8'); yield wt(22); return; }
    if (act.kind === 'flee') { this.say(`${u.name} 逃走了！`, 50); u.gone = true; u.hp = 0; u.fled = true; yield wt(40); return; }
    if (act.kind === 'item') { yield* this.useItem(act); return; }
    // 連擊判定：行動佇列中同陣營連續的攻擊技能
    const chain = [act], tac = Battle.tac(), sk0 = SKILLS[act.sid];
    const comboOK = u.side === 'e' || !tac.noCombo;
    if (comboOK && this.isComboSkill(act) && this.affordable(act) && (sk0.combo === 1 || sk0.combo === 2)) {
      let tg = sk0.scope === 'one' ? act.target : null;
      while (this.queue.length) {
        const nx = this.queue[0]; if (nx.user.side !== u.side || !this.isComboSkill(nx) || !nx.user.canAct() || !this.affordable(nx)) break;
        const ns = SKILLS[nx.sid]; if (!(ns.combo === 1 || ns.combo === 3)) break;
        if (ns.scope === 'one') { if (tg && nx.target !== tg) break; if (!nx.target || !nx.target.alive) break; tg = nx.target; }
        chain.push(this.queue.shift()); if (ns.combo === 3) break;
      }
    }
    if (chain.length >= 2) {
      const nm = chain.map((c, i) => { const cn = SKILLS[c.sid].cn || [SKILLS[c.sid].name, SKILLS[c.sid].name]; return i < chain.length - 1 ? cn[0] : cn[1]; }).join('');
      this.comboBanner = { s: `${pick(COMBO_WORDS)}的 ${chain.length} 連擊！`, name: nm, t: 0 }; SE.spark();
      const totals = new Map(); yield wt(34);
      for (let k = 0; k < chain.length; k++) { if (!chain[k].user.canAct()) continue; yield* this.exec(chain[k], { k, chain: true, totals }); }
      for (const [t, v] of totals) this.pop(t, `合計 ${v}`, COL.gold, true);
      this.comboBanner = null; yield wt(26);
    } else yield* this.exec(act, { k: 0 });
  }
  targetsOf(u, sk, tg) {
    const foe = u.side === 'p' ? 'e' : 'p', own = u.side;
    if (sk.scope === 'all') return this.alive(foe);
    if (sk.scope === 'allies') return this.alive(own);
    if (sk.scope === 'self') return [u];
    if (sk.scope === 'ally') return tg && tg.alive ? [tg] : this.alive(own).slice(0, 1);
    if (tg && tg.alive && !tg.gone) return [tg];
    const c = this.alive(foe); return c.length ? [pick(c)] : [];
  }
  *exec(act, cx) {
    const u = act.user; let sid = act.sid, sk = SKILLS[sid], sparked = false, weak = false;
    if (!u.canAct()) return;
    let targets = this.targetsOf(u, sk, act.target); if (!targets.length) return;
    // 靈光：普攻或武技時判定，學到後當場改用新技
    if (u.side === 'p' && !cx.counter && (sk.type === 'normal' || sk.type === 'arts')) {
      const ns = tryFlash(u.a, this.maxRank, this.bossKind, sid);
      if (ns) { sparked = true; sid = ns; sk = SKILLS[ns]; targets = this.targetsOf(u, sk, act.target); u.flash = 20; SE.spark(); this.sparkFx = { b: u, t: 0 }; this.say(`靈光一閃！　${sk.name}`, 80); yield wt(46); this.sparkFx = null; }
    }
    if (u.side === 'p' && !sparked) {
      if (sk.type === 'arts') { const c = skillCost(u.a, sid); if (u.sp < c) { sid = 'attack'; sk = SKILLS.attack; targets = this.targetsOf(u, sk, act.target); } else u.sp -= c; }
      if (sk.type === 'magic') { const c = skillCost(u.a, sid); if (G.sys.mana < c) weak = true; else G.sys.mana -= c; }
    }
    if (!cx.chain || sparked) this.say(sk.name + (weak ? '（魔力不足）' : ''), 46);
    const magic = sk.type === 'magic' || !!sk.magic, fwd = u.side === 'p' ? -26 : 26;
    u.tx = fwd; u.pose = 'attack'; yield wt(cx.chain ? 8 : 12);
    if (magic) SE.magic();
    const isAtk = sk.pow > 0 && !sk.heal; let anyHit = false;
    for (const t of targets) {
      if (sk.heal) { const v = calcDamage(u, t, sk); t.hp = Math.min(t.mhp, t.hp + v); this.pop(t, '+' + v, '#8ff0a0', true); SE.heal(); continue; }
      if (sk.buff) { this.addState(t, sk.buff, u); continue; }
      if (isAtk) {
        // 格擋晶石：物理攻擊完全無效（連擊中不觸發）
        if (t.side === 'p' && !magic && !cx.chain && rnd(100) < gemVal(t.a, 'g_block')) { this.pop(t, '格擋！', '#9fd0ff', true); SE.cursor(); continue; }
        const r = calcDamage(u, t, sk, { k: cx.k, weak }); t.hp = Math.max(0, t.hp - r.dmg); t.flash = 8; t.shake = 10; SE.hit(); anyHit = true;
        this.pop(t, r.dmg, r.crit ? '#ffd678' : (t.side === 'p' ? '#ff9a8a' : '#fff'), r.crit);
        if (cx.totals) cx.totals.set(t, (cx.totals.get(t) || 0) + r.dmg);
        if (t.states.sleep) delete t.states.sleep;
        // 受擊者的燃魂量表
        if (t.alive) this.gainOS(t, (sk.type === 'normal' ? 20 : 50) * r.dmg / t.mhp * (u.osActive ? 3 : 1));
        if (t.side === 'p' && t.alive) { const n = growHP(t.a, this.maxRank, false, this.growMul(), this.cnt[t.a.id]); if (n) this.bubble(t, `生命 +${n}`); if (this.forged[t.a.id].b++ < 2 && gainForge(t.a.body, false)) this.bubble(t, `${ARMORS[t.a.body.id].name} 鍛鍊Lv↑`); }
        if (!t.alive) { if (t.side === 'e') this.killed++; else { t.pose = 'down'; t.os = 0; } t.states = {}; }
      }
      if (sk.state && t.alive) this.tryState(u, t, sk);
    }
    // 行動者的燃魂量表、成長、熟練度、武器鍛鍊度
    this.gainOS(u, (sk.type === 'normal' ? 25 : (sk.os || 20)) * (u.side === 'e' ? 0.5 : 1) * (cx.chain ? 0.5 : 1));
    if (u.side === 'p' && !cx.counter) {
      const a = u.a, cn = this.cnt[a.id], mul = this.growMul();
      if (isAtk) { const n = growHP(a, this.maxRank, sk.type !== 'normal', mul, cn); if (n) this.bubble(u, `生命 +${n}`); const m = growSP(a, this.maxRank, mul, cn); if (m) this.bubble(u, `精神 +${m}`); }
      const st = growStat(a, this.maxRank, magic, mul, cn); if (st) this.bubble(u, `${STAT_NAMES[st]} +1`);
      const key = sk.type === 'magic' ? sk.el : actorWType(a); if (gainProf(a, key, this.maxRank, sk.type === 'magic')) this.bubble(u, `${sk.type === 'magic' ? EL_NAMES[key] + '魔法' : WTYPES[key].name}熟練 Lv${profLv(a, key)}`);
      if (!magic && isAtk && this.forged[a.id].w++ < 2 && gainForge(a.weapon, true)) this.bubble(u, `${WEAPONS[a.weapon.id].name} 鍛鍊Lv↑`);
    }
    yield wt(cx.chain ? 14 : 22);
    u.tx = 0; u.pose = u.alive ? 'stand' : 'down';
    // 反擊晶石：受到單體物理攻擊後以普攻反擊（連擊中不觸發）
    if (anyHit && !cx.chain && !cx.counter && !magic && sk.scope === 'one' && u.alive) {
      const t = targets[0];
      if (t.side === 'p' && t.canAct() && rnd(100) < gemVal(t.a, 'g_counter')) { this.say(`${t.name} 的反擊！`, 40); yield wt(10); yield* this.exec({ user: t, sid: 'attack', target: u, kind: 'skill' }, { k: 0, counter: true }); }
    }
    yield wt(6);
  }
  growMul() { return Battle.tac().grow || 1; }
  gainOS(b, v) { const tac = Battle.tac(); if (b.side === 'p') v = v * (tac.osRate != null ? tac.osRate : 100) / 100 * (100 + gemVal(b.a, 'g_burn')) / 100; b.os = clamp(Math.round(b.os + v), 0, 100); }
  tryState(u, t, sk) {
    const st = STATES[sk.state.id]; let p = (st.diff + (sk.state.bonus || 0)) * (100 - t.resist(sk.state.id)) / 100 * 10 * u.stat('luk') / t.stat('luk');
    if (sk.type === 'normal') p /= 2;
    if (rnd(1000) < p) this.addState(t, sk.state.id, u);
  }
  addState(t, id, u) { const st = STATES[id]; t.states[id] = { turns: st.turns + (st.bad && t.side === 'p' ? 0 : 0) }; this.pop(t, st.name, st.color); }
  *useItem(act) {
    const u = act.user, id = G.bag[act.bag]; if (!id) return; const it = ITEMS[id]; let t = act.target; if (!t || !t.alive) t = this.alive('p')[0]; if (!t) return;
    G.bag.splice(act.bag, 1); this.queue.forEach(q => { if (q.kind === 'item' && q.bag > act.bag) q.bag--; });
    this.say(it.name, 46); u.tx = -14; yield wt(12);
    if (it.hp) { t.hp = Math.min(t.mhp, t.hp + it.hp); this.pop(t, '+' + it.hp, '#8ff0a0', true); }
    if (it.sp) { t.sp = Math.min(t.a.msp, t.sp + it.sp); this.pop(t, '精神+' + it.sp, COL.sp, true); }
    if (it.cure) { for (const k in t.states) if (STATES[k].bad) delete t.states[k]; this.pop(t, '異常解除', '#8ff0a0'); }
    SE.heal(); yield wt(24); u.tx = 0;
  }
  checkEnd() { if (!this.alive('e').length) this.result = 'win'; else if (!this.alive('p').length) this.result = 'lose'; }
  *turnEnd() {
    for (const b of this.all()) {
      if (!b.alive || b.gone) continue;
      if (b.states.poison) { const d = Math.max(1, Math.round(b.mhp * 0.12)); b.hp = Math.max(0, b.hp - d); this.pop(b, d, STATES.poison.color); b.flash = 6; if (!b.alive) { if (b.side === 'e') this.killed++; else b.pose = 'down'; b.states = {}; } }
      for (const k in b.states) { if (--b.states[k].turns <= 0) delete b.states[k]; }
    }
    const mp = MAPS[this.o.mapId].manaPlus || 1; G.sys.mana = Math.min(MAX_MANA, G.sys.mana + Math.min(9, mp));
    this.checkEnd(); yield wt(16);
  }
  *finish() {
    this.ui = {}; yield wt(20);
    if (this.result === 'win') {
      // 星屑 = rank×3×係數/10×(100+晶石+亂數)% ；素材每個掉落給「敵 rank」個
      let gold = 0; const drops = {}; let recipe = null, tactic = null;
      const gem = Math.max(0, ...this.party.map(b => gemVal(b.a, 'g_dust')));
      for (const e of this.enemies) {
        if (e.fled) continue;
        gold += Math.max(1, Math.round(e.rank * 3 * e.d.coef / 10 * (100 + gem + rnd(20)) / 100));
        for (const d of e.d.drops) if (rnd(1000) < d.rate) drops[d.mat] = (drops[d.mat] || 0) + e.rank;
        if (e.d.tactic && !G.sys.tactics.includes(e.d.tactic)) tactic = e.d.tactic;
      }
      if (chance(6 + this.maxRank)) { const pool = Object.keys(RECIPES).filter(r => !G.recipes.includes(r) && (WEAPONS[r] || ARMORS[r] || ITEMS[r]).rank <= Math.floor(this.maxRank / 2) + 1); if (pool.length) recipe = pick(pool); }
      G.gold = Math.min(9999999, G.gold + gold); for (const k in drops) addMat(k, drops[k]);
      if (recipe) G.recipes.push(recipe); if (tactic) G.sys.tactics.push(tactic);
      SE.get(); this.ui = { result: { gold, drops, recipe, tactic } };
      let t = 0; for (;;) { yield 1; t++; if (t > 12 && (Input.press('ok') || Input.press('cancel') || this.auto)) break; }
      this.ui = {};
    } else if (this.result === 'lose') { this.say('全員倒下了…', 110); yield wt(110); }
    else { this.say('成功喝退了敵人！', 50); yield wt(50); }
    // 戰後處理：清除狀態；倒下者生命 1；生命不會自動回復（有「潮汐之燈」特權才會）
    for (const b of this.party) { if (b.a.hp <= 0) b.a.hp = 1; if (b.a.sp <= 0) b.a.sp = 1; }
    if (G.sys.priv.tide && this.result !== 'lose') partyActors().forEach(a => a.hp = a.mhp);
    G.sys.battles++;
  }

  // ───────── 繪製 ─────────
  draw(ctx) {
    drawBackdrop(ctx, this.o.bg, this.o.camX || 0, this.o.seed);
    const list = this.all().slice().sort((a, b) => a.y - b.y);
    for (const b of list) {
      const sx = b.x + b.ax + (b.shake > 0 ? (b.shake % 2 ? 3 : -3) : 0);
      if (b.side === 'e') {
        if (b.fade <= 0) continue;
        shadow(ctx, b.x, b.y + 2, b.d.boss ? 40 : 16, 0.25 * b.fade);
        drawEnemy(ctx, b.d.draw, sx, b.y, { t: this.t + b.x, dir: 1, flash: b.flash > 0, alpha: b.fade });
        if (b.alive) { gauge(ctx, b.x - 22, b.y + 8, 44, 5, b.hp / b.mhp, COL.hp); this.drawStates(ctx, b, b.x, b.y - (ENEMY_H[b.d.draw] || 30) - 10); if (b.osActive) text(ctx, '燃魂', b.x, b.y + 22, { size: 10, align: 'center', color: COL.os, outline: COL.navy }); }
      } else {
        shadow(ctx, b.x, b.y + 2, 14);
        if (b.osActive) { ell(ctx, b.x, b.y - 22, 30 + Math.sin(this.t * 0.3) * 3, 34, 'rgba(244,197,66,0.22)'); }
        drawChibi(ctx, sx, b.y, b.look, { dir: -1, frame: this.t, pose: b.alive ? (b.guard ? 'crouch' : b.pose) : 'down', weapon: b.wtype(), flash: b.flash > 0 });
        if (b.alive) this.drawStates(ctx, b, b.x, b.y - 62);
      }
    }
    if (this.sparkFx) { const b = this.sparkFx.b, t = this.sparkFx.t++; ctx.save(); ctx.translate(b.x, b.y - 66); ell(ctx, 0, 0, 16 + t * 0.6, 16 + t * 0.6, `rgba(255,236,150,${Math.max(0, 0.5 - t * 0.012)})`); ell(ctx, 0, 0, 9, 10, '#fff3b0'); ctx.fillStyle = '#b98b3a'; ctx.fillRect(-4, 8, 8, 5); text(ctx, '！', 0, -1, { size: 13, align: 'center', bold: true, color: '#b06a00' }); ctx.restore(); }
    // 目標游標
    if (this.ui.target) { const t = this.ui.target.list[this.ui.target.idx]; ctx.strokeStyle = COL.gold; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(t.x, t.y + 2, 24 + Math.sin(this.t * 0.2) * 2, 8, 0, 0, 7); ctx.stroke(); }
    if (this.ui.actor) { const b = this.ui.actor; ctx.fillStyle = COL.gold; const yy = b.y - 70 + Math.sin(this.t * 0.2) * 3; ctx.beginPath(); ctx.moveTo(b.x, yy); ctx.lineTo(b.x - 7, yy - 10); ctx.lineTo(b.x + 7, yy - 10); ctx.fill(); }
    for (const p of this.popups) { const a = p.t < 44 ? 1 : 1 - (p.t - 44) / 16; ctx.globalAlpha = a; text(ctx, p.s, p.x, p.y - Math.min(p.t, 24) * 1.1, { size: p.big ? 20 : 16, bold: true, align: 'center', color: p.color, outline: COL.ink, ow: 4 }); ctx.globalAlpha = 1; }
    // HUD
    drawManaOrb(ctx, 38, 38, G.sys.mana, Math.min(9, MAPS[this.o.mapId].manaPlus || 1));
    panel(ctx, 76, 8, 554, 34, { r: 14 }); text(ctx, this.ui.help || (this.banner ? '' : ''), 92, 25, { size: 13 });
    if (this.ui.tacHint) { rr(ctx, 470, 46, 160, 20, 10); ctx.fillStyle = 'rgba(28,34,66,0.85)'; ctx.fill(); text(ctx, `◀ 戰術：${Battle.tac().name} ▶`, 550, 56, { size: 11, align: 'center', color: COL.gold }); }
    if (G.sys.priv.tide && this.order.length && !this.ui.result) { let ox = 86; text(ctx, '順序', ox, 78, { size: 10, color: COL.gold, outline: COL.navy }); ox += 28; this.order.slice(0, 9).forEach(b => { if (!b.alive) return; rr(ctx, ox, 70, 16, 16, 8); ctx.fillStyle = b.side === 'p' ? COL.teal : COL.coral; ctx.fill(); text(ctx, b.name[0], ox + 8, 78, { size: 10, align: 'center', color: COL.navy, bold: true }); ox += 19; }); }
    if (this.banner) { const s = this.banner.s; ctx.font = 'bold 17px ' + FONT; const w = ctx.measureText(s).width + 44; panel(ctx, 320 - w / 2, 96, w, 34, { r: 17, fill: '#3a2c5a' }); text(ctx, s, 320, 113, { size: 17, bold: true, align: 'center', color: '#fff3c4' }); }
    if (this.comboBanner) { const c = this.comboBanner; c.t++; const sc = Math.min(1, c.t / 8); ctx.save(); ctx.translate(320, 150); ctx.scale(sc, sc); ctx.fillStyle = '#fbf3dc'; ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 1 : 0.86; ctx.lineTo(Math.cos(a) * 190 * r, Math.sin(a) * 40 * r); } ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = COL.coral; ctx.stroke(); text(ctx, c.s, 0, -8, { size: 19, bold: true, align: 'center', color: COL.ink }); text(ctx, `「${c.name}」`, 0, 14, { size: 13, align: 'center', color: '#b0574a' }); ctx.restore(); }
    // 指令 / 清單 / 目標
    const u = this.ui;
    if (u.cmd) { const b = u.actor, h = u.cmd.items.length * 26 + 16, x = clamp(b.x - 196, 200, 320), y = clamp(b.y - h - 40, 50, 250); panel(ctx, x, y, 122, h); drawList(ctx, x + 20, y + 9, 92, u.cmd.items, u.cmd.idx, { rh: 26, size: 16 }); }
    if (u.list) { const n = Math.min(8, u.list.items.length), h = n * 24 + 52; panel(ctx, 150, 56, 330, h); text(ctx, u.list.title, 168, 74, { size: 12, color: COL.gold, bold: true }); drawList(ctx, 176, 90, 290, u.list.items, u.list.idx, { max: 8 }); }
    if (u.target) { const n = u.target.list.length; panel(ctx, 14, 94, 176, n * 24 + 38); text(ctx, '目標選擇', 30, 110, { size: 12, color: COL.gold, bold: true }); drawList(ctx, 36, 122, 144, u.target.list.map(t => ({ label: t.name, right: t.side === 'p' ? `${t.hp}/${t.mhp}` : null })), u.target.idx, { size: 14 }); }
    // 狀態面板
    this.party.forEach((b, i) => drawStatusPanel(ctx, 12 + i * 208, 376, b.a, { active: u.actor === b, osActive: b.osActive, states: b.states, exp: u.result && this.result === 'win' && b.alive ? 'happy' : b.shake > 0 ? 'hurt' : null }));
    this.drawCutin(ctx);
    for (const q of this.bubbles) { const x = 12 + q.i * 208 + 100, y = 366 - q.n * 22 - Math.min(q.t, 10); const a = q.t > 80 ? 1 - (q.t - 80) / 20 : 1; ctx.globalAlpha = a; ctx.font = 'bold 13px ' + FONT; const w = ctx.measureText(q.s).width + 22; rr(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fillStyle = COL.cream; ctx.fill(); ctx.strokeStyle = COL.coral; ctx.lineWidth = 1.5; ctx.stroke(); text(ctx, q.s, x, y, { size: 13, bold: true, align: 'center', color: '#b0473a' }); ctx.globalAlpha = 1; }
    if (u.result) { const r = u.result, lines = Object.keys(r.drops).map(k => `${MATS[k]} × ${r.drops[k]}`); if (r.recipe) lines.push(`配方：${(WEAPONS[r.recipe] || ARMORS[r.recipe] || ITEMS[r.recipe]).name}`); if (r.tactic) lines.push(`戰術：${TACTICS[r.tactic].name}`); const h = 86 + Math.max(1, lines.length) * 22; panel(ctx, 190, 110, 260, h); drawDust(ctx, 222, 138, 9); text(ctx, '獲得星屑', 240, 138, { size: 15 }); text(ctx, String(r.gold), 430, 138, { size: 17, bold: true, align: 'right', color: '#9fe8ff' }); text(ctx, '戰利品', 210, 166, { size: 12, color: COL.gold, bold: true }); (lines.length ? lines : ['（沒有掉落）']).forEach((l, k) => text(ctx, l, 222, 190 + k * 22, { size: 14, color: lines.length ? COL.cream : COL.dim })); }
  }
  drawStates(ctx, b, x, y) { const ks = Object.keys(b.states); ks.forEach((k, i) => { const st = STATES[k], xx = x - (ks.length - 1) * 9 + i * 18; ell(ctx, xx, y, 8, 8, st.color); text(ctx, st.icon, xx, y, { size: 10, align: 'center', bold: true, color: COL.navy }); }); }
}

// 角色狀態面板（戰鬥與選單共用）
function drawStatusPanel(ctx, x, y, a, o) {
  o = o || {};
  panel(ctx, x, y, 200, 98, { stroke: o.active ? '#fff3c4' : COL.gold, fill: o.active ? COL.navy2 : COL.navy });
  drawBust(ctx, x + 44, y + 46, 34, ACTORS[a.id].look, { dead: a.hp <= 0, ring: o.osActive ? COL.os : COL.gold, exp: o.exp || (a.hp < a.mhp * 0.3 ? 'hurt' : o.osActive ? 'battle' : 'normal') });
  text(ctx, a.name, x + 88, y + 18, { size: 14, bold: true });
  text(ctx, '生命', x + 88, y + 38, { size: 10, color: COL.hp }); text(ctx, String(a.hp), x + 188, y + 37, { size: 15, bold: true, align: 'right' }); gauge(ctx, x + 88, y + 45, 100, 4, a.hp / a.mhp, COL.hp);
  text(ctx, '精神', x + 88, y + 58, { size: 10, color: COL.sp }); text(ctx, String(a.sp), x + 188, y + 57, { size: 15, bold: true, align: 'right' }); gauge(ctx, x + 88, y + 65, 100, 4, a.sp / a.msp, COL.sp);
  text(ctx, '戰鬥力', x + 88, y + 78, { size: 10, color: COL.dim }); text(ctx, String(actorPower(a)), x + 188, y + 78, { size: 12, align: 'right' });
  gauge(ctx, x + 14, y + 86, 172, 6, a.os / 100, a.os >= 100 ? (Math.floor(Game.frame / 8) % 2 ? '#fff3c4' : COL.os) : COL.os);
  text(ctx, a.os >= 100 ? '燃魂 OK（Ctrl）' : '燃魂', x + 100, y + 89, { size: 8, align: 'center', bold: true, color: a.os >= 100 ? COL.navy : 'rgba(255,255,255,0.75)' });
  if (o.states) { const ks = Object.keys(o.states); ks.forEach((k, i) => { const st = STATES[k]; ell(ctx, x + 96 + (a.name.length * 14) + i * 18, y + 18, 8, 8, st.color); text(ctx, st.icon, x + 96 + a.name.length * 14 + i * 18, y + 18, { size: 10, align: 'center', bold: true, color: COL.navy }); }); }
}
