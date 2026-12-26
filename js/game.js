'use strict';
// ═════════════════════════ 遊戲狀態、成長規則、存檔 ═════════════════════════
let G = null;
const SAVE_PREFIX = 'lanternRealms.v1.';
const MAX_BAG = 8, MAX_MANA = 99, GEM_SLOTS = 4;
// ───────── 燈火明暗 ─────────
// 全隊共用的魔力就是燈油。亮度分四段（0 明亮、1 微光、2 昏暗、3 漆黑），戰鬥中每回合開始判定一次、整回合不變。
// miss：物理單體攻擊的落空率（雙方）；os、flash：我方燃魂累積與靈光機率的倍率；dark：畫面暗角的濃度
const LIGHT = { names: ['明亮', '微光', '昏暗', '漆黑'], min: [30, 15, 5, 0], miss: [0, 0, 15, 30], os: [1, 1, 1.25, 1.5], flash: [1, 1, 1.2, 1.5], dark: [0, 0.26, 0.58, 0.88], col: ['#ffe08a', '#f0b860', '#b98fd0', '#8a86b8'] };
function lightTier(mana) { return mana >= LIGHT.min[0] ? 0 : mana >= LIGHT.min[1] ? 1 : mana >= LIGHT.min[2] ? 2 : 3; }
function addMana(n) { G.sys.mana = clamp(G.sys.mana + n, 0, MAX_MANA); }

const mkWeapon = id => ({ id, plus: 0, flv: 0, fpts: 0 });
const mkArmor = id => ({ id, plus: 0, flv: 0, fpts: 0 });

function newGame() {
  G = {
    party: PARTY_INIT.slice(), actors: {}, gold: 50, gems: {}, bag: ['i_hp', 'i_hp', 'i_hp', 'i_hp', 'i_sp', 'i_cure', 'i_oil'],
    mats: {}, weapons: [], armors: [], recipes: RECIPE_INIT.slice(),
    sys: {
      ver: 5, rank: 1, mana: 30, worth: { harbor: 999, coal: 999, ash: 999 }, glow: {}, flags: {}, mapRank: {}, cleared: {}, priv: { forge: true }, battles: 0, frames: 0,
      craftLv: 1, craftExp: 0, tactics: ['combo', 'free', 'guard'], tacEquip: ['combo', 'free', 'guard'], tac: 0,
      explored: {}, chests: {}, rooms: {}, dash: true, kills: 0, tut: {},
      pages: {}, scripture: 0       // 經文：pages[n] = 1 夾在手記裡、2 讀完消失了；scripture 是讀過的頁數
    },
    loc: { map: 'hub', room: '0,0', x: 20 }
  };
  MAT_KEYS.forEach(k => G.mats[k] = 0);
  GEM_INIT.forEach(g => G.gems[g] = 1);
  for (const id in ACTORS) {      // 還沒加入的夥伴也先建好資料
    const d = ACTORS[id], b = d.base;
    G.actors[id] = {
      id, name: d.name, hp: b[0], mhp: b[0], sp: b[1], msp: b[1],
      stats: { str: b[2], dex: b[3], agi: b[4], vit: b[5], mag: b[6], luk: b[7] },
      prof: { sword: 0, bow: 0, staff: 0, fire: 0, water: 0, wind: 0, earth: 0 },
      skills: d.skills.slice(), gems: d.gems.concat([null, null, null, null]).slice(0, GEM_SLOTS),
      weapon: mkWeapon(d.weapon), body: mkArmor('a_b1'), acc: mkArmor('a_a1'), os: 0, miss: 0, seen: []
    };
  }
}

// 夥伴加入隊伍。已經被隊上其他人裝著的晶石不會重複裝（還沒加入的人，晶石算在庫存裡，隊上的人可以先拿去用）
function joinParty(id) {
  if (G.party.includes(id) || !G.actors[id]) return false;
  const a = G.actors[id]; a.gems = a.gems.map(g => (g && gemHolder(g)) ? null : g);
  // 本來帶著魔法晶石的人（緹可）：晶石如果被隊友先拿去用了，就換上庫存裡沒人用的魔法晶石，免得法師沒有魔法
  { const want = ACTORS[id].gems.filter(g => GEMS[g].cat === 'magic').length, have = () => a.gems.filter(g => g && GEMS[g].cat === 'magic').length;
    for (const g in GEMS) { if (have() >= want) break; if (GEMS[g].cat !== 'magic' || !G.gems[g] || gemHolder(g) || a.gems.includes(g)) continue; const k = a.gems.indexOf(null); if (k < 0) break; a.gems[k] = g; } }
  a.hp = a.mhp; a.sp = a.msp; a.pale = 0;
  G.party.push(id); if (typeof Voice !== 'undefined') Voice.preload([id]); return true;
}

// 夥伴暫時離開隊伍（第三章結尾的阿栗）。她身上的裝備跟著她走；晶石留在庫存裡，隊上的人可以拿去用
function leaveParty(id) { if (id === G.party[0] || !G.party.includes(id)) return false; G.party = G.party.filter(x => x !== id); return true; }

// 中途加入的夥伴跟上隊伍的成長（緹可在第二章加入時用）。這個遊戲沒有等級，所以照「隊上的人平均長了多少」補：
// 生命、精神照比例；六能力補一樣多的點數，照她自己的適性分配；熟練度、學會的武技數、裝備的階級也跟上
function catchUp(id) {
  const a = G.actors[id], d = ACTORS[id], others = partyActors().filter(o => o.id !== id); if (!a || !others.length) return;
  const avg = f => others.reduce((t, o) => t + f(o), 0) / others.length;
  a.mhp = Math.max(a.mhp, Math.round(d.base[0] * avg(o => o.mhp / ACTORS[o.id].base[0])));
  a.msp = Math.max(a.msp, Math.round(d.base[1] * avg(o => o.msp / ACTORS[o.id].base[1])));
  const gain = o => STAT_KEYS.reduce((t, k, i) => t + o.stats[k] - ACTORS[o.id].base[2 + i], 0);
  let pts = Math.round(avg(gain)) - gain(a);
  if (pts > 0) {
    const wg = WTYPES[WEAPONS[d.weapon].type].grow, w = STAT_KEYS.map((k, i) => wg[i] + d.grow[i]), tot = w.reduce((s, x) => s + x, 0);
    const share = w.map(x => pts * x / tot), add = share.map(Math.floor); let left = pts - add.reduce((s, x) => s + x, 0);
    share.map((x, i) => [x - add[i], i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => { if (left > 0) { add[i]++; left--; } });
    STAT_KEYS.forEach((k, i) => { a.stats[k] = Math.min(50, a.stats[k] + add[i]); });
  }
  const prof = avg(o => o.prof[actorWType(o)] || 0), wt = WEAPONS[d.weapon].type;
  a.prof[wt] = Math.max(a.prof[wt] || 0, Math.round(prof));
  d.gems.forEach(g => { const el = GEMS[g].el; if (el) a.prof[el] = Math.max(a.prof[el] || 0, Math.round(prof * 0.7)); });
  const arts = Math.round(avg(o => o.skills.filter(s => SKILLS[s].type === 'arts').length));
  ARTS_BY_W[wt].slice(0, arts).forEach(s => { if (!a.skills.includes(s)) a.skills.push(s); });
  const tier = (f, pre) => { const t = clamp(Math.round(avg(f)), 1, 3); return pre + t; };
  const wid = tier(o => WEAPONS[o.weapon.id].rank, 'w_' + { sword: 'sw', bow: 'bw', staff: 'st' }[wt]); if (WEAPONS[wid] && WEAPONS[wid].rank > WEAPONS[a.weapon.id].rank) a.weapon = mkWeapon(wid);
  const bid = tier(o => ARMORS[o.body.id].rank, 'a_b'); if (ARMORS[bid] && ARMORS[bid].rank > ARMORS[a.body.id].rank) a.body = mkArmor(bid);
  a.weapon.plus = Math.max(a.weapon.plus, Math.floor(avg(o => o.weapon.plus))); a.body.plus = Math.max(a.body.plus, Math.floor(avg(o => o.body.plus)));
  a.hp = a.mhp; a.sp = a.msp;
}

// ───────── 取值 ─────────
const partyActors = () => G.party.map(id => G.actors[id]);
function weaponAtk(w) { const d = WEAPONS[w.id]; return Math.min(99, d.atk + (2 + Math.min(Math.floor(w.plus / 5), 2)) * w.plus); }
function armorDef(a) { if (!a) return [0, 0]; const d = ARMORS[a.id], p = Math.min(a.plus, 10); return [Math.min(50, d.def[0] + p), Math.min(50, d.def[1] + p)]; }
const actorWType = a => WEAPONS[a.weapon.id].type;
const equippedGemLv = (a, gid) => (a.gems.includes(gid) ? (G.gems[gid] || 0) : 0);
function artsGemLv(a) { const w = actorWType(a); for (const g of a.gems) if (g && GEMS[g].cat === 'arts' && GEMS[g].w === w) return G.gems[g]; return 0; }
function magicGemLv(a, el) { for (const g of a.gems) if (g && GEMS[g].cat === 'magic' && GEMS[g].el === el) return G.gems[g]; return 0; }
function gemVal(a, gid) { const lv = equippedGemLv(a, gid); return lv ? GEMS[gid].val[lv - 1] : 0; }
const profLv = (a, key) => Math.floor((a.prof[key] || 0) / 1000);
function actorPDef(a) { return armorDef(a.body)[0] + armorDef(a.acc)[0]; }
function actorMDef(a) { return armorDef(a.body)[1] + armorDef(a.acc)[1]; }
// 戰鬥力：以初始狀態約 100 為基準的綜合指標（威壓成功率、俯衝踢擊退判定用）
function actorPower(a) { const s = STAT_KEYS.reduce((t, k) => t + a.stats[k], 0); return Math.round(40 * a.mhp / 115 + 40 * s / 40 + 20 * weaponAtk(a.weapon) / 6.5); }
function partyPower() { const p = partyActors(); return Math.round(p.reduce((t, a) => t + actorPower(a), 0) / p.length); }
function usableArts(a) { if (!artsGemLv(a)) return []; const w = actorWType(a); return ARTS_BY_W[w].filter(s => a.skills.includes(s)); }
function usableMagic(a) { const out = []; for (const el in MAGIC_BY_EL) { const lv = magicGemLv(a, el); if (lv) MAGIC_BY_EL[el].forEach(s => { if (SKILLS[s].lv <= lv) out.push(s); }); } return out; }
function skillCost(a, sid) { const s = SKILLS[sid]; if (s.type === 'magic') return Math.max(1, s.cost - (magicGemLv(a, s.el) - 1)); return s.cost; }
// 燒芯施法：燈油不夠時魔法照樣放，缺的部分改燒施法者的生命。oil 是輪到他時燈裡還剩多少
// 回傳 need（要燒掉的燈油，含水魔法多耗的）、short（缺幾點）、hp（要付的生命）
function wickCost(a, sid, oil) { const s = SKILLS[sid], need = skillCost(a, sid) + (s.damp || 0), short = Math.max(0, need - Math.max(0, oil)); return { need, short, hp: short ? Math.ceil(a.mhp * WICK_HP / 100 * short) : 0 }; }
function healParty() { partyActors().forEach(a => { a.hp = a.mhp; a.sp = a.msp; }); }      // 喝湯：生命、精神回滿（燃魂褪掉的顏色要回小屋才會回來）
function recoverAll() { partyActors().forEach(a => { a.hp = a.mhp; a.sp = a.msp; a.pale = 0; }); }   // 回小屋休息：燃魂褪掉的顏色也一起回來
function addMat(k, n) { G.mats[k] = Math.min(99999, (G.mats[k] || 0) + n); }
function matText(n) { const hi = Math.floor(n / 4), lo = n % 4; return hi ? `${hi}組+${lo}` : String(lo); }
function gemHolder(gid) { for (const a of partyActors()) if (a.gems.includes(gid)) return a; return null; }
function gemUnlocked(gid) {
  const r = GEMS[gid].req; if (!r) return true;
  if (r === 'arts3') return ['g_sword', 'g_bow', 'g_staff'].some(g => (G.gems[g] || 0) >= 3);
  return Object.keys(r).every(k => (G.gems[k] || 0) >= r[k]);
}
function refreshGemUnlocks() { const got = []; for (const gid in GEMS) if (!G.gems[gid] && gemUnlocked(gid)) { G.gems[gid] = 1; got.push(gid); } return got; }

// ───────── 世界進度：敵 Rank 與燈輝（對應價值觀） ─────────
// 難度來源分成兩條，不互相疊加：
// ・雜魚與區域頭目：世界 Rank（＝第幾章，打倒掌燈人才 +1）＋地圖在章內的階段（baseRank）。
//   區域點亮後，留下來的怪物強一級（只影響回頭重打）。
// ・掌燈人：世界 Rank ＋ 燈輝的加成。燈輝分四段，每段大約是 12 隻雜魚。
//   加成故意給得很小：少打怪的隊伍本來就比較弱，兩件事會疊在一起。
//   （自動戰鬥，含收燈，薇菈的勝率：擊退 41 隻 98%、29 隻 80%、19 隻 48%、8 隻 17%）
function mapRank(mapId) { return G.sys.cleared[mapId] ? G.sys.mapRank[mapId] : G.sys.rank + (MAPS[mapId].baseRank || 1) - 1; }
function clearMap(mapId) { if (G.sys.cleared[mapId]) return; G.sys.mapRank[mapId] = mapRank(mapId) + 1; G.sys.cleared[mapId] = true; }
const KEEPER = { names: ['衰微', '轉弱', '強盛', '全盛'], min: [0, 25, 50, 75], add: [-0.2, 0.12, 0.15, 0.22], col: ['#9aa0c0', '#e6b450', '#f0a070', '#f0806f'] };
function worthPct(world) { return Math.floor(G.sys.worth[world] / 10); }
function keeperLevel(world) { const p = G.sys.worth[world] / 10; return p >= KEEPER.min[3] ? 3 : p >= KEEPER.min[2] ? 2 : p >= KEEPER.min[1] ? 1 : 0; }
function keeperRank(world) { return G.sys.rank + 2 + KEEPER.add[keeperLevel(world)]; }
// 點亮時的獎勵：剩下的燈輝越多，港口越亮，拿到的星屑也越多
function glowReward(pct) { return pct * 8; }
// 舊存檔：以前打倒潮鐘守衛會讓世界 Rank +1、頭目會大扣燈輝。換算成現在的規則
function migrateSave() {
  const s = G.sys, v = s.ver || 1;
  if (v < 2) {
    s.glow = s.glow || {};
    if (!s.flags.boss_vela && s.rank > 1) s.rank = 1;
    s.worth.harbor = Math.max(s.rank * 10, 999 - 20 * (s.kills || 0));
    if (s.flags.boss_vela) s.glow.harbor = worthPct('harbor');
  }
  if (v < 3 && !G.recipes.includes('i_oil')) G.recipes.push('i_oil');      // 燈油瓶的配方一開始就會
  if (s.worth.coal == null) s.worth.coal = 999;      // 第二章・煤鐘城
  if (s.worth.ash == null) s.worth.ash = 999;        // 第三章・灰穗原
  if (!s.pages) { s.pages = {}; s.scripture = 0; }      // 經文（第二章・深層礦坑開始出現）
  s.ver = 5;
}
function enemyRank(mapId, enemyId) {
  const d = ENEMIES[enemyId], r = mapRank(mapId);
  if (d.boss === 3) return keeperRank(MAPS[mapId].world);
  if (d.boss) return r + 2;
  return r + 1;
}
function worthDown(world, n) { const floor = G.sys.rank * 10; G.sys.worth[world] = Math.max(floor, G.sys.worth[world] - n); }
function exploreRate(mapId) { const m = MAPS[mapId], tot = Object.keys(m.rooms).length; let n = 0; for (const k in m.rooms) if (G.sys.explored[mapId + ':' + k]) n++; return Math.round(n * 100 / tot); }

// ───────── 成長（沒有經驗值/等級，行動時擲骰） ─────────
const hpCap = rank => 100 + 70 * rank;
const spCap = rank => 30 + 20 * rank;
// 生命：機率 25+體/2 %，成功 +rand(3)+體；超過該 rank 門檻後機率降到 2%；每場最多 4 次
function growHP(a, rank, isSkill, mul, counter) {
  if (counter.hp >= 4) return 0;
  let p = 25 + a.stats.vit / 2; if (isSkill) p = p * 2 / 3;
  if (a.mhp >= hpCap(rank)) p = 2;
  p *= mul;
  if (!chance(p)) return 0;
  const n = rnd(3) + a.stats.vit; a.mhp = Math.min(999, a.mhp + n); a.hp = Math.min(a.mhp, a.hp + n); counter.hp++; return n;
}
// 精神：機率 10+巧 %，成功 +rand(2)+巧/2；只在主動攻擊時判定
function growSP(a, rank, mul, counter) {
  if (counter.sp >= 2) return 0;
  let p = 10 + a.stats.dex; if (a.msp >= spCap(rank)) p = 2; p *= mul;
  if (!chance(p)) return 0;
  const n = rnd(2) + Math.floor(a.stats.dex / 2); a.msp = Math.min(200, a.msp + n); a.sp = Math.min(a.msp, a.sp + n); counter.sp++; return n;
}
// 六能力：每場最多 +1。目標值 = (12 + 適性*2) * (1/3 + rank*2/75)，與目標的差距決定機率
function growStat(a, rank, magic, mul, counter) {
  if (counter.stat >= 1) return null;
  const wg = WTYPES[actorWType(a)].grow, pg = ACTORS[a.id].grow;
  const cand = magic ? ['mag', 'agi', 'luk'] : ['str', 'dex', 'agi', 'vit'];
  for (const k of shuffle(cand)) {
    const i = STAT_KEYS.indexOf(k), apt = wg[i] + pg[i];
    const target = (12 + apt * 2) * (1 / 3 + rank * 2 / 75);
    const d = clamp(Math.ceil(a.stats[k] - target), -2, 1);
    const p = 100 / (10 + 3 * Math.pow(10, 2 + d)) * mul;
    if (a.stats[k] < 50 && chance(p)) { a.stats[k]++; counter.stat++; return k; }
  }
  return null;
}
// 熟練度：每次行動 + 74 − lv*220/(lv+60)，魔法 ×1.5；高於敵 rank+1 大幅減速，低於 rank−4 加倍
function gainProf(a, key, rank, magic) {
  const lv = profLv(a, key); let n = 74 - lv * 220 / (lv + 60);
  if (magic) n *= 1.5; if (lv > rank + 1) n /= 8; else if (lv < rank - 4) n *= 2;
  const before = lv; a.prof[key] = Math.min(30000, (a.prof[key] || 0) + Math.round(n));
  return profLv(a, key) > before;
}
// 鍛鍊度：使用裝備累積，滿 1000 鍛鍊 Lv+1（每場每個欄位只計前 2 次）
function gainForge(inst, isWeapon) {
  const base = isWeapon ? weaponAtk(inst) : Math.max(6, armorDef(inst)[0] + armorDef(inst)[1]);
  const rate = isWeapon ? WEAPONS[inst.id].rate : 3;
  inst.fpts += Math.max(8, Math.round(1000 * rate / (base * base)));
  let up = false; while (inst.fpts >= 1000) { inst.fpts -= 1000; inst.flv++; up = true; }
  return up;
}
function forgeCost(inst, isWeapon) { if (isWeapon) { const a = weaponAtk(inst); return Math.ceil(a * a / 5); } const d = armorDef(inst); return Math.ceil((d[0] + d[1]) * (d[0] + d[1]) / 10); }

// 靈光（對應閃き）：回傳學到的技能 id 或 null
function tryFlash(a, enemyRank, bossKind, usedSkill, mul) {
  const glv = artsGemLv(a); if (!glv) return null;
  const s = SKILLS[usedSkill]; if (s.type === 'magic') return null;
  const w = actorWType(a), bonus = bossKind === 3 ? 3 : bossKind ? 2 : 1;
  const flashRate = (6 + a.miss) * (glv * 10 + profLv(a, w)) / 10;
  for (const sid of ARTS_BY_W[w]) {
    if (a.skills.includes(sid)) continue;
    const diff = clamp(SKILLS[sid].fl * 2 + 3 - enemyRank - bonus, 0, 17);
    const rate = diff >= FLASH_TABLE.length ? 1 : FLASH_TABLE[diff];
    if (rnd(10000) + 1 <= rate * flashRate / 10 * (mul || 1)) { a.miss = 0; a.skills.push(sid); return sid; }
  }
  a.miss++; return null;
}

// ───────── 製作 ─────────
function recipeInfo(id) {
  const r = RECIPES[id], d = WEAPONS[id] || ARMORS[id] || ITEMS[id], rank = d.rank;
  let base = RECIPE_BASE[rank], mul = 1;
  if (r.kind === 'armor') mul = ARMORS[id].slot === 'acc' ? 1 / 4 : 2 / 3;
  if (r.kind === 'item') mul = 1 / 5;
  const n1 = Math.max(1, Math.round(base * mul)), n2 = Math.max(1, Math.round(base * mul / 4));
  const cost = Math.round(rank * rank * 40 * (11 - G.sys.craftLv) / 10 * (r.kind === 'item' ? 0.25 : 1));
  return { id, kind: r.kind, name: d.name, rank, need: [[r.mats[0], n1], [r.mats[1], n2]], cost };
}
function canCraft(id) { const i = recipeInfo(id); if (i.kind === 'item' && G.bag.length >= MAX_BAG) return false; return G.gold >= i.cost && i.need.every(([k, n]) => G.mats[k] >= n); }
function doCraft(id) {
  const i = recipeInfo(id); if (!canCraft(id)) return false;
  G.gold -= i.cost; i.need.forEach(([k, n]) => G.mats[k] -= n);
  if (i.kind === 'weapon') G.weapons.push(mkWeapon(id)); else if (i.kind === 'armor') G.armors.push(mkArmor(id)); else G.bag.push(id);
  const mult = i.kind === 'item' ? 2 : i.kind === 'weapon' ? 4 : (ARMORS[id].slot === 'acc' ? 3 : 4);
  G.sys.craftExp += CRAFT_EXP_RANK[i.rank] * mult;
  let up = false; while (G.sys.craftLv < 6 && G.sys.craftExp >= CRAFT_EXP_NEED[G.sys.craftLv]) { G.sys.craftExp -= CRAFT_EXP_NEED[G.sys.craftLv]; G.sys.craftLv++; up = true; }
  return { up };
}

// ───────── 存檔（localStorage） ─────────
const Save = {
  write(slot) { try { const d = { t: Date.now(), info: this.info(), g: G }; localStorage.setItem(SAVE_PREFIX + slot, JSON.stringify(d)); return true; } catch (e) { return false; } },
  read(slot) { try { const s = localStorage.getItem(SAVE_PREFIX + slot); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  load(slot) { const d = this.read(slot); if (!d) return false; G = d.g; migrateSave(); return true; },
  info() { const s = Math.floor(G.sys.frames / 60); return { leader: G.actors[G.party[0]].name, place: MAPS[G.loc.map].name, time: `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, party: G.party.slice(), clear: !!G.sys.flags.boss_vela }; },
  auto() { this.write('auto'); }
};
