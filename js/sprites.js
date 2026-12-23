'use strict';
// ═════════════════════════ 圖片素材（立繪、Q 版動作圖） ═════════════════════════
// 素材由 tools/build_art.py 從「美術圖/」產生，清單在 assets/manifest.js。
// 圖還沒載好、或某個角色還沒有圖時，這裡的函式回傳 false，呼叫端就退回原本的程式繪製。
const SPRITE_H = 64;          // 站姿在畫面上的高度（邏輯像素）
// 戰鬥專用姿勢（第二張動作表）。該角色還沒有這張圖時，依序退回基本八姿勢。
// 連續動作格（第三張動作表）：atk1 預備 → atk2 揮到一半 → atk3 揮到底 → atk4 收招。沒有這張圖就退回單張姿勢。
const POSE_FALLBACK = { ready: 'stand', dash: 'walk', windup: 'attack', cast: 'attack', hurt: 'stand', guard: 'crouch', victory: 'stand', attack2: 'attack', atk1: 'windup', atk2: 'windup', atk3: 'attack2', atk4: 'ready', run: 'walk' };
// 走路／跑步循環播完一輪要多久（單位和 o.frame 相同；地圖上步行模式的 frame 走得比較慢）
const CYCLE_LEN = { walk: 17, run: 18 };
const WALK_OLD = ['walk1', 'stand', 'walk2', 'stand'], WALK_SEQ = ['walkA', 'walkB', 'walkC', 'walkD'];
const Art = {
  img: {},
  init() {
    if (typeof ART_MANIFEST === 'undefined') return;
    for (const key in ART_MANIFEST) {
      const m = ART_MANIFEST[key];
      if (m.bust) for (const e in m.bust.files) this.load(m.bust.files[e]);
      if (m.sheet) this.load(m.sheet.file);
      if (ACTORS[key]) ACTORS[key].look.art = key;
    }
    if (typeof ENEMY_ART !== 'undefined') for (const k in ENEMY_ART) if (!this.img[ENEMY_ART[k].file]) this.load(ENEMY_ART[k].file);
    if (typeof BG_ART !== 'undefined') for (const k in BG_ART) for (const f of [BG_ART[k], BG_ART[k].wall, BG_ART[k].floor]) if (f && f.file) this.load(f.file);
  },
  load(src) { const im = new Image(); im.src = src; this.img[src] = im; },
  get(src) { const im = this.img[src]; return im && im.complete && im.naturalWidth ? im : null; },
  man(key, part) { return typeof ART_MANIFEST !== 'undefined' && ART_MANIFEST[key] && ART_MANIFEST[key][part] || null; },
  bustImg(key, exp) { const m = this.man(key, 'bust'), im = m ? (this.get(m.files[exp || 'normal']) || this.get(m.files.normal)) : null; return im ? this.paled(key, im) : null; },
  // 燃魂的代價：角色每燃魂一次，立繪和頭像的顏色褪掉一點（actor.pale 0–5，回小屋休息歸零）。
  // 褪色版畫在離屏畫布上快取，每張圖只留目前這一級，不會越存越多
  paleCache: {},
  paled(key, im) {
    const a = typeof G !== 'undefined' && G && G.actors && G.actors[key], lv = a ? Math.min(5, a.pale || 0) : 0; if (!lv) return im;
    const hit = this.paleCache[im.src]; if (hit && hit.lv === lv) return hit.cv;
    try {
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const c = cv.getContext('2d');
      c.drawImage(im, 0, 0); c.globalCompositeOperation = 'saturation'; c.globalAlpha = lv * 0.16; c.fillStyle = '#808080'; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = lv * 0.035; c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1; c.drawImage(im, 0, 0);
      this.paleCache[im.src] = { lv, cv }; return cv;
    } catch (e) { return im; }
  },
  hasBust(key) { return !!this.bustImg(key); },
  hasPose(key, pose) { const m = this.man(key, 'sheet'); return !!(m && m.frames[pose] && this.get(m.file)); },
  // 角色專屬的姿勢設定（swing：近戰每一下用哪幾格；release：魔法放出去時的姿勢），沒設定就回傳 null
  poseCfg(key, name) { const m = this.man(key, 'sheet'); return m && this.get(m.file) && m[name] || null; },

  // Q 版動作圖。原點在腳底，預設面向右。o 與 drawChibi 相同：{ pose, frame, dir, scale, flash, alpha }
  sprite(ctx, key, x, y, o) {
    const m = this.man(key, 'sheet'), im = m && this.get(m.file); if (!im) return false;
    let pose = o.pose || 'stand'; const f = o.frame || 0; const moving = pose === 'walk' || pose === 'run';
    while (!moving && !m.frames[pose] && POSE_FALLBACK[pose]) pose = POSE_FALLBACK[pose];
    let name = pose, sy = 1;
    if (moving) {
      // 跑步沒有專屬的圖就用走路的循環，但照跑步的節奏播
      const cyc = (pose === 'run' && m.run) || m.walk || (m.frames.walkB ? WALK_SEQ : WALK_OLD);
      name = cyc[Math.floor(f / (CYCLE_LEN[pose] / cyc.length)) % cyc.length];
    }
    else if (pose === 'stand' || pose === 'ready') sy = 1 + Math.sin(f * 0.07) * 0.012;   // 待機時輕微呼吸
    const fr = m.frames[name] || m.frames.stand, k = SPRITE_H / m.standH * (m.show || 1) * (o.scale || 1);
    ctx.save(); ctx.translate(x, y); ctx.scale((o.dir || 1) * k, k * sy);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.flash) ctx.filter = 'brightness(2.2)';
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, fr.x, fr.y, fr.w, fr.h, -fr.ax, -fr.ay, fr.w, fr.h);
    ctx.restore(); return true;
  },
  // 敵人的圖（一隻一張靜態圖，面向右）。圖還沒載好就回傳 null／false，呼叫端退回程式畫的
  enemyFrame(kind) { const f = typeof ENEMY_ART !== 'undefined' && ENEMY_ART[kind]; return f && this.get(f.file) ? f : null; },
  // 原點在腳底，h 是畫面上的高度
  enemy(ctx, kind, h) {
    const f = this.enemyFrame(kind); if (!f) return false; const k = h / f.h;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.get(f.file), f.x, f.y, f.w, f.h, -f.ax * k, -h, f.w * k, h); return true;
  },
  // 半身立繪：cx 是水平中心、bottom 是圖的下緣、h 是顯示高度。o: { flip, alpha }
  bust(ctx, key, exp, cx, bottom, h, o) {
    const m = this.man(key, 'bust'), im = this.bustImg(key, exp); if (!im) return false;
    o = o || {}; const w = h * m.w / m.h;
    ctx.save(); ctx.translate(cx, bottom); if (o.flip) ctx.scale(-1, 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore(); return true;
  },
  // 圓形頭像：只畫臉的範圍（裁切由呼叫端的 clip 負責）
  face(ctx, key, exp, cx, cy, r) {
    const m = this.man(key, 'bust'), im = this.bustImg(key, exp); if (!im) return false;
    const f = m.face, sr = f.r * m.w, sx = f.cx * m.w - sr, sy = f.cy * m.w - sr;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, sx, sy, sr * 2, sr * 2, cx - r, cy - r, r * 2, r * 2);
    return true;
  }
};
