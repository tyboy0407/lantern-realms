'use strict';
// ═════════════════════════ 戰鬥 ═════════════════════════
// 流程：敵方先決定招式 → 我方全員輸入 → 敵方決定目標 → 依速度排序逐一執行 → 回合結束處理
// 演出（粒子、鏡頭、傷害數字）在 battlefx.js
class Battler {
  constructor(side) {
    this.side = side; this.states = {}; this.guard = false; this.trim = false; this.osActive = false; this.osUsed = false; this.pose = 'stand';
    // 演出用：hx/hy 是固定站位，x/y 是目前位置，z 是跳躍高度，kb 受擊後退，sq 擠壓變形
    this.x = 0; this.y = 0; this.hx = 0; this.hy = 0; this.z = 0; this.mv = null; this.kb = 0; this.sq = 0; this.flash = 0; this.fade = 1; this.trail = []; this.trailOn = 0; this.h = 50; this.big = false;
  }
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
    this.mhp = Math.max(1, Math.round(this.d.hp * (rank - 1) * (rank >= 11 ? 1 : 0.75) * (this.d.boss ? bossParty().hp : 1))); this.hp = this.mhp; this.os = 0; this.sp = 99;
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
  d *= sk.pow / 100; if (o.mul) d *= o.mul;
  if (o.weak) d /= 100;                                    // 魔力不足的魔法
  if (u.side === 'p') {                                     // 晶石威力補正
    if (sk.type === 'arts') d *= (100 + artsGemLv(u.a) * 10) / 100;
    if (sk.type === 'magic') d *= (100 + magicGemLv(u.a, sk.el) * 10) / 100;
  }
  const elr = t.elRate(sk.el || (magic ? 'none' : 'phys')); d *= elr / 100;   // 屬性相性
  if (u.osActive && !u.osUsed) d *= 1.5;                    // 燃魂：只有發動後的第一次行動
  if (t.side === 'p') d *= 0.5;                             // 目標是我方 ×1/2
  if (u.side === 'e' && !magic && u.rank < 12) d *= 1.25;   // 敵物理 ×5/4
  if (u.side === 'e' && u.d.boss) d *= bossParty().dmg;     // 隊伍不滿三人時頭目打得輕一點
  if (t.side === 'e' && t.d.cover && Battle.cur && Battle.cur.covered(t)) d *= t.d.cover / 100;
  if (t.side === 'e' && t.d.hush && t.d.hush.veil && Battle.cur) d *= t.d.hush.veil[Battle.cur.light] / 100;      // 靜靜熄燈：你的燈暗了，就看不清他，打不實      // 掩護：部下還站著的時候，隊長受到的傷害比較少
  if (u.side === 'e') { const lt = lightTrait(u.d); if (lt && lt.dmg && Battle.cur) d *= lt.dmg[Battle.cur.light] / 100; }   // 光的特性：趨光的在明亮時打得重，畏光的在漆黑時打得重
  let fl = 0; const tac = Battle.tac();
  if (u.side === 'p') fl += (tac.atk || 0) + gemVal(u.a, 'g_power') + stanceOf(u.a).atk;      // 戰鬥方式：進攻打得重、防守打得輕
  if (t.side === 'p') fl -= (tac.def || 0) + gemVal(t.a, 'g_ward') + stanceOf(t.a).def;       // 進攻受傷多、防守受傷少
  if (t.guard) fl -= 30;                                    // 防禦 −30%
  d *= Math.max(10, 100 + fl) / 100;
  if (o.k > 0) d *= Math.min(300, 100 + 10 * o.k) / 100;    // 連擊第 k 段
  let crit = false; const c = u.crit();
  if (c && !magic && rnd(100) < c[0]) { d *= (100 + c[1]) / 100; crit = true; }
  d *= (95 + Math.random() * 10) / 100;                     // ±5%
  // 固定比例的招式（超載）：最大生命的 pct%，不看攻防，只受屬性耐性、戰鬥方式和防禦影響
  if (sk.pct) { let f2 = 0; if (t.side === 'p') f2 -= gemVal(t.a, 'g_ward') + stanceOf(t.a).def; if (t.guard) f2 -= 30 + (sk.brace || 0); d = t.mhp * sk.pct / 100 * elr / 100 * Math.max(10, 100 + f2) / 100 * (95 + Math.random() * 10) / 100; }
  else if (t.side === 'p') { const th = Math.max(t.mhp / 3, 100); if (d > th) d = th + (d - th) * 0.2; if (!magic && d < t.mhp / 20) d = t.mhp / 20; }
  else { const th = 4000; if (d > th) d = th + (d - th) * 0.2; }
  return { dmg: Math.min(65535, Math.max(1, Math.round(d))), crit, magic, el: elr, elk: sk.el || (magic ? 'none' : 'phys') };
}

const Battle = { cur: null, tac() { const b = this.cur; if (!TACTICS_ON || !b || !b.party[0].alive) return TACTICS.free; return TACTICS[G.sys.tacEquip[G.sys.tac]] || TACTICS.free; } };


class BattleScene {
  // o: {troop:[id], mapId, pre(先制), bg, camX, seed, onEnd(result, info), auto}
  constructor(o) {
    this.o = o; this.turn = 0; this.result = null; this.ui = {}; this.banner = null; this.bubbles = []; this.t = 0; this.rt = 0;
    this.fx = new BattleFx(); this.phase = 'intro'; this.acc = 0; this.hitStop = 0; this.slowT = 0; this.lock = false; this.mode = null; this.hitCount = 0; this.menuT0 = 0;
    this.party = partyActors().map(a => new ActorB(a));
    const cnt = {}; o.troop.forEach(id => cnt[id] = (cnt[id] || 0) + 1); const seen = {};
    this.enemies = o.troop.map(id => { seen[id] = (seen[id] || 0) + 1; return new EnemyB(id, enemyRank(o.mapId, id), cnt[id] > 1 ? ' ' + 'ABCD'[seen[id] - 1] : ''); });
    this.bossKind = Math.max(0, ...this.enemies.map(e => e.d.boss || 0)); this.maxRank = Math.max(...this.enemies.map(e => e.rank));
    this.canEscape = !this.bossKind && !o.noEscape; this.canLose = true; this.escBonus = 0; this.killed = 0; this.last = {}; this.cnt = {}; this.forged = {};
    this.party.forEach((b, i) => { b.hx = 440 + i * 46; b.hy = 292 + i * 22; b.x = b.hx; b.y = b.hy; b.h = 54; b.idx = i; this.cnt[b.a.id] = { hp: 0, sp: 0, stat: 0 }; this.forged[b.a.id] = { w: 0, b: 0 }; });
    // 頭目平常自己一個站中間；帶著部下的頭目（蓋爾）站最前面，部下排在後面
    const pos = this.bossKind && this.enemies.length === 1 ? [[170, 342]] : this.bossKind ? [[210, 330], [122, 300], [106, 356], [40, 328]] : [[214, 322], [128, 346], [150, 300], [66, 326]];
    this.enemies.forEach((e, i) => { const p = pos[i % pos.length]; e.hx = p[0]; e.hy = p[1]; e.x = e.hx; e.y = e.hy; e.h = enemyH(e.d.draw); e.big = !!e.d.boss && !e.d.manSize; });
    this.auto = !!o.auto || !!Game.autoBattle; this.plan = []; this.hits = []; this.acting = [];
    { const ov = this.overOf(); if (ov && G.sys.mana < ov.start) G.sys.mana = ov.start; }      // 超載戰：對手先替你「添滿」。不管帶多少燈油進來，都從明亮開始
    this.light = lightTier(G.sys.mana); this.lightA = LIGHT.dark[this.light]; this.lightT = -99; this.manaPops = []; this.autoSpent = 0;   // 燈火：亮度每回合開始判定一次
  }
  enter() { Battle.cur = this; SE.enc(); BGM.play(this.bossKind ? 'boss' : 'battle', 0.35); Voice.preload(this.party.map(b => b.a.id)); this.co = new Co(this.main()); }
  leave() { if (Battle.cur === this) Battle.cur = null; BGM.stop(0.6); }
  all() { return this.party.concat(this.enemies); }
  // 超載戰：場上有還站著的「會灌火」的敵人（司祭）時才成立。回傳 { e 那個敵人, cap 超載線, warn 過亮線, pour 每回合灌進來的量, sid }
  hushOf() { return this.enemies.find(q => q.d.hush && q.alive && !q.gone) || null; }
  overOf() { const e = this.enemies.find(q => q.d.overload && q.alive && !q.gone); return e ? Object.assign({ e }, e.d.overload) : null; }
  alive(side) { return (side === 'p' ? this.party : this.enemies).filter(b => b.alive && !b.gone); }
  covered(t) { return !!t.d.cover && t.alive && this.enemies.some(x => x !== t && x.alive && !x.gone); }      // 有人替他掩護（蓋爾身後的獵人）
  pop(b, s, color, big, o) { this.fx.num(b.x + (rnd(13) - 6), b.hy - b.h - 2, s, Object.assign({ color: color || '#fff', size: big ? 19 : 15 }, o)); }
  bubble(b, s) { const i = this.party.indexOf(b); if (i >= 0) this.bubbles.push({ i, s, t: 0, n: this.bubbles.filter(q => q.i === i && q.t < 60).length }); }
  say(s, n) { this.banner = { s, t: 0, life: n || 70 }; }
  stop(n) { if (!Game.fast) this.hitStop = Math.max(this.hitStop, n); }
  // 場上座標 → 畫面座標（指令選單要跟著鏡頭貼在角色旁邊）
  scr(x, y) { const c = this.fx.cam; return [(x - W / 2 - c.x) * c.z + W / 2, (y - CAM_Y - c.y) * c.z + CAM_Y]; }
  move(b, x, y, d, o) { o = o || {}; b.mv = { x0: b.x, y0: b.y, x1: x, y1: y, t: 0, d: Math.max(1, d), arc: o.arc || 0, z0: o.z0 || 0, ease: o.ease || Ease.out, end: o.end, land: o.land };      /* z0：從半空中的這個高度降回地面 */ if (o.trail) b.trailOn = d + 3; }
  goHome(b, d, arc) { b.flip = 1; if (Math.abs(b.x - b.hx) < 1 && Math.abs(b.y - b.hy) < 1) { if (b.alive && b.pose !== 'stand') b.pose = 'stand'; return; } if (b.alive) b.pose = arc === 0 ? 'walk' : 'jump'; this.move(b, b.hx, b.hy, d || 13, { arc: arc == null ? 16 : arc, ease: Ease.io, end: 'stand' }); }

  // ───────── 每格更新 ─────────
  // 行動演出階段才套用速度倍率、停格與慢動作；輸入階段固定每幀一格，按鍵判定才不會重複。
  update() {
    this.rt++; G.sys.frames++;
    if (Input.press('a')) { G.sys.bspd = (battleSpeed() + 1) % BSPEED.length; SE.cursor(); this.spdT = 70; }
    if (this.spdT > 0) this.spdT--;
    if (this.mode && !this.result && Input.press('cancel')) { this.mode = null; SE.cancel(); this.say('已停止自動指令', 50); }
    let n = 1;
    if (this.phase === 'act' && !this.lock) {
      const ff = Input.hold('shift') && !this.timing;                     // 長按 Shift 快轉：跳過停格與慢動作
      if (ff) { this.hitStop = 0; this.slowT = 0; }
      if (this.hitStop > 0) { this.hitStop--; n = 0; }
      else { let sc = BSPEED[battleSpeed()] * (ff ? 2.5 : 1); if (this.slowT > 0) { this.slowT--; sc = 0.3; } this.acc += sc; n = Math.floor(this.acc); this.acc -= n; }
    }
    for (let i = 0; i < n; i++) this.tick();
    if (this.co.done) { const r = this.result, info = { killed: this.killed, ids: this.enemies.filter(e => !e.alive).map(e => e.id) }; Scenes.pop(); if (this.o.onEnd) this.o.onEnd(r, info); }
  }
  tick() {
    this.t++;
    this.co.step();
    for (const b of this.all()) {
      if (b.mv) { const m = b.mv; m.t++; const k = Math.min(1, m.t / m.d), e = m.ease(k); b.x = lerp(m.x0, m.x1, e); b.y = lerp(m.y0, m.y1, e); b.z = (m.arc ? Math.sin(k * Math.PI) * m.arc : 0) + m.z0 * (1 - e); if (k >= 1) { b.mv = null; b.z = 0; if (m.end && b.alive) b.pose = m.end; if (m.land) m.land(); } }
      if (b.pose !== b.lastPose) { b.lastPose = b.pose; b.pt = 0; } else b.pt = (b.pt || 0) + 1;      // pt：這個姿勢擺了幾格（拆開的部位用它來做甩出去、彈回來的過程）
      if (b.trailOn > 0) { b.trailOn--; b.trail.push({ x: b.x, y: b.y - b.z, pose: b.pose }); if (b.trail.length > 4) b.trail.shift(); } else if (b.trail.length) b.trail.shift();
      b.kb *= 0.72; if (Math.abs(b.kb) < 0.3) b.kb = 0; b.sq *= 0.72; if (b.flash > 0) b.flash--; if (b.pShake > 0) b.pShake--;
      if (b.side === 'p') {
        // 分鏡用的計時：挨打的過程、倒下多久了、剛被救起來、防禦／挑燈擺了多久、勝利後過了多久、燃魂發動的過程
        const hurting = Math.abs(b.kb) > 2 || b.pShake > 4; if (hurting && !b.wasHurt) b.hurtSeq = 22; b.wasHurt = hurting; if (b.hurtSeq > 0) b.hurtSeq--;
        if (!b.alive) b.downT = (b.downT || 0) + 1; else { if (b.downT > 0) b.riseT = 16; b.downT = 0; if (b.riseT > 0) b.riseT--; }
        b.guardT = b.guard ? (b.guardT || 0) + 1 : 0; b.trimT = b.trim ? (b.trimT || 0) + 1 : 0; b.vicT = b.vic ? (b.vicT || 0) + 1 : 0; if (b.osT > 0) b.osT--;
      }
      if (b.homeT > 0 && --b.homeT === 0) this.goHome(b, 10, 0);
      if (b.poseT > 0 && --b.poseT === 0 && b.alive && !b.mv && b.pose === 'cast') b.pose = 'stand';
      if (b.appear) { b.fade = Math.min(1, b.fade + 0.09); if (b.fade >= 1) b.appear = false; }
      if (b.dying > 0 && --b.dying === 0) this.shatter(b);
      if (b.fall > 0 && b.fall < 2) {      // 倒下：0〜1 傾倒，1 著地，1.4 之後沉下去
        const f0 = b.fall; b.fall = Math.min(2, b.fall + (b.fall < 1 ? 1 / 54 : 1 / 80));
        if (f0 < 1 && b.fall >= 1) { this.fx.shake(7, 16); this.fx.dust(b.x - 70, b.y, -1, 8); this.fx.dust(b.x - 30, b.y, 1, 5); SE.heavy(); SE.tone(98, 0.9, 'sine', 0.09); }
        if (b.fall > 1.4) b.fade = Math.max(0, 1 - (b.fall - 1.4) / 0.6);
      }
      // 鐘身裂開：生命第一次掉到一半以下
      if (b.side === 'e' && b.d.crack && !b.cracked && b.alive && b.hp <= b.mhp / 2) { b.cracked = true; if (!Game.fast) { this.fx.shake(5, 12); b.flash = 8; SE.tone(900, 0.06, 'square', 0.05); SE.tone(240, 0.4, 'triangle', 0.07, 120, 0.05); this.pop(b, '鐘身裂開了', '#ffd678', true, { delay: 6 }); } }
      if (b.gone && b.fade > 0) { b.fade = Math.max(0, b.fade - 0.07); b.x -= 6; }
      if (b.osActive && b.alive) this.fx.aura(b.x, b.y - 4, 'gold', 0.4);
      // 生命條：數值立刻變，條身留一段白色殘影再縮回去
      if (b.dHp == null) b.dHp = b.hp;
      if (b.hp < b.dHp) { if (b.gHp == null || b.gHp < b.dHp) b.gHp = b.dHp; b.gT = 14; b.dHp = b.hp; }
      else if (b.hp > b.dHp) b.dHp = Math.min(b.hp, b.dHp + Math.max(1, (b.hp - b.dHp) * 0.2));
      if (b.gHp != null) { if (b.gT > 0) b.gT--; else { b.gHp -= Math.max(0.5, (b.gHp - b.hp) * 0.2); if (b.gHp <= b.hp) b.gHp = null; } }
    }
    this.bubbles.forEach(p => p.t++); this.bubbles = this.bubbles.filter(p => p.t < 100);
    if (this.banner && ++this.banner.t > this.banner.life) this.banner = null;
    if (this.cutin && ++this.cutin.t > 52) this.cutin = null;
    if (this.splash && ++this.splash.t > 46) this.splash = null;
    if (this.timing && this.timing.end > 0 && --this.timing.end === 0) this.timing = null;
    this.fx.update();
  }
  // 敵人倒下：把本體畫到離屏畫布，切成碎片飛散
  shatter(b) {
    b.fade = 0; if (Game.fast) return;
    const w = b.big ? 220 : 110, h = b.h + 46, cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
    const c = cv.getContext('2d'); c.scale(2, 2); drawEnemy(c, b.d.draw, w / 2, h - 12, { t: this.t + b.hx, dir: 1 });
    this.fx.shatter(cv, b.x - w / 2, b.y - (h - 12), w, h, 2, { pow: b.big ? 1.6 : 1, cols: b.big ? 10 : 6, rows: b.big ? 9 : 5 });
    SE.shatter(); this.fx.shake(b.big ? 9 : 3, b.big ? 26 : 8); if (b.big) this.fx.flash(0.8);
  }

  *main() {
    yield* this.intro();
    while (!this.result) {
      this.turn++;
      this.startTurn();
      yield* this.inputPhase();
      this.ui = {};
      if (this.result) break;
      this.decideEnemyTargets();
      const orders = this.makeOrders();
      yield* this.resolve(orders);
      if (!this.result) yield* this.turnEnd();
    }
    yield* this.finish();
  }
  // 進場：我方從右側跑進來、敵方從左側浮現，不停下來等訊息
  *intro() {
    this.phase = 'intro'; this.fx.flash(0.85);
    for (const b of this.party) { b.x = b.hx + 150 + b.idx * 26; b.pose = 'walk'; this.move(b, b.hx, b.hy, 14 + b.idx * 2, { trail: true, end: 'stand' }); }
    for (const e of this.enemies) { e.x = e.hx - 46; e.fade = 0; e.appear = true; this.move(e, e.hx, e.hy, 16); }
    yield wt(20);
    { const who = this.alive('p'); if (who.length) Voice.play(pick(who).a.id, 'start'); }
    if (this.o.pre) { this.say('搶得先機！', 60); this.fx.lines(470, 300, '#fff3c4', 14); }
    if (this.bossKind) { this.fx.shake(5, 18); yield wt(10); }
  }

  startTurn() {
    this.sailMark = null;
    for (const b of this.all()) { b.guard = false; b.trim = false; b.osActive = false; b.osUsed = false; b.jit = rnd(10); }
    this.escFail = false; this.cmds = new Map(); this.autoSpent = 0; this.pendCost = 0;
    // 燈火：這回合的亮度現在定下來，之後不管燒掉多少燈油都等下回合才變
    { const nl = lightTier(G.sys.mana), old = this.light; this.light = nl;
      if (this.turn > 1 && nl !== old) { this.say(`燈火轉${nl > old ? '暗' : '亮'}——${LIGHT.names[nl]}`, 70); this.lightT = this.rt; SE.tone(nl > old ? 330 : 392, 0.3, 'sine', 0.07, nl > old ? -150 : 200); }
      else if (this.turn === 1 && nl >= 2) { this.say(`燈火${LIGHT.names[nl]}——${G.sys.priv.sight ? '看不清敵人的動作' : '攻擊容易落空'}`, 80); this.lightT = this.rt; } }
    // 超載戰：燈油到「過亮」線以上，這回合對手的火更痛
    { const ov = this.overOf(), was = this.glare; this.glare = !!ov && G.sys.mana >= ov.warn;
      if (ov && this.turn === 1) { this.say(`火被灌進燈裡——燈油到 ${ov.cap} 就會超載`, 110); this.lightT = this.rt; }
      else if (this.glare && !was) { this.say(`燈火過亮——再灌下去就要超載`, 80); this.lightT = this.rt; SE.tone(660, 0.3, 'sine', 0.06, 300); } }
    // 敵方的行動（招式）在我方輸入之前就決定；目標則等我方輸入完才決定
    // 獵隊隊長：生命剩一半以下，叫還站著的部下退下，之後自己多動一次
    // talk：生命掉過某條線，開口說一句（賽恩）。一次掉過好幾條線，只說最後那一句
    for (const e of this.alive('e')) if (e.d.talk) { let k = e.talkN || 0; while (k < e.d.talk.length && e.hp <= e.mhp * e.d.talk[k][0]) k++; if (k > (e.talkN || 0)) { e.talkN = k; this.say(e.d.talk[k - 1][1], 130); } }
    for (const e of this.alive('e')) if (e.d.dismiss && !e.dismissed && e.hp <= e.mhp * e.d.dismiss.at) { e.dismissed = true; const men = this.alive('e').filter(x => x !== e); for (const x of men) x.gone = true; this.say(men.length ? e.d.dismiss.say : e.d.dismiss.alone, 120); e.flash = 6; SE.tone(147, 0.5, 'triangle', 0.07); }
    this.eActs = []; let allMagic = false;
    for (const e of this.alive('e')) {
      if (e.os >= 100) { e.os = 0; e.osActive = true; this.pop(e, '燃魂！', COL.os, true); this.fx.lines(e.x, e.y - e.h / 2, '#f4c542', 10); }
      let ap = e.d.ap + (e.dismissed ? e.d.dismiss.ap : 0) + (e.d.hush && e.d.hush.dark ? e.d.hush.dark[this.light] : 0), n = 0; const used = {};      // hush.dark：你的燈越暗，他一回合出手越多次
      if (e.d.snuff && !e.snuffed && e.hp <= e.mhp * e.d.snuff.at) { const sid = e.d.snuff.sid; e.snuffed = true; used[sid] = true; ap -= SKILLS[sid].ap || 100; this.eActs.push({ user: e, kind: 'skill', sid, target: null, n, jit: rnd(10) }); n++; }
      // 蓄壓：壓力滿了，這一回合一定先放那一招（鍋爐守的「洩壓」）。真的放出來才歸零，被暈住的話下一回合照放
      if (e.d.charge && (e.charge || 0) >= e.d.charge.at) { const sid = e.d.charge.sid; used[sid] = true; ap -= SKILLS[sid].ap || 100; this.eActs.push({ user: e, kind: 'skill', sid, target: null, n, jit: rnd(10) }); n++; }
      // 風車：每隔幾回合，葉片轉到我方某一個人的頭上（照隊伍順序輪），這回合那一下一定砸在他身上。下指令的時候就看得到是誰
      if (e.d.sail && this.turn % e.d.sail.every === 0) {
        const c = this.alive('p');
        if (c.length) { const t = c[(e.sailN || 0) % c.length], sid = e.d.sail.sid; e.sailN = (e.sailN || 0) + 1; used[sid] = true; ap -= SKILLS[sid].ap || 100; this.eActs.push({ user: e, kind: 'skill', sid, target: null, fixed: t, n, jit: rnd(10) }); n++; this.sailMark = { b: t, e }; this.say(`葉片轉到了 ${t.name} 的頭上`, 90); SE.tone(180, 0.35, 'triangle', 0.06, -60); }
      }
      while (ap > 0 && n < 8) {
        // 同一回合不重複同一招；整個敵隊每回合只放一次全體魔法
        let opts = [['attack', e.d.rates.attack || 0]].concat(e.d.skills.filter(([id]) => !used[id] && !(allMagic && SKILLS[id].scope === 'all' && SKILLS[id].magic)));
        { const lt = lightTrait(e.d), k = lt && lt.snuffW ? lt.snuffW[this.light] : 1; if (k !== 1) opts = opts.map(([id, w]) => { const s = SKILLS[id] || {}; return [id, s.damp || s.snuffTo != null || s.drain ? w * k : w]; }); }      // 畏光：燈太亮就想把它弄暗
        if (e.d.rates.flee && this.turn > 1) opts.push(['flee', e.d.rates.flee]);
        let tot = opts.reduce((s, x) => s + x[1], 0), r = rnd(Math.max(1, tot)), sid = 'attack'; for (const [id, w] of opts) { if (r < w) { sid = id; break; } r -= w; }
        if (sid === 'flee') { this.eActs.push({ user: e, kind: 'flee', sid: 'attack', n, jit: rnd(10) }); break; }
        const sk = SKILLS[sid]; ap -= sk.ap || 100; if (sid !== 'attack') used[sid] = true; if (sk.scope === 'all' && sk.magic) allMagic = true;
        this.eActs.push({ user: e, kind: 'skill', sid, target: null, n, jit: rnd(10) }); n++;
      }
    }
    this.previewOrder();
  }
  decideEnemyTargets() { for (const a of this.eActs) if (a.kind === 'skill') a.target = a.fixed && a.fixed.alive ? a.fixed : this.pickTarget(); }      // fixed：事先指定好的對象（風車的葉片）
  pickTarget() { const c = this.alive('p'); if (!c.length) return null; let tot = c.reduce((s, b) => s + b.targetRate(), 0), r = rnd(tot); for (const b of c) { if (r < b.targetRate()) return b; r -= b.targetRate(); } return c[0]; }
  speedOf(act) {
    const u = act.user, sk = SKILLS[act.sid] || {}; let s = u.stat('agi') * (u.side === 'p' ? stanceOf(u.a).agi / 100 : 1) * 2 + (act.jit != null ? act.jit : u.jit != null ? u.jit : rnd(10)) + (sk.speed || 0);   // 亂數在回合開頭就骰好，預覽才會跟實際一樣
    if (u.side === 'p') { const tac = Battle.tac(); s += (tac.speed || 0) - (tac.late ? 2000 : 0); if (this.o.pre && this.turn === 1) s += 1000; }
    else { s = s * (100 - 20 * (act.n || 0)) / 100; const lt = lightTrait(u.d); if (lt && lt.spd) s = s * lt.spd[this.light] / 100; }      // 趨光：明亮時動得快
    return s;
  }
  // 行動順序預覽（需要「潮汐之燈」特權才會顯示）。防禦的人固定排在最後。
  // hover：正在選指令的人暫時要用的招式／目標 {b, sid, target, guard}；還沒選的人先以「…」佔位
  previewOrder(hover) {
    const l = this.eActs.map((a, k) => ({ user: a.user, kind: a.kind, sid: a.sid, speed: this.speedOf(a), ord: k }));
    for (const b of this.alive('p')) {
      if (!b.canAct()) continue;
      const c = this.cmds.get(b), hv = hover && hover.b === b ? hover : null;
      const gk = hv ? (hv.trim ? 'trim' : hv.guard ? 'guard' : null) : c && (c.kind === 'guard' || c.kind === 'trim') ? c.kind : null, g = !!gk;      // 防禦和挑燈都排在最後
      const e = { user: b, ord: 100 + b.idx, guard: g, hov: !!hv };
      if (g) { e.kind = gk; e.dn = hv ? !!hv.dn : !!(c && c.dn); } else if (hv) { e.kind = hv.sid ? 'skill' : 'pend'; e.sid = hv.sid; e.target = hv.target; } else if (c) { e.kind = c.kind; e.sid = c.sid; e.target = c.target; e.bag = c.bag; } else e.kind = 'pend';
      e.speed = g ? -4000 : this.speedOf({ user: b, sid: e.kind === 'pend' ? 'attack' : e.sid }); e.lab = this.planLabel(e);
      l.push(e);
    }
    this.plan = l.sort((a, b) => b.speed - a.speed || a.ord - b.ord); this.linkPlan(this.plan);
  }
  planLabel(e) { return e.kind === 'trim' ? (e.dn ? '壓燈' : '挑燈') : e.guard || e.kind === 'guard' ? '防禦' : e.kind === 'pend' ? '…' : e.kind === 'item' ? ((ITEMS[G.bag[e.bag]] || {}).name || '道具') : e.kind === 'flee' ? '逃走' : SKILLS[e.sid].name; }
  // 算出我方哪幾招會接成連擊（規則與 perform 相同），接不上的地方記下原因。敵方的招式不公開，所以不算
  linkPlan(list) {
    const tac = Battle.tac(), cs = e => e.user.side === 'p' && this.isComboSkill(e), ok = e => this.affordable(e) && e.user.canAct();
    for (const e of list) { e.link = false; e.cn = 0; e.cEnd = null; e.why = null; e.whyTo = null; e.inChain = false; e.closed = false; }
    for (let i = 0; i < list.length;) {
      const a = list[i]; let j = i;
      if (cs(a) && ok(a) && !tac.noCombo && (SKILLS[a.sid].combo === 1 || SKILLS[a.sid].combo === 2)) {
        let tg = SKILLS[a.sid].scope === 'one' ? a.target : null;       // target 是 undefined 代表還沒選目標，預覽時先當作接得上
        while (j + 1 < list.length) {
          const nx = list[j + 1]; if (!cs(nx) || !ok(nx)) break;
          const ns = SKILLS[nx.sid]; if (!(ns.combo === 1 || ns.combo === 3)) break;
          if (ns.scope === 'one' && nx.target !== undefined) { if (tg && nx.target !== tg) break; if (!nx.target || !nx.target.alive) break; tg = nx.target; }
          list[j].link = true; j++; if (ns.combo === 3) break;
        }
      }
      if (j > i) { a.cn = j - i + 1; a.cEnd = list[j]; for (let k = i; k <= j; k++) list[k].inChain = true; list[j].closed = SKILLS[list[j].sid].combo === 3; }
      i = j + 1;
    }
    const ps = []; list.forEach((e, k) => { if (cs(e)) ps.push(k); });
    for (let q = 0; q + 1 < ps.length; q++) {
      const a = list[ps[q]], b = list[ps[q + 1]], mid = list.slice(ps[q] + 1, ps[q + 1]); if (a.link || a.closed) continue;
      const sa = SKILLS[a.sid], sb = SKILLS[b.sid]; let why;
      if (tac.noCombo) why = q ? null : '此戰術不能連擊';
      else if (mid.some(e => e.kind === 'pend')) why = null;
      else if (mid.some(e => e.user.side === 'e')) why = '敵方插隊';
      else if (mid.length) why = '中間不是連擊招';
      else if (!ok(a) || !ok(b)) why = '精神不足';
      else if (sa.combo === 3) why = '收尾招不能起手';
      else if (sb.combo === 2) why = '起手招不能接';
      else why = '目標不同';
      if (why) { a.why = why; a.whyTo = b; }
    }
  }
  // 選這一招會不會跟目前已經下好的指令接成連擊（招式清單用來打亮）
  wouldLink(b, sid) { const keep = this.plan; this.previewOrder({ b, sid }); const i = this.plan.findIndex(e => e.user === b), r = i >= 0 && (this.plan[i].link || (i > 0 && this.plan[i - 1].link)); this.plan = keep; return !!r; }
  makeOrders() {
    const list = this.eActs.slice(); list.forEach((a, k) => a.ord = k);
    if (!this.escFail) for (const [b, c] of this.cmds) { if (c.kind === 'guard') { b.guard = true; continue; } if (c.kind === 'trim') { b.trim = c.dn ? -1 : 1; continue; } const a = Object.assign({ user: b, ord: 100 + b.idx }, c); a.lab = this.planLabel(a); list.push(a); }
    list.forEach(a => { a.speed = this.speedOf(a); a.st = 0; });
    list.sort((a, b) => b.speed - a.speed || a.ord - b.ord);
    this.plan = list.concat(this.party.filter(b => b.guard || b.trim).map(b => ({ user: b, kind: b.trim ? 'trim' : 'guard', guard: true, lab: b.trim ? (b.trim < 0 ? '壓燈' : '挑燈') : '防禦' }))); this.linkPlan(this.plan);
    return list;
  }

  *inputPhase() {
    this.phase = 'input';
    const ps = this.party, nxt = (k, d) => { while (k >= 0 && k < ps.length && !ps[k].canAct()) k += d; return k; };
    if (this.auto || this.mode === 'auto') { for (const b of ps) if (b.canAct()) this.cmds.set(b, this.autoCmd(b)); yield wt(this.auto ? 1 : 8); return; }
    if (this.mode === 'repeat') { for (const q of ps) if (q.canAct()) this.cmds.set(q, this.repeatCmd(q)); yield wt(8); return; }
    this.fx.camTo(40, 0, 1.07, 0.14);
    let i = nxt(0, 1);
    while (i >= 0 && i < ps.length) {
      const b = ps[i];
      b.pose = 'stand'; this.move(b, b.hx - 22, b.hy, 6); this.menuT0 = this.rt;          // 輪到的人往前站一步
      const r = yield* this.cmdFor(b, i === 0);
      this.move(b, b.hx, b.hy, 6);
      if (r === 'back') { const p = nxt(i - 1, -1); if (p >= 0) { i = p; this.cmds.delete(ps[i]); this.previewOrder(); } continue; }
      if (r === 'repeat' || r === 'auto') { this.mode = r; this.splash = { s: r === 'repeat' ? '重複指令' : '自動戰鬥', t: 0 }; SE.spark(); this.cmds = new Map(); for (const q of ps) if (q.canAct()) this.cmds.set(q, r === 'repeat' ? this.repeatCmd(q) : this.autoCmd(q)); return; }
      if (r === 'allguard') { this.cmds = new Map(); for (const q of ps) if (q.canAct()) this.cmds.set(q, { kind: 'guard' }); return; }
      if (r === 'end') return;
      this.cmds.set(b, r); this.last[b.a.id] = r; this.previewOrder(); i = nxt(i + 1, 1);
    }
  }
  repeatCmd(b) {
    const l = this.last[b.a.id], en = this.alive('e');
    if (!l || l.kind !== 'skill') return l && (l.kind === 'guard' || l.kind === 'trim') ? { kind: l.kind, dn: l.dn } : { kind: 'skill', sid: 'attack', target: en[0] };
    const sk = SKILLS[l.sid], c = Object.assign({}, l);
    if (sk.type === 'magic' && wickCost(b.a, l.sid, this.oilFor(b)).short) return { kind: 'skill', sid: 'attack', target: en[0] };      // 重複指令不會自己去燒芯
    if (sk.scope === 'one' && (!c.target || !c.target.alive)) c.target = en[0];
    return c;
  }
  autoCmd(b) {
    const a = b.a, en = this.alive('e'); if (b.os >= 100) this.doOS(b, true);
    const hurt = this.alive('p').filter(q => q.hp < q.mhp * 0.4)[0];
    if (hurt) { const k = G.bag.indexOf('i_hp'); if (k >= 0 && !this._autoItem) { this._autoItem = true; return { kind: 'item', bag: k, target: hurt }; } const heal = usableMagic(a).filter(s => SKILLS[s].heal && G.sys.mana >= skillCost(a, s))[0]; if (heal) return { kind: 'skill', sid: heal, target: hurt }; }
    this._autoItem = false;
    // 自動戰鬥不把燈燒到昏暗以下（頭目戰照舊放）
    const oil = G.sys.mana - this.autoSpent, burn = s => skillCost(a, s) + (SKILLS[s].damp || 0);
    // 超載戰：照目前排好的指令，回合結束時燈油會到頂的話，就壓燈
    { const ov = this.overOf(), proj = ov ? oil + ov.pour - mapBurn(this.o.mapId) + this.eActs.reduce((s, q) => s + (SKILLS[q.sid].fuel || 0), 0) : 0;      // 對手這回合要「傾注」的話也算進去（有見心之燈就看得到）
      if (ov && proj >= ov.cap) { this.autoSpent += PRESS_OIL; return { kind: 'trim', dn: true }; } }
    // 對手會靜靜熄燈：照這樣下去回合結束會掉到昏暗的話，就挑燈
    { const hs = this.hushOf(); if (hs && oil - mapBurn(this.o.mapId) - hs.d.hush.drop < LIGHT.min[1]) { this.autoSpent -= TRIM_OIL; return { kind: 'trim' }; } }
    const mg = usableMagic(a).filter(s => SKILLS[s].pow > 0 && !SKILLS[s].heal && (this.bossKind ? oil >= burn(s) + 6 : oil - burn(s) >= LIGHT.min[1]));
    const ar = usableArts(a).filter(s => a.sp >= skillCost(a, s));
    const cands = (mg.length && a.stats.mag >= 8 && chance(55) ? mg : ar.length ? ar : ['attack']);
    const sid = pick(cands), tg = en.slice().sort((x, y) => x.hp - y.hp)[0];
    if (SKILLS[sid].type === 'magic') this.autoSpent += burn(sid);
    return { kind: 'skill', sid, target: tg };
  }
  // 燃魂：生命全滿，發動後的第一次行動傷害 ×1.5，效果持續到回合結束
  doOS(b, quiet) {
    b.a.pale = Math.min(5, (b.a.pale || 0) + 1);      // 燃魂的代價：燒自己的魂，立繪的顏色褪掉一點（回小屋休息才恢復）
    b.os = 0; b.osActive = true; b.osUsed = false; b.hp = b.mhp; SE.os(); if (!quiet) Voice.play(b.a.id, 'os'); this.pop(b, '燃魂！', COL.os, true); b.flash = 10; b.sq = -0.5; b.pose = 'cast'; b.poseT = 40; b.osT = 40;
    this.fx.lines(b.x, b.y - 26, '#f4c542', 16); this.fx.shock(b.x, b.y, '#f4c542', 70); this.fx.shake(4, 12);
    for (let i = 0; i < 14; i++) this.fx.aura(b.x, b.y, 'gold', 1);
    if (!quiet && !Game.fast && Art.hasBust(b.a.id)) this.cutin = { key: b.a.id, t: 0 };
    this.previewOrder();
  }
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
  // 清單游標。extra 每幀先呼叫，回傳值不是 undefined 就直接結束（用來處理快捷鍵）；按住 Shift 時方向鍵讓給快捷指令
  *pick(n, start, set, extra, lr) {
    let idx = clamp(start || 0, 0, Math.max(0, n - 1));
    for (;;) {
      set(idx); yield 1;
      if (extra) { const e = extra(idx); if (e !== undefined) return e; }
      if (Input.hold('shift') && this.ui.shiftMenu) continue;
      // 直接點選（手指或滑鼠）：指令一點就決定；招式與目標點一下移過去，再點一下決定
      const pt = Input.pt, hit = pt && this.hitAt(pt, this.ui.cmd ? 'cmd' : this.ui.list ? 'list' : this.ui.target ? 'target' : '');
      if (hit && hit.i < n) { if (hit.go || hit.i === idx) { SE.ok(); return hit.i; } SE.cursor(); idx = hit.i; continue; }
      let m = moveCursor(idx, n);
      if (lr && m === idx) { if (Input.rep('left')) { SE.cursor(); m = (idx + n - 1) % n; } else if (Input.rep('right')) { SE.cursor(); m = (idx + 1) % n; } }
      if (m !== idx) { idx = m; continue; }
      if (Input.press('ok')) { SE.ok(); return idx; }
      if (Input.press('cancel')) { SE.cancel(); return -1; }
    }
  }
  hitAt(p, kind) {
    let best = null, bd = 1e9;
    for (const q of this.hits) { if (q.kind !== kind || p.x < q.x || p.x >= q.x + q.w || p.y < q.y || p.y >= q.y + q.h) continue; const d = Math.hypot(p.x - q.x - q.w / 2, p.y - q.y - q.h / 2) - (q.pri || 0) * 1000; if (d < bd) { bd = d; best = q; } }
    return best;
  }
  *cmdFor(b, leader) {
    const a = b.a; let ci = this.last[a.id] ? (this.last[a.id].ci || 0) : 0, shiftWas = false, shiftUsed = false, shiftIgnore = Input.hold('shift');
    for (;;) {
      const arts = usableArts(a), magic = usableMagic(a);
      const taken = new Set([...this.cmds.values()].filter(c => c.kind === 'item').map(c => c.bag));           // 同一格道具每回合只能用一次
      const bagItems = G.bag.map((id, k) => ({ label: ITEMS[id].name, id, k })).filter(it => !taken.has(it.k));
      const cmds = [{ id: 'attack', label: '攻擊', help: '以武器攻擊敵方 1 體（有機會靈光一閃學會新武技）' + (G.sys.priv.leap ? '　命中瞬間按 Z 可追擊' : '') }];
      if (arts.length) cmds.push({ id: 'arts', label: '武技', help: '消耗精神使用武技。連續出招可形成連擊' });
      if (magic.length) cmds.push({ id: 'magic', label: '魔法', help: '消耗隊伍共用的魔力（燈油）施展魔法。燒得越多，下回合越暗' });
      cmds.push({ id: 'guard', label: '防禦', help: '本回合受到的傷害−30%，行動順序排到最後' });
      cmds.push({ id: 'trim', label: '挑燈', help: `這回合不行動，把燈芯挑亮：回合結束時燈油 +${TRIM_OIL}。行動順序排到最後` });
      if (this.overOf()) cmds.push({ id: 'press', label: '壓燈', help: `這回合不行動，把燈芯壓低：回合結束時燈油 −${PRESS_OIL}。行動順序排到最後` });
      if (bagItems.length) cmds.push({ id: 'item', label: '道具', help: '使用戰鬥道具欄中的消耗品' });
      if (this.canEscape) cmds.push({ id: 'escape', label: '喝退', help: `威嚇敵人結束戰鬥（成功率 ${this.escRate()}%）。失敗則本回合無法行動` });
      ci = Math.min(ci, cmds.length - 1); let hov = -1;
      const r = yield* this.pick(cmds.length, ci, i => {
        if (i !== hov) { hov = i; this.previewOrder({ b, guard: cmds[i].id === 'guard', trim: cmds[i].id === 'trim' || cmds[i].id === 'press', dn: cmds[i].id === 'press' }); }
        this.pendCost = cmds[i].id === 'trim' ? -TRIM_OIL : cmds[i].id === 'press' ? PRESS_OIL : 0;          // 燈籠旁的「下回合亮度」跟著預覽
        this.ui = { actor: b, cmd: { items: cmds, idx: i }, help: cmds[i].help + (b.os >= 100 ? '　【Ctrl：燃魂】' : ''), stance: true, tacHint: TACTICS_ON && leader, shiftMenu: Input.hold('shift') && !shiftIgnore };
      }, () => {
        // Shift：放開＝重複上回合；按住再按方向＝全員指令
        if (shiftIgnore) { if (!Input.hold('shift')) shiftIgnore = false; }
        else if (Input.hold('shift')) {
          shiftWas = true;
          if (Input.press('down')) return 'repeat';
          if (Input.press('left')) return 'auto';
          if (Input.press('right')) { SE.ok(); return 'allguard'; }
          if (Input.press('up')) { shiftUsed = true; const l = this.party.filter(q => q.alive && q.os >= 100); if (l.length) l.forEach((q, k) => this.doOS(q, k > 0)); else SE.buzz(); }
        } else if (shiftWas) { shiftWas = false; if (!shiftUsed) return 'repeat'; shiftUsed = false; }
        if (Input.press('ctrl')) { if (b.os >= 100) this.doOS(b); else SE.buzz(); }
        // 戰鬥方式：←→（或點上方的標籤）切換，當回合生效
        { const tapS = Input.pt && this.hitAt(Input.pt, 'stance'), dir = tapS ? 1 : !Input.hold('shift') && !shiftIgnore ? (Input.press('right') ? 1 : Input.press('left') ? -1 : 0) : 0;
          if (dir) { const n = STANCE_LIST.length; a.stance = STANCE_LIST[(STANCE_LIST.indexOf(a.stance || 'even') + dir + n) % n]; const st = stanceOf(a); SE.cursor(); this.pop(b, st.name, st.color, true); hov = -1; } }
        if (TACTICS_ON && leader && !Input.hold('shift') && !shiftIgnore && (Input.press('left') || Input.press('right'))) { const n = G.sys.tacEquip.length; G.sys.tac = (G.sys.tac + (Input.press('right') ? 1 : n - 1)) % n; SE.cursor(); this.previewOrder(); this.say('戰術：' + Battle.tac().name, 50); }
      });
      if (r === 'repeat' || r === 'auto' || r === 'allguard') return r;
      if (r === -1) return 'back';
      ci = r; const c = cmds[r].id;
      if (c === 'guard') return { kind: 'guard', ci };
      if (c === 'trim') return { kind: 'trim', ci };
      if (c === 'press') return { kind: 'trim', dn: true, ci };
      if (c === 'escape') { yield* this.tryEscape(); return 'end'; }
      if (c === 'attack') { const t = yield* this.pickTarget_('one', b, 'attack'); if (t !== -1) return { kind: 'skill', sid: 'attack', target: t, ci }; continue; }
      if (c === 'arts' || c === 'magic') {
        const list = c === 'arts' ? arts : magic; let si = Math.max(0, list.indexOf(c === 'arts' ? this.last[a.id + ':arts'] : this.last[a.id + ':magic']));
        this.menuT0 = this.rt;
        for (;;) {
          const items = list.map(s => { const sk = SKILLS[s], cost = skillCost(a, s), wk = c === 'magic' ? wickCost(a, s, this.oilFor(b)) : null, lack = c === 'arts' ? a.sp < cost : wk.short > 0 && a.hp <= wk.hp, wick = !!wk && wk.short > 0 && !lack ? wk.hp : 0; const chain = G.sys.priv.tide && !lack && this.wouldLink(b, s); const nx = c === 'magic' && !lack ? lightTier(this.projMana(b, cost + (sk.damp || 0))) : this.light, drop = nx > this.light; return { label: sk.name, right: wick ? `${cost} 生命−${wick}` : drop ? `${cost} →${LIGHT.names[nx]}` : cost, rcolor: wick ? COL.coral : drop ? LIGHT.col[nx] : null, drop: drop ? nx : 0, dim: lack, sid: s, lack, wick, tag: ['', '連', '起', '收'][sk.combo || 0], all: sk.scope === 'all' || sk.scope === 'allies', chain, color: chain ? '#ffe08a' : null }; });
          let hs = -1;
          const k = yield* this.pick(items.length, si, i => { const sk = SKILLS[items[i].sid]; this.pendCost = c === 'magic' && !items[i].lack ? skillCost(a, items[i].sid) + (sk.damp || 0) : 0; if (i !== hs) { hs = i; this.previewOrder({ b, sid: items[i].sid }); } this.ui = { actor: b, list: { title: c === 'arts' ? `武技（${WTYPES[actorWType(a)].name}）　消耗精神` : '魔法　消耗魔力', items, idx: i }, help: this.skillHelp(sk) + (items[i].lack ? (c === 'arts' ? '　※精神不足' : '　※燈油和生命都不夠') : items[i].wick ? `　※燒芯：損失 ${items[i].wick} 生命` : items[i].drop ? `　※下回合燈火轉為${LIGHT.names[items[i].drop]}` : '') }; });
          if (k === -1) { this.pendCost = 0; break; } si = k;
          if (items[k].lack) { SE.buzz(); continue; }          // 精神不足；或是燈油不足、生命又不夠燒芯
          const sk = SKILLS[items[k].sid], t = yield* this.pickTarget_(sk.scope, b, items[k].sid);
          if (t !== -1) { this.pendCost = 0; this.last[a.id + ':' + c] = items[k].sid; return { kind: 'skill', sid: items[k].sid, target: t, ci }; }
        }
        this.menuT0 = this.rt; continue;
      }
      if (c === 'item') {
        const k = yield* this.pick(bagItems.length, 0, i => { this.ui = { actor: b, list: { title: '道具', items: bagItems, idx: i }, help: ITEMS[bagItems[i].id].desc }; this.pendCost = -(ITEMS[bagItems[i].id].oil || 0); });
        this.pendCost = 0; if (k === -1) continue;
        if (ITEMS[bagItems[k].id].oil) return { kind: 'item', bag: bagItems[k].k, target: b, ci };          // 燈油瓶是倒進隊伍的燈裡，不用選對象
        const t = yield* this.pickTarget_('ally', b, null);
        if (t !== -1) return { kind: 'item', bag: bagItems[k].k, target: t, ci };
      }
    }
  }
  // 輪到 b 出手時燈裡大概還剩多少：扣掉其他人這回合已經排好的魔法（不知道順序，所以算保守一點）
  oilFor(b) { let m = G.sys.mana; for (const [q, c] of this.cmds) { if (q === b || c.kind !== 'skill') continue; const s = SKILLS[c.sid]; if (s.type === 'magic') m -= skillCost(q.a, c.sid) + (s.damp || 0); } return Math.max(0, m); }
  // 預估下回合開始時的燈油：扣掉其他人這回合已經排好的魔法，再扣掉回合結束時燈自己燒掉的。extra 是正要選的這一招
  projMana(b, extra) {
    let m = G.sys.mana - (extra || 0);
    for (const [q, c] of this.cmds) { if (q === b) continue; if (c.kind === 'trim') m += c.dn ? -PRESS_OIL : TRIM_OIL; if (c.kind === 'item') m += (ITEMS[G.bag[c.bag]] || {}).oil || 0; if (c.kind !== 'skill') continue; const s = SKILLS[c.sid]; if (s.type === 'magic') m -= skillCost(q.a, c.sid) + (s.damp || 0); }
    const ov = this.overOf();      // 超載戰：回合結束時對手還會再灌一次火
    return clamp(clamp(m, 0, MAX_MANA) - mapBurn(this.o.mapId) + (ov ? ov.pour : 0), 0, MAX_MANA);
  }
  skillHelp(sk) { const cb = ['', '【連擊↕】', '【連擊↓起手】', '【連擊↑收尾】'][sk.combo || 0]; return (sk.pow ? `[威力]${sk.pow} ` : '') + cb + ' ' + (sk.desc || ''); }
  *pickTarget_(scope, b, sid) {
    if (scope === 'all' || scope === 'allies' || scope === 'self') {
      // 全體技也給一次確認，同時讓所有目標亮起來
      const list = scope === 'self' ? [b] : scope === 'allies' ? this.alive('p') : this.alive('e');
      if (sid) this.previewOrder({ b, sid, target: null });
      const k = yield* this.pick(1, 0, () => { this.ui = { actor: b, target: { list, idx: -1, all: true }, help: scope === 'all' ? '目標：敵方全體' : scope === 'allies' ? '目標：我方全體' : '目標：自己' }; });
      return k === -1 ? -1 : null;
    }
    const list = scope === 'ally' ? this.party.filter(q => q.alive) : this.alive('e');
    if (!list.length) return -1;
    let st = 0; const l = this.last[b.a.id]; if (l && l.target) st = Math.max(0, list.indexOf(l.target));
    let ht = -1; const k = yield* this.pick(list.length, st, i => { if (i !== ht) { ht = i; if (sid) this.previewOrder({ b, sid, target: list[i] }); } this.ui = { actor: b, target: { list, idx: i }, help: scope === 'ally' ? '選擇我方目標' : '選擇目標' + this.weakText(list[i]) }; }, null, true);
    return k === -1 ? -1 : list[k];
  }
  // 屬性相性：打中過才會記住（存檔保留）；有「潮汐之燈」特權則一開始就全部看得到
  elKnown(e) { if (e.side !== 'e') return [[], []]; const el = e.d.el || {}, seen = (G.sys.elSeen || {})[e.id] || {}, ks = Object.keys(el).filter(k => EL_NAMES[k] && el[k] !== 100 && (G.sys.priv.tide || seen[k])); return [ks.filter(k => el[k] > 100).map(k => EL_NAMES[k]), ks.filter(k => el[k] < 100).map(k => EL_NAMES[k])]; }
  weakText(e) { const [w, r] = this.elKnown(e), lt = e.side === 'e' && lightTrait(e.d); return (lt ? `　${lt.name}` : '') + (w.length ? `　弱點：${w.join('・')}` : '') + (r.length ? `　抵抗：${r.join('・')}` : ''); }
  escRate() { const ep = Math.max(...this.alive('e').map(e => e.d.power * (0.6 + 0.2 * e.rank))); let r = Math.round(80 * partyPower() / Math.max(1, ep - 10)) + this.escBonus; if (this.o.pre) r = 100; return r >= 100 ? (this.o.pre ? 100 : 95) : r; }
  *tryEscape() {
    this.ui = {};
    if (rnd(100) < this.escRate()) { this.result = 'escape'; return; }
    this.escBonus += 15; this.escFail = true; this.cmds = new Map(); this.say('喝退失敗…本回合無法行動！', 60); SE.buzz(); this.fx.shake(3, 10); yield wt(30);
  }

  // ───────── 行動執行 ─────────
  *resolve(orders) {
    this.phase = 'act'; this.acc = 0; this.queue = orders; this.fx.camReset(0.2);
    for (const b of this.party) if (b.guard) { this.pop(b, '防禦', '#9fd0ff'); this.fx.add('ring', b.x - 14, b.y - 26, { life: 14, size: 8, r1: 26, col: '#9fd0ff', w: 3 }); }
    for (const b of this.party) if (b.trim) this.pop(b, b.trim < 0 ? '壓燈' : '挑燈', b.trim < 0 ? '#c9b6f2' : COL.gold);
    yield wt(8);
    while (this.queue.length && !this.result) {
      const act = this.queue.shift(); this.acting = [act]; act.st = 1;
      yield* this.perform(act);
      for (const a of this.acting) a.st = 2; this.acting = [];
      this.checkEnd();
    }
    for (const b of this.all()) if (b.alive && !b.gone) this.goHome(b);
    this.phase = 'end';
  }
  isComboSkill(act) { if (act.kind !== 'skill') return false; const s = SKILLS[act.sid]; return s.type !== 'normal' && s.pow > 0 && !s.heal && (s.scope === 'one' || s.scope === 'all') && (s.combo || 0) > 0; }
  affordable(act) { const u = act.user; if (u.side !== 'p') return true; const s = SKILLS[act.sid]; return s.type === 'arts' ? u.sp >= skillCost(u.a, act.sid) : true; }
  *perform(act) {
    const u = act.user;
    if (!u.alive || u.gone) return;
    if (!u.canAct()) { this.pop(u, u.has('sleep') ? 'Zzz…' : '無法行動', '#c8c8e8'); yield wt(12); return; }
    if (act.kind === 'flee') { this.say(`${u.name} 逃走了！`, 50); u.gone = true; u.hp = 0; u.fled = true; SE.dash(); yield wt(16); return; }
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
        this.queue.shift(); chain.push(nx); this.acting.push(nx); if (ns.combo === 3) break;
      }
    }
    if (chain.length >= 2) yield* this.combo(chain);
    else yield* this.exec(act, { k: 0 });
  }
  // 連擊：鏡頭推近、成員接力出招不回位，最後一擊放慢並彈出合計傷害
  *combo(chain) {
    const fx = this.fx, n = chain.length, side = chain[0].user.side, foe = this.alive(side === 'p' ? 'e' : 'p');
    const nm = chain.map((c, i) => { const cn = SKILLS[c.sid].cn || [SKILLS[c.sid].name, SKILLS[c.sid].name]; return i < n - 1 ? cn[0] : cn[1]; }).join('');
    this.comboBanner = { s: `${pick(COMBO_WORDS)}的 ${n} 連擊！`, name: nm, t: 0, names: [], total: 0, show: 0, side }; this.hitCount = 0; SE.spark();
    const focus = chain.find(c => SKILLS[c.sid].scope === 'one' && c.target), fxp = focus ? focus.target.hx : foe.reduce((s, b) => s + b.hx, 0) / Math.max(1, foe.length);
    fx.camFocus(fxp, 300, 1.1 + Math.min(n, 5) * 0.03, 0.12); fx.lines(fxp, 290, side === 'p' ? '#fff3c4' : '#f0806f', 10 + n * 3);
    yield wt(16);
    this.comboHits = new Map(); const totals = new Map(), osMul = (100 - (Math.min(n, 5) - 1) * 10) / 100;
    for (let k = 0; k < n; k++) {
      if (k) chain[k - 1].st = 2; chain[k].st = 1;
      if (!chain[k].user.canAct()) continue;
      this.comboBanner.names.push({ s: SKILLS[chain[k].sid].name, who: chain[k].user.name, t: this.t });
      const before = new Map(totals);
      yield* this.exec(chain[k], { k, chain: true, last: k === n - 1, totals, osMul });
      for (const [t, v] of totals) if (v !== (before.get(t) || 0)) this.comboHits.set(t, (this.comboHits.get(t) || 0) + 1);
    }
    yield wt(6);
    for (const [t, v] of totals) if ((this.comboHits.get(t) || 0) >= 2 || totals.size === 1) fx.num(t.hx, t.hy - t.h - 26, v, { color: COL.gold, size: 30, crit: true, tag: `${n} 連擊　合計`, tagCol: '#fff3c4', life: 70 });
    if (totals.size) { fx.flash(0.35); SE.crit(); }
    for (const c of chain) if (c.user.alive) this.goHome(c.user);
    fx.camReset(0.14); yield wt(20);
    this.comboBanner = null;
  }
  targetsOf(u, sk, tg) {
    const foe = u.side === 'p' ? 'e' : 'p', own = u.side;
    if (sk.scope === 'all') return this.alive(foe);
    if (sk.scope === 'allies') return this.alive(own);
    if (sk.scope === 'self') return [u];
    if (sk.scope === 'ally') return tg && tg.alive ? [tg] : this.alive(own).slice(0, 1);
    if (tg && tg.alive && !tg.gone) return [tg];
    const c = this.alive(foe); return c.length ? [u.side === 'p' ? c[0] : pick(c)] : [];   // 目標已倒下：我方改打第一個敵人，敵方重新抽選
  }
  // 命中前先決定結果，演出再依序把它套用到目標上
  roll(u, t, sk, sid, o) {
    const magic = sk.type === 'magic' || !!sk.magic;
    if (sk.heal) return { type: 'heal', v: calcDamage(u, t, sk) };
    if (sk.buff) return { type: 'buff' };
    if (!(sk.pow > 0)) return { type: 'state' };
    // 落空：昏暗、漆黑時，雙方的物理單體攻擊都可能揮空。魔法本身就是光，不會落空；連擊中、燃魂後的第一擊也不會
    if (!magic && sk.scope === 'one' && !o.chain && !(u.osActive && !u.osUsed) && !(u.side === 'e' && (lightTrait(u.d) || {}).noMiss) && rnd(100) < LIGHT.miss[this.light]) return { type: 'miss' };
    if (t.side === 'p' && !o.chain) {      // 被動反應的順序：格擋 → 掩護 → 看破（連擊中全部無效）
      if (!magic && rnd(100) < gemVal(t.a, 'g_block')) return { type: 'block' };
      if (sk.scope === 'one' && !o.counter) { const s = this.party.find(m => m !== t && m.alive && m.canAct() && rnd(100) < gemVal(m.a, 'g_cover')); if (s) return { type: 'cover', saver: s }; }
      if (sk.ev && this.light <= 1 && t.canAct() && equippedGemLv(t.a, 'g_evade') && (t.a.seen || []).includes(sid)) return { type: 'evade' };   // 看不清楚就看不破
    }
    const r = calcDamage(u, t, sk, { k: o.k, weak: o.weak, mul: sk.darkPow && this.light >= 2 ? 1 + sk.darkPow / 100 : sk.glarePow && this.glare ? 1 + sk.glarePow / 100 : 1 }); r.type = 'dmg'; r.left = r.dmg; return r;
  }
  *exec(act, cx) {
    const u = act.user, fx = this.fx; let sid = act.sid, sk = SKILLS[sid], sparked = false, weak = false, wick = 0;
    if (!u.canAct() && !cx.forced) return;
    // 趨光的敵人在漆黑裡找不到光，原地打轉（頭目不會）
    if (u.side === 'e' && !u.d.boss && !cx.chain) { const lt = lightTrait(u.d); if (lt && lt.lost && rnd(100) < lt.lost[this.light]) { this.pop(u, '找不到光', '#c8c8e8', true); u.sq = 0.6; this.move(u, u.hx + 14, u.hy, 8, { arc: 8 }); yield wt(10); this.goHome(u, 8, 0); yield wt(8); return; } }
    u.poseT = 0;
    if (u.side === 'e' && u.d.sail && sid === u.d.sail.sid) this.sailMark = null;      // 葉片要砸下來了，頭上的記號收掉
    let targets = this.targetsOf(u, sk, act.target); if (!targets.length) return;
    // 靈光：普攻或武技時判定，學到後當場改用新技
    if (u.side === 'p' && !cx.counter && (sk.type === 'normal' || sk.type === 'arts')) {
      const ns = tryFlash(u.a, this.maxRank, this.bossKind, sid, LIGHT.flash[this.light]);   // 黑暗中靈光來得更快
      if (ns) {
        sparked = true; sid = ns; sk = SKILLS[ns]; targets = this.targetsOf(u, sk, act.target);
        u.flash = 12; u.pose = 'cast'; SE.bulb(); this.sparkFx = { b: u, t: 0 }; fx.dimT = 0.45; fx.lines(u.x, u.y - 60, '#fff3b0', 20); fx.camFocus(u.x, u.y - 20, 1.16, 0.25);
        this.say(`靈光一閃！　${sk.name}`, 80); Voice.play(u.a.id, 'spark'); this.stop(6); yield wt(34); this.sparkFx = null; fx.dimT = 0; if (!cx.chain) fx.camReset(0.2);
      }
    }
    // 看破：被敵人的招式盯上時，有機率當場看穿，之後這一招對他無效
    if (u.side === 'e' && sk.ev && !cx.chain && this.light <= 1) {
      for (const t of targets) {
        if (t.side !== 'p' || !t.canAct() || !equippedGemLv(t.a, 'g_evade')) continue; t.a.seen = t.a.seen || [];
        if (t.a.seen.includes(sid) || rnd(100) >= sk.ev / 2 * (10 + gemVal(t.a, 'g_evade')) / 10) continue;
        t.a.seen.push(sid); this.sparkFx = { b: t, t: 0 }; SE.bulb(); t.flash = 10; this.say(`${t.name} 看破了「${sk.name}」！`, 70); yield wt(28); this.sparkFx = null;
      }
    }
    if (u.side === 'p' && !sparked) {
      if (sk.type === 'arts') { const c = skillCost(u.a, sid); if (u.sp < c) { sid = 'attack'; sk = SKILLS.attack; targets = this.targetsOf(u, sk, act.target); } else u.sp -= c; }
      if (sk.type === 'magic') {
        // 燒芯施法：燈油不夠就燒自己。輪到他時才結算，所以同一回合先倒進燈油瓶就不用燒
        const w = wickCost(u.a, sid, G.sys.mana);
        if (w.short && u.hp <= w.hp) { this.say(sk.name + '（燒不起來）', 44); this.pop(u, '生命不足', '#c8c8e8', true); SE.buzz(); yield wt(22); return; }
        addMana(-w.need); if (w.short) { wick = w.hp; u.hp -= wick; }
      }
    }
    if (u.side === 'e' && sk.damp) addMana(-sk.damp);       // 敵人的水、霧招式會打濕燈芯
    if (u.side === 'e' && sk.fuel) { addMana(sk.fuel); SE.tone(392, 0.35, 'sawtooth', 0.05, 380); fx.flash(0.25); }      // 傾注：一次灌進一大截
    if (u.side === 'e' && sk.drain && G.sys.mana > (sk.drainFloor || 0)) { G.sys.mana = Math.max(sk.drainFloor || 0, G.sys.mana - sk.drain); SE.tone(330, 0.3, 'sine', 0.07, -150); }      // 收燈：一次收走一大截
    if (u.side === 'e' && sk.snuffTo != null && G.sys.mana > sk.snuffTo) { G.sys.mana = sk.snuffTo; SE.tone(330, 0.3, 'sine', 0.07, -150); }      // 熄燈招：亮度下一回合才跟著變
    if (u.side === 'p' && !cx.counter && !sparked) Voice.play(u.a.id, cx.chain && cx.last ? 'combo' : sid === 'attack' ? 'attack' : sk.type === 'magic' ? 'magic' : 'arts');
    if (sid !== 'attack' && !cx.chain && !cx.quiet && !sparked) this.say(sk.name + (wick ? '（燒芯）' : weak ? '（燈油不足）' : ''), 44);
    if (wick) { this.pop(u, `燒芯 −${wick}`, COL.coral, true); u.flash = 8; u.pShake = 6; fx.lines(u.x, u.y - 24, '#f0806f', 10); SE.tone(196, 0.28, 'sawtooth', 0.05, 240); yield wt(14); }
    if (sk.harmless) { this.move(u, u.hx - 34, u.hy - 6, 16, { arc: 22 }); yield wt(18); this.move(u, u.hx, u.hy, 16, { arc: 14 }); yield wt(18); return; }      // 不是攻擊：只是繞著燈飛一圈
    const magic = sk.type === 'magic' || !!sk.magic, isAtk = sk.pow > 0 && !sk.heal, f = skillFx(u, sid, sk);
    const rolls = new Map(); for (const t of targets) rolls.set(t, this.roll(u, t, sk, sid, { k: cx.k, weak, chain: cx.chain, counter: cx.counter }));
    const st = { u, sk, sid, f, magic, weak, cx, heavy: !!f.heavy, anyHit: false };
    if (u.osActive && !u.osUsed && isAtk) { u.trailOn = 40; fx.lines(u.x, u.y - 24, '#f4c542', 8); }
    yield* this.animate(st, targets, (t, i, n) => this.strike(st, t, rolls.get(t), i, n));
    if (u.side === 'e' && u.d.charge && sid === u.d.charge.sid) u.charge = 0;
    // 蓄壓的招式（添煤）：壓力 +1，滿了就預告下一回合的大招
    if (u.side === 'e' && sk.charge && u.d.charge && u.alive) {
      const c = u.d.charge; u.charge = Math.min(c.at, (u.charge || 0) + sk.charge); const full = u.charge >= c.at;
      this.pop(u, `${c.name} ${u.charge}/${c.at}`, full ? COL.coral : '#ffd678', true); u.flash = 6; SE.tone(full ? 140 : 110, 0.3, 'sawtooth', 0.05, full ? 260 : 120);
      if (full) { this.say(`${u.name}的${c.name}到頂了——下一回合會${SKILLS[c.sid].name}`, 80); fx.lines(u.x, u.y - u.h / 2, '#f0806f', 12); yield wt(24); }
    }
    // 普通攻擊命中後看準時機按 Z 可以追擊（需要「躍動的祝福」）
    if (sid === 'attack' && u.side === 'p' && G.sys.priv.leap && !cx.chain && !cx.counter && !this.auto && !this.mode && !Game.fast && st.anyHit && targets[0].alive) yield* this.selfCombo(st, targets[0]);
    if (u.side === 'p' && sk.kindle && st.anyHit && !weak) addMana(sk.kindle);   // 火魔法命中：濺出的火星補回一點燈油
    if (isAtk) u.osUsed = true;
    // 行動者的燃魂量表、成長、熟練度、武器鍛鍊度
    this.gainOS(u, (sk.type === 'normal' ? 25 : (sk.os || 20)) * (u.side === 'e' ? 0.5 : 1) * (cx.osMul || 1));
    if (u.side === 'p' && !cx.counter) {
      const a = u.a, cn = this.cnt[a.id], mul = this.growMul();
      if (isAtk) { const n = growHP(a, this.maxRank, sk.type !== 'normal', mul, cn); if (n) this.bubble(u, `生命 +${n}`); const m = growSP(a, this.maxRank, mul, cn); if (m) this.bubble(u, `精神 +${m}`); }
      const sg = growStat(a, this.maxRank, magic, mul, cn); if (sg) this.bubble(u, `${STAT_NAMES[sg]} +1`);
      const key = sk.type === 'magic' ? sk.el : actorWType(a); if (gainProf(a, key, this.maxRank, sk.type === 'magic')) this.bubble(u, `${sk.type === 'magic' ? EL_NAMES[key] + '魔法' : WTYPES[key].name}熟練 Lv${profLv(a, key)}`);
      if (!magic && isAtk && this.forged[a.id].w++ < 2 && gainForge(a.weapon, true)) this.bubble(u, `${WEAPONS[a.weapon.id].name} 鍛鍊Lv↑`);
    }
    // 收招：連擊中留在原地接力；平常邊跳回去邊讓下一個人開始行動
    if (!cx.chain) this.goHome(u);
    // 反擊晶石：受到單體物理攻擊後以普攻反擊（連擊中不觸發）
    if (st.anyHit && !cx.chain && !cx.counter && !magic && sk.scope === 'one' && u.alive) {
      const t = targets[0];
      if (t.side === 'p' && t.canAct() && rnd(100) < gemVal(t.a, 'g_counter')) { this.say(`${t.name} 的反擊！`, 40); this.pop(t, '反擊！', '#ffd678', true); yield wt(6); yield* this.exec({ user: t, sid: 'attack', target: u, kind: 'skill' }, { k: 0, counter: true }); }
    }
  }
  // 衝向對手時用哪個姿勢：有跑步循環圖的人用跑的，腳會動；沒有就用單張的衝刺姿勢
  runPose(u) { return u.a && Art.hasPose(u.a.id, 'run1') ? 'run' : 'dash'; }
  // 劍技各自的打法。姿勢名 tn／th／wh／st 是各招的 8 格分鏡，圖還沒畫的時候會借用現有的姿勢（見 sprites.js 的 POSE_FALLBACK）
  //   借用的時候沒有「背對」的圖，所以用左右翻面代替轉身；等分鏡圖來了，轉身是畫在圖裡的，就不翻
  *swordAct(act, st, targets, strike, g) {
    const { u, f, cx } = st, fx = this.fx, { ay, mx, my, multi, dir } = g, one = targets[0], el = g.el || 'phys', n = f.cuts.length;
    const ax = g.ax - dir * (multi ? 30 : 16);      // 招式分鏡的劍伸得比較遠，站得比一般攻擊再後面一點，才不會整個人疊在對方身上
    const hx = (multi ? mx : one.x) - dir * 12, hy = (multi ? my : one.y) - (multi ? 24 : one.h * 0.5), hold = cx.chain ? 4 : 9, own = k => Art.hasPose(u.a.id, k + '1');
    const hit = i => targets.forEach(t => strike(t, i, n)), cut = (kind, o) => { fx.slash(hx, hy, Object.assign({ dir, kind, el, r: 34 }, o)); SE.slash(); };
    const turn = (k, back) => { u.flip = back && !own(k) ? -1 : 1; };
    u.mv = null; u.flip = 1;
    if (act !== 'gale' && act !== 'star') { fx.dust(u.x, u.y, dir, 5); SE.dash(); u.pose = this.runPose(u); this.move(u, ax, ay, 7, { trail: true }); yield wt(7); }
    if (act === 'turn') {
      // 回身斬：踩住煞車 → 轉身背對 → 借轉身的力道橫掃 → 揮過頭 → 收劍
      u.pose = 'tn1'; fx.dust(ax, ay, -dir, 3); yield wt(2); turn('tn', true); u.pose = 'tn2'; yield wt(3); u.pose = 'tn3'; yield wt(2);
      turn('tn'); u.pose = 'tn4'; this.move(u, ax + dir * 9, ay, 3); cut('spin'); yield wt(1); u.pose = 'tn5'; yield wt(1); hit(0);
      u.pose = 'tn6'; yield wt(3); u.pose = 'tn7'; yield wt(hold >> 1); u.pose = 'tn8'; yield wt(hold - (hold >> 1));
    } else if (act === 'twin') {
      // 雙月：先一道橫的，踏前半步，再跳起來由下往上挑第二道
      u.pose = 'tn3'; fx.dust(ax, ay, -dir, 3); yield wt(2); u.pose = 'tn4'; cut('h'); yield wt(1); u.pose = 'tn5'; yield wt(1); hit(0);
      u.pose = 'tn6'; this.move(u, ax + dir * 8, ay, 3); yield wt(3); u.pose = 'windup'; u.sq = 1; yield wt(2);
      u.pose = 'attack2'; this.move(u, ax + dir * 14, ay, 9, { arc: 24 }); cut('u', { r: 40 }); yield wt(2); hit(1);
      yield wt(7); u.sq = 0.8; u.pose = 'tn7'; yield wt(hold >> 1); u.pose = 'tn8'; yield wt(hold - (hold >> 1));
    } else if (act === 'gale') {
      // 疾風突：不跑過去。原地後拉、壓低，然後一瞬間刺到對方面前，停住，抽劍
      u.pose = 'th1'; this.move(u, u.x - dir * 10, u.y, 4); fx.gather(u.x, u.y - 22, 'wind', 6); SE.charge(); yield wt(4); u.pose = 'th2'; u.sq = 0.9; yield wt(3);
      SE.dash(); fx.dust(u.x, u.y, dir, 6); u.pose = 'th3'; u.trailOn = 9; this.move(u, ax + dir * 8, ay, 4, { ease: Ease.in2 }); yield wt(2); u.pose = 'th4'; yield wt(2);
      u.pose = 'th5'; fx.bolt(u.x, hy, hx + dir * 80, hy, 5, { el, size: 8 }); fx.lines(hx, hy, '#dff6ff', 8); SE.slash(); fx.camPunch(0.04); yield wt(1); hit(0);
      u.pose = 'th6'; fx.dust(u.x, u.y, -dir, 4); yield wt(4); this.move(u, ax, ay, 4); u.pose = 'th7'; yield wt(Math.max(2, hold >> 1)); u.pose = 'th8'; yield wt(hold - (hold >> 1));
    } else if (act === 'wheel') {
      // 旋輪斬：蹲低，原地轉兩圈，第二圈甩出去掃到全體，煞住
      const R = f.r || 72, sp = ['wh2', 'wh3', 'wh4', 'wh5'];
      u.pose = 'wh1'; u.sq = 1.1; fx.dust(ax, ay, -dir, 3); yield wt(3);
      for (let rev = 0; rev < 2; rev++) for (let k = 0; k < 4; k++) {
        turn('wh', k >= 2); u.pose = sp[k]; if (k === 0) { cut('spin', { r: R * (rev ? 0.8 : 0.55), life: 7 }); fx.dust(ax, ay, rev ? dir : -dir, 3); }
        yield wt(rev ? 1 : 2);
      }
      turn('wh'); u.pose = 'wh6'; cut('spin', { r: R }); fx.shake(3, 8); yield wt(2); hit(0);
      yield wt(2); u.pose = 'wh7'; fx.dust(u.x, u.y, dir, 4); yield wt(hold >> 1); u.pose = 'wh8'; yield wt(hold - (hold >> 1));
    } else if (act === 'star') {
      // 碎星：蹲下蓄力 → 高高跳到對方頭上 → 最高點舉劍停一拍 → 直直劈下來 → 著地
      const x0 = u.x, y0 = u.y, top = 92;
      u.pose = 'st1'; u.sq = 1.3; fx.dust(u.x, u.y, dir, 4); yield wt(4); SE.dash(); u.pose = 'st2'; u.trailOn = 12;
      for (let i = 1; i <= 10; i++) { const k = Ease.out(i / 10); u.x = lerp(x0, ax, k); u.y = lerp(y0, ay, k); u.z = top * k; yield wt(1); }
      u.pose = 'st3'; fx.lines(u.x, u.y - u.z - 30, '#fff3c0', 6); for (let i = 1; i <= 4; i++) { u.z = top + Math.sin(i / 4 * Math.PI) * 4; yield wt(1); }
      u.pose = 'st4'; u.trailOn = 6; for (let i = 1; i <= 4; i++) { const k = i / 4; u.z = top * (1 - k * k); yield wt(1); }
      u.z = 0; u.pose = 'st5'; cut('v', { r: 46 }); yield wt(1); hit(0); u.sq = 1.5;
      if (f.quake) { fx.shock(hx, (multi ? my : one.hy) + 2, EL_FX.earth[1], 84); fx.shake(8, 16); SE.earth(); } fx.dust(ax, ay, dir, 5); fx.dust(ax, ay, -dir, 5);
      yield wt(2); u.pose = 'st6'; yield wt(5); u.pose = 'st7'; yield wt(hold >> 1); u.pose = 'st8'; yield wt(hold - (hold >> 1));
    } else if (act === 'dance') {
      // 流光連舞：正面橫斬 → 跳起上挑 → 閃到背後突刺 → 從頭上交叉斬 → 回到正面高高劈下
      u.pose = 'tn4'; cut('h'); yield wt(1); u.pose = 'tn5'; yield wt(1); hit(0); yield wt(2);
      u.pose = 'attack2'; u.trailOn = 6; this.move(u, ax + dir * 10, ay, 6, { arc: 20 }); cut('u', { r: 38 }); yield wt(2); hit(1); yield wt(3);
      u.mv = null; u.z = 0; u.trailOn = 6; u.x = 2 * one.x - ax; u.y = ay; u.flip = -1; u.pose = 'th4'; yield wt(1);      /* 閃到對方背後（和正面等距），轉回來面向對方 */
      u.pose = 'th5'; fx.slash(hx, hy, { dir: -dir, kind: 'h', el, r: 36 }); SE.slash(); yield wt(2); hit(2); yield wt(2);
      u.flip = 1; u.trailOn = 6; u.x = one.x; u.y = ay; u.z = one.h + 26; u.pose = 'st4'; cut('x', { r: 38 }); yield wt(3); hit(3); yield wt(2);
      u.trailOn = 8; u.x = ax; u.z = 78; u.pose = 'st3'; fx.lines(u.x, u.y - u.z - 30, '#fff3c0', 8); yield wt(3);
      u.pose = 'st4'; for (let i = 1; i <= 3; i++) { u.z = 78 * (1 - i * i / 9); yield wt(1); }
      u.z = 0; u.pose = 'st5'; cut('v', { r: 50 }); fx.flash(0.25, '#fff3c0'); yield wt(1); hit(4); u.sq = 1.5; fx.dust(ax, ay, dir, 5); fx.dust(ax, ay, -dir, 5);
      yield wt(2); u.pose = 'st6'; yield wt(5); u.pose = 'st7'; yield wt(hold >> 1); u.pose = 'st8'; yield wt(hold - (hold >> 1));
    }
    u.flip = 1; u.z = 0;
  }
  // 依技能的演出設定排動作；strike(t, i, n) 把第 i 段（共 n 段）套用到目標上
  *animate(st, targets, strike) {
    const { u, sk, f, cx } = st, fx = this.fx, dir = u.side === 'p' ? -1 : 1, m = f.m, one = targets[0], el = f.el || sk.el || null;
    const mx = targets.reduce((s, t) => s + t.hx, 0) / targets.length, my = targets.reduce((s, t) => s + t.hy, 0) / targets.length;
    const hitsN = f.cuts ? f.cuts.length : (f.hits || 1), ko = cx.chain ? cx.k : 0;
    if (one === u || sk.heal || sk.buff) {
      // 回復、強化：短詠唱後直接生效
      u.pose = 'cast'; fx.circle(u.x, u.y + 2, sk.heal ? 'heal' : el, 22); fx.gather(u.x, u.y - u.h * 0.6, sk.heal ? 'heal' : el, 8); SE.charge(); yield wt(9);
      targets.forEach(t => strike(t, 0, 1)); yield wt(10); return;
    }
    if (m === 'melee' || m === 'leap' || m === 'sweep') {
      const multi = targets.length > 1, reach = 40 + (multi ? 24 : one.big ? 34 : 0) + (u.big ? 34 : 0);
      const ax = (multi ? mx : one.hx) - dir * (reach + ko * 9), ay = (multi ? my : one.hy) + 1 + (ko % 2 ? 7 : 0);
      const style = u.side === 'e' && m === 'melee' && !multi ? u.d.style : null;      // 有些敵人的近身攻擊有自己的打法
      if (style === 'swoop') {
        // 燈蛾：先往後上方拉高，翅膀張開停一下，再斜斜俯衝下來，撞到後往上拉起飛回去
        const x0 = u.x, y0 = u.y, hy = one.y - one.h * 0.5; SE.dash(); u.pose = 'windup';
        for (let i = 1; i <= 9; i++) { const k = Ease.out(i / 9); u.x = x0 - dir * 20 * k; u.z = 44 * k; yield wt(1); }
        yield wt(3); u.pose = 'dash'; u.trailOn = 9; SE.dash();
        for (let i = 1; i <= 6; i++) { const k = i / 6, e = k * k; u.x = lerp(x0 - dir * 20, ax + dir * 14, e); u.y = lerp(y0, ay, e); u.z = 44 * (1 - e) + one.h * 0.35 * e; yield wt(1); }
        u.pose = 'attack'; fx.dust(u.x + dir * 10, ay, dir, 3); targets.forEach(t => strike(t, 0, 1)); yield wt(4);
        const zx = u.x, zz = u.z; u.pose = 'stand';
        for (let i = 1; i <= 7; i++) { const k = Ease.out(i / 7); u.x = zx - dir * 26 * k; u.z = zz + 34 * k; yield wt(1); }
        this.move(u, u.hx, u.hy, 13, { ease: Ease.io, z0: u.z, end: 'stand' }); yield wt(13); return;
      }
      if (style === 'phase') {
        // 霧影：原地散開，在對方面前凝回來，穿過去，再散開回到原位
        const hy = one.y - one.h * 0.5; u.pose = 'cast'; SE.dash();
        for (let i = 1; i <= 9; i++) { u.ghost = 1 - 0.9 * i / 9; yield wt(1); }
        u.x = ax - dir * 6; u.y = ay; u.pose = 'windup';
        for (let i = 1; i <= 7; i++) { u.ghost = 0.1 + 0.9 * i / 7; yield wt(1); }
        yield wt(2); u.pose = 'dash'; u.trailOn = 8; this.move(u, one.x + dir * 30, ay, 5, { ease: Ease.in2 }); yield wt(3);
        targets.forEach(t => strike(t, 0, 1)); yield wt(4);
        for (let i = 1; i <= 7; i++) { u.ghost = 1 - 0.9 * i / 7; yield wt(1); }
        u.mv = null; u.x = u.hx; u.y = u.hy; u.z = 0; u.pose = 'stand';
        for (let i = 1; i <= 8; i++) { u.ghost = 0.1 + 0.9 * i / 8; yield wt(1); }
        u.ghost = 1; return;
      }
      if (u.a && f.act && SWORD_ACTS.includes(f.act)) { yield* this.swordAct(f.act, st, targets, strike, { ax, ay, mx, my, multi, dir, el }); return; }
      fx.dust(u.x, u.y, dir, 5); SE.dash();
      if (style === 'bounce') {
        // 墨滴：原地先彈一小下，再高高彈起來砸到對方面前
        u.pose = 'windup'; u.sq = 1.2; yield wt(4); this.move(u, u.x, u.y, 7, { arc: 12 }); yield wt(7); u.sq = 1.4; yield wt(3);
        u.pose = 'jump'; this.move(u, ax, ay, 13, { arc: 54, ease: Ease.io, trail: true }); yield wt(13); u.sq = 1.5; fx.dust(ax, ay, dir, 5);
      } else if (style === 'scuttle') {
        // 鐵殼蟹：舉著螯，一段一段橫著逼近，每段中間頓一下
        u.pose = 'dash'; const x0 = u.x, y0 = u.y;
        for (let i = 1; i <= 3; i++) { this.move(u, lerp(x0, ax, i / 3), lerp(y0, ay, i / 3) + (i < 3 ? (i % 2 ? -7 : 7) : 0), 4, { ease: Ease.out3 }); yield wt(4); fx.dust(u.x, u.y, -dir, 2); yield wt(i < 3 ? 3 : 1); }
      } else if (style === 'spin') {
        // 錨仔：整隻轉一圈甩過去
        u.pose = 'spin'; this.move(u, ax, ay, 12, { arc: 20, ease: Ease.io, trail: true }); yield wt(12);
      } else if (m === 'leap') { const d = f.high ? 16 : 12; u.pose = 'jump'; this.move(u, ax, ay, d, { arc: f.high ? 120 : 70, ease: Ease.io, trail: true }); yield wt(d - 1); }
      else { const d = f.fast ? 5 : 8; u.pose = this.runPose(u); this.move(u, ax, ay, d, { trail: true }); yield wt(d); }
      // 每一下用哪種揮法：'seq' 是連續格（預備 → 揮到一半 → 揮到底 → 收招），其他是單張姿勢
      const sw = (u.a && Art.poseCfg(u.a.id, 'swing')) || ['attack', 'attack2'], seqOk = u.a && Art.hasPose(u.a.id, 'atk4');
      const swAt = i => { const p = sw[i % sw.length]; return p === 'seq' && !seqOk ? 'attack' : p; }, pre = i => swAt(i) === 'seq' ? 'atk1' : 'windup';
      u.pose = pre(0); fx.dust(ax, ay, -dir, 3); yield wt(2 + (u.side === 'e' && u.d.wind || 0));      // wind：大隻的出手前多停幾格，看得出要打了
      for (let i = 0; i < hitsN; i++) {
        const kind = f.cuts[i], lastHit = i === hitsN - 1, hx = (multi ? mx : one.x) - dir * 12, hy = (multi ? my : one.y) - (multi ? 24 : one.h * 0.5), seq = swAt(i) === 'seq';
        if (seq) { u.pose = 'atk2'; yield wt(2); }
        if (kind === 'thrust') fx.bolt(u.x, hy, hx + dir * 80, hy, 5, { el: el || 'phys', size: 8 });
        else if (kind) fx.slash(hx, hy, { dir, kind, el: el || 'phys', r: f.r || (f.heavy && lastHit ? 46 : 34) });
        if (kind) SE.slash();
        u.pose = seq ? 'atk3' : swAt(i);
        if (f.blur) { u.x = ax + (i % 2 ? 14 : -10) * -dir; u.trailOn = 5; }
        yield wt(2);
        if (m === 'leap' && lastHit && u.side === 'e') u.sq = 1.3;      // 敵人跳起來砸下去：著地時壓扁一下再彈回
        targets.forEach(t => strike(t, i, hitsN));
        if (lastHit && f.quake) { fx.shock(hx, (multi ? my : one.hy) + 2, EL_FX.earth[1], 84); fx.shake(8, 16); SE.earth(); }
        if (!lastHit) { yield wt(2); u.pose = pre(i + 1); yield wt(Math.max(1, (f.gap || 5) - 2)); }
      }
      const hold = cx.chain ? 4 : 10;
      if (swAt(hitsN - 1) === 'seq') { yield wt(hold >> 1); u.pose = 'atk4'; yield wt(hold - (hold >> 1)); } else yield wt(hold);
      return;
    }
    if (m === 'shot' || m === 'rain') {
      // 有連續格的弓手：抽箭 → 半拉 → 拉滿 → 放箭
      const seqShot = m === 'shot' && u.a && Art.hasPose(u.a.id, 'atk4');
      this.move(u, u.hx + dir * 14, u.hy, 4); u.pose = m === 'rain' ? 'cast' : seqShot ? 'atk1' : 'windup';
      if (f.charge) { fx.gather(u.x + dir * 12, u.y - 30, el || 'gold', 16); fx.circle(u.x, u.y + 2, el || 'gold', f.charge + 8); SE.charge(); if (seqShot) { yield wt(3); u.pose = 'atk2'; yield wt(3); u.pose = 'atk3'; yield wt(Math.max(2, f.charge - 6)); } else yield wt(f.charge); }
      else if (seqShot) { yield wt(2); u.pose = 'atk2'; yield wt(2); u.pose = 'atk3'; yield wt(3); } else yield wt(4);
      for (let i = 0; i < hitsN; i++) {
        const life = f.big ? 5 : 6;
        targets.forEach((t, j) => { const ty = t.y - t.h * 0.5; if (m === 'rain') fx.bolt(t.x - dir * (60 + rnd(50)), ty - 260, t.x, ty, life + 2, { el: el || 'phys', arrow: true, size: 4 }).delay = j; else fx.bolt(u.x + dir * 16, u.y - 30, t.x, ty, life, { el: el || 'phys', arrow: !f.big, size: f.big ? 10 : 4 }); });
        u.pose = m === 'rain' ? 'cast' : seqShot ? 'atk4' : 'attack2'; SE.arrow(); yield wt(life + (m === 'rain' ? 2 : 0));
        targets.forEach(t => strike(t, i, hitsN));
        if (seqShot) u.pose = 'attack2';       // 放箭那格是騰空的，命中後落回站穩的收弓姿勢
        if (i < hitsN - 1) { if (seqShot) { yield wt(2); u.pose = 'atk2'; yield wt(1); u.pose = 'atk3'; yield wt(2); } else yield wt(5); }
      }
      yield wt(cx.chain ? 4 : 8); return;
    }
    if (m === 'wave') {
      // 音波：以施放者為中心擴散的環
      if (u.side === 'e') { u.pose = 'toll1'; yield wt(7); u.pose = 'toll2'; }
      u.sq = -0.6; for (let i = 0; i < 3; i++) fx.add('ring', u.x, u.y - u.h * 0.5, { life: 24, size: 12, r1: 230, col: (EL_FX[el] || EL_FX.gold)[1], w: 6, delay: i * 4 });
      SE.heavy(); SE.tone(196, 0.6, 'sine', 0.08); fx.shake(5, 18); yield wt(11);
      targets.forEach(t => strike(t, 0, 1)); yield wt(10); if (u.side === 'e' && u.alive) u.pose = 'stand'; return;
    }
    // cast：腳下魔法陣聚氣 → 單體飛彈、全體由近到遠依序爆發
    const big = !!f.heavy, ch = big ? 18 : 12;
    u.pose = 'cast'; fx.circle(u.x, u.y + 2, el, ch + 14); fx.gather(u.x, u.y - u.h * 0.6, el, big ? 18 : 10); SE.charge();
    if (big) { fx.dimT = 0.35; fx.camPunch(0.03); }
    yield wt(ch);
    const rel = u.a && (Art.poseCfg(u.a.id, 'release') || (Art.hasPose(u.a.id, 'gc8') ? 'gc8' : null)); if (rel) { u.pose = rel; u.poseT = 0; }      /* gc8：手往前推出去的那一格 */
    if (targets.length === 1) { fx.bolt(u.x + dir * 14, u.y - u.h * 0.6, one.x, one.y - one.h * 0.5, 6, { el, size: big ? 10 : 6 }); yield wt(6); strike(one, 0, 1); }
    else { const ord = targets.slice().sort((a, b) => dir * (a.hx - b.hx)); for (let j = 0; j < ord.length; j++) { strike(ord[j], 0, 1); if (j < ord.length - 1) yield wt(3); } }
    if (f.quake) { fx.shock(mx, my + 2, EL_FX.earth[1], 110); fx.shake(8, 16); }
    yield wt(cx.chain ? 5 : big ? 13 : 9); fx.dimT = 0;
  }
  strike(st, t, r, i, n) {
    if (!r || r.done) return;
    const fx = this.fx, { u, sk, f, cx } = st, last = i === n - 1, dir = u.side === 'p' ? -1 : 1, px = t.x, py = t.y - t.h * 0.5;
    if (r.type === 'heal') { r.done = true; t.hp = Math.min(t.mhp, t.hp + r.v); fx.heal(t.x, t.y); this.pop(t, '+' + r.v, '#8ff0a0', true); SE.heal(); return; }
    if (r.type === 'buff') { r.done = true; this.addState(t, sk.buff, u); fx.buff(t.x, t.y, STATES[sk.buff].color); SE.heal(); return; }
    if (r.type === 'state') { r.done = true; fx.burst(px, py, f.el || 'dark'); SE.magic(); if (t.alive && sk.state) this.tryState(u, t, sk, st.weak); return; }
    if (r.type === 'miss') { r.done = true; this.pop(t, '落空', '#c8c8e8', true); SE.tone(520, 0.13, 'sine', 0.05, -330); t.kb = -dir * 5; return; }   // 不扣血，受擊者的燃魂也不累積
    if (r.type === 'block') { r.done = true; this.pop(t, '格擋！', '#9fd0ff', true); fx.hitSpark(px - dir * 16, py, { el: 'water' }); SE.guard(); t.kb = dir * 6; this.stop(3); return; }
    if (r.type === 'evade') { r.done = true; this.pop(t, '看破！', '#9ff0c8', true); SE.dash(); this.move(t, t.hx + dir * 36, t.hy, 8, { arc: 20, trail: true, land: () => { t.homeT = 6; } }); if (t.side === 'p') t.pose = 'jump'; return; }
    if (r.type === 'cover') { r.done = true; const s = r.saver; this.move(s, t.hx - dir * 28, t.hy + 2, 4, { trail: true }); s.pose = 'guard'; s.homeT = 18; this.pop(s, '掩護！', '#9fd0ff', true); fx.hitSpark(t.hx - dir * 40, py, { el: 'water', big: true }); SE.guard(); this.stop(4); return; }
    // 傷害：多段攻擊把總傷害分成幾段扣；任何一段把生命打到 0 就當場結算
    const part = last ? r.left : Math.min(r.left, Math.max(1, Math.floor(r.dmg / n))); r.left -= part;
    t.hp = Math.max(0, t.hp - part); st.anyHit = true;
    if (t.side === 'p' && t.hp > 0) Voice.play(t.a.id, 'hurt', { chance: 0.7, gap: 0.9 });
    if (t.side === 'e' && r.el !== 100 && EL_NAMES[r.elk]) { const seen = G.sys.elSeen || (G.sys.elSeen = {}); (seen[t.id] || (seen[t.id] = {}))[r.elk] = 1; }   // 記住打出來的弱點／抵抗
    const strong = (r.crit || st.heavy) && (last || t.hp <= 0);
    t.flash = 5; t.kb = dir * (strong ? 22 : 12); t.sq = 0.55; t.pShake = 9;
    if (st.magic) { fx.burst(px, py, f.el || sk.el || 'dark', st.heavy); const se = SE[f.el || sk.el]; if (typeof se === 'function' && (f.el || sk.el) !== 'heal') se.call(SE); else SE.magic(); }
    else { fx.hitSpark(px - dir * 6, py, { el: f.el || (r.el > 100 ? sk.el : null), big: strong, dir }); if (r.crit && last) SE.crit(); else if (strong) SE.heavy(); else SE.hit(); }
    fx.shake(strong ? 7 : 3, strong ? 14 : 8); this.stop(strong ? 5 : 2); if (r.crit && last) { fx.flash(0.3); fx.camPunch(0.05); }
    if (cx.chain) { this.hitCount++; SE.combo(this.hitCount); if (this.comboBanner) this.comboBanner.total += part; }
    const tag = !last && t.hp > 0 ? null : r.crit ? '會心！' : r.el > 100 ? '弱點！' : r.el < 100 ? '抵抗' : st.extra ? '追擊！' : null;
    if (this.t - (t.numT || -99) > 26) t.numN = 0; t.numT = this.t; const ny = t.hy - t.h - 2 - (t.numN++ % 5) * 15, small = cx.chain || (n > 1 && !last);
    fx.num(t.hx + frand(-12, 12), ny, part, { life: cx.chain ? 34 : 52, color: t.side === 'p' ? '#ff9a8a' : r.crit ? '#ffd678' : '#fff', size: r.crit && last && !cx.chain ? 27 : small ? 16 : 21, crit: r.crit && last, tag, tagCol: r.crit ? '#ffd678' : r.el < 100 ? '#b8bcd8' : '#ff9a5a' });
    if (cx.totals) cx.totals.set(t, (cx.totals.get(t) || 0) + part);
    if (t.states.sleep) delete t.states.sleep;
    if (!last && t.hp > 0) return;
    r.done = true;
    // 受擊者的燃魂量表、成長、防具鍛鍊度
    if (t.alive) this.gainOS(t, (sk.type === 'normal' ? 20 : 50) * r.dmg / t.mhp * (u.osActive ? 3 : 1));
    if (t.side === 'p' && t.alive && !st.extra) { const g = growHP(t.a, this.maxRank, false, this.growMul(), this.cnt[t.a.id]); if (g) this.bubble(t, `生命 +${g}`); if (this.forged[t.a.id].b++ < 2 && gainForge(t.a.body, false)) this.bubble(t, `${ARMORS[t.a.body.id].name} 鍛鍊Lv↑`); }
    if (!t.alive) this.kill(t);
    else if (sk.state) this.tryState(u, t, sk, st.weak);
  }
  kill(t) {
    t.states = {}; const fx = this.fx;
    if (t.side === 'e') {
      this.killed++; t.flash = 6;
      if (t.d.mortal) { t.lie = 'down'; SE.down(); }      // 會死的人（鐵柵鎮的獵人）：倒在原地。不碎掉、不退走，什麼字都不跳
      else if (t.d.yields) { t.lie = 'kneel'; SE.tone(196, 0.4, 'triangle', 0.06, -40); }      // 停手的人（蓋爾）：跪下來，留在場上
      else if (t.d.human) { t.gone = true; this.pop(t, t.d.falls ? '倒下' : '退走', '#c8c8e8', true, { delay: 4 }); SE.dash(); }      // 人類敵人不會碎掉：退進黑暗裡
      else if (t.d.topple && !Game.fast) { t.fall = 0.001; t.pose = 'stand'; t.mv = null; t.z = 0; }      // 慢慢倒下的頭目（潮鐘守衛）：不碎掉
      else t.dying = 5;
      if (t.d.oilDrop) { addMana(t.d.oilDrop); this.pop(t, `燈油 +${t.d.oilDrop}`, COL.gold, false, { delay: 12 }); }      // 礦燈蟲頭上的燈
      if (t.d.leader) { const men = this.alive('e'); for (const x of men) x.gone = true; if (men.length) this.say('獵人們放下了弩', 90); }      // 隊長停手，還站著的人也跟著停手
      if (!this.alive('e').length && !Game.fast) { this.slowT = 30; fx.flash(0.3); fx.camFocus(t.x, t.y - 20, t.big ? 1.3 : 1.18, 0.3); fx.lines(t.x, t.y - t.h / 2, '#fff', 22); this.hitStop = Math.max(this.hitStop, 7); }   // 最後一擊：停格＋慢動作
    } else { t.pose = 'down'; t.os = 0; t.osActive = false; SE.down(); Voice.play(t.a.id, 'down'); fx.shake(6, 14); this.move(t, t.hx, t.hy, 6); }
  }
  // 追擊：命中後在目標腳下跑出計時條，標記進入亮區時按 Z 就再補一刀（最多兩次，傷害 1/3、1/4）
  *selfCombo(st, t) {
    const { u, f, sk } = st, fx = this.fx, melee = f.m === 'melee';
    for (let n = 0; n < 2 && t.alive && u.canAct(); n++) {
      const D = 22, bar = this.timing = { t: 0, d: D, lo: 11 + n, hi: 18, x: t.hx, y: t.hy, ok: null, n, end: 0 };
      this.lock = true; this.hitStop = 0; let hit = false;
      for (let k = 0; k < D; k++) { bar.t = k; yield 1; if (Input.press('ok')) { hit = k >= bar.lo && k <= bar.hi; bar.ok = hit; break; } }
      this.lock = false; bar.end = 8;
      if (!hit) { if (bar.ok === false) SE.buzz(); return; }
      SE.combo(n + 3);
      const r = calcDamage(u, t, sk, {}); r.dmg = Math.max(1, Math.round(r.dmg / (n ? 4 : 3))); r.left = r.dmg; r.type = 'dmg'; r.crit = false;
      const hx = t.x + 12, hy = t.y - t.h * 0.5;
      if (melee) { fx.slash(hx, hy, { dir: -1, kind: n ? 'x' : 'u', el: 'gold' }); SE.slash(); yield wt(2); } else { fx.bolt(u.x - 16, u.y - 30, t.x, hy, 5, { el: 'gold', arrow: true }); SE.arrow(); yield wt(5); }
      this.strike({ u, sk, f, magic: false, weak: false, cx: {}, heavy: false, extra: true }, t, r, 0, 1);
      yield wt(7);
    }
  }
  growMul() { return Battle.tac().grow || 1; }
  // 昏暗、漆黑時我方的燃魂累積加快
  gainOS(b, v) { const tac = Battle.tac(); if (b.side === 'p') v = v * (tac.osRate != null ? tac.osRate : 100) / 100 * (100 + gemVal(b.a, 'g_burn')) / 100 * (v > 0 ? LIGHT.os[this.light] : 1); b.os = clamp(Math.round(b.os + v), 0, 100); }
  tryState(u, t, sk, weak) {
    const st = STATES[sk.state.id]; let p = (st.diff + (sk.state.bonus || 0)) * (100 - t.resist(sk.state.id)) / 100 * 10 * u.stat('luk') / t.stat('luk');
    if (sk.type === 'normal') p /= 2;
    if (weak) p /= 200;                                    // 魔力不足時附加機率幾乎歸零
    if (rnd(1000) < p) this.addState(t, sk.state.id, u);
  }
  addState(t, id, u) { const st = STATES[id]; t.states[id] = { turns: st.turns }; this.pop(t, st.name, st.color, false, { delay: 6 }); if (st.bad) this.fx.status(t.x, t.y - t.h * 0.6, st.color); }
  *useItem(act) {
    const u = act.user, id = G.bag[act.bag]; if (!id) return; const it = ITEMS[id]; let t = act.target; if (!t || !t.alive) t = this.alive('p')[0]; if (!t) return;
    G.bag.splice(act.bag, 1); this.queue.forEach(q => { if (q.kind === 'item' && q.bag > act.bag) q.bag--; });
    this.say(it.name, 44); u.pose = 'jump'; this.move(u, u.hx - 10, u.hy, 8, { arc: 14, end: 'stand' }); yield wt(8);
    if (it.hp) { t.hp = Math.min(t.mhp, t.hp + it.hp); this.pop(t, '+' + it.hp, '#8ff0a0', true); this.fx.heal(t.x, t.y); }
    if (it.sp) { t.sp = Math.min(t.a.msp, t.sp + it.sp); this.pop(t, '精神+' + it.sp, COL.sp, true); this.fx.buff(t.x, t.y, COL.sp); }
    if (it.cure) { for (const k in t.states) if (STATES[k].bad) delete t.states[k]; this.pop(t, '異常解除', '#8ff0a0'); this.fx.heal(t.x, t.y); }
    if (it.oil) { addMana(it.oil); this.pop(u, `燈油 +${it.oil}`, COL.gold, true); this.fx.add('ring', u.x - 14, u.y - 26, { life: 16, size: 8, r1: 30, col: '#ffe08a', w: 3 }); }
    SE.heal(); yield wt(12); this.goHome(u, 8, 0);
  }
  checkEnd() { if (!this.alive('e').length) this.result = 'win'; else if (!this.alive('p').length) this.result = 'lose'; }
  *turnEnd() {
    let any = false;
    for (const b of this.all()) {
      if (!b.alive || b.gone) continue;
      if (b.states.poison) { const d = Math.max(1, Math.round(b.mhp * 0.12)); b.hp = Math.max(0, b.hp - d); this.pop(b, d, STATES.poison.color); b.flash = 5; b.pShake = 6; this.fx.status(b.x, b.y - b.h * 0.5, STATES.poison.color); any = true; if (!b.alive) this.kill(b); }
      for (const k in b.states) { if (--b.states[k].turns <= 0) delete b.states[k]; }
    }
    // 挑燈：整回合沒被打倒、也還能動的人，把燈芯挑亮
    for (const b of this.party) if (b.trim && b.alive && b.canAct()) { const dn = b.trim < 0, v = dn ? -PRESS_OIL : TRIM_OIL; addMana(v); this.pop(b, `燈油 ${dn ? '−' + PRESS_OIL : '+' + TRIM_OIL}`, dn ? '#c9b6f2' : COL.gold, true); this.fx.add('ring', b.x - 14, b.y - 26, { life: 16, size: 8, r1: 30, col: dn ? '#c9b6f2' : '#ffe08a', w: 3 }); SE.get(); any = true; }
    addMana(-mapBurn(this.o.mapId));          // 燈在燒：每回合結束消耗燈油
    this.checkEnd(); yield wt(any ? 16 : 8);
    // 靜靜熄燈（賽恩）：每回合結束，你的燈就低一截。沒有聲音，沒有煙，他也沒有動。只有第一次會提一句
    { const hs = !this.result && this.hushOf(); if (hs && G.sys.mana > 0) { addMana(-hs.d.hush.drop); this.hushN = (this.hushN || 0) + 1; if (this.hushN === 1) { this.say('燈暗了一點。沒有風。', 90); yield wt(26); } else yield wt(8); } }
    // 超載戰：對手每回合結束都往燈裡灌火。燈油到頂就超載：全體重傷，燈芯燒斷，燈油歸零
    const ov = !this.result && this.overOf();
    if (ov) {
      const e = ov.e, fx = this.fx; addMana(ov.pour); this.pop(e, `灌火 +${ov.pour}`, '#ffe08a', true); fx.gather(e.x, e.y - e.h * 0.6, 'fire', 10); SE.tone(294, 0.3, 'sawtooth', 0.05, 260); yield wt(16);
      if (G.sys.mana >= ov.cap) {
        this.say('燈——超載！', 90); fx.flash(0.95); fx.shake(9, 26); SE.tone(880, 0.6, 'sawtooth', 0.08, -700); yield wt(22);
        yield* this.exec({ user: e, kind: 'skill', sid: ov.sid, target: null }, { forced: true, quiet: true });
        G.sys.mana = 0; this.overN = (this.overN || 0) + 1; fx.dimT = 0.5; this.say('燈芯燒斷了——一片漆黑', 80); yield wt(30); fx.dimT = 0;
        this.checkEnd();
      }
    }
  }
  *finish() {
    this.ui = {}; this.phase = 'act'; this.acc = 0; const fx = this.fx; for (const b of this.all()) b.osActive = false;
    if (this.result === 'win') {
      { const fl = this.enemies.find(e => e.fall > 0 && e.fall < 1.3); if (fl) while (fl.fall < 1.3) yield 1; }      // 等頭目倒到地上，才開始慶祝
      yield wt(22); this.phase = 'end'; fx.camReset(0.1);
      // 星屑 = rank×3×係數/10×(100+晶石+亂數)% ；素材每個掉落給「敵 rank」個
      let gold = 0; const drops = {}; let recipe = null, tactic = null;
      const gem = Math.max(0, ...this.party.map(b => gemVal(b.a, 'g_dust')));
      for (const e of this.enemies) {
        if (e.fled) continue;
        if (!e.d.human) gold += Math.max(1, Math.round(e.rank * 3 * e.d.coef / 10 * (100 + gem + rnd(20)) / 100));
        for (const d of e.d.drops) if (rnd(1000) < d.rate) drops[d.mat] = (drops[d.mat] || 0) + e.rank;
        if (TACTICS_ON && e.d.tactic && !G.sys.tactics.includes(e.d.tactic)) tactic = e.d.tactic;
      }
      // 對手全是人、而且有人死了：沒有音樂，沒有人跳起來。對手全是會死的人（獵人）的話，連結果視窗都是空的
      const human = this.enemies.every(e => e.d.human), killedMan = human && this.enemies.some(e => !e.alive && e.d.mortal), quiet = killedMan || this.enemies.some(e => e.d.quietWin), empty = killedMan && this.enemies.every(e => e.d.mortal);
      const loot = this.enemies.filter(e => e.d.loot && !e.alive).map(e => e.d.loot);      // loot：結果畫面多列出來的東西（緞帶）
      if (!quiet && chance(6 + this.maxRank)) { const pool = Object.keys(RECIPES).filter(r => !G.recipes.includes(r) && (WEAPONS[r] || ARMORS[r] || ITEMS[r]).rank <= Math.floor(this.maxRank / 2) + 1); if (pool.length) recipe = pick(pool); }
      if (G.sys.flags.star_coal) gold = Math.round(gold * COAL_DEAL);      // 守住熔爐之燈後，公會提高了紙月港星屑的收購價
      G.gold = Math.min(9999999, G.gold + gold); for (const k in drops) addMat(k, drops[k]);
      if (recipe) G.recipes.push(recipe); if (tactic) G.sys.tactics.push(tactic);
      // 勝利：活著的人依序跳起來，結果視窗不等動作結束就滑進來
      if (quiet) BGM.stop(1.2); else { SE.win(); BGM.play('victory', 0.55); const who = this.alive('p'); if (who.length) Voice.play(pick(who).a.id, 'win', { delay: 0.5 }); } if (this.bossKind && !human) fx.confetti();
      if (!quiet) this.party.forEach((b, i) => { if (b.alive) { b.pose = 'jump'; b.vic = true; this.move(b, b.hx, b.hy, 16 + i * 3, { arc: 26, end: 'stand' }); } });
      { const lead = this.enemies.find(e => e.d.endLine); this.ui = { result: { gold, drops, recipe, tactic, human, quiet, empty, loot, line: lead && lead.d.endLine, falls: human && this.enemies.some(e => e.d.falls), t0: this.rt } }; }
      let t = 0; for (;;) { yield 1; t++; if (t === 22 && !quiet) this.party.forEach(b => { if (b.alive) { b.pose = 'jump'; this.move(b, b.hx, b.hy, 14, { arc: 16, end: 'stand' }); } }); if (t > 10 && (Input.press('ok') || Input.press('cancel') || Input.pt || Input.hold('shift') || this.auto || (this.mode && t > 46))) break; }
      this.ui = {};
    } else if (this.result === 'lose') { BGM.stop(1.5); fx.dimT = 0.55; this.say('全員倒下了…', 110); yield wt(100); }
    else { this.say('成功喝退了敵人！', 50); for (const e of this.alive('e')) { e.kb = -14; this.move(e, e.hx - 40, e.hy, 14); e.appear = false; e.gone = true; } SE.dash(); yield wt(30); }
    // 戰後處理：清除狀態；倒下者生命 1；生命不會自動回復（有「潮汐之燈」特權才會）
    for (const b of this.party) { if (b.a.hp <= 0) b.a.hp = 1; if (b.a.sp <= 0) b.a.sp = 1; }
    if (G.sys.priv.tide && this.result !== 'lose') partyActors().forEach(a => a.hp = a.mhp);
    G.sys.battles++;
  }

  // ───────── 繪製 ─────────
  draw(ctx) {
    const fx = this.fx, u = this.ui; this.hits = [];
    ctx.fillStyle = COL.navy; ctx.fillRect(0, 0, W, H);
    ctx.save(); fx.applyCam(ctx);
    drawBackdrop(ctx, this.o.bg, this.o.camX || 0, this.o.seed);
    if (fx.dim > 0.01) { ctx.fillStyle = `rgba(14,10,30,${fx.dim})`; ctx.fillRect(-60, -60, W + 120, H + 120); }
    fx.draw(ctx, 0);
    const tgt = u.target ? (u.target.all ? u.target.list : [u.target.list[u.target.idx]]) : [];
    if (u.target) u.target.list.forEach((t, i) => { const [sx, sy] = this.scr(t.x, t.y), z = fx.cam.z, hw = (t.big ? 62 : 30) * z, up = (t.h + 16) * z; this.hits.push({ kind: 'target', i: u.target.all ? 0 : i, x: sx - hw, y: sy - up, w: hw * 2, h: up + 14 * z }); });
    for (const t of tgt) { ctx.strokeStyle = COL.gold; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(t.x, t.y + 2, (t.big ? 52 : 26) + Math.sin(this.rt * 0.2) * 2, t.big ? 13 : 8, 0, 0, 7); ctx.stroke(); }
    for (const b of this.all().slice().sort((a, c) => a.y - c.y)) this.drawBattler(ctx, b, tgt.includes(b));
    this.drawDark(ctx);
    this.drawSailMark(ctx);
    for (const e of this.enemies) this.drawEnemyInfo(ctx, e);     // 生命條與意圖畫在暗角上面，暗的時候才不會連提示都看不到
    fx.draw(ctx, 1);
    for (const t of tgt) { const yy = t.y - t.h - 22 + Math.sin(this.rt * 0.22) * 3; ctx.fillStyle = COL.gold; ctx.strokeStyle = COL.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t.x, yy + 10); ctx.lineTo(t.x - 8, yy - 2); ctx.lineTo(t.x + 8, yy - 2); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    if (this.sparkFx) this.drawBulb(ctx);
    if (this.timing) this.drawTiming(ctx);
    fx.drawNums(ctx);
    ctx.restore();
    fx.drawFlash(ctx);
    this.drawHud(ctx);
    fx.draw(ctx, 1, true);
  }
  // 有分鏡圖的角色：把「倒地、勝利、防禦、施法、挨打、待機」換成分鏡裡對應的那一格。沒有圖的角色原樣回傳
  //   hd 受傷與倒地（1〜4 挨打到站穩、5 跪著撐劍、6 倒下中、7 趴著、8 撐起來）
  //   gc 防禦／挑燈／施法（1 舉劍、2 架住、3 擋下、4 舉起提燈、5 調燈芯、6 起手、7 詠唱、8 推出去）
  //   vo 勝利／燃魂（1 甩劍、2 轉劍、3 拄劍、4 跳、5 舉劍、6 低頭握劍、7 爆發、8 燃魂架勢）
  framePose(b, pose, hurting, hover) {
    const art = b.look.art, has = k => !!art && Art.hasPose(art, k);
    if (pose === 'down') return has('hd7') ? (b.downT < 7 ? 'hd5' : b.downT < 14 ? 'hd6' : 'hd7') : pose;
    if (pose === 'victory') { const t = b.vicT || 0; return has('vo5') ? (t < 9 ? 'vo1' : t < 18 ? 'vo2' : t < 34 ? 'vo3' : t < 46 ? 'vo4' : 'vo5') : pose; }
    if (pose === 'guard') return has('gc2') ? (hurting ? 'gc3' : !hover && b.guardT < 5 ? 'gc1' : 'gc2') : pose;
    if (b.osT > 0 && (pose === 'cast' || pose === 'ready') && has('vo7')) return b.osT > 30 ? 'vo6' : b.osT > 10 ? 'vo7' : 'vo8';
    if (pose === 'cast') return has('gc7') ? (b.pt < 5 ? 'gc6' : 'gc7') : pose;
    if (pose !== 'hurt' && pose !== 'ready') return pose;
    if (b.hurtSeq > 0 && has('hd4')) return b.hurtSeq > 16 ? 'hd1' : b.hurtSeq > 10 ? 'hd2' : b.hurtSeq > 4 ? 'hd3' : 'hd4';
    if (pose === 'hurt') return pose;
    if (b.riseT > 0 && has('hd8')) return b.riseT > 6 ? 'hd8' : 'hd4';
    if (b.trim && has('gc5')) return b.trimT < 8 ? 'gc4' : 'gc5';
    if (b.osActive && has('vo8')) return 'vo8';
    if (b.hp <= b.mhp * LOW_HP_POSE && has('hd5')) return 'hd5';
    return pose;
  }
  drawBattler(ctx, b, targeted) {
    const u = this.ui, sqx = 1 + b.sq * 0.22, sqy = 1 - b.sq * 0.22, x = b.x + b.kb, y = b.y - b.z, fl = b.flash > 0;
    if (b.side === 'e') {
      if (b.d.leaves && b.fall >= 1) { const tw = 0.5 + 0.5 * Math.sin(this.t * 0.18), gx = b.x + 34, gy = b.y - 3; ell(ctx, gx, gy, 8 + tw * 4, 3 + tw * 1.5, `rgba(255,224,150,${(0.25 + tw * 0.3).toFixed(2)})`); ell(ctx, gx, gy, 3, 1.8, '#e8d9a8'); }      // 倒下後留在地上的東西（潮鐘守衛的徽章）
      if (b.fade <= 0) return;
      const gh = b.ghost == null ? 1 : b.ghost;      // 霧影出手前後會散開、再凝回來
      shadow(ctx, b.x, b.y + 2, (b.big ? 40 : 16) * (1 - Math.min(0.5, b.z / 160)), 0.25 * b.fade * gh);
      const ep = b.pose === 'stand' && Math.abs(b.kb) > 2 ? 'hurt' : b.pose;      // 有動作圖的敵人（薇菈）才會用到姿勢，其他敵人照舊
      b.trail.forEach((g, i) => drawEnemy(ctx, b.d.draw, g.x, g.y, { t: this.t + b.hx, dir: 1, alpha: 0.1 + i * 0.07, pose: g.pose }));
      ctx.save(); ctx.translate(x, y); ctx.scale(sqx, sqy); drawEnemy(ctx, b.d.draw, 0, 0, { t: this.t + b.hx, dir: 1, flash: fl, alpha: b.fade * gh, pose: ep, pt: b.pt, kb: b.kb, z: b.z, hpk: b.hp / b.mhp, fall: b.fall, lie: b.lie }); ctx.restore();
      return;
    }
    shadow(ctx, b.x, b.y + 2, 14 * (1 - Math.min(0.5, b.z / 160)));
    if (b.osActive && b.alive) ell(ctx, b.x, b.y - 24, 28 + Math.sin(this.t * 0.3) * 3, 34, 'rgba(244,197,66,0.2)');
    const hoverGuard = u.actor === b && u.cmd && u.cmd.items[u.cmd.idx].id === 'guard';      // 挑燈不擺防禦姿勢：它沒有減傷
    let pose = !b.alive ? 'down' : (b.guard && !b.mv && b.pose === 'stand') || hoverGuard ? 'guard' : b.pose; const dir = -(b.flip || 1);      // flip：招式途中轉身背對敵人
    const hurting = Math.abs(b.kb) > 2 || b.pShake > 4;
    if (pose === 'stand') pose = hurting ? 'hurt' : 'ready';
    if (b.vic && b.alive && Art.hasPose(b.look.art, 'victory')) pose = 'victory';
    pose = this.framePose(b, pose, hurting, hoverGuard);
    b.trail.forEach((g, i) => drawChibi(ctx, g.x, g.y, b.look, { dir, frame: this.t, pose: g.pose, weapon: b.wtype(), alpha: 0.12 + i * 0.08 }));
    ctx.save(); ctx.translate(x, y); ctx.scale(sqx, sqy); drawChibi(ctx, 0, 0, b.look, { dir, frame: this.t, pose, weapon: b.wtype(), flash: fl }); ctx.restore();
    if (b.alive) this.drawStates(ctx, b, b.x, b.y - b.h - 12);
    if (u.actor === b && !u.target) { ctx.fillStyle = COL.gold; const yy = b.y - b.h - 16 + Math.sin(this.rt * 0.2) * 3; ctx.beginPath(); ctx.moveTo(b.x, yy); ctx.lineTo(b.x - 7, yy - 10); ctx.lineTo(b.x + 7, yy - 10); ctx.fill(); }
  }
  // 暗角：越暗越重，以我方為中心留一圈光，角色本身永遠看得清楚
  drawDark(ctx) {
    this.lightA += (LIGHT.dark[this.light] - this.lightA) * 0.07; const a = this.lightA; if (a < 0.01) return;
    const ps = this.party.filter(b => b.alive), n = ps.length, cx = n ? ps.reduce((s, b) => s + b.hx, 0) / n : 486, cy = (n ? ps.reduce((s, b) => s + b.hy, 0) / n : 314) - 30;
    const g = ctx.createRadialGradient(cx, cy, 70, cx, cy, 430); g.addColorStop(0, 'rgba(10,8,26,0)'); g.addColorStop(0.3, `rgba(10,8,26,${a * 0.45})`); g.addColorStop(1, `rgba(10,8,26,${a})`);
    ctx.fillStyle = g; ctx.fillRect(-90, -90, W + 180, H + 180);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const w = ctx.createRadialGradient(cx, cy + 40, 0, cx, cy + 40, 130); w.addColorStop(0, `rgba(255,200,110,${a * 0.16})`); w.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = w; ctx.fillRect(cx - 140, cy - 100, 280, 280); ctx.restore();
  }
  // 敵人的生命條、狀態與意圖。生命條在昏暗時只剩約略，漆黑時看不到。
  // 意圖要有特權「見心之燈」（G.sys.priv.sight）才看得到，再照亮度分級：明亮＝招式名、微光＝只有類型、昏暗以下＝「？」
  // 風車的葉片轉到誰頭上：那個人頭上有一個轉動的葉片記號，腳邊有影子。畫在暗角上面，多暗都看得到
  drawSailMark(ctx) {
    const m = this.sailMark; if (!m || !m.b.alive || !m.e.alive || m.e.gone || this.result) return;
    const b = m.b, x = b.x, y = b.y - b.z - 92 + Math.sin(this.rt * 0.1) * 2;
    ell(ctx, b.x, b.y + 3, 30, 7, `rgba(10,8,20,${(0.3 + 0.15 * Math.sin(this.rt * 0.15)).toFixed(2)})`);
    ctx.save(); ctx.translate(x, y); ell(ctx, 0, 0, 14, 14, 'rgba(20,16,40,0.88)'); ctx.rotate(this.rt * 0.06); ctx.strokeStyle = '#ff9a7a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 11); ctx.stroke(); } ctx.restore();
    ell(ctx, x, y, 2, 2, '#ffd9c8'); text(ctx, '葉片', x, y - 21, { size: 10, bold: true, align: 'center', color: '#ff9a7a', outline: COL.navy, ow: 3 });
  }
  drawEnemyInfo(ctx, b) {
    if (!b.alive || b.gone || b.fade <= 0) return;
    const L = this.light, bx = b.hx - 22, by = b.hy + 8;
    if (L <= 1) { if (b.gHp != null) gauge(ctx, bx, by, 44, 5, b.gHp / b.mhp, '#fff'); gauge(ctx, bx, by, 44, 5, b.hp / b.mhp, COL.hp, b.gHp != null ? 'rgba(0,0,0,0)' : null); }
    else if (L === 2) { const r = b.hp / b.mhp; text(ctx, r > 0.6 ? '充足' : r > 0.25 ? '一半' : '危險', b.hx, by + 3, { size: 10, bold: true, align: 'center', color: r > 0.6 ? '#8ff0a0' : r > 0.25 ? '#ffd678' : '#ff9a8a', outline: COL.navy, ow: 3 }); }
    if (b.d.hush) text(ctx, b.d.hush.veil && b.d.hush.veil[L] < 100 ? `看不清他　傷害−${100 - b.d.hush.veil[L]}%　他出手變多` : `靜靜熄燈　每回合燈油−${b.d.hush.drop}`, b.hx, b.hy + 22, { size: 10, bold: true, align: 'center', color: '#b8c8d8', outline: COL.navy, ow: 3 });
    if (this.covered(b)) text(ctx, `掩護中　傷害−${100 - b.d.cover}%`, b.hx, b.hy + 22, { size: 10, bold: true, align: 'center', color: '#c8d4e8', outline: COL.navy, ow: 3 });
    this.drawStates(ctx, b, b.x, b.y - b.h - 10); if (b.osActive) text(ctx, '燃魂', b.hx, b.hy + 22, { size: 10, align: 'center', color: COL.os, outline: COL.navy });
    // 蓄壓（爐壓）：爐火自己會發光，所以多暗都看得到
    if (b.d.charge) { const c = b.d.charge, n = b.charge || 0, y = b.hy + (b.osActive ? 36 : 23), w = 30 + c.at * 12; rr(ctx, b.hx - w / 2 - 4, y - 8, w + 8, 16, 8); ctx.fillStyle = 'rgba(20,16,40,0.8)'; ctx.fill(); text(ctx, c.name, b.hx - w / 2, y, { size: 10, bold: true, color: n >= c.at ? COL.coral : '#ffd678' }); for (let i = 0; i < c.at; i++) { const px = b.hx - w / 2 + 34 + i * 12, on = i < n; ell(ctx, px, y, 4, 4, on ? (n >= c.at && Math.floor(this.rt / 8) % 2 ? '#fff3c4' : '#f0806f') : '#3a3658'); } }
    if (!G.sys.priv.sight || this.result || (this.phase !== 'input' && this.phase !== 'act')) return;
    const acts = this.plan.filter(e => e.user === b && e.st !== 2 && (e.kind === 'skill' || e.kind === 'flee')); if (!acts.length) return;
    const chips = L >= 2 ? [{ s: '？', c: '#8a86b8' }] : acts.map(e => { const sk = SKILLS[e.sid], mg = sk.type === 'magic' || !!sk.magic, c = e.kind === 'flee' ? '#c8c8e8' : mg ? '#8ab4ff' : '#ffb08a'; return { s: e.kind === 'flee' ? (L ? '？' : '逃走') : L ? (mg ? '魔法' : '物理') + '・' + (sk.scope === 'all' ? '全體' : '單體') : sk.name, c, now: e.st === 1 }; });
    ctx.font = 'bold 11px ' + FONT; const bob = this.phase === 'input' ? Math.sin(this.rt * 0.12 + b.hx) * 1.5 : 0;
    chips.forEach((q, i) => { const w = ctx.measureText(q.s).width + 16, x = b.x - w / 2, y = b.y - b.h - 42 - i * 18 + bob; rr(ctx, x, y, w, 16, 8); ctx.fillStyle = 'rgba(20,16,40,0.88)'; ctx.fill(); ctx.lineWidth = q.now ? 2 : 1.3; ctx.strokeStyle = q.now ? '#fff' : q.c; ctx.stroke(); text(ctx, q.s, b.x, y + 8, { size: 11, bold: true, align: 'center', color: q.c }); });
  }
  drawBulb(ctx) {
    const s = this.sparkFx, b = s.b, t = s.t++, sc = t < 8 ? Ease.back(t / 8) : 1, y = b.y - b.h - 22;
    ctx.save(); ctx.translate(b.x, y); ctx.scale(sc, sc);
    ctx.globalCompositeOperation = 'lighter'; ell(ctx, 0, 0, 20 + t * 0.5, 20 + t * 0.5, `rgba(255,236,150,${Math.max(0, 0.5 - t * 0.012)})`); ctx.globalCompositeOperation = 'source-over';
    ell(ctx, 0, -1, 10, 11, '#fff3b0'); ctx.strokeStyle = '#d8a23c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -1, 10, 11, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#b98b3a'; rr(ctx, -4.5, 9, 9, 6, 2); ctx.fill(); text(ctx, '！', 0, -1, { size: 14, align: 'center', bold: true, color: '#b06a00' });
    ctx.restore();
  }
  drawTiming(ctx) {
    const q = this.timing, w = 84, x = q.x - w / 2, y = q.y + 21, a = q.end > 0 ? q.end / 8 : 1;
    ctx.save(); ctx.globalAlpha = a;
    rr(ctx, x - 3, y - 3, w + 6, 14, 7); ctx.fillStyle = 'rgba(20,16,40,0.85)'; ctx.fill(); ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.5; ctx.stroke();
    const zx = x + w * q.lo / q.d, zw = w * (q.hi - q.lo + 1) / q.d; rr(ctx, zx, y, zw, 8, 4); ctx.fillStyle = q.ok ? '#8ff0a0' : q.ok === false ? '#f0806f' : (Math.floor(this.rt / 3) % 2 ? '#fff3c4' : COL.gold); ctx.fill();
    const mx = x + w * (q.t + 0.5) / q.d; ctx.fillStyle = '#fff'; ctx.fillRect(mx - 1.5, y - 3, 3, 14);
    text(ctx, q.ok ? '追擊！' : q.ok === false ? 'MISS' : 'Z', q.x, y + 21, { size: 11, bold: true, align: 'center', color: q.ok === false ? '#f0806f' : '#fff3c4', outline: COL.ink, ow: 3 });
    ctx.restore();
  }
  drawHud(ctx) {
    const u = this.ui, fx = this.fx;
    // 燈籠：這回合的亮度，加上「照目前排好的指令，下回合會變成什麼」
    const nxt = this.phase === 'input' && !this.result ? lightTier(this.projMana(u.actor || null, this.pendCost || 0)) : null;
    const ov = this.result ? null : this.overOf(), proj = ov && this.phase === 'input' ? this.projMana(u.actor || null, this.pendCost || 0) : null;
    drawManaOrb(ctx, 38, 38, G.sys.mana, (ov ? ov.pour : 0) - mapBurn(this.o.mapId), { light: this.light, next: nxt, jump: this.rt - this.lightT, over: ov && { cap: ov.cap, hot: this.glare, boom: proj != null && proj >= ov.cap, proj } });
    if (this._mana == null) this._mana = G.sys.mana; if (G.sys.mana !== this._mana) { this.manaPops.push({ d: G.sys.mana - this._mana, t: 0 }); this._mana = G.sys.mana; }
    this.manaPops = this.manaPops.filter(q => ++q.t < 54); this.manaPops.forEach((q, i) => { ctx.globalAlpha = q.t > 40 ? (54 - q.t) / 14 : 1; text(ctx, (q.d > 0 ? '+' : '−') + Math.abs(q.d), 66, 22 - q.t * 0.3 - i * 2, { size: 14, bold: true, align: 'center', color: q.d > 0 ? '#ffe08a' : '#c9b6f2', outline: COL.navy, ow: 4 }); ctx.globalAlpha = 1; });
    panel(ctx, 76, 8, 554, 34, { r: 14 }); text(ctx, u.help || '', 92, 25, { size: 13 });
    const bar = G.sys.priv.tide && this.plan.length && !this.result, ty = bar ? 88 : 46, ly = bar ? 86 : 70, by = bar ? 12 : 0;
    if (u.tacHint) { rr(ctx, 470, ty, 160, 20, 10); ctx.fillStyle = 'rgba(28,34,66,0.85)'; ctx.fill(); text(ctx, `◀ 戰術：${Battle.tac().name} ▶`, 550, ty + 10, { size: 11, align: 'center', color: COL.gold }); }
    if (u.stance && u.actor) { const st = stanceOf(u.actor.a), x0 = 342, w = 288; rr(ctx, x0, ty, w, 22, 11); ctx.fillStyle = 'rgba(28,34,66,0.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = st.color; ctx.stroke(); text(ctx, '◀', x0 + 12, ty + 11, { size: 10, align: 'center', color: COL.gold }); text(ctx, '▶', x0 + w - 12, ty + 11, { size: 10, align: 'center', color: COL.gold }); text(ctx, st.name, x0 + 42, ty + 11, { size: 13, bold: true, align: 'center', color: st.color }); text(ctx, st.desc, x0 + 66, ty + 11, { size: 11 }); this.hits.push({ kind: 'stance', i: 0, x: x0, y: ty - 5, w, h: 32 }); }
    if (bar) this.drawOrder(ctx);
    // 技能名橫幅：從上方滑入，自動淡出，不擋流程
    if (this.banner) { const q = this.banner, s = q.s, a = Math.min(1, q.t / 5, (q.life - q.t) / 8), dy = (1 - Ease.out(Math.min(1, q.t / 6))) * -12; ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.font = 'bold 17px ' + FONT; const w = ctx.measureText(s).width + 48; panel(ctx, 320 - w / 2, 74 + by + dy, w, 32, { r: 16, fill: '#3a2c5a' }); text(ctx, s, 320, 90 + by + dy, { size: 17, bold: true, align: 'center', color: '#fff3c4' }); ctx.restore(); }
    if (this.comboBanner) this.drawCombo(ctx);
    if (this.mode && !this.result) { const s = (this.mode === 'repeat' ? '重複指令中' : '自動戰鬥中') + '　X 停止'; rr(ctx, 482, 70, 148, 20, 10); ctx.fillStyle = 'rgba(240,128,111,0.92)'; ctx.fill(); text(ctx, s, 556, 80, { size: 11, bold: true, align: 'center', color: '#fff' }); }
    const sp = battleSpeed(), ffw = this.phase === 'act' && Input.hold('shift'); if (ffw) { rr(ctx, 540, 330, 90, 18, 9); ctx.fillStyle = 'rgba(240,128,111,0.92)'; ctx.fill(); text(ctx, '▶▶▶ 快轉中', 585, 339, { size: 10, bold: true, align: 'center', color: '#fff' }); }
    if (sp || this.spdT > 0) { rr(ctx, 540, 352, 90, 18, 9); ctx.fillStyle = 'rgba(28,34,66,0.85)'; ctx.fill(); text(ctx, `${'▶'.repeat(sp + 1)} ${BSPEED_NAME[sp]}（A）`, 585, 361, { size: 10, align: 'center', color: COL.gold }); }
    // 指令 / 清單 / 目標
    if (u.cmd) this.drawCmd(ctx);
    if (u.list) { const its = u.list.items, n = Math.min(8, its.length), h = n * 24 + 52, e = Ease.out(Math.min(1, (this.rt - this.menuT0) / 6)), top = clamp(u.list.idx - 4, 0, Math.max(0, its.length - 8)); ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 10); panel(ctx, 150, ly, 330, h); text(ctx, u.list.title, 168, ly + 18, { size: 12, color: COL.gold, bold: true }); drawList(ctx, 176, ly + 34, 290, its.map(it => it.tag || it.chain ? Object.assign({}, it, { label: it.label + '　' + (it.all ? '〔全〕' : '') + (it.tag ? '〔' + it.tag + '〕' : '') + (it.chain ? '　★可連擊' : '') }) : it), u.list.idx, { max: 8 }); ctx.restore(); for (let i = top; i < Math.min(its.length, top + 8); i++) this.hits.push({ kind: 'list', i, x: 158, y: ly + 34 + (i - top) * 24, w: 314, h: 24 }); }
    if (u.target && !u.target.all) { const l = u.target.list, n = l.length; panel(ctx, 14, 94, 176, n * 24 + 38); text(ctx, '目標選擇', 30, 110, { size: 12, color: COL.gold, bold: true }); drawList(ctx, 36, 122, 144, l.map(t => { const w = this.elKnown(t)[0]; return { label: t.name, right: t.side === 'p' ? `${t.hp}/${t.mhp}` : w.length ? '弱' + w.join('') : null, rcolor: t.side === 'p' ? null : '#ffd678' }; }), u.target.idx, { size: 14 }); l.forEach((t, i) => this.hits.push({ kind: 'target', i, pri: 1, x: 22, y: 122 + i * 24, w: 160, h: 24 })); }
    if (u.target && u.target.list[0] && u.target.list[0].side === 'p') this.party.forEach((b, i) => { const k = u.target.list.indexOf(b); if (k >= 0) this.hits.push({ kind: 'target', i: u.target.all ? 0 : k, x: 12 + i * 208, y: 376, w: 200, h: 98 }); });
    if (u.shiftMenu) { const cx = 320, cy = 250; panel(ctx, cx - 120, cy - 62, 240, 124, { r: 16 }); text(ctx, '全員指令', cx, cy, { size: 12, bold: true, align: 'center', color: COL.gold }); text(ctx, '↑ 全員燃魂', cx, cy - 40, { size: 13, align: 'center' }); text(ctx, '↓ 重複上回合', cx, cy + 40, { size: 13, align: 'center' }); text(ctx, '← 自動', cx - 74, cy, { size: 13, align: 'center' }); text(ctx, '全員防禦 →', cx + 70, cy, { size: 13, align: 'center' }); }
    // 狀態面板
    this.party.forEach((b, i) => { const sh = b.pShake > 0 ? (b.pShake % 2 ? 1 : -1) * Math.min(4, b.pShake * 0.5) : 0; drawStatusPanel(ctx, 12 + i * 208 + sh, 376, b.a, { stance: true, active: u.actor === b, osActive: b.osActive, states: b.states, ghost: b.gHp, hurt: b.pShake > 0, exp: u.result && !u.result.quiet && this.result === 'win' && b.alive ? 'happy' : b.pShake > 0 ? 'hurt' : null }); });
    this.drawCutin(ctx);
    for (const q of this.bubbles) { const x = 12 + q.i * 208 + 100, y = 366 - q.n * 22 - Ease.back(Math.min(1, q.t / 8)) * 10; const a = q.t > 80 ? 1 - (q.t - 80) / 20 : Math.min(1, q.t / 4); ctx.globalAlpha = a; ctx.font = 'bold 13px ' + FONT; const w = ctx.measureText(q.s).width + 22; rr(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fillStyle = COL.cream; ctx.fill(); ctx.strokeStyle = COL.coral; ctx.lineWidth = 1.5; ctx.stroke(); text(ctx, q.s, x, y, { size: 13, bold: true, align: 'center', color: '#b0473a' }); ctx.globalAlpha = 1; }
    if (this.splash) { const q = this.splash, a = q.t < 6 ? q.t / 6 : q.t > 30 ? (46 - q.t) / 16 : 1, sc = 1 + Math.max(0, 1 - q.t / 7) * 0.5; ctx.save(); ctx.globalAlpha = Math.max(0, a) * 0.92; ctx.translate(320, 200); ctx.scale(sc, sc); text(ctx, q.s, 0, 0, { size: 50, bold: true, align: 'center', color: '#fff3c4', outline: COL.coral, ow: 9 }); ctx.restore(); }
    if (u.result) this.drawResult(ctx);
  }
  // 行動順序條：依出手順序排開。我方顯示招式名，敵方只顯示順序；會接成連擊的招式用金色箭頭連起來，接不上的標出原因
  drawOrder(ctx) {
    const u = this.ui, y = 45, h = 20, G0 = 14, x0 = 118, its = [];       // 字級配合手機直向畫面，不能再小
    ctx.font = 'bold 12px ' + FONT; let x = x0;
    for (const e of this.plan) {
      const b = e.user; if (!b.alive || b.gone) continue;
      if (b.side === 'e' && this.light >= 3) continue;                   // 漆黑：看不見敵人排在哪裡；有見心之燈且明亮：連敵人的招式都看得到
      const p = b.side === 'p', m = p ? null : / ([A-D])$/.exec(b.name), lab = p ? e.lab : b.name[0] + (m ? m[1] : '') + (this.light === 0 && G.sys.priv.sight ? ' ' + (e.kind === 'flee' ? '逃走' : SKILLS[e.sid].name) : ''), w = p ? 24 + ctx.measureText(lab).width + 8 : ctx.measureText(lab).width + 12;
      its.push({ e, x, w, lab, p }); x += w + G0;
    }
    if (!its.length) return;
    const sc = Math.min(1, (630 - x0) / (x - G0 - x0)), at = e => its.find(q => q.e === e), pulse = 0.6 + Math.sin(this.rt * 0.18) * 0.4;
    text(ctx, '順序', 86, y + h / 2, { size: 12, bold: true, color: COL.gold, outline: COL.navy });
    ctx.save(); ctx.translate(x0, y); ctx.scale(sc, sc); ctx.translate(-x0, -y);
    // 連擊的連結與括號
    its.forEach((q, i) => {
      const e = q.e, nx = its[i + 1];
      if (e.link && nx) { const xa = q.x + q.w, xb = nx.x, cy = y + h / 2; ctx.strokeStyle = `rgba(255,224,138,${0.55 + pulse * 0.45})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa, cy); ctx.lineTo(xb - 4, cy); ctx.stroke(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.moveTo(xb, cy); ctx.lineTo(xb - 7, cy - 6); ctx.lineTo(xb - 7, cy + 6); ctx.fill(); }
      const end = e.cn ? at(e.cEnd) : null;
      if (end) { const xa = q.x + 3, xb = end.x + end.w - 3, by = y + h + 3, cx = (xa + xb) / 2, s = `${e.cn} 連擊`; ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xa, by - 2); ctx.lineTo(xa, by + 2); ctx.lineTo(xb, by + 2); ctx.lineTo(xb, by - 2); ctx.stroke(); ctx.font = 'bold 10px ' + FONT; const tw = ctx.measureText(s).width + 12; rr(ctx, cx - tw / 2, by - 3, tw, 14, 7); ctx.fillStyle = COL.gold; ctx.fill(); text(ctx, s, cx, by + 4, { size: 10, bold: true, align: 'center', color: COL.navy }); }
      const to = e.why ? at(e.whyTo) : null;
      if (to) { const xa = q.x + q.w, xb = to.x, cx = (xa + xb) / 2, cy = y + h / 2; ctx.strokeStyle = '#ff9a8a'; ctx.lineWidth = 2; const mx = xa + G0 / 2; ctx.beginPath(); ctx.moveTo(mx - 4, cy - 4); ctx.lineTo(mx + 4, cy + 4); ctx.moveTo(mx + 4, cy - 4); ctx.lineTo(mx - 4, cy + 4); ctx.stroke(); text(ctx, this.light >= 3 && e.why === '敵方插隊' ? '看不清楚' : e.why, cx, y + h + 8, { size: 10, bold: true, align: 'center', color: '#ffb3a6', outline: COL.navy, ow: 3 }); }
    });
    // 每一個行動
    for (const q of its) {
      const e = q.e, b = e.user, now = e.st === 1 || (this.phase === 'input' && b === u.actor), yy = y - (now ? 2 : 0);
      ctx.save(); ctx.globalAlpha = e.st === 2 ? 0.3 : e.kind === 'pend' ? 0.6 : 1;
      rr(ctx, q.x, yy, q.w, h, 10); ctx.fillStyle = !q.p ? COL.coral : e.inChain ? '#5a4410' : 'rgba(28,34,66,0.95)'; ctx.fill();
      ctx.lineWidth = now ? 2 : 1.3; ctx.strokeStyle = now ? '#fff' : !q.p ? '#b0473a' : e.inChain ? '#ffe08a' : COL.teal; ctx.stroke();
      if (q.p) {
        const fx = q.x + 11, fy = yy + h / 2; ctx.save(); ctx.beginPath(); ctx.arc(fx, fy, 9, 0, 7); ctx.clip(); ctx.fillStyle = '#4a4f8a'; ctx.fillRect(fx - 9, fy - 9, 18, 18);
        if (!(b.look.art && Art.face(ctx, b.look.art, 'normal', fx, fy, 9))) text(ctx, b.name[0], fx, fy, { size: 11, bold: true, align: 'center', color: COL.cream });
        ctx.restore();
        text(ctx, q.lab, q.x + 23, yy + h / 2, { size: 12, bold: true, color: e.inChain ? '#ffe9a8' : COL.cream });
      } else text(ctx, q.lab, q.x + q.w / 2, yy + h / 2, { size: 12, bold: true, align: 'center', color: COL.navy });
      ctx.restore();
    }
    ctx.restore();
  }
  // 指令選單：一顆顆膠囊貼在行動者旁邊依序滑出
  drawCmd(ctx) {
    const u = this.ui, b = u.actor, it = u.cmd.items, n = it.length, rh = 28, w = 108, [sx, sy] = this.scr(b.x, b.y);
    const x = clamp(sx - 48 - w, 120, 420), y0 = clamp(sy - 34 - n * rh / 2, 50, 366 - n * rh);
    for (let i = 0; i < n; i++) {
      const sel = i === u.cmd.idx, e = Ease.out(clamp((this.rt - this.menuT0 - i * 1.2) / 6, 0, 1)), xx = x + (1 - e) * 26 - (sel ? 10 : 0), yy = y0 + i * rh;
      ctx.save(); ctx.globalAlpha = e;
      rr(ctx, xx, yy, w + (sel ? 10 : 0), rh - 4, 12); this.hits.push({ kind: 'cmd', i, go: true, x: x - 18, y: yy - 2, w: w + 26, h: rh });
      if (sel) { const g = ctx.createLinearGradient(xx, yy, xx, yy + rh); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, COL.gold); ctx.fillStyle = g; } else ctx.fillStyle = 'rgba(28,34,66,0.92)';
      ctx.fill(); ctx.lineWidth = sel ? 2.5 : 1.5; ctx.strokeStyle = sel ? '#fff' : COL.gold; ctx.stroke();
      text(ctx, it[i].label, xx + (w + (sel ? 10 : 0)) / 2, yy + rh / 2 - 2, { size: sel ? 16 : 15, bold: sel, align: 'center', color: sel ? COL.ink : COL.cream });
      if (sel) { const bob = Math.sin(this.rt * 0.25) * 2; ctx.fillStyle = COL.gold; ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xx - 6 + bob, yy + rh / 2 - 2); ctx.lineTo(xx - 17 + bob, yy + rh / 2 - 9); ctx.lineTo(xx - 17 + bob, yy + rh / 2 + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
  }
  // 連擊：上方的連擊名、左側依序滑入的招式名、右側累計傷害
  drawCombo(ctx) {
    const c = this.comboBanner; c.t++; c.show += (c.total - c.show) * 0.3; const sc = c.t < 8 ? Ease.back(c.t / 8) : 1;
    ctx.save(); ctx.translate(320, 132); ctx.scale(sc, sc); ctx.fillStyle = '#fbf3dc'; ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 1 : 0.86; ctx.lineTo(Math.cos(a) * 180 * r, Math.sin(a) * 34 * r); } ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = COL.coral; ctx.stroke();
    text(ctx, c.s, 0, -7, { size: 18, bold: true, align: 'center', color: COL.ink }); text(ctx, `「${c.name}」`, 0, 13, { size: 12, align: 'center', color: '#b0574a' }); ctx.restore();
    c.names.forEach((q, i) => { const e = Ease.out(Math.min(1, (this.t - q.t) / 7)), y = 176 + i * 24; ctx.save(); ctx.globalAlpha = e; rr(ctx, 12 - (1 - e) * 60, y, 150, 21, 10); ctx.fillStyle = 'rgba(58,44,90,0.92)'; ctx.fill(); ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.2; ctx.stroke(); text(ctx, `${i + 1}  ${q.s}`, 24 - (1 - e) * 60, y + 10, { size: 13, bold: true, color: '#fff3c4' }); text(ctx, q.who, 154 - (1 - e) * 60, y + 10, { size: 10, align: 'right', color: COL.dim }); ctx.restore(); });
    if (this.hitCount > 0) { text(ctx, `${this.hitCount}`, 600, 196, { size: 34, bold: true, align: 'right', color: '#fff3c4', outline: COL.ink, ow: 6 }); text(ctx, 'HIT', 628, 204, { size: 12, bold: true, align: 'right', color: COL.gold, outline: COL.ink, ow: 4 }); text(ctx, String(Math.round(c.show)), 628, 228, { size: 16, bold: true, align: 'right', color: '#fff', outline: COL.ink, ow: 4 }); }
  }
  drawResult(ctx) {
    const r = this.ui.result, t = this.rt - r.t0, e = Ease.back(Math.min(1, t / 10)), lines = Object.keys(r.drops).map(k => `${MATS[k]} × ${r.drops[k]}`);
    if (r.recipe) lines.push(`配方：${(WEAPONS[r.recipe] || ARMORS[r.recipe] || ITEMS[r.recipe]).name}`); if (r.tactic) lines.push(`戰術：${TACTICS[r.tactic].name}`); (r.loot || []).forEach(l => lines.push(l));
    const h = r.empty ? 76 : 86 + Math.max(1, lines.length) * 22, y = 104 - (1 - e) * 40;
    ctx.save(); ctx.globalAlpha = Math.min(1, t / 6);
    panel(ctx, 190, y, 260, h);
    if (r.empty) { if (t > 50 && Math.floor(this.rt / 20) % 2) text(ctx, '▼', 436, y + h - 14, { size: 11, color: COL.gold, align: 'center' }); ctx.restore(); return; }      // 打倒的是人：什麼都沒有
    // 對手全是人的時候沒有星屑：他們只是退走了
    if (r.human) text(ctx, r.line || (r.falls ? '他倒下了。火還在燒。' : '他們退進了黑暗裡。'), 320, y + 28, { size: 15, align: 'center', color: '#c8c8e8' });
    else { drawDust(ctx, 222, y + 28, 9); text(ctx, '獲得星屑', 240, y + 28, { size: 15 }); text(ctx, String(Math.round(r.gold * Math.min(1, t / 24))), 430, y + 28, { size: 17, bold: true, align: 'right', color: '#9fe8ff' }); }
    text(ctx, r.human ? '留下的東西' : '戰利品', 210, y + 56, { size: 12, color: COL.gold, bold: true });
    (lines.length ? lines : [r.human ? '（什麼都沒有留下）' : '（沒有掉落）']).forEach((l, k) => { const a = clamp((t - 8 - k * 4) / 6, 0, 1); ctx.globalAlpha = a; text(ctx, l, 222 + (1 - a) * 12, y + 80 + k * 22, { size: 14, color: lines.length ? COL.cream : COL.dim }); });
    ctx.globalAlpha = 1; if (t > 30 && Math.floor(this.rt / 20) % 2) text(ctx, '▼', 436, y + h - 14, { size: 11, color: COL.gold, align: 'center' });
    ctx.restore();
  }
  drawStates(ctx, b, x, y) { const ks = Object.keys(b.states); ks.forEach((k, i) => { const st = STATES[k], xx = x - (ks.length - 1) * 9 + i * 18; ell(ctx, xx, y, 8, 8, st.color); text(ctx, st.icon, xx, y, { size: 10, align: 'center', bold: true, color: COL.navy }); text(ctx, String(b.states[k].turns), xx + 7, y + 7, { size: 9, align: 'center', bold: true, color: '#fff', outline: COL.navy, ow: 3 }); }); }
}

// 角色狀態面板（戰鬥與選單共用）。戰鬥中會多傳 ghost（生命條殘影）與 hurt（受傷閃紅）
function drawStatusPanel(ctx, x, y, a, o) {
  o = o || {};
  panel(ctx, x, y, 200, 98, { stroke: o.hurt ? COL.coral : o.active ? '#fff3c4' : COL.gold, fill: o.active ? COL.navy2 : COL.navy });
  drawBust(ctx, x + 44, y + 46, 34, ACTORS[a.id].look, { dead: a.hp <= 0, ring: o.osActive ? COL.os : COL.gold, exp: o.exp || (a.hp < a.mhp * 0.3 ? 'hurt' : o.osActive ? 'battle' : 'normal') });
  text(ctx, a.name, x + 88, y + 18, { size: 14, bold: true });
  if (o.stance) { const st = stanceOf(a); ell(ctx, x + 16, y + 16, 11, 11, COL.navy); ell(ctx, x + 16, y + 16, 9, 9, st.color); text(ctx, st.icon, x + 16, y + 16.5, { size: 11, align: 'center', bold: true, color: COL.navy }); }      // 戰鬥方式
  const low = a.hp < a.mhp * 0.3;
  text(ctx, '生命', x + 88, y + 38, { size: 10, color: COL.hp }); text(ctx, String(a.hp), x + 188, y + 37, { size: 15, bold: true, align: 'right', color: low ? '#ff9a8a' : COL.cream });
  if (o.ghost != null) gauge(ctx, x + 88, y + 45, 100, 4, o.ghost / a.mhp, '#fff'); gauge(ctx, x + 88, y + 45, 100, 4, a.hp / a.mhp, COL.hp, o.ghost != null ? 'rgba(0,0,0,0)' : null);
  text(ctx, '精神', x + 88, y + 58, { size: 10, color: COL.sp }); text(ctx, String(a.sp), x + 188, y + 57, { size: 15, bold: true, align: 'right' }); gauge(ctx, x + 88, y + 65, 100, 4, a.sp / a.msp, COL.sp);
  text(ctx, '戰鬥力', x + 88, y + 78, { size: 10, color: COL.dim }); text(ctx, String(actorPower(a)), x + 188, y + 78, { size: 12, align: 'right' });
  gauge(ctx, x + 14, y + 86, 172, 6, a.os / 100, a.os >= 100 ? (Math.floor(Game.frame / 8) % 2 ? '#fff3c4' : COL.os) : COL.os);
  text(ctx, a.os >= 100 ? '燃魂 OK（Ctrl）' : '燃魂', x + 100, y + 89, { size: 8, align: 'center', bold: true, color: a.os >= 100 ? COL.navy : 'rgba(255,255,255,0.75)' });
  if (o.states) { const ks = Object.keys(o.states); ks.forEach((k, i) => { const st = STATES[k]; ell(ctx, x + 96 + (a.name.length * 14) + i * 18, y + 18, 8, 8, st.color); text(ctx, st.icon, x + 96 + a.name.length * 14 + i * 18, y + 18, { size: 10, align: 'center', bold: true, color: COL.navy }); if (o.states[k].turns) text(ctx, String(o.states[k].turns), x + 103 + a.name.length * 14 + i * 18, y + 25, { size: 9, align: 'center', bold: true, color: '#fff', outline: COL.navy, ow: 3 }); }); }
}
