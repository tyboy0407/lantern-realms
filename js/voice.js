'use strict';
// ═════════════════════════ 角色語音 ═════════════════════════
// 音檔清單在 assets/voice.js（由 tools/build_voice.py 產生）。事件名稱＝檔名去掉編號，例如 attack1.wav → attack。
// 某個角色沒有某種語音時，照 VOICE_FALLBACK 找替代；都沒有就不出聲，所以語音可以一句一句慢慢補。
const VOICE_FALLBACK = { arts: 'attack', magic: 'arts', combo: 'arts', os: 'arts', down: 'hurt' };
const Voice = {
  buf: {}, loading: {}, cur: {}, last: {}, t0: {}, vol: 0.4, played: null,      // 語音檔的音量都拉到接近滿格，這裡再降到跟音效、音樂搭得起來的大小
  local: location.protocol === 'file:',                                         // 直接點開 index.html 時瀏覽器不准用 fetch 讀檔，改用 <audio> 播
  man(key) { return (typeof VOICE_MANIFEST !== 'undefined' && VOICE_MANIFEST[key]) || null; },
  // 網址後面帶音檔的版本指紋：語音重做後檔名一樣，不帶的話瀏覽器會繼續播暫存的舊檔
  url(key, f) { const m = this.man(key); return `assets/${key}/voice/${f}` + (m && m.ver && !this.local ? '?v=' + m.ver : ''); },
  files(key, ev) { const m = this.man(key); for (let n = 0; m && ev && n < 4; n++, ev = VOICE_FALLBACK[ev]) if (m.lines[ev] && m.lines[ev].length) return m.lines[ev]; return null; },
  // 標題畫面用的出處標示（VOICEVOX 規定要標）。credit.txt 只寫角色名會加上「VOICEVOX:」，寫成「工具:名稱」就照原樣顯示
  credits() { const out = []; if (typeof VOICE_MANIFEST !== 'undefined') for (const k in VOICE_MANIFEST) { const c = VOICE_MANIFEST[k].credit; if (c && !out.includes(c)) out.push(c); } return out; },
  load(key, f) {
    const id = key + '/' + f, c = SE.ctx; if (this.buf[id] || this.loading[id] || !c || this.local) return;
    this.loading[id] = fetch(this.url(key, f)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, ng) => c.decodeAudioData(a, ok, ng))).then(b => { this.buf[id] = b; }).catch(() => { /* 缺檔或解不開就當作沒有這一句 */ }).then(() => { delete this.loading[id]; });
  },
  preload(keys) { for (const k of keys) { const m = this.man(k); if (m) for (const ev in m.lines) m.lines[ev].forEach(f => this.load(k, f)); } },
  // o: {chance 播放機率 0–1, gap 同一人距離上一句至少幾秒, delay 延後幾秒, vol}
  play(key, ev, o) {
    o = o || {}; const c = SE.ctx; if (!c || c.state !== 'running' || SE.mute || Game.fast) return false;
    const fs = this.files(key, ev); if (!fs) return false;
    if (o.gap && c.currentTime - (this.t0[key] || -99) < o.gap) return false;
    if (o.chance != null && Math.random() > o.chance) return false;
    let f = fs[rnd(fs.length)]; if (fs.length > 1 && f === this.last[key + ev]) f = fs[(fs.indexOf(f) + 1) % fs.length];   // 不連續播同一句
    this.last[key + ev] = f;
    if (this.local) {
      try { this.stop(key); const el = new Audio(this.url(key, f)); el.volume = Math.min(1, this.vol * (o.vol || 1)); this.cur[key] = { el }; this.t0[key] = c.currentTime; this.played = key + '/' + f; setTimeout(() => { if (this.cur[key] && this.cur[key].el === el) el.play().catch(() => { /* 缺檔就不出聲 */ }); }, (o.delay || 0) * 1000); el.addEventListener('loadedmetadata', () => BGM.duck(el.duration || 1.5)); } catch (e) { return false; }
      return true;
    }
    const b = this.buf[key + '/' + f]; if (!b) { this.load(key, f); return false; }
    try {
      this.stop(key);                                           // 同一個人新的一句蓋掉舊的
      const src = c.createBufferSource(), g = c.createGain(), at = c.currentTime + (o.delay || 0);
      src.buffer = b; g.gain.value = this.vol * (o.vol || 1); src.connect(g); g.connect(c.destination); src.start(at);
      this.cur[key] = { src, g }; this.t0[key] = at; this.played = key + '/' + f;
      src.onended = () => { if (this.cur[key] && this.cur[key].src === src) delete this.cur[key]; };
      BGM.duck((o.delay || 0) + b.duration);
    } catch (e) { return false; }
    return true;
  },
  stop(key) { const q = this.cur[key], c = SE.ctx; if (!q || !c) return; delete this.cur[key]; if (q.el) { try { q.el.pause(); } catch (e) { /* 已經停了 */ } return; } try { q.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.015); q.src.stop(c.currentTime + 0.08); } catch (e) { /* 已經停了 */ } }
};
