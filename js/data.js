'use strict';
// ═════════════════════════ 資料表（全部為原創設定） ═════════════════════════
const STAT_KEYS = ['str', 'dex', 'agi', 'vit', 'mag', 'luk'];
const STAT_NAMES = { str: '腕力', dex: '靈巧', agi: '敏捷', vit: '體力', mag: '魔力', luk: '運氣' };
const EL_NAMES = { fire: '火', water: '水', wind: '風', earth: '土', phys: '物理' };

// 武器系統：stat = 物理傷害參照的能力；grow = 成長適性（腕/巧/敏/體/魔/運）
const WTYPES = {
  sword: { name: '劍', stat: 'str', grow: [3, 3, 3, 3, 3, 3] },
  bow: { name: '弓', stat: 'dex', grow: [1, 5, 4, 2, 3, 3] },
  staff: { name: '杖', stat: 'str', grow: [1, 3, 3, 2, 5, 4] }
};

// ───────── 技能 ─────────
// type: normal 普攻 / arts 武技(耗精神) / magic 魔法(耗隊伍共用魔力) / enemy 敵專用
// combo: 0 不可連擊 1 前後皆可 2 只能起手 3 只能收尾；fl = 靈光難度（0 = 初始就會）
const SKILLS = {
  attack: { name: '攻擊', type: 'normal', pow: 100, scope: 'one', cost: 0, combo: 0, os: 25, desc: '以手上的武器攻擊敵方 1 體' },
  // 劍
  sw1: { name: '回身斬', type: 'arts', w: 'sword', pow: 110, scope: 'one', cost: 1, fl: 0, combo: 1, cn: ['回身', '斬'], desc: '劍的基本技，攻擊敵方 1 體' },
  sw2: { name: '雙月', type: 'arts', w: 'sword', pow: 130, scope: 'one', cost: 3, fl: 1, combo: 1, cn: ['雙月', '月影'], desc: '連續兩道弧形斬擊' },
  sw3: { name: '疾風突', type: 'arts', w: 'sword', pow: 120, scope: 'one', cost: 3, fl: 2, combo: 2, speed: 400, cn: ['疾風', '突'], desc: '搶先出手的突刺（只能作為連擊起手）' },
  sw4: { name: '旋輪斬', type: 'arts', w: 'sword', pow: 90, scope: 'all', cost: 5, fl: 3, combo: 1, cn: ['旋輪', '輪舞'], desc: '迴旋橫掃敵方全體' },
  sw5: { name: '碎星', type: 'arts', w: 'sword', pow: 185, scope: 'one', cost: 6, fl: 4, combo: 3, cn: ['碎', '碎星'], desc: '由上而下的重斬（只能作為連擊收尾）' },
  sw6: { name: '流光連舞', type: 'arts', w: 'sword', pow: 235, scope: 'one', cost: 9, fl: 6, combo: 1, cn: ['流光', '連舞'], desc: '化為光跡的五連斬' },
  // 弓
  bw1: { name: '速射', type: 'arts', w: 'bow', pow: 110, scope: 'one', cost: 1, fl: 0, combo: 1, cn: ['速', '射'], desc: '弓的基本技，攻擊敵方 1 體' },
  bw2: { name: '影縫', type: 'arts', w: 'bow', pow: 115, scope: 'one', cost: 3, fl: 1, combo: 1, state: { id: 'stun', bonus: 0 }, cn: ['影縫', '縫影'], desc: '射穿影子，使目標本回合無法行動' },
  bw3: { name: '散雨', type: 'arts', w: 'bow', pow: 85, scope: 'all', cost: 4, fl: 2, combo: 1, cn: ['散雨', '雨'], desc: '箭雨攻擊敵方全體' },
  bw4: { name: '穿心箭', type: 'arts', w: 'bow', pow: 160, scope: 'one', cost: 5, fl: 3, combo: 1, cn: ['穿心', '貫'], desc: '貫穿要害的一箭' },
  bw5: { name: '鷹眼狙擊', type: 'arts', w: 'bow', pow: 200, scope: 'one', cost: 7, fl: 5, combo: 2, speed: -1000, cn: ['鷹眼', '狙擊'], desc: '蓄力後的精準射擊（只能作為連擊起手）' },
  bw6: { name: '流星群', type: 'arts', w: 'bow', pow: 140, scope: 'all', cost: 10, fl: 6, combo: 3, cn: ['流星', '流星群'], desc: '射向夜空後墜落的箭群（只能收尾）' },
  // 杖
  st1: { name: '敲擊', type: 'arts', w: 'staff', pow: 110, scope: 'one', cost: 1, fl: 0, combo: 1, cn: ['敲', '擊'], desc: '杖的基本技，攻擊敵方 1 體' },
  st2: { name: '震地', type: 'arts', w: 'staff', pow: 120, scope: 'one', cost: 3, fl: 1, combo: 1, state: { id: 'stun', bonus: -10 }, cn: ['震地', '地鳴'], desc: '重擊地面，有機率使目標暈眩' },
  st3: { name: '迴旋杖', type: 'arts', w: 'staff', pow: 90, scope: 'all', cost: 4, fl: 2, combo: 1, cn: ['迴旋', '旋杖'], desc: '旋轉長杖掃向敵方全體' },
  st4: { name: '封甲擊', type: 'arts', w: 'staff', pow: 145, scope: 'one', cost: 5, fl: 3, combo: 1, state: { id: 'defDown', bonus: 20 }, cn: ['封甲', '破甲'], desc: '打擊護甲接縫，降低目標防禦' },
  st5: { name: '聖槌', type: 'arts', w: 'staff', pow: 190, scope: 'one', cost: 7, fl: 5, combo: 3, cn: ['聖', '聖槌'], desc: '灌注光芒的重擊（只能收尾）' },
  st6: { name: '星墜', type: 'arts', w: 'staff', pow: 240, scope: 'one', cost: 10, fl: 6, combo: 1, cn: ['星', '墜'], desc: '彷彿流星落下的全力一擊' },
  // 魔法（lv = 需要的晶石等級）
  fi1: { name: '火種', type: 'magic', el: 'fire', lv: 1, pow: 120, scope: 'one', cost: 3, combo: 1, cn: ['火種', '焰'], desc: '火屬性・攻擊敵方 1 體' },
  fi2: { name: '炎幕', type: 'magic', el: 'fire', lv: 2, pow: 90, scope: 'all', cost: 6, combo: 1, cn: ['炎幕', '幕'], desc: '火屬性・攻擊敵方全體' },
  fi3: { name: '烈焰柱', type: 'magic', el: 'fire', lv: 3, pow: 200, scope: 'one', cost: 9, combo: 3, cn: ['烈焰', '焰柱'], desc: '火屬性・強力單體攻擊（只能收尾）' },
  wa1: { name: '癒水', type: 'magic', el: 'water', lv: 1, pow: 60, heal: true, scope: 'ally', cost: 4, combo: 0, desc: '水屬性・回復我方 1 人的生命' },
  wa2: { name: '冰針', type: 'magic', el: 'water', lv: 2, pow: 125, scope: 'one', cost: 3, combo: 1, cn: ['冰針', '凍'], desc: '水屬性・攻擊敵方 1 體' },
  wa3: { name: '潤澤', type: 'magic', el: 'water', lv: 3, pow: 45, heal: true, scope: 'allies', cost: 9, combo: 0, desc: '水屬性・回復我方全體的生命' },
  wi1: { name: '風刃', type: 'magic', el: 'wind', lv: 1, pow: 105, scope: 'one', cost: 2, speed: 400, combo: 2, cn: ['風刃', '刃'], desc: '風屬性・搶先攻擊敵方 1 體（只能起手）' },
  wi2: { name: '順風', type: 'magic', el: 'wind', lv: 2, pow: 0, buff: 'agiUp', scope: 'allies', cost: 4, combo: 0, desc: '風屬性・提升我方全體的敏捷' },
  wi3: { name: '旋嵐', type: 'magic', el: 'wind', lv: 3, pow: 110, scope: 'all', cost: 7, combo: 1, cn: ['旋嵐', '嵐'], desc: '風屬性・攻擊敵方全體' },
  ea1: { name: '石彈', type: 'magic', el: 'earth', lv: 1, pow: 125, scope: 'one', cost: 3, combo: 1, cn: ['石彈', '礫'], desc: '土屬性・攻擊敵方 1 體' },
  ea2: { name: '岩鎧', type: 'magic', el: 'earth', lv: 2, pow: 0, buff: 'defUp', scope: 'allies', cost: 4, combo: 0, desc: '土屬性・提升我方全體的防禦' },
  ea3: { name: '地裂', type: 'magic', el: 'earth', lv: 3, pow: 100, scope: 'all', cost: 8, combo: 1, state: { id: 'stun', bonus: -30 }, cn: ['地裂', '裂'], desc: '土屬性・攻擊全體並有機率暈眩' },
  // 敵專用（ap = 行動點消耗）
  e_peck: { name: '啄擊', type: 'enemy', ev: 60, pow: 130, scope: 'one', combo: 1, ap: 100, speed: 300, cn: ['啄', '啄擊'] },
  e_dust: { name: '鱗粉', type: 'enemy', magic: true, pow: 70, scope: 'one', combo: 0, ap: 100, state: { id: 'poison', bonus: 0 } },
  e_ember: { name: '火花', type: 'enemy', magic: true, el: 'fire', pow: 115, scope: 'one', combo: 1, ap: 100, cn: ['火花', '花火'] },
  e_sink: { name: '沉錨', type: 'enemy', ev: 50, pow: 150, scope: 'one', combo: 3, ap: 100, speed: -1000, cn: ['沉', '沉錨'] },
  e_lull: { name: '催眠霧', type: 'enemy', magic: true, pow: 0, scope: 'one', combo: 0, ap: 100, state: { id: 'sleep', bonus: 20 } },
  e_chill: { name: '冷霧', type: 'enemy', magic: true, el: 'water', pow: 80, scope: 'all', combo: 1, ap: 150, cn: ['冷霧', '霧'] },
  e_pinch: { name: '夾擊', type: 'enemy', ev: 50, pow: 140, scope: 'one', combo: 1, ap: 100, state: { id: 'defDown', bonus: 0 }, cn: ['夾', '夾擊'] },
  e_toll: { name: '鐘鳴', type: 'enemy', pow: 85, scope: 'all', combo: 0, ap: 150, state: { id: 'stun', bonus: -35 } },
  e_drop: { name: '重錨落', type: 'enemy', ev: 40, pow: 160, scope: 'one', combo: 0, ap: 150 },
  e_tide: { name: '潮湧', type: 'enemy', magic: true, el: 'water', pow: 95, scope: 'all', combo: 1, ap: 150, cn: ['潮湧', '潮'] },
  e_horn: { name: '霧笛', type: 'enemy', magic: true, pow: 0, scope: 'all', combo: 0, ap: 150, state: { id: 'sleep', bonus: -10 } },
  e_chain: { name: '錨鏈斬', type: 'enemy', ev: 30, pow: 175, scope: 'one', combo: 3, ap: 150, cn: ['錨鏈', '鏈斬'] },
  // 潮巷
  e_net: { name: '拋網', type: 'enemy', ev: 50, pow: 115, scope: 'one', combo: 1, ap: 100, state: { id: 'stun', bonus: -25 }, cn: ['網', '拋網'] },
  e_swing: { name: '燈籠揮擊', type: 'enemy', ev: 40, pow: 150, scope: 'one', combo: 1, ap: 100, cn: ['揮', '揮擊'] },
  e_borrow: { name: '借火', type: 'enemy', magic: true, pow: 80, scope: 'one', combo: 0, ap: 100 },      // 把你燈裡的火借走：燈油大減
  e_call: { name: '呼喚', type: 'enemy', magic: true, pow: 75, scope: 'all', combo: 0, ap: 150 },
  // 收燈：不傷人，只把燈油收走一大截（drain），但至少留下 drainFloor。掌燈人生命剩一半時一定會用一次
  e_gather: { name: '收燈', type: 'enemy', magic: true, pow: 0, scope: 'all', combo: 0, ap: 50, drain: 15, drainFloor: 12 },      // ap 低：收完燈，同一回合她還會出手
  // 第二章・煤鐘城外環
  e_cough: { name: '煤咳', type: 'enemy', magic: true, pow: 85, scope: 'one', combo: 0, ap: 100, state: { id: 'poison', bonus: 10 } },
  e_smog: { name: '濁煙', type: 'enemy', magic: true, pow: 65, scope: 'all', combo: 0, ap: 150 },      // 煙會把燈悶住
  e_bite: { name: '咬合', type: 'enemy', ev: 50, pow: 145, scope: 'one', combo: 1, ap: 100, cn: ['咬', '咬合'] },
  e_rush: { name: '衝撞', type: 'enemy', ev: 60, pow: 120, scope: 'one', combo: 2, ap: 100, speed: 300, cn: ['衝', '衝撞'] },
  e_soot: { name: '撒煤灰', type: 'enemy', magic: true, pow: 90, scope: 'one', combo: 0, ap: 100 },
  e_dive: { name: '俯衝', type: 'enemy', ev: 60, pow: 135, scope: 'one', combo: 1, ap: 100, speed: 300, cn: ['俯衝', '掠'] },
  e_shovel: { name: '鏟擊', type: 'enemy', ev: 40, pow: 155, scope: 'one', combo: 1, ap: 100, cn: ['鏟', '鏟擊'] },
  e_cinder: { name: '煤渣雨', type: 'enemy', ev: 30, pow: 80, scope: 'all', combo: 0, ap: 150 },
  e_stoke: { name: '添煤', type: 'enemy', magic: true, pow: 0, scope: 'self', combo: 0, ap: 50, charge: 1 },      // 爐壓 +1。ap 低：添完煤，同一回合還會出手
  e_vent: { name: '洩壓', type: 'enemy', magic: true, el: 'water', pow: 240, scope: 'all', combo: 0, ap: 150 },     // 爐壓滿了之後一定會放：滾燙的蒸汽，全員各掉四到五成生命，還會打濕燈芯。防守方式可以擋掉四成
  // 第二章・深層礦坑
  e_gnaw: { name: '啃咬', type: 'enemy', ev: 50, pow: 135, scope: 'one', combo: 1, ap: 100, cn: ['啃', '啃咬'] },
  e_glare: { name: '礦燈直射', type: 'enemy', magic: true, pow: 90, scope: 'one', combo: 0, ap: 100, state: { id: 'stun', bonus: -30 } },
  e_knife: { name: '短刀', type: 'enemy', ev: 50, pow: 140, scope: 'one', combo: 1, ap: 100, cn: ['刺', '短刀'] },
  e_veil: { name: '掩燈', type: 'enemy', magic: true, pow: 60, scope: 'one', combo: 0, ap: 100, damp: 3 },          // 信徒伸手把你的燈罩住
  e_rod: { name: '杖擊', type: 'enemy', ev: 40, pow: 150, scope: 'one', combo: 1, ap: 100, darkPow: 25, cn: ['杖', '杖擊'] },      // 昏暗以下更痛
  e_shroud: { name: '蔽光', type: 'enemy', magic: true, pow: 70, scope: 'all', combo: 0, ap: 150, damp: 4 },         // 執事的全體招：傷害不高，但燈油掉得多
  e_dusk: { name: '暮禱', type: 'enemy', magic: true, pow: 110, scope: 'one', combo: 0, ap: 100, darkPow: 40 },
  // 名字是空白的招式：歸暗派一提到古神，就什麼都顯示不出來（blank）。執事生命剩一半時一定會念一次，把燈壓到昏暗
  e_hymn: { name: '　　　　', type: 'enemy', magic: true, pow: 0, scope: 'all', combo: 0, ap: 50, snuffTo: 10, blank: true },
  // 第二章・熔爐之塔。司祭的火在燈「過亮」的時候更痛（glarePow）；傾注是一次灌進一大截（fuel）
  e_brand: { name: '烙杖', type: 'enemy', ev: 40, pow: 160, scope: 'one', combo: 1, ap: 100, cn: ['烙', '烙杖'] },
  e_sear: { name: '灼禱', type: 'enemy', magic: true, el: 'fire', pow: 115, scope: 'one', combo: 0, ap: 100, glarePow: 30 },
  e_glory: { name: '熾光', type: 'enemy', magic: true, el: 'fire', pow: 75, scope: 'all', combo: 0, ap: 150, glarePow: 30 },
  e_flood: { name: '傾注', type: 'enemy', magic: true, pow: 0, scope: 'all', combo: 0, ap: 50, fuel: 12 },      // 生命剩一半時一定會用一次
  e_overload: { name: '超載', type: 'enemy', magic: true, el: 'fire', pow: 100, pct: 60, scope: 'all', combo: 0, ap: 0 },   // 燈油到頂時自動發生，不佔司祭的行動。pct：固定扣最大生命的 60%（防守方式、防禦、耐火可以減輕）
  e_snuff: { name: '吹熄', type: 'enemy', magic: true, pow: 45, scope: 'all', combo: 0, ap: 150, snuffTo: 13 }   // 熄燈招：燈油直接掉到 13（昏暗）。燈還會繼續燒，所以不掉到太低
};
// 屬性與光：火魔法命中會濺出火星（kindle：燈油 +1）；水與霧會打濕燈芯（damp：額外熄燈）
for (const id in SKILLS) { const s = SKILLS[id]; if (s.type !== 'magic') continue; if (s.el === 'fire' && s.pow > 0 && !s.heal) { s.kindle = 1; s.desc += '　命中時燈油 +1'; } if (s.el === 'water') { s.damp = 1; s.desc += '　多耗 1 燈油'; } }
SKILLS.e_chill.damp = 2; SKILLS.e_tide.damp = 2; SKILLS.e_horn.damp = 2; SKILLS.e_lull.damp = 1; SKILLS.e_borrow.damp = 4;
SKILLS.e_smog.damp = 2; SKILLS.e_soot.damp = 1; SKILLS.e_vent.damp = 3;
SKILLS.e_veil.damp = 3; SKILLS.e_shroud.damp = 4;
// darkPow：昏暗以下威力增加。執事越暗打得越重
SKILLS.e_rod.darkPow = 25; SKILLS.e_dusk.darkPow = 40;
SKILLS.e_tide.darkPow = 30;      // 潮湧：昏暗以下威力 +30%（薇菈收燈之後，潮水更重）
// 第三章・灰穗原
Object.assign(SKILLS, {
  e_fork: { name: '草叉', type: 'enemy', ev: 40, pow: 150, scope: 'one', combo: 1, ap: 100, cn: ['叉', '草叉'] },
  e_thresh: { name: '打穀', type: 'enemy', ev: 30, pow: 78, scope: 'all', combo: 0, ap: 150 },
  e_scurry: { name: '竄咬', type: 'enemy', ev: 60, pow: 125, scope: 'one', combo: 2, ap: 100, speed: 300, cn: ['竄', '竄咬'] },
  e_pilfer: { name: '偷油', type: 'enemy', magic: true, pow: 55, scope: 'one', combo: 0, ap: 100, damp: 4 },      // 灰穗鼠伸手偷你燈裡的油
  // 風車守。葉片落下：風車轉到誰頭上就砸誰（ENEMIES.millguard.sail）。固定打掉最大生命的 pct%；
  // brace 是「防禦」對這一招額外多擋的比例：平常防禦 −30%，對葉片是 −65%，所以被盯上的人守好就幾乎沒事
  e_sail: { name: '葉片落下', type: 'enemy', ev: 20, pow: 100, pct: 50, brace: 35, scope: 'one', combo: 0, ap: 100 },
  e_rope: { name: '絞繩', type: 'enemy', ev: 40, pow: 135, scope: 'one', combo: 1, ap: 100, state: { id: 'stun', bonus: -30 }, cn: ['絞', '絞繩'] },
  e_straw: { name: '稻草鞭', type: 'enemy', ev: 50, pow: 120, scope: 'one', combo: 1, ap: 100, cn: ['鞭', '草鞭'] },
  e_husk: { name: '麥殼風', type: 'enemy', magic: true, el: 'wind', pow: 72, scope: 'all', combo: 0, ap: 150, damp: 3 },
  e_gust: { name: '颳風', type: 'enemy', magic: true, el: 'wind', pow: 50, scope: 'all', combo: 0, ap: 150, snuffTo: 13 }      // 生命剩一半時一定會用：風把燈吹到剩一點點
});
const ARTS_BY_W = { sword: ['sw1', 'sw2', 'sw3', 'sw4', 'sw5', 'sw6'], bow: ['bw1', 'bw2', 'bw3', 'bw4', 'bw5', 'bw6'], staff: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6'] };
const MAGIC_BY_EL = { fire: ['fi1', 'fi2', 'fi3'], water: ['wa1', 'wa2', 'wa3'], wind: ['wi1', 'wi2', 'wi3'], earth: ['ea1', 'ea2', 'ea3'] };
// 靈光機率表（萬分比）：難度 → 基礎值
const FLASH_TABLE = [3000, 3000, 2300, 1600, 1000, 850, 700, 550, 400, 300, 200, 100, 80, 40, 20, 10, 5];

// ───────── 狀態 ─────────
const STATES = {
  poison: { name: '中毒', diff: 70, turns: 3, bad: true, icon: '毒', color: '#b06ad8' },
  stun: { name: '暈眩', diff: 60, turns: 1, bad: true, icon: '暈', color: '#f4c542' },
  sleep: { name: '睡眠', diff: 40, turns: 2, bad: true, icon: '眠', color: '#8aa0ff' },
  defDown: { name: '防禦↓', diff: 60, turns: 3, bad: true, icon: '破', color: '#f0806f' },
  defUp: { name: '防禦↑', turns: 3, icon: '盾', color: '#56bdb5' },
  agiUp: { name: '敏捷↑', turns: 3, icon: '迅', color: '#7fe08a' }
};

// ───────── 晶石（對應寶石系統）：全隊共用庫存，每顆同時只能一人裝備，每人 4 格 ─────────
const GEMS = {
  g_sword: { name: '劍技', cat: 'arts', w: 'sword', max: 5, cost: [50, 500, 1500, 5000], desc: '裝備劍時可使用劍技並觸發靈光。武技威力+10%/Lv' },
  g_bow: { name: '弓技', cat: 'arts', w: 'bow', max: 5, cost: [50, 500, 1500, 5000], desc: '裝備弓時可使用弓技並觸發靈光。武技威力+10%/Lv' },
  g_staff: { name: '杖技', cat: 'arts', w: 'staff', max: 5, cost: [50, 500, 1500, 5000], desc: '裝備杖時可使用杖技並觸發靈光。武技威力+10%/Lv' },
  g_fire: { name: '火魔法', cat: 'magic', el: 'fire', max: 5, cost: [50, 250, 500, 2500], desc: '可使用火魔法。Lv 越高解鎖越多、威力+10%/Lv' },
  g_water: { name: '水魔法', cat: 'magic', el: 'water', max: 5, cost: [50, 250, 500, 2500], desc: '可使用水魔法。Lv 越高解鎖越多、威力+10%/Lv' },
  g_wind: { name: '風魔法', cat: 'magic', el: 'wind', max: 5, cost: [50, 250, 500, 2500], desc: '可使用風魔法。Lv 越高解鎖越多、威力+10%/Lv' },
  g_earth: { name: '土魔法', cat: 'magic', el: 'earth', max: 5, cost: [50, 250, 500, 2500], desc: '可使用土魔法。Lv 越高解鎖越多、威力+10%/Lv' },
  g_counter: { name: '反擊', cat: 'trigger', max: 5, cost: [100, 400, 1200, 3000], val: [20, 40, 60, 80, 100], desc: '受到單體物理攻擊後，有機率以普攻反擊' },
  g_block: { name: '格擋', cat: 'trigger', max: 3, cost: [150, 600], val: [10, 20, 30], desc: '有機率使物理攻擊完全無效' },
  g_cover: { name: '掩護', cat: 'trigger', max: 3, cost: [150, 600], val: [8, 16, 24], req: { g_decoy: 2 }, desc: '同伴受到單體攻擊時，有機率挺身擋下使其無效（誘餌 Lv2 解鎖）' },
  g_evade: { name: '看破', cat: 'trigger', max: 3, cost: [150, 600], val: [0, 5, 10], req: { g_counter: 2 }, desc: '有機率看破敵人的招式，之後必定閃過同一招（反擊 Lv2 解鎖）' },
  g_decoy: { name: '誘餌', cat: 'trigger', max: 3, cost: [80, 300], val: [100, 200, 300], desc: '更容易被敵人當成目標' },
  g_dust: { name: '星屑採集', cat: 'support', max: 3, cost: [120, 500], val: [30, 60, 100], desc: '戰鬥獲得的星屑增加' },
  g_power: { name: '攻勢', cat: 'support', max: 3, cost: [200, 800], val: [5, 10, 15], req: 'arts3', desc: '造成的傷害增加（任一武技晶石 Lv3 解鎖）' },
  g_ward: { name: '守勢', cat: 'support', max: 3, cost: [200, 800], val: [5, 10, 15], req: { g_block: 3 }, desc: '受到的傷害減少（格擋 Lv3 解鎖）' },
  g_burn: { name: '燃魂上升', cat: 'support', max: 3, cost: [200, 800], val: [20, 40, 60], req: { g_counter: 3 }, desc: '燃魂量表累積加快（反擊 Lv3 解鎖）' }
};
const GEM_CAT = { arts: { name: '武技', color: '#f0806f' }, magic: { name: '魔法', color: '#6aa8ff' }, trigger: { name: '觸發', color: '#f4c542' }, support: { name: '支援', color: '#7fe08a' } };
const GEM_INIT = ['g_sword', 'g_bow', 'g_staff', 'g_fire', 'g_water', 'g_wind', 'g_earth', 'g_counter', 'g_block', 'g_decoy', 'g_dust'];

// ───────── 裝備 ─────────
// 武器：atk 攻擊力、rank 階級、rate 鍛鍊度上升率；弓有固定爆擊率/爆擊威力
const WEAPONS = {
  w_sw1: { name: '鐵刃', type: 'sword', atk: 7, rank: 1, rate: 3 },
  w_sw2: { name: '潮紋刀', type: 'sword', atk: 11, rank: 2, rate: 3 },
  w_sw3: { name: '銀月刃', type: 'sword', atk: 15, rank: 3, rate: 3 },
  w_bw1: { name: '短弓', type: 'bow', atk: 6, rank: 1, rate: 3, crit: [50, 30] },
  w_bw2: { name: '獵潮弓', type: 'bow', atk: 10, rank: 2, rate: 3, crit: [40, 40] },
  w_bw3: { name: '星弦長弓', type: 'bow', atk: 13, rank: 3, rate: 3, crit: [20, 90] },
  w_st1: { name: '橡木杖', type: 'staff', atk: 6, rank: 1, rate: 3 },
  w_st2: { name: '符文杖', type: 'staff', atk: 10, rank: 2, rate: 3 },
  w_st3: { name: '星紋杖', type: 'staff', atk: 14, rank: 3, rate: 3 }
};
// 防具：def [物防, 魔防]；slot body 身體 / acc 飾品
const ARMORS = {
  a_b1: { name: '棉衫', slot: 'body', def: [8, 8], rank: 1 },
  a_b2: { name: '帆布背心', slot: 'body', def: [14, 10], rank: 2 },
  a_b3: { name: '鍊甲外衣', slot: 'body', def: [22, 12], rank: 3 },
  a_a1: { name: '貝殼護符', slot: 'acc', def: [1, 6], rank: 1 },
  a_a2: { name: '銅鈴', slot: 'acc', def: [2, 4], rank: 2, resist: { stun: 60, sleep: 60 }, note: '暈眩/睡眠耐性+60' },
  a_a3: { name: '海藍墜', slot: 'acc', def: [3, 10], rank: 3, el: { water: 80 }, note: '水屬性傷害−20%' },
  a_a4: { name: '防煙面巾', slot: 'acc', def: [2, 8], rank: 3, resist: { poison: 70 }, note: '中毒耐性+70' },
  a_a5: { name: '礦工頭燈', slot: 'acc', def: [4, 6], rank: 3, resist: { stun: 70 }, note: '暈眩耐性+70' },
  a_a6: { name: '舊燈罩', slot: 'acc', def: [3, 9], rank: 3, resist: { sleep: 80, stun: 40 }, note: '睡眠耐性+80／暈眩耐性+40' },
  a_a7: { name: '耐熱手套', slot: 'acc', def: [5, 7], rank: 3, el: { fire: 80 }, note: '火屬性傷害−20%' }
};
// 消耗品（戰鬥道具欄最多 8 格）
const ITEMS = {
  i_hp: { name: '生命露', hp: 100, rank: 1, desc: '回復 1 人生命 100' },
  i_sp: { name: '靜心茶', sp: 20, rank: 1, desc: '回復 1 人精神 20' },
  i_cure: { name: '中和劑', cure: true, rank: 1, desc: '解除 1 人的異常狀態' },
  i_hp2: { name: '大生命露', hp: 200, rank: 2, desc: '回復 1 人生命 200' },
  i_sp2: { name: '濃靜心茶', sp: 50, rank: 2, desc: '回復 1 人精神 50' },
  i_oil: { name: '燈油瓶', oil: 15, rank: 1, desc: '燈油 +15（不用選對象）' }
};
// 素材六系（以 Lv1 單位計數，每 4 個可視為高一階）
const MATS = { ore: '原石', branch: '枝條', thread: '絲線', powder: '粉末', hide: '皮革', oil: '油脂' };
const MAT_KEYS = Object.keys(MATS);
// 配方：兩種素材 + 星屑。數量依原作規則：base(rank) / 第二素材再 ÷4；防具 ×2/3；飾品 ×1/4
const RECIPE_BASE = [0, 10, 30, 60];
const RECIPES = {
  w_sw1: { kind: 'weapon', mats: ['ore', 'powder'] }, w_sw2: { kind: 'weapon', mats: ['ore', 'oil'] }, w_sw3: { kind: 'weapon', mats: ['ore', 'thread'] },
  w_bw1: { kind: 'weapon', mats: ['branch', 'thread'] }, w_bw2: { kind: 'weapon', mats: ['branch', 'hide'] }, w_bw3: { kind: 'weapon', mats: ['branch', 'powder'] },
  w_st1: { kind: 'weapon', mats: ['branch', 'powder'] }, w_st2: { kind: 'weapon', mats: ['branch', 'ore'] }, w_st3: { kind: 'weapon', mats: ['powder', 'ore'] },
  a_b1: { kind: 'armor', mats: ['thread', 'hide'] }, a_b2: { kind: 'armor', mats: ['thread', 'oil'] }, a_b3: { kind: 'armor', mats: ['ore', 'hide'] },
  a_a1: { kind: 'armor', mats: ['powder', 'thread'] }, a_a2: { kind: 'armor', mats: ['ore', 'oil'] }, a_a3: { kind: 'armor', mats: ['powder', 'oil'] }, a_a4: { kind: 'armor', mats: ['thread', 'powder'] }, a_a5: { kind: 'armor', mats: ['ore', 'oil'] },
  a_a6: { kind: 'armor', mats: ['thread', 'oil'] }, a_a7: { kind: 'armor', mats: ['hide', 'thread'] }, i_sp2: { kind: 'item', mats: ['powder', 'branch'] },
  i_hp: { kind: 'item', mats: ['branch', 'oil'] }, i_sp: { kind: 'item', mats: ['powder', 'branch'] }, i_cure: { kind: 'item', mats: ['oil', 'powder'] }, i_hp2: { kind: 'item', mats: ['branch', 'oil'] },
  i_oil: { kind: 'item', mats: ['oil', 'thread'] }       // 油脂加上一段燈芯
};
ARMORS.a_a8 = { name: '麥稈結', slot: 'acc', def: [4, 8], rank: 3, el: { wind: 80 }, note: '風屬性傷害−20%' };
RECIPES.a_a8 = { kind: 'armor', mats: ['branch', 'thread'] };
const RECIPE_INIT = ['w_sw1', 'w_bw1', 'w_st1', 'a_b1', 'a_a1', 'i_hp', 'i_sp', 'i_cure', 'i_oil'];
const CRAFT_EXP_NEED = [0, 100, 300, 800, 2000, 7000];       // 製作 Lv1→6
const CRAFT_EXP_RANK = [0, 5, 10, 20];

// ───────── 戰術（隊伍被動；最多裝備 3 個，戰鬥中隊長輸入時可用左右切換） ─────────
// 戰術目前整個關閉：選單項目、戰鬥中的切換、頭目掉落都不出現，一律當成「自由戰鬥」（依敏捷排順序）。
// 要恢復時把 TACTICS_ON 改回 true 就好，資料和存檔欄位都還留著。
const TACTICS_ON = false;
const TACTICS = {
  free: { name: '自由戰鬥', desc: '沒有特殊效果，依敏捷決定行動順序。' },
  combo: { name: '連擊重視', late: true, osRate: 50, desc: '我方全員後手行動，方便串連連擊。燃魂累積−50%。' },
  guard: { name: '防禦重視', def: 15, atk: -20, noCombo: true, desc: '受到傷害−15%，造成傷害−20%。無法連擊。' },
  first: { name: '先手必勝', speed: 3500, def: -20, noCombo: true, desc: '我方必定先攻，但受到傷害+20%。無法連擊。' },
  train: { name: '訓練行動', grow: 2, stat: -40, desc: '成長機率加倍，全能力−40%。' }
};

// ───────── 角色 ─────────
// base: [生命, 精神, 腕, 巧, 敏, 體, 魔, 運]；grow = 個人成長適性（會與武器適性相加）
const ACTORS = {
  noa: { name: '諾雅', title: '見習點燈人', base: [120, 40, 8, 6, 7, 7, 6, 6], grow: [2, 0, 0, 1, 0, 0], weapon: 'w_sw1', gems: ['g_sword', 'g_counter'], skills: ['sw1'],
    look: { hair: '#f2c66b', hair2: '#d9a441', style: 'short', cloth: '#3f5fa8', cloth2: '#f0806f', boots: '#5a4636', skin: '#ffe2c8', acc: 'scarf', eye: '#3a6fb0' } },
  ali: { name: '阿栗', title: '碼頭的獵手', base: [110, 45, 6, 8, 8, 6, 6, 7], grow: [0, 1, 1, 0, 0, 1], weapon: 'w_bw1', gems: ['g_bow', 'g_wind'], skills: ['bw1'],
    look: { hair: '#8a5a3c', hair2: '#6d4329', style: 'tail', cloth: '#4f8f5d', cloth2: '#e6d7a8', boots: '#4a3a2c', skin: '#f6d2b0', acc: 'hood', eye: '#3f7a4a' } },
  tico: { name: '緹可', title: '燈油店的學徒', base: [105, 45, 5, 6, 7, 6, 9, 7], grow: [0, 0, 1, 0, 2, 0], weapon: 'w_st1', gems: ['g_staff', 'g_fire', 'g_water'], skills: ['st1'],
    look: { hair: '#c58fd6', hair2: '#a06dbb', style: 'long', cloth: '#f4f0e6', cloth2: '#7c5aa6', boots: '#6a4a6a', skin: '#ffe6d6', acc: 'ribbon', eye: '#8a4fb0' } }
};
// 開場只有諾雅。阿栗在第一章的紙月棧橋加入（MAPS.pier 的 join），緹可要到第二章才加入。
// 三個人的資料在新遊戲時都會建立，加入時用 joinParty(id) 放進隊伍。
const PARTY_INIT = ['noa'];
// 頭目原本是照三人隊伍調的：隊伍不滿三人時，頭目的生命與傷害乘上這裡的倍率（索引 = 隊伍人數）
const BOSS_PARTY = [null, { hp: 0.5, dmg: 0.7 }, { hp: 0.8, dmg: 0.85 }, { hp: 1, dmg: 1 }];
const bossParty = () => BOSS_PARTY[clamp(G.party.length, 1, 3)];

// ───────── 敵人 ─────────
// 數值為「基礎值 v」，實際值隨 rank 成長（與原作公式相同）：
//   六能力 = round(v/3 + v/30*rank)、武器 = v/5 + v/25*rank、防具 = v/10 + v/22*rank
//   最大生命 = hp * (rank-1) * 3/4
// map: 地圖符號行為 {spd 速度(px/幀), hit [橫,縱] 接觸判定, route 路徑, fly 飛行}
const E_STATS = (o) => Object.assign({ str: 15, dex: 15, agi: 15, vit: 15, mag: 15, luk: 15 }, o);
const ENEMIES = {
  blob: { name: '墨滴', hp: 120, weapon: 25, armor: [20, 20], stats: E_STATS({}), el: { fire: 130 }, skills: [], rates: { attack: 100 }, ap: 100, coef: 10, power: 95, light: 'shy',
    drops: [{ mat: 'oil', rate: 700 }, { mat: 'powder', rate: 250 }], map: { spd: 0.8, hit: [32, 32], route: 'approach' }, draw: 'blob', style: 'bounce' },
  crane: { name: '紙鶴', hp: 85, weapon: 22, armor: [14, 22], stats: E_STATS({ agi: 26, dex: 20 }), el: { fire: 200, wind: 50 }, skills: [['e_peck', 50]], rates: { attack: 50 }, ap: 100, coef: 10, power: 92,
    drops: [{ mat: 'thread', rate: 700 }, { mat: 'branch', rate: 300 }], map: { spd: 1.6, hit: [32, 48], route: 'approach', fly: true }, draw: 'crane' },
  moth: { name: '燈蛾', hp: 95, weapon: 18, armor: [14, 26], stats: E_STATS({ mag: 23, vit: 12 }), el: { water: 150, fire: 50 }, skills: [['e_dust', 35], ['e_ember', 45]], rates: { attack: 20 }, ap: 100, coef: 12, power: 98, light: 'drawn',
    drops: [{ mat: 'powder', rate: 700 }, { mat: 'thread', rate: 300 }], map: { spd: 1.0, hit: [32, 48], route: 'wait', fly: true }, draw: 'moth', style: 'swoop' },      // style：近身攻擊的打法（swoop 俯衝、phase 散開再出現）
  anchor: { name: '錨仔', hp: 175, weapon: 30, armor: [34, 14], stats: E_STATS({ agi: 9, vit: 22, str: 19 }), el: { earth: 130, water: 70 }, skills: [['e_sink', 40]], rates: { attack: 60 }, ap: 100, coef: 14, power: 108,
    drops: [{ mat: 'ore', rate: 800 }, { mat: 'hide', rate: 250 }], map: { spd: 0, hit: [32, 32], route: 'hop' }, draw: 'anchor', style: 'spin' },
  mist: { name: '霧影', hp: 110, weapon: 18, armor: [20, 28], stats: E_STATS({ mag: 24, agi: 18 }), el: { wind: 180, phys: 70 }, skills: [['e_lull', 30], ['e_chill', 40]], rates: { attack: 30 }, ap: 100, coef: 14, power: 104, light: 'shy',
    drops: [{ mat: 'thread', rate: 600 }, { mat: 'oil', rate: 400 }], map: { spd: 1.1, hit: [48, 64], route: 'approach', fly: true }, draw: 'mist', style: 'phase' },
  crab: { name: '鐵殼蟹', hp: 150, weapon: 30, armor: [48, 10], stats: E_STATS({ vit: 24, agi: 11, str: 20 }), el: { fire: 120, water: 50 }, skills: [['e_pinch', 45]], rates: { attack: 55 }, ap: 100, coef: 16, power: 110, light: 'immune',
    drops: [{ mat: 'hide', rate: 700 }, { mat: 'ore', rate: 500 }], map: { spd: 1.2, hit: [32, 32], route: 'flee' }, draw: 'crab', style: 'scuttle', wind: 3 },
  netman: { name: '網中人', hp: 140, weapon: 27, armor: [26, 16], stats: E_STATS({ str: 19, vit: 18, agi: 12 }), el: { fire: 140, water: 70 }, skills: [['e_net', 40]], rates: { attack: 60 }, ap: 100, coef: 14, power: 106,
    drops: [{ mat: 'thread', rate: 800 }, { mat: 'hide', rate: 250 }], map: { spd: 0.7, hit: [32, 48], route: 'approach' }, draw: 'netman' },
  // 第二章・煤鐘城外環。light 是「光的特性」（shy 畏光／drawn 趨光／immune 不受影響），效果見 LIGHT_TRAIT
  cough: { name: '咳影', hp: 135, weapon: 22, armor: [20, 30], stats: E_STATS({ mag: 25, vit: 17, agi: 13 }), el: { fire: 140, wind: 150, water: 70 }, skills: [['e_cough', 40], ['e_smog', 25]], rates: { attack: 35 }, ap: 100, coef: 16, power: 108, light: 'shy',
    drops: [{ mat: 'oil', rate: 600 }, { mat: 'powder', rate: 400 }], map: { spd: 0.8, hit: [32, 48], route: 'approach' }, draw: 'cough' },
  geardog: { name: '齒輪犬', hp: 150, weapon: 32, armor: [38, 14], stats: E_STATS({ str: 21, agi: 24, vit: 19 }), el: { water: 140, wind: 70 }, skills: [['e_bite', 40], ['e_rush', 25]], rates: { attack: 35 }, ap: 100, coef: 18, power: 114, light: 'immune',
    drops: [{ mat: 'ore', rate: 800 }, { mat: 'hide', rate: 300 }], map: { spd: 1.7, hit: [40, 32], route: 'approach' }, draw: 'geardog' },
  fluecrow: { name: '煙囪鴉', hp: 105, weapon: 26, armor: [16, 24], stats: E_STATS({ agi: 28, dex: 22, mag: 19 }), el: { wind: 170, water: 130, fire: 60 }, skills: [['e_dive', 45], ['e_soot', 30]], rates: { attack: 25 }, ap: 100, coef: 16, power: 106, light: 'drawn',
    drops: [{ mat: 'powder', rate: 600 }, { mat: 'branch', rate: 400 }], map: { spd: 1.5, hit: [32, 48], route: 'approach', fly: true }, draw: 'fluecrow' },
  // 第二章・深層礦坑
  // 礦燈蟲：頭上的礦燈還亮著。打倒牠，燈裡剩下的油會灑出來（oilDrop：燈油 +2）
  minebug: { name: '礦燈蟲', hp: 130, weapon: 26, armor: [34, 16], stats: E_STATS({ str: 19, vit: 20, agi: 16, mag: 18 }), el: { water: 140, earth: 60 }, skills: [['e_gnaw', 45], ['e_glare', 25]], rates: { attack: 30 }, ap: 100, coef: 18, power: 112, light: 'drawn', oilDrop: 2,
    drops: [{ mat: 'oil', rate: 800 }, { mat: 'ore', rate: 400 }], map: { spd: 1.0, hit: [36, 32], route: 'approach' }, draw: 'minebug' },
  // 歸暗派信徒：人類敵人（human）。被打倒是退走，不掉星屑、不算擊退數、不扣燈輝。blur 是臉模糊的程度（0–4）
  cultist: { name: '歸暗派信徒', hp: 135, weapon: 27, armor: [22, 28], stats: E_STATS({ str: 18, dex: 20, agi: 20, mag: 22 }), el: { fire: 130 }, skills: [['e_knife', 40], ['e_veil', 30]], rates: { attack: 30 }, ap: 100, coef: 0, power: 112, light: 'immune', human: 1, blur: 1,
    drops: [{ mat: 'thread', rate: 600 }, { mat: 'oil', rate: 300 }], map: { spd: 0, hit: [32, 48], route: 'wait' }, draw: 'cultist' },
  lucky: { name: '流金魚', hp: 60, weapon: 10, armor: [30, 30], stats: E_STATS({ agi: 40, luk: 30 }), el: {}, skills: [], rates: { attack: 60, flee: 40 }, ap: 100, coef: 150, power: 60,
    drops: [{ mat: 'ore', rate: 1000 }, { mat: 'thread', rate: 1000 }, { mat: 'powder', rate: 1000 }], map: { spd: 2.2, hit: [32, 32], route: 'flee', fly: true }, draw: 'lucky', rare: true },
  // 中頭目（boss:1）與掌燈人（boss:3）
  bell: { name: '潮鐘守衛', hp: 440, weapon: 28, armor: [30, 24], stats: E_STATS({ str: 21, vit: 21, agi: 14, mag: 18, luk: 20 }), el: { wind: 130 }, resist: { stun: 80, sleep: 80, poison: 70 },
    skills: [['e_toll', 35], ['e_drop', 40]], rates: { attack: 25 }, ap: 150, coef: 300, power: 999, boss: 1, tactic: 'first',
    drops: [{ mat: 'ore', rate: 1000 }, { mat: 'oil', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'bell', crack: true, topple: true, leaves: 'badge', wind: 5 },      // crack：生命過半時鐘身裂開；topple：倒下時不碎掉，慢慢傾倒後沉下去；leaves：倒下的地方留著徽章
  // 潮巷的區域頭目。手上的燈籠是熄的，會搶我方的燈火（借火），把戰場拖進暗處
  lampgran: { name: '提燈婆', hp: 520, weapon: 30, armor: [26, 32], stats: E_STATS({ str: 19, vit: 19, agi: 17, mag: 23, luk: 20 }), el: { water: 130, fire: 60 }, resist: { stun: 80, sleep: 85, poison: 60 },
    skills: [['e_swing', 30], ['e_borrow', 40], ['e_call', 18]], rates: { attack: 12 }, ap: 150, coef: 400, power: 999, boss: 1, light: 'drawn',
    snuff: { at: 0.5, sid: 'e_snuff' },      // 生命剩一半時，下一回合一定先用一次熄燈招
    drops: [{ mat: 'oil', rate: 1000 }, { mat: 'thread', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'lampgran' },
  // 外環工廠區的區域頭目。一直在添煤：每添一次爐壓 +1，滿 2 之後下一回合一定「洩壓」（全體蒸汽）
  // 數值用自動戰鬥模擬調的（自動戰鬥不會在洩壓前防守）：正常打完第一章的隊伍勝率約九成、8 回合；少打怪的隊伍約八成
  boiler: { name: '鍋爐守', hp: 440, weapon: 34, armor: [40, 22], stats: E_STATS({ str: 24, vit: 25, agi: 12, mag: 20, luk: 18 }), el: { water: 150, earth: 120, fire: 50 }, resist: { stun: 85, sleep: 90, poison: 80 },
    skills: [['e_shovel', 34], ['e_stoke', 30], ['e_cinder', 16]], rates: { attack: 20 }, ap: 150, coef: 500, power: 999, boss: 1, light: 'immune',
    charge: { at: 2, sid: 'e_vent', name: '爐壓' },
    drops: [{ mat: 'ore', rate: 1000 }, { mat: 'oil', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'boiler' },
  // 深層礦坑的區域頭目（人類）。一直把燈壓暗，而且越暗打得越重；生命剩一半時念一段聽不見的禱詞，燈直接掉到昏暗
  deacon: { name: '歸暗派執事', hp: 580, weapon: 51, armor: [30, 36], stats: E_STATS({ str: 21, vit: 21, agi: 18, mag: 25, luk: 20 }), el: { fire: 135, wind: 115, water: 70 }, resist: { stun: 85, sleep: 90, poison: 70 },
    skills: [['e_rod', 34], ['e_shroud', 24], ['e_dusk', 24]], rates: { attack: 18 }, ap: 150, coef: 0, power: 999, boss: 1, light: 'immune', human: 1, blur: 2,
    snuff: { at: 0.5, sid: 'e_hymn' },
    drops: [{ mat: 'thread', rate: 1000 }, { mat: 'powder', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'deacon' },
  // 熔爐之塔的頭目（人類）。他不把燈弄暗，他把火灌進來：每回合結束燈油 +pour，到 cap 就超載（全體重傷、燈油歸零）。
  // 燈油到 warn 以上是「過亮」，他的火更痛。要靠放魔法、壓燈把燈油燒掉。falls：被打倒是倒下，不是退走
  priest: { name: '歸暗派司祭', hp: 560, weapon: 46, armor: [32, 38], stats: E_STATS({ str: 22, vit: 22, agi: 19, mag: 27, luk: 21 }), el: { water: 140, earth: 115 }, resist: { stun: 88, sleep: 92, poison: 75 },
    skills: [['e_brand', 32], ['e_sear', 28], ['e_glory', 22]], rates: { attack: 18 }, ap: 150, coef: 0, power: 999, boss: 1, light: 'immune', human: 1, blur: 3, falls: true,
    snuff: { at: 0.5, sid: 'e_flood' }, overload: { cap: 60, warn: 48, pour: 6, start: 40, sid: 'e_overload' },
    drops: [{ mat: 'thread', rate: 1000 }, { mat: 'oil', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'priest' },
  vela: { name: '掌燈人 薇菈', hp: 680, weapon: 38, armor: [34, 34], stats: E_STATS({ str: 24, dex: 24, agi: 21, vit: 22, mag: 24, luk: 24 }), el: { earth: 125, water: 50 }, resist: { stun: 85, sleep: 90, poison: 70 },
    skills: [['e_tide', 30], ['e_horn', 12], ['e_chain', 35]], rates: { attack: 23 }, ap: 250, coef: 800, power: 999, boss: 3, tactic: 'train',
    snuff: { at: 0.5, sid: 'e_gather' },      // 生命剩一半時收燈，下半場是暗戰
    drops: [{ mat: 'thread', rate: 1000 }, { mat: 'powder', rate: 1000 }, { mat: 'hide', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'vela' }
};

// 第三章・灰穗原的枯麥田
Object.assign(ENEMIES, {
  // 稻草哨兵：只有一根木樁當腳，用跳的。怕火
  scarecrow: { name: '稻草哨兵', hp: 190, weapon: 38, armor: [30, 16], stats: E_STATS({ str: 21, vit: 22, agi: 10 }), el: { fire: 170, wind: 80 }, skills: [['e_fork', 40], ['e_thresh', 20]], rates: { attack: 40 }, ap: 100, coef: 20, power: 116,
    drops: [{ mat: 'branch', rate: 800 }, { mat: 'thread', rate: 350 }], map: { spd: 0, hit: [32, 48], route: 'hop' }, draw: 'scarecrow', style: 'bounce' },
  // 灰穗鼠：畏光。燈太亮就來偷油
  ashrat: { name: '灰穗鼠', hp: 125, weapon: 32, armor: [18, 22], stats: E_STATS({ agi: 27, dex: 22, vit: 13 }), el: { fire: 130, earth: 130, wind: 70 }, skills: [['e_scurry', 40], ['e_pilfer', 30]], rates: { attack: 30 }, ap: 100, coef: 20, power: 110, light: 'shy',
    drops: [{ mat: 'hide', rate: 700 }, { mat: 'powder', rate: 400 }], map: { spd: 1.5, hit: [32, 32], route: 'approach' }, draw: 'ashrat', style: 'scuttle' },
  // 枯麥田的區域頭目。sail：每隔 every 回合，葉片轉到我方某一個人的頭上（照隊伍順序輪），那一回合的「葉片落下」一定砸在他身上。
  // 下指令的時候就看得到是誰，所以可以讓那個人防禦，或把戰鬥方式換成防守
  // 數值用自動戰鬥模擬調的（正常打完第二章的三人隊，各 40 場）：
  //   完全不理葉片：勝率約九成、7 回合，平均每場倒 0.7 人；被盯上的人有防禦：勝率接近十成、6.5 回合，幾乎不倒人
  millguard: { name: '風車守', hp: 880, weapon: 48, armor: [30, 30], stats: E_STATS({ str: 24, vit: 23, agi: 15, mag: 22, luk: 20 }), el: { fire: 150, wind: 60 }, resist: { stun: 88, sleep: 90, poison: 75 },
    skills: [['e_rope', 40], ['e_straw', 35], ['e_husk', 25]], rates: { attack: 0 }, ap: 150, coef: 600, power: 999, boss: 1,
    snuff: { at: 0.5, sid: 'e_gust' }, sail: { every: 2, sid: 'e_sail' },
    drops: [{ mat: 'branch', rate: 1000 }, { mat: 'thread', rate: 1000 }], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'millguard' }
});

// 第三章・鐵柵獵場
Object.assign(SKILLS, {
  e_bolt: { name: '弩箭', type: 'enemy', ev: 30, pow: 150, scope: 'one', combo: 1, ap: 100, cn: ['弩', '弩箭'] },
  e_snare: { name: '套索', type: 'enemy', ev: 50, pow: 95, scope: 'one', combo: 1, ap: 100, state: { id: 'stun', bonus: -25 }, cn: ['套', '套索'] },
  e_pike: { name: '長槍', type: 'enemy', ev: 40, pow: 160, scope: 'one', combo: 1, ap: 100, cn: ['槍', '長槍'] },
  e_reap: { name: '橫掃', type: 'enemy', ev: 40, pow: 84, scope: 'all', combo: 0, ap: 150 },
  e_trip: { name: '絆腳', type: 'enemy', ev: 50, pow: 105, scope: 'one', combo: 1, ap: 100, state: { id: 'stun', bonus: -20 }, cn: ['絆', '絆腳'] }
});
ARMORS.a_a9 = { name: '守夜哨', slot: 'acc', def: [8, 4], rank: 3, resist: { stun: 50, sleep: 50 }, note: '暈眩/睡眠耐性+50' };
RECIPES.a_a9 = { kind: 'armor', mats: ['ore', 'powder'] };
Object.assign(ENEMIES, {
  // 鐵柵鎮的獵人：人。mortal：被打倒就是死了，躺在原地，沒有星屑也沒有掉落。
  // until：休戰以後不再是敵人。獵人只跟獵人一組，不會和怪物站在一起
  hunter: { name: '鐵柵鎮獵人', hp: 175, weapon: 34, armor: [26, 22], stats: E_STATS({ str: 20, dex: 24, agi: 22, vit: 18 }), el: {}, skills: [['e_bolt', 45], ['e_snare', 20]], rates: { attack: 35 }, ap: 100, coef: 0, power: 118,
    light: 'immune', human: 1, mortal: 1, until: 'boss_gale',
    drops: [], map: { spd: 0.9, hit: [32, 48], route: 'approach' }, draw: 'hunter' },
  // 鐵柵鎮獵隊的隊長。帶著兩個獵人一起上（Field.startBoss 的隊伍是 escort＋自己）。
  // leader：他一停手，還站著的獵人也跟著停手，戰鬥就結束。cover：部下還站著的時候，他受到的傷害只剩 cover%。
  // dismiss：生命剩 at 以下，他叫部下退下，之後每回合多 ap 點行動力。
  // 所以可以一個獵人都不打倒就打贏，只是比較難打；打倒了幾個，遊戲會記住，打完以後他會說
  // 數值用自動戰鬥模擬調的（正常打完枯麥田的三人隊，各 40 場）：
  //   先打倒兩個獵人再打他：勝率九成多、7 回合；從頭到尾只打他：勝率約七成、6.5 回合，倒下的人比較多
  gale: { name: '蓋爾', hp: 480, weapon: 34, armor: [32, 28], stats: E_STATS({ str: 24, dex: 25, agi: 21, vit: 22, luk: 21 }), el: {}, resist: { stun: 85, sleep: 90, poison: 70 },
    skills: [['e_pike', 40], ['e_reap', 28], ['e_trip', 22]], rates: { attack: 10 }, ap: 150, coef: 0, power: 999, boss: 1, light: 'immune', human: 1, yields: true, leader: true, manSize: true, cover: 60,
    escort: ['hunter', 'hunter'], dismiss: { at: 0.5, ap: 50, say: '蓋爾「退下。這個我自己來。」', alone: '蓋爾「…………」' }, endLine: '他把長槍插在了地上。',
    drops: [], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'gale' }
});

// 第三章・穀倉燈台
Object.assign(SKILLS, {
  e_cap: { name: '蓋燈', type: 'enemy', magic: true, pow: 60, scope: 'one', combo: 0, ap: 100, damp: 4 },                    // 熄燈派：把你的燈蓋住一下
  e_pole: { name: '長桿', type: 'enemy', ev: 40, pow: 135, scope: 'one', combo: 1, ap: 100, cn: ['桿', '長桿'] },
  e_bell: { name: '熄燭罩', type: 'enemy', ev: 40, pow: 150, scope: 'one', combo: 1, ap: 100, cn: ['罩', '熄燭罩'] },
  e_embers: { name: '餘燼', type: 'enemy', magic: true, pow: 76, scope: 'all', combo: 0, ap: 150 },
  e_rest: { name: '安息', type: 'enemy', magic: true, pow: 50, scope: 'one', combo: 0, ap: 100, state: { id: 'sleep', bonus: -15 } },
  e_circle: { name: '繞著燈飛', type: 'enemy', magic: true, pow: 0, scope: 'one', combo: 0, ap: 100, harmless: true, damp: 3 }       // 緞帶燈蛾：牠不攻擊
});
ARMORS.a_a10 = { name: '銅燈蓋', slot: 'acc', def: [5, 9], rank: 3, resist: { sleep: 70 }, note: '睡眠耐性+70' };
RECIPES.a_a10 = { kind: 'armor', mats: ['ore', 'oil'] };
Object.assign(ENEMIES, {
  // 熄燈派的成員：人，被打倒就是死了。不蒙面，表情平靜
  snuffer: { name: '熄燈派成員', hp: 210, weapon: 37, armor: [22, 28], stats: E_STATS({ str: 19, dex: 21, agi: 20, mag: 22, vit: 18 }), el: {}, skills: [['e_pole', 40], ['e_cap', 30]], rates: { attack: 30 }, ap: 100, coef: 0, power: 116,
    light: 'still', human: 1, mortal: 1, until: 'star_ash',      // 燈重新點亮以後，他們就不在了
    drops: [], map: { spd: 0, hit: [32, 48], route: 'wait' }, draw: 'snuffer' },
  // 熄燈派在灰穗原帶頭的人。boss 3：強弱跟著灰穗原的燈輝走（和薇菈一樣）。
  // （自動戰鬥、燈輝全滿時：會挑燈把亮度撐在微光 90% 勝、約 7 回合；完全不挑燈 35%）
  // hush：每回合結束，安靜地把你的燈壓低 drop。沒有煙、沒有聲音，要靠挑燈和燈油瓶把亮度撐住。
  //   dark：你的燈在各個亮度時，他多出來的行動力；veil：你的燈在各個亮度時，打在他身上的傷害剩幾成（暗了就看不清他）
  // talk：生命掉到那個比例以下時說的話
  sain: { name: '賽恩', hp: 1000, weapon: 54, armor: [32, 34], stats: E_STATS({ str: 23, dex: 23, agi: 20, vit: 22, mag: 25, luk: 22 }), el: {}, resist: { stun: 85, sleep: 95, poison: 70 },
    skills: [['e_bell', 38], ['e_embers', 26], ['e_rest', 18]], rates: { attack: 18 }, ap: 200, coef: 0, power: 999, boss: 3, light: 'still', human: 1, mortal: 1, manSize: true,
    hush: { drop: 4, dark: [0, 0, 150, 300], veil: [100, 100, 55, 25] }, talk: [[0.75, '賽恩「妳點過幾盞燈了。有沒有數過？」'], [0.5, '賽恩「田裡的稻草人，妳看過它們的手嗎。」'], [0.25, '賽恩「……沒關係。妳只是還不知道。」']],
    drops: [], map: { spd: 0, hit: [96, 200], route: 'wait' }, draw: 'sain' },
  // 觸角上綁著緞帶的燈蛾。牠不攻擊，只是繞著燈飛。quietWin：打倒牠沒有勝利音樂。loot：結果畫面多列出來的東西
  ribbonmoth: { name: '燈蛾', hp: 240, weapon: 10, armor: [12, 20], stats: E_STATS({ mag: 18, vit: 10 }), el: { water: 150, fire: 50 }, skills: [['e_circle', 100]], rates: { attack: 0 }, ap: 100, coef: 12, power: 60, light: 'drawn',
    quietWin: true, loot: '天藍色的緞帶',
    drops: [], map: { spd: 0, hit: [32, 48], route: 'wait', fly: true }, draw: 'ribbonmoth' }
});

// 生前的痕跡：拿到「豐穰之燈」以後，手記裡每一種怪物的那一頁多出來的一行。人類敵人沒有這一行
{ const PAST = {
  blob: '什麼都不剩的人，只剩一團影子。', crane: '一直摺紙鶴、等船回來的人。', moth: '最後一刻還想回到燈下的人。', anchor: '不肯離開港口的船員。',
  mist: '在霧裡迷路的旅人。', crab: '背著全部家當逃難的人。', netman: '被自己的漁網纏住的漁夫。', lucky: '（這一行是空白的）',
  bell: '守棧道的守衛。到最後都沒有離開崗位。', lampgran: '提著燈出門找孫子的老婦人。再也沒有回來。',
  cough: '外環的工人。', geardog: '工廠的看門人。', fluecrow: '掃煙囪的工人。', minebug: '頭上還戴著礦燈的礦工。', boiler: '到死都在添煤的鍋爐工。',
  scarecrow: '守著麥田的農夫。', ashrat: '饑荒的時候偷糧的人。', millguard: '被吊在風車上示眾的人。', ribbonmoth: '麥麥。在枯麥田裡撿麥穗的小女孩。'
}; for (const k in PAST) if (ENEMIES[k]) ENEMIES[k].past = PAST[k]; }

// ───────── 世界與地圖 ─────────
// boss：這座燈境的掌燈人是哪個敵人（打得到的才寫）。煤鐘城的巴頓在第二章不是敵人
const WORLDS = {
  harbor: { name: '紙月港', keeper: '薇菈', lantern: '潮汐之燈', maps: ['pier', 'alley', 'tower'], color: '#f0806f', boss: 'vela' },
  coal: { name: '煤鐘城', keeper: '巴頓', lantern: '熔爐之燈', maps: ['coal_outer', 'coal_mine', 'coal_tower'], color: '#e6a04e', note: '公會總部。這裡不是你的燈境。' },
  ash: { name: '灰穗原', keeper: '守燈人', where: '', lantern: '豐穰之燈', maps: ['ash_field', 'ash_hunt', 'ash_granary'], color: '#d9c070', note: '種麥子的小燈境。公會派你來調停獵場的糾紛。',
    boss: 'sain', bossSeen: 'ev_snuffer_talk', bossLabel: '熄燈的人' }      // bossSeen：見到他以前，畫面上不顯示他的名字和強弱
};
function worldOpen(w) { return WORLDS[w].maps.some(mapOpen); }
// 燈會燒油：戰鬥中每回合結束消耗的燈油。走路不會回復；要補油就找燈油店、回小屋，或用火魔法
function mapBurn(mapId) { const b = MAPS[mapId].burn; return b == null ? 1 : b; }
// 戰鬥演出速度：在選單的【設定】裡選，戰鬥中按 A 也能切換。只影響行動演出，不影響輸入指令。
// 存在 G.sys.bspd。舊存檔可能是 2（以前的「極速」），一律當成快速。
const BSPEED = [1, 2], BSPEED_NAME = ['正常', '快速'];
function battleSpeed() { return clamp(G.sys.bspd || 0, 0, BSPEED.length - 1); }
// 戰鬥方式：每個角色各自選。輪到他下指令時用 ←→ 切換，當回合就生效，不花行動。
// agi = 敏捷倍率 %（只影響行動順序）, atk = 造成的傷害 ±%, def = 受到的傷害減少 %
// 數值是用自動戰鬥模擬調的：後動本身就吃虧，所以防守的減傷要比進攻的加傷大，三種才各有用處。
//（兩人隊打提燈婆各 150 輪：進攻勝率 80%、平均 5.4 回合；平衡 99%、6.4 回合；防守 100%、6.8 回合）
const STANCES = {
  attack: { name: '進攻', icon: '攻', color: '#f0806f', agi: 150, atk: 20, def: -30, desc: '敏捷 +50%・傷害 +20%・受傷 +30%' },
  even: { name: '平衡', icon: '衡', color: '#e6b450', agi: 100, atk: 0, def: 0, desc: '維持原本的敏捷與攻防' },
  guard: { name: '防守', icon: '守', color: '#56bdb5', agi: 50, atk: -20, def: 40, desc: '敏捷 −50%・傷害 −20%・受傷 −40%' }
};
const STANCE_LIST = ['attack', 'even', 'guard'];
function stanceOf(a) { return STANCES[a && a.stance] || STANCES.even; }      // 舊存檔沒有這個欄位，當成平衡
// 地圖開放條件：needFlag 成立，或 orFlag 成立（給已經過關的舊存檔用）
function mapOpen(id) { const m = MAPS[id]; return !m.needFlag || !!G.sys.flags[m.needFlag] || !!(m.orFlag && G.sys.flags[m.orFlag]); }
// 光的特性：敵人對亮度的反應（this.light：0 明亮、1 微光、2 昏暗、3 漆黑）。頭目不會迷路
//   drawn 趨光：明亮時速度 +20%、傷害 +10%；漆黑時 30% 找不到目標，原地打轉
//   shy   畏光：明亮時傷害 −20%，而且更常用熄燈的招式；漆黑時傷害 +20%
//   immune 不受影響：亮度不改變牠的數值，牠的物理攻擊也不會因為暗而落空
const LIGHT_TRAIT = {
  drawn: { name: '趨光', color: '#ffd678', spd: [120, 100, 100, 100], dmg: [110, 100, 100, 100], lost: [0, 0, 0, 30] },
  shy: { name: '畏光', color: '#a8b4ff', spd: [100, 100, 100, 100], dmg: [80, 100, 100, 120], snuffW: [2, 1, 1, 1] },
  immune: { name: '不受光影響', color: '#c8c8e8', noMiss: true },
  still: { name: '慣於黑暗', color: '#9fb4c8', noMiss: true, dmg: [88, 100, 120, 140] }      // 熄燈派：暗處不會打空，越暗打得越重
};
function lightTrait(d) { return (d && LIGHT_TRAIT[d.light]) || null; }
// 劇情用的路人外觀
const NPC_LOOK = {
  // 第三章・灰穗原
  maimai: { hair: '#c9a05a', hair2: '#a8823e', style: 'tail', cloth: '#d8c8a0', cloth2: '#6fc4f0', boots: '#6a5236', skin: '#f6dcc0', acc: 'ribbon', eye: '#6a5236' },        // 麥麥：頭上的緞帶是天藍色，整片田裡只有那裡是藍的
  elder: { hair: '#b8b2a6', hair2: '#98928a', style: 'short', cloth: '#6e6444', cloth2: '#c9b46a', boots: '#4a3a2c', skin: '#e2c4a2', acc: 'scarf', eye: '#4a4030' },        // 灰穗原的村長
  farmer: { hair: '#6a5236', hair2: '#4e3c28', style: 'short', cloth: '#857a4e', cloth2: '#d8c8a0', boots: '#4a3a2c', skin: '#e6c8a4', eye: '#3a3028' },                      // 回到田裡的農民
  snuffer: { hair: '#8a7a68', hair2: '#6a5c4e', style: 'short', cloth: '#7f93a8', cloth2: '#e8dcc0', boots: '#5a5048', skin: '#ecd0b4', eye: '#5a4a3a' },      // 熄燈派：褪色的灰藍斗篷，臉看得一清二楚
  sain: { hair: '#c9b27a', hair2: '#a8946a', style: 'short', cloth: '#6a7f96', cloth2: '#e8dcc0', boots: '#5a5048', skin: '#d8b48c', eye: '#8ab0c8' },         // 賽恩：以前是種麥子的
  hunter: { hair: '#4a3a30', hair2: '#33281f', style: 'short', cloth: '#5a5e66', cloth2: '#a8442e', boots: '#2e2622', skin: '#e8c8a8', acc: 'scarf', eye: '#4a4a4a' },       // 鐵柵鎮的獵人：鐵灰色的皮衣，鏽紅色的臂章
  gale: { hair: '#6a3a2a', hair2: '#4e2a1e', style: 'short', cloth: '#4a4e58', cloth2: '#a8442e', boots: '#2a2220', skin: '#d8b494', acc: 'scarf', eye: '#5a6a58' },         // 蓋爾：鐵柵鎮獵隊的隊長
  militia: { hair: '#5a4630', hair2: '#42331f', style: 'short', cloth: '#857a4e', cloth2: '#c9b46a', boots: '#4a3a2c', skin: '#e0c09c', acc: 'cap', eye: '#3a3028' },        // 灰穗原守獵場的人
  xiaoyu: { hair: '#3b2f2a', hair2: '#55443a', style: 'short', cloth: '#5f8fb0', cloth2: '#f4efe2', boots: '#3a2a22', skin: '#f6dcc6', eye: '#3b2f2a' },
  guide: { hair: '#5a4a3a', hair2: '#463829', style: 'short', cloth: '#7a2f2f', cloth2: '#e6b450', boots: '#2a2230', skin: '#f2d6bc', acc: 'cap', eye: '#3a2a22' },          // 公會嚮導
  clerk: { hair: '#2f2f3a', hair2: '#22222c', style: 'short', cloth: '#4a4f66', cloth2: '#d8d2c0', boots: '#2a2230', skin: '#ecd2ba', eye: '#2a2a33' },                      // 星屑收購員
  worker: { hair: '#4a443f', hair2: '#38332f', style: 'short', cloth: '#6b6258', cloth2: '#8a7f70', boots: '#3a302a', skin: '#dcc2a8', acc: 'scarf', eye: '#3a3a3a' },       // 外環的工人
  amei: { hair: '#3a3430', hair2: '#2a2622', style: 'short', cloth: '#8a7f70', cloth2: '#d8c8a8', boots: '#3a302a', skin: '#ecd0b4', eye: '#4a4038' },                       // 阿煤：外環宿舍裡的小孩
  barton: { hair: '#6a6660', hair2: '#4a4642', style: 'short', cloth: '#5a4a3e', cloth2: '#c9a35a', boots: '#2a2420', skin: '#d8b090', acc: 'scarf', eye: '#3a3028' },       // 巴頓：煤鐘城的掌燈人，礦工出身
  guard: { hair: '#3a3430', hair2: '#2a2622', style: 'short', cloth: '#7a2f2f', cloth2: '#c9a35a', boots: '#2a2230', skin: '#e6c8aa', acc: 'cap', eye: '#3a2a22' },         // 公會的守衛
  vendor: { hair: '#b9b2a8', hair2: '#9a9288', style: 'tail', cloth: '#b8683e', cloth2: '#f4efe2', boots: '#4a3a2c', skin: '#f0d4b6', acc: 'hood', eye: '#5a4030' }          // 燈油街的攤主
};
// 潮巷的燈油店
const OIL_SHOP = { first: 50, add: 15, cost: 30, cap: 60, bottle: 40 };      // bottle：燈油瓶的售價
const OIL_STREET = { soup: 20 };       // 煤鐘城的燈油街：添油和燈油瓶照燈油店的價錢，另外可以喝湯（全員回復）
const WICK_HP = 4;       // 燒芯施法：燈油每缺 1 點，施法者損失最大生命的 4%
const LAMP_TILE = 26;    // 穀倉燈台頂樓：豐穰之燈在房間的第幾格（最右邊）
const TRIM_OIL = 6;      // 挑燈：這回合不行動，回合結束時補回的燈油
const COAL_DEAL = 1.2;   // 第二章章末：公會提高收購價，之後戰鬥拿到的星屑 ×1.2
const PRESS_OIL = 12;    // 壓燈：這回合不行動，回合結束時壓掉的燈油（只有對手會灌火的戰鬥才有這個指令）
// 地面輪廓：[[起始格, 結束格, 高度px], …]，其餘為 0。高低差 <25px 可直接走過，否則要用跳的
function groundOf(def) { const g = new Array(ROOM_TILES).fill(0); (def || []).forEach(([a, b, h]) => { for (let i = a; i <= b; i++) g[i] = h; }); return g; }
const MAPS = {
  hub: { name: '點燈人小屋', world: 'harbor', hub: true, bgm: 'hub', cols: 1, rows: 1, bg: 'hub', entrance: '0,0', rooms: { '0,0': { type: 'hub' } } },
  pier: {
    name: '紙月棧橋', world: 'harbor', bgm: 'pier', baseRank: 1, manaBase: 36, burn: 1, cols: 4, rows: 2, bg: 'pier', entrance: '3,0',
    enemies: [['blob', 40], ['crane', 25], ['moth', 20], ['anchor', 15]], matBias: ['oil', 'thread', 'powder', 'ore', 'branch'],
    rooms: {
      '3,0': { type: 'entrance', g: [[6, 8, 16]] },
      '2,0': { g: [[9, 11, 48], [17, 18, 16], [19, 21, 32]] },
      '1,0': { stairs: { down: 'L' }, g: [[12, 14, 48], [15, 16, 96]], join: 'ali' },      // 第一次走到這裡，阿栗加入
      '0,0': { type: 'treasure', chest: 'pier_a', g: [[18, 20, 16], [8, 9, 32]] },
      '0,1': { g: [[5, 7, 64], [8, 10, 16], [20, 22, 48]], rich: true },
      '1,1': { stairs: { up: 'L' }, g: [[13, 15, 48]] },
      '2,1': { g: [[7, 8, 16], [9, 10, 32], [11, 12, 48], [20, 23, 64]] },
      '3,1': { type: 'boss', boss: 'bell', bossX: 21, g: [] }
    }
  },
  // 潮巷：港邊的窄巷和市場。燈暗著，起始亮度只有微光；屋頂很高，要用二段跳才過得去
  alley: {
    name: '潮巷', world: 'harbor', bgm: 'pier', baseRank: 2, manaBase: 24, burn: 1, cols: 4, rows: 2, bg: 'alley', entrance: '2,0', needFlag: 'boss_bell',
    enemies: [['netman', 35], ['moth', 25], ['mist', 20], ['crab', 20]], matBias: ['thread', 'oil', 'hide', 'powder', 'ore', 'branch'],
    rooms: {
      '2,0': { type: 'entrance', g: [[8, 11, 48], [14, 17, 96]] },
      '1,0': { g: [[4, 7, 64], [19, 22, 48]], event: 'xiaoyu' },                      // 市場角落：小漁
      '0,0': { stairs: { down: 'L' }, chest: 'alley_a', g: [[12, 16, 152], [21, 23, 48]] },   // 屋頂上的寶箱
      '0,1': { stairs: { up: 'L' }, g: [[10, 12, 64], [13, 17, 144], [18, 19, 64]], rich: true },
      '1,1': { type: 'shop', g: [] },                                                 // 燈油店（沒有敵人）
      '2,1': { type: 'boss', boss: 'lampgran', bossX: 20, lamp: 'boss_lampgran', vine: { id: 'alley', tile: 28 }, g: [] },   // 右邊被黑霧藤蔓堵住，要有「分火」才燒得掉
      '3,1': { type: 'treasure', chest: 'alley_b', event: 'granhome', g: [] }                                              // 提燈婆的家
    }
  },
  tower: {
    name: '霧笛燈塔', world: 'harbor', bgm: 'tower', baseRank: 2, manaBase: 46, burn: 1, cols: 4, rows: 3, bg: 'tower', entrance: '2,2', needFlag: 'boss_lampgran', orFlag: 'boss_vela',
    enemies: [['mist', 30], ['crab', 30], ['moth', 15], ['anchor', 15], ['crane', 10]], matBias: ['ore', 'hide', 'thread', 'powder', 'branch', 'oil'],
    rooms: {
      '2,2': { type: 'entrance', g: [[10, 12, 16]] },
      '1,2': { g: [[8, 10, 48], [11, 13, 96], [14, 16, 48]] },
      '0,2': { stairs: { up: 'L' }, g: [[16, 19, 64]] },
      '0,1': { stairs: { down: 'L' }, g: [[10, 11, 16], [12, 13, 32], [14, 17, 48]] },
      '1,1': { g: [[6, 8, 64], [14, 16, 112], [22, 24, 48]], rich: true },
      '2,1': { stairs: { up: 'R' }, g: [[8, 11, 48]] },
      '2,0': { stairs: { down: 'R' }, vine: { id: 'tower', tile: 28 }, g: [[12, 14, 64], [15, 17, 16]] },
      '3,0': { type: 'treasure', event: 'velaroom', page: 1, g: [] },                                 // 薇菈的房間：經文第一頁（黑霧藤蔓後面）
      '1,0': { type: 'treasure', chest: 'tower_a', g: [[12, 17, 16]] },
      '0,0': { type: 'boss', boss: 'vela', bossX: 8, g: [] }
    }
  }
};
// 第二章・煤鐘城。外環工廠區是熔爐之燈照不到的地方；smoke 的房間煙很濃，探索時只看得見身邊一小圈
MAPS.coal_outer = {
  name: '外環工廠區', world: 'coal', bgm: 'coal', baseRank: 3, manaBase: 34, burn: 1, cols: 4, rows: 2, bg: 'coal', entrance: '3,0', needFlag: 'ch2_start',
  enemies: [['cough', 35], ['geardog', 25], ['fluecrow', 25], ['blob', 15]], matBias: ['ore', 'oil', 'powder', 'hide', 'branch', 'thread'],
  rooms: {
    '3,0': { type: 'entrance', event: 'guide', g: [[7, 9, 16]] },                                         // 公會嚮導帶路
    '2,0': { type: 'shop', shop: 'street', bg: 'coalst', event: 'oilstreet', g: [] },                     // 燈油街夜市（沒有敵人）
    '1,0': { event: 'buyer', g: [[5, 8, 48], [16, 18, 32], [19, 21, 64]] },                               // 星屑收購所
    '0,0': { stairs: { down: 'L' }, smoke: true, g: [[10, 13, 64], [14, 17, 128], [20, 22, 48]] },
    '0,1': { stairs: { up: 'L' }, smoke: true, rich: true, g: [[8, 10, 48], [11, 13, 96], [18, 21, 64]] },
    '1,1': { event: 'worker', chest: 'coal_a', g: [[8, 10, 64], [11, 17, 144], [18, 19, 64]] },           // 半塌的工人宿舍：寶箱在二樓
    '2,1': { smoke: true, g: [[6, 8, 32], [9, 11, 64], [16, 19, 48]] },
    '3,1': { type: 'boss', boss: 'boiler', bossX: 21, lamp: 'boss_boiler', g: [] }
  }
};
// 深層礦坑：一路往下挖的礦道。燈油比外環少，一進來就是微光；最底下的寶箱要二段跳
MAPS.coal_mine = {
  name: '深層礦坑', world: 'coal', bgm: 'mine', baseRank: 3, manaBase: 21, burn: 1, cols: 3, rows: 3, bg: 'mine', entrance: '2,0', needFlag: 'boss_boiler',
  enemies: [['minebug', 35], ['cough', 25], ['cultist', 25], ['blob', 15]], matBias: ['ore', 'ore', 'oil', 'powder', 'hide', 'thread'],
  rooms: {
    '2,0': { type: 'entrance', event: 'mine_in', g: [[8, 10, 16]] },
    '1,0': { g: [[6, 8, 48], [9, 12, 96], [18, 21, 64]] },
    '0,0': { stairs: { down: 'L' }, g: [[12, 15, 64], [16, 18, 128], [22, 24, 48]] },
    '0,1': { stairs: { up: 'L' }, rich: true, g: [[9, 11, 48], [12, 14, 112], [19, 22, 64]] },
    '1,1': { type: 'event', event: 'gather', page: 2, g: [] },                                            // 歸暗派聚會的地方：打完之後，地上留著一頁經文
    '2,1': { stairs: { down: 'R' }, g: [[6, 9, 64], [10, 12, 16], [15, 18, 96]] },
    '2,2': { stairs: { up: 'R' }, g: [[8, 10, 48], [11, 14, 112], [15, 16, 64]] },
    '1,2': { chest: 'mine_a', g: [[8, 10, 48], [11, 17, 176], [18, 20, 48]] },                            // 廢棄的礦車平台：要二段跳
    '0,2': { type: 'boss', boss: 'deacon', bossX: 9, lamp: 'boss_deacon', lampX: 4, g: [] }               // 從右邊進來，所以頭目和燈柱都在左邊
  }
};
// 熔爐之塔：城中心的巨塔，一路往上爬。塔裡到處是熔爐之燈的光，燈不會自己變暗（burn 0），一進來就是明亮。
// 塔頂的司祭會反過來把火灌進你的燈：這一戰太亮才危險
MAPS.coal_tower = {
  name: '熔爐之塔', world: 'coal', bgm: 'furnace', baseRank: 3, manaBase: 38, burn: 0, cols: 2, rows: 4, bg: 'ctower', entrance: '1,3', needFlag: 'boss_deacon',
  enemies: [['geardog', 35], ['fluecrow', 30], ['cultist', 35]], matBias: ['ore', 'oil', 'hide', 'powder', 'thread', 'branch'],
  rooms: {
    '1,3': { type: 'entrance', event: 'tower_in', g: [[9, 11, 16]] },
    '0,3': { stairs: { up: 'L' }, g: [[9, 11, 48], [12, 15, 96], [19, 22, 64]] },
    '0,2': { stairs: { down: 'L' }, g: [[10, 12, 64], [16, 19, 48], [20, 22, 96]] },
    '1,2': { type: 'event', event: 'overload', stairs: { up: 'R' }, smokeFlag: 'ev_overload', g: [] },      // 副燈室：歸暗派在這裡超載了一盞副燈
    '1,1': { stairs: { down: 'R' }, rich: true, g: [[6, 8, 48], [9, 12, 112], [13, 15, 48]] },
    '0,1': { stairs: { up: 'L' }, chest: 'ctower_a', g: [[8, 10, 64], [11, 17, 168], [18, 20, 64]] },       // 管線上方的檢修平台：要二段跳
    '0,0': { stairs: { down: 'L' }, g: [[10, 13, 48], [14, 16, 96], [21, 23, 48]] },
    '1,0': { type: 'boss', boss: 'priest', bossX: 20, bg: 'ctop', page: 3, event: 'barton2', g: [] }        // 塔頂：熔爐之燈。打倒司祭後，他倒下的地方留著經文第三頁
  }
};
// 第三章・灰穗原。枯麥田：地很平，只有草捆和穀倉的棚架可以踩。燈油很少，一進來就是微光
MAPS.ash_field = {
  name: '枯麥田', world: 'ash', bgm: 'ash', baseRank: 3, manaBase: 22, burn: 1, cols: 4, rows: 2, bg: 'ash', entrance: '3,0', needFlag: 'ch3_start',
  enemies: [['scarecrow', 40], ['ashrat', 35], ['moth', 25]], matBias: ['branch', 'thread', 'hide', 'powder', 'oil', 'ore'],
  rooms: {
    '3,0': { type: 'entrance', event: ['ash_in', 'ash_lit'], g: [[8, 10, 16]] },                             // 村長在田邊等；點亮以後，農民回來了
    '2,0': { event: ['maimai', 'maimai2', 'maimai3'], g: [[6, 8, 32], [18, 20, 16]] },                                  // 麥田中間的小路：麥麥
    '1,0': { stairs: { down: 'R' }, g: [[5, 7, 48], [8, 10, 96], [11, 13, 48]] },                             // 草捆堆
    '0,0': { type: 'boss', boss: 'millguard', bossX: 9, lamp: 'boss_millguard', lampX: 4, g: [] },           // 老風車。從右邊進來，所以頭目和燈柱都在左邊
    '1,1': { stairs: { up: 'R' }, g: [[6, 9, 64], [10, 12, 16]] },
    '0,1': { rich: true, chest: 'ash_a', g: [[8, 10, 64], [11, 17, 152], [18, 20, 64]] },                    // 穀倉的棚架：寶箱在上面，要二段跳
    '2,1': { vine: { id: 'ash_field', tile: 28 }, g: [[8, 10, 32], [15, 18, 64]] },                           // 右邊被黑霧藤蔓堵住
    '3,1': { type: 'treasure', chest: 'ash_b', event: 'notice', g: [] }                                      // 塌了一半的穀倉：門板上的告示
  }
};
MAPS.coal_outer.rooms['1,1'].event = ['worker', 'amei1', 'amei2'];      // 外環的宿舍：點亮後多了阿煤（事件可以排成一串，一次進房只發生一個）
// 鐵柵獵場：兩個燈境中間的荒地，鐵絲網和瞭望台。鐵柵鎮的獵人是人，被打倒就是死了；
// 打贏蓋爾、談成休戰以後（boss_gale），獵人不會再出現在敵人裡
MAPS.ash_hunt = {
  name: '鐵柵獵場', world: 'ash', bgm: 'ash', baseRank: 3, manaBase: 26, burn: 1, cols: 4, rows: 3, bg: 'hunt', entrance: '2,0', needFlag: 'boss_millguard',
  enemies: [['hunter', 45], ['scarecrow', 30], ['crane', 25]], matBias: ['hide', 'ore', 'branch', 'thread', 'powder', 'oil'],
  rooms: {
    '2,0': { type: 'entrance', event: ['hunt_in', 'hunt_feast'], g: [[7, 9, 16]] },                           // 鐵絲網的缺口。休戰以後，兩邊的人在這裡生了一堆火
    '1,0': { event: 'hunt_lit', g: [[6, 8, 48], [9, 11, 96], [18, 20, 32]] },                                 // 休戰以後：兩邊的獵人一起打獵
    '0,0': { stairs: { down: 'L' }, rich: true, g: [[12, 14, 48], [15, 17, 112], [21, 23, 48]] },
    '0,1': { stairs: { up: 'L' }, g: [[10, 12, 64], [16, 19, 32]] },
    '1,1': { event: 'maimai_lost', g: [[6, 8, 32], [20, 22, 48]] },                                           // 麥麥不見了
    '2,1': { stairs: { down: 'R' }, vine: { id: 'ash_hunt', tile: 28 }, g: [[10, 12, 64], [13, 15, 16]] },    // 右邊被黑霧藤蔓堵住
    '3,1': { type: 'treasure', event: 'preacher', page: 4, deco: 'preacher', g: [] },                          // 藤蔓後面：歸暗派傳教者倒下的地方。經文第四頁
    '2,2': { stairs: { up: 'R' }, chest: 'hunt_a', g: [[7, 9, 64], [10, 16, 160], [17, 19, 64]] },            // 瞭望台：寶箱在台上，要二段跳
    '1,2': { g: [[5, 7, 48], [14, 17, 80], [18, 20, 32]] },
    '0,2': { type: 'boss', boss: 'gale', bossX: 9, lamp: 'boss_gale', lampX: 4, g: [] }                       // 獵場的燈柱。從右邊進來，所以蓋爾和燈柱都在左邊
  }
};
// 穀倉燈台：巨大穀倉改成的燈台。進來的時候，豐穰之燈已經被熄燈派安靜地熄掉了，所以很暗。
// 熄燈派的人也是人，被打倒就是死了。頂樓的賽恩倒下以後，要自己走到燈前面把它點起來（star_ash）
MAPS.ash_granary = {
  name: '穀倉燈台', world: 'ash', bgm: 'ash', baseRank: 3, manaBase: 22, burn: 1, cols: 4, rows: 3, bg: 'granary', entrance: '2,2', needFlag: 'boss_gale',
  enemies: [['snuffer', 40], ['scarecrow', 30], ['ashrat', 30]], matBias: ['thread', 'branch', 'powder', 'oil', 'hide', 'ore'],
  rooms: {
    '2,2': { type: 'entrance', event: ['gran_in', 'gran_lit'], g: [[7, 9, 16]] },                             // 村民都躲在一樓
    '1,2': { g: [[6, 8, 48], [9, 12, 96], [18, 20, 48]] },                                                    // 穀箱
    '0,2': { stairs: { up: 'L' }, rich: true, g: [[12, 14, 48], [15, 18, 112]] },
    '0,1': { stairs: { down: 'L' }, g: [[10, 12, 64], [17, 20, 32]] },
    '1,1': { type: 'event', event: 'snuffer_talk', g: [] },                                                   // 坐在走道上的熄燈派：他不動手
    '2,1': { stairs: { up: 'R' }, vine: { id: 'ash_granary', tile: 28 }, g: [[9, 11, 48], [12, 14, 16]] },    // 右邊被黑霧藤蔓堵住
    '3,1': { type: 'treasure', event: 'ledger', chest: 'gran_b', g: [] },                                     // 藤蔓後面：記帳的小房間
    '2,0': { stairs: { down: 'R' }, g: [[8, 10, 48], [11, 13, 96]] },
    '1,0': { chest: 'gran_a', g: [[8, 10, 64], [11, 17, 160], [18, 20, 64]] },                                // 吊著麥捆的橫樑：寶箱在上面，要二段跳
    '3,0': { type: 'boss', boss: 'sain', bossX: 22, bg: 'gtop', g: [] }                                       // 頂樓：豐穰之燈（在房間的最右邊）
  }
};
MAPS.ash_field.rooms['2,0'].event = ['maimai', 'maimai2', 'ribbonmoth', 'maimai3'];      // 重新點亮豐穰之燈以後，那條小路上有一隻燈蛾
// 經文：共 7 頁（目前有第 1、2、3、4 頁）。撿到後夾進手記，讀完那一頁就會消失
const SCRIPTURE_PAGES = 7;
const CHESTS = {
  ash_a: { gold: 520, recipes: ['w_st3', 'a_a3', 'i_sp2'], text: '棚架上的草堆裡，埋著一個上了蠟的木盒！' },
  gran_a: { gold: 700, recipes: ['w_sw3', 'w_st3', 'i_sp2'], text: '麥捆後面藏著一個鐵皮箱。是掌燈人的備用品。' },
  gran_b: { gold: 420, recipes: ['a_a10'], text: '抽屜的最底下，有一小包用油紙包好的東西。' },
  hunt_a: { gold: 640, recipes: ['w_bw3', 'a_b3', 'a_a9', 'i_hp2'], text: '瞭望台的木箱裡，是守夜的人留下的東西。' },
  ash_b: { gold: 600, recipes: ['a_a8', 'i_hp2'], text: '空麻袋底下，壓著一捆沒有被咬過的麥稈。' },
  pier_a: { gold: 120, recipes: ['w_sw2', 'w_bw2', 'w_st2', 'a_b2'], text: '找到了一卷防潮的配方紙！' },
  alley_b: { gold: 300, recipes: ['a_a6'], text: '床底下的木箱裡，疊著一落沒有點過的燈罩。' },
  ctower_a: { gold: 500, recipes: ['a_a7', 'i_sp2'], text: '檢修平台的工具櫃沒有鎖！' },
  alley_a: { gold: 200, recipes: ['a_a2', 'i_hp2'], text: '屋頂上的舊木箱裡，有一本市場的帳簿！' },
  mine_a: { gold: 420, recipes: ['a_a5', 'w_sw3', 'w_bw3', 'a_b3'], text: '翻倒的礦車裡，壓著一個工具箱！' },
  coal_a: { gold: 350, recipes: ['a_a4', 'i_hp2', 'w_st2', 'a_b2'], text: '宿舍的床板底下，藏著一個鐵盒！' },
  tower_a: { gold: 300, recipes: ['w_sw3', 'w_bw3', 'w_st3', 'a_b3', 'a_a2', 'a_a3', 'i_hp2'], text: '找到了燈塔守的工藝筆記！' }
};
// 星燈特權（對應帽子特權）
const PRIVS = {
  forge: { name: '鍛火之燈', owner: '諾雅', desc: '可在工作台依鍛鍊度強化裝備（+N）。' },
  leap: { name: '躍動的祝福', owner: '潮鐘守衛', desc: '解鎖二段跳與俯衝踢。踢中較弱的敵人可直接擊退，否則取得先制。' },
  tide: { name: '潮汐之燈', owner: '薇菈', desc: '戰鬥結束後自動回復全員生命，並可預見行動順序。' },
  // 看得見敵人意圖的特權：打倒潮巷的頭目「提燈婆」後得到
  // 探索用的特權：守住熔爐之燈後，巴頓分給諾雅的一點火
  fire: { name: '分火', owner: '巴頓', desc: '熔爐之燈分出來的一點火。可以燒掉擋路的黑霧藤蔓（靠近後按 Z）。' },
  harvest: { name: '豐穰之燈', owner: '灰穗原', desc: '手記裡每一種怪物，都多了一行「生前」。' },
  sight: { name: '見心之燈', owner: '提燈婆', desc: '看得見敵人接下來的意圖。燈火明亮時看得到招式名，微光時只看得出類型，昏暗以下什麼都看不出來。' }
};
const COMBO_WORDS = ['月光下', '乘著海風', '燈火搖曳', '潮聲之中', '星屑飛散', '紙鳶般', '默契十足', '一氣呵成', '目不暇給', '漂亮'];
