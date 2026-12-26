'use strict';
// ═════════════════════════ 背景音樂（WebAudio 即時合成，沒有音檔） ═════════════════════════
// 每首曲子是幾個小節的資料：r＝低音根音、c＝和弦音、l＝主旋律（8 個八分音符；「-」延長前一個音、「.」休止）。
// 低音、琶音、鼓的節奏型寫成 16 個字元（一個字元＝一個十六分音符）。
const TRACKS = {
  // 標題：C 大調，慢而安靜，像遠處的燈
  title: {
    bpm: 84, lead: ['triangle', 0.034], bassV: 0.05, bassLen: 7, arpV: 0.013, arpW: 'triangle',
    bass: 'x.......x.......', arp: '0.1.2.1.0.1.2.1.', kick: '................', snare: '................', hat: '................',
    bars: [
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E5 - G5 - C6 - - G5' },
      { r: 'B2', c: ['D4', 'G4', 'B4'], l: 'D5 - G5 - B5 - - G5' },
      { r: 'A2', c: ['E4', 'A4', 'C5'], l: 'C5 - E5 - A5 - G5 E5' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'F5 - - A5 C6 - A5 -' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E5 - G5 - C6 - D6 E6' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'D6 - B5 - G5 - - B5' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'A5 - F5 - C5 - F5 A5' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'G5 - - - D5 - G5 -' }
    ]
  },
  // 點燈人小屋：F 大調，溫暖、輕輕跳動
  hub: {
    bpm: 104, resume: true, lead: ['triangle', 0.032], bassV: 0.05, bassLen: 3, arpV: 0.012, arpW: 'triangle',
    bass: 'x...o...x.o.x...', arp: '0.2.1.2.0.2.1.2.', kick: 'x.......x.......', snare: '................', hat: '..x...x...x...x.',
    bars: [
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'A5 . C6 A5 F5 . A5 .' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'G5 . E5 G5 C6 . G5 .' },
      { r: 'D3', c: ['D4', 'F4', 'A4'], l: 'F5 . A5 F5 D5 . F5 A5' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'D6 - A#5 - F5 - D5 -' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'A5 . C6 A5 F5 . A5 C6' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E6 - C6 G5 E5 . G5 .' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'D5 F5 A#5 D6 C6 - A#5 A5' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'F5 - - C5 F5 - - .' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'D6 - - A#5 F5 - A#5 -' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'C6 - - A5 F5 - A5 -' },
      { r: 'G2', c: ['D4', 'G4', 'A#4'], l: 'A#5 - - G5 D5 - G5 -' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'G5 - E5 G5 C6 - E6 -' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'D6 . D6 A#5 F5 . A#5 D6' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'C6 . C6 A5 F5 . A5 C6' },
      { r: 'G2', c: ['D4', 'G4', 'A#4'], l: 'A#5 - G5 A#5 D6 - C6 A#5' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'A5 - F5 - C5 - F5 -' }
    ]
  },
  // 紙月棧橋：E 小調，海風裡的小冒險
  pier: {
    bpm: 120, resume: true, lead: ['square', 0.02], sub: 0.012, bassV: 0.055, arpV: 0.006,
    bass: 'x.x.o.x.x.x.o.x.', arp: '0121021201210212', kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
    bars: [
      { r: 'E2', c: ['E4', 'G4', 'B4'], l: 'E5 - G5 B5 - A5 G5 -' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E5 - G5 C6 - B5 G5 -' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'D5 - G5 B5 - D6 B5 -' },
      { r: 'D3', c: ['D4', 'F#4', 'A4'], l: 'A5 - F#5 D5 - F#5 A5 -' },
      { r: 'E2', c: ['E4', 'G4', 'B4'], l: 'B5 - E6 - D6 B5 G5 -' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'C6 - G5 - E5 G5 C6 -' },
      { r: 'D3', c: ['D4', 'F#4', 'A4'], l: 'D6 - A5 F#5 A5 - D6 F#6' },
      { r: 'E2', c: ['E4', 'G4', 'B4'], l: 'E6 - - B5 G5 - E5 -' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'B5 . B5 D6 - B5 G5 -' },
      { r: 'D3', c: ['D4', 'F#4', 'A4'], l: 'A5 . A5 D6 - A5 F#5 -' },
      { r: 'E2', c: ['E4', 'G4', 'B4'], l: 'G5 . G5 B5 - G5 E5 -' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E5 G5 C6 - E6 - C6 G5' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'D6 . D6 G6 - D6 B5 -' },
      { r: 'D3', c: ['D4', 'F#4', 'A4'], l: 'D6 . D6 F#6 - D6 A5 -' },
      { r: 'D3', c: ['D4', 'F#4', 'A4'], l: 'F#5 A5 D6 - C6 - A5 F#5' },
      { r: 'E2', c: ['E4', 'G4', 'B4'], l: 'E5 - G5 - B5 - E6 -' }
    ]
  },
  // 霧笛燈塔：B 小調，空曠、神祕
  tower: {
    bpm: 92, resume: true, lead: ['triangle', 0.036], bassV: 0.06, bassLen: 14, arpV: 0.011, arpW: 'triangle',
    bass: 'x...............', arp: '0.1.2.1.0.1.2.1.', kick: '................', snare: '................', hat: '....x.......x...',
    bars: [
      { r: 'B2', c: ['B3', 'D4', 'F#4'], l: 'F#5 - - - D5 - B4 -' },
      { r: 'G2', c: ['B3', 'D4', 'G4'], l: 'G5 - - - D5 - B4 -' },
      { r: 'E2', c: ['B3', 'E4', 'G4'], l: 'E5 - - G5 B5 - - G5' },
      { r: 'F#2', c: ['A#3', 'C#4', 'F#4'], l: 'F#5 - - - A#4 - C#5 -' },
      { r: 'B2', c: ['B3', 'D4', 'F#4'], l: 'B5 - - F#5 D5 - F#5 -' },
      { r: 'G2', c: ['B3', 'D4', 'G4'], l: 'D6 - - B5 G5 - B5 -' },
      { r: 'A2', c: ['A3', 'C#4', 'E4'], l: 'C#6 - - A5 E5 - A5 C#6' },
      { r: 'F#2', c: ['A#3', 'C#4', 'F#4'], l: 'A#5 - - - F#5 - C#5 -' }
    ]
  },
  // 一般戰鬥：A 小調，輕快
  battle: {
    bpm: 152, lead: ['square', 0.026], bassV: 0.06, arpV: 0.008,
    bass: 'x.x.o.x.x.x.o.o.', arp: '0120210201202102', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
    bars: [
      { r: 'A2', c: ['A3', 'C4', 'E4'], l: 'A4 . C5 E5 - D5 C5 B4' },
      { r: 'F2', c: ['A3', 'C4', 'F4'], l: 'C5 - A4 F4 - A4 C5 -' },
      { r: 'G2', c: ['B3', 'D4', 'G4'], l: 'D5 . B4 D5 G5 - F5 D5' },
      { r: 'E2', c: ['B3', 'E4', 'G4'], l: 'E5 - - B4 E5 G5 - E5' },
      { r: 'A2', c: ['A3', 'C4', 'E4'], l: 'A5 . A5 G5 E5 - C5 E5' },
      { r: 'F2', c: ['A3', 'C4', 'F4'], l: 'F5 - E5 C5 A4 - C5 F5' },
      { r: 'G2', c: ['B3', 'D4', 'G4'], l: 'G5 - F5 D5 B4 D5 G5 B5' },
      { r: 'E2', c: ['G#3', 'B3', 'E4'], l: 'G#5 - E5 - B4 E5 G#5 B5' }
    ]
  },
  // 煤鐘城外環：A 小調，機器一樣的固定節拍，旋律壓得很低
  coal: {
    bpm: 100, resume: true, lead: ['sawtooth', 0.013], sub: 0.012, bassV: 0.06, arpV: 0.006,
    bass: 'x..x..x.x..x..o.', arp: '0.1.2.1.0.1.2.1.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
    bars: [
      { r: 'A2', c: ['A3', 'C4', 'E4'], l: 'A4 - C5 - E5 - D5 C5' },
      { r: 'A2', c: ['A3', 'C4', 'E4'], l: 'B4 - C5 - A4 - - .' },
      { r: 'F2', c: ['A3', 'C4', 'F4'], l: 'A4 - C5 - F5 - E5 C5' },
      { r: 'G2', c: ['B3', 'D4', 'G4'], l: 'D5 - B4 - G4 - B4 D5' },
      { r: 'A2', c: ['A3', 'C4', 'E4'], l: 'E5 - - C5 A4 - C5 E5' },
      { r: 'D2', c: ['A3', 'D4', 'F4'], l: 'F5 - E5 D5 - A4 D5 -' },
      { r: 'E2', c: ['G#3', 'B3', 'E4'], l: 'E5 - D5 - B4 - G#4 B4' },
      { r: 'E2', c: ['G#3', 'B3', 'E4'], l: 'E5 - - - . . E4 -' }
    ]
  },
  // 灰穗原：D 小調，很慢，像風吹過空掉的田。旋律是一首只剩一半的民謠
  ash: {
    bpm: 76, resume: true, lead: ['triangle', 0.032], bassV: 0.05, bassLen: 10, arpV: 0.009, arpW: 'triangle',
    bass: 'x.......x...x...', arp: '0..1..2.0..1..2.', kick: 'x.........x.....', snare: '................', hat: '....x.......x...',
    bars: [
      { r: 'D2', c: ['D3', 'F3', 'A3'], l: 'A4 - D5 - F5 - E5 D5' },
      { r: 'C2', c: ['E3', 'G3', 'C4'], l: 'E5 - - C5 G4 - - .' },
      { r: 'G2', c: ['D3', 'G3', 'B3'], l: 'B4 - D5 - G5 - F5 D5' },
      { r: 'D2', c: ['D3', 'F3', 'A3'], l: 'A4 - - - . . D4 F4' },
      { r: 'F2', c: ['F3', 'A3', 'C4'], l: 'A4 - C5 - F5 - E5 C5' },
      { r: 'C2', c: ['E3', 'G3', 'C4'], l: 'G4 - C5 - E5 - D5 C5' },
      { r: 'A2', c: ['E3', 'A3', 'C4'], l: 'C5 - - A4 E4 - A4 -' },
      { r: 'D2', c: ['D3', 'F3', 'A3'], l: 'D5 - - - . . . .' }
    ]
  },
  // 深層礦坑：E 小調，很慢、很空，只有像鑿石頭一樣的固定敲擊
  mine: {
    bpm: 84, resume: true, lead: ['triangle', 0.03], bassV: 0.06, bassLen: 12, arpV: 0.008, arpW: 'triangle',
    bass: 'x.......x.......', arp: '0...1...2...1...', kick: 'x...............', snare: '................', hat: '..x...x...x...x.',
    bars: [
      { r: 'E2', c: ['E3', 'G3', 'B3'], l: 'B4 - - - G4 - E4 -' },
      { r: 'E2', c: ['E3', 'G3', 'B3'], l: '. . E4 G4 B4 - - -' },
      { r: 'C2', c: ['E3', 'G3', 'C4'], l: 'C5 - - - G4 - E4 -' },
      { r: 'D2', c: ['D3', 'F#3', 'A3'], l: 'A4 - - F#4 D4 - - -' },
      { r: 'E2', c: ['E3', 'G3', 'B3'], l: 'E5 - - - B4 - G4 -' },
      { r: 'A2', c: ['E3', 'A3', 'C4'], l: '. . A4 C5 E5 - C5 -' },
      { r: 'B2', c: ['D#3', 'F#3', 'B3'], l: 'B4 - - - F#4 - D#4 -' },
      { r: 'B2', c: ['D#3', 'F#3', 'B3'], l: 'B4 - - - . . . .' }
    ]
  },
  // 熔爐之塔：D 小調，比外環快、比外環亮，像一座停不下來的機器。越往上越吵
  furnace: {
    bpm: 112, resume: true, lead: ['square', 0.014], sub: 0.012, bassV: 0.06, arpV: 0.008,
    bass: 'x.x.x.x.x.x.x.o.', arp: '0.1.2.1.2.1.0.1.', kick: 'x...x...x...x...', snare: '....x.......x.x.', hat: 'xxx.xxx.xxx.xxx.',
    bars: [
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'D5 - F5 - A5 - G5 F5' },
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'E5 - F5 - D5 - - .' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'F5 - A#5 - A5 - F5 D5' },
      { r: 'C2', c: ['E4', 'G4', 'C5'], l: 'G5 - E5 - C5 - E5 G5' },
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'A5 - - F5 D5 - F5 A5' },
      { r: 'G2', c: ['D4', 'G4', 'A#4'], l: 'A#5 - A5 G5 - D5 G5 -' },
      { r: 'A2', c: ['C#4', 'E4', 'A4'], l: 'A5 - G5 - E5 - C#5 E5' },
      { r: 'A2', c: ['C#4', 'E4', 'A4'], l: 'A5 - - - . . A4 -' }
    ]
  },
  // 頭目戰：D 小調，較重、較慢
  boss: {
    bpm: 136, lead: ['sawtooth', 0.02], sub: 0.02, bassV: 0.07, arpV: 0.009,
    bass: 'x..xx.x.x..xx.o.', arp: '0.1.2.1.0.1.2.1.', kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx',
    bars: [
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'D5 - - A4 D5 - F5 E5' },
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'D5 - A4 - F4 A4 D5 -' },
      { r: 'A#2', c: ['D4', 'F4', 'A#4'], l: 'F5 - - D5 A#4 - D5 F5' },
      { r: 'C2', c: ['C4', 'E4', 'G4'], l: 'E5 - G5 - E5 C5 E5 G5' },
      { r: 'D2', c: ['D4', 'F4', 'A4'], l: 'A5 - - F5 D5 - F5 A5' },
      { r: 'G2', c: ['D4', 'G4', 'A#4'], l: 'A#5 - A5 G5 - D5 G5 A#5' },
      { r: 'A2', c: ['C#4', 'E4', 'A4'], l: 'A5 - E5 - C#5 E5 A5 -' },
      { r: 'A2', c: ['C#4', 'E4', 'A4'], l: 'C#6 - A5 - E5 - C#5 E5' }
    ]
  },
  // 勝利：C 大調，輕柔（開頭的號角聲由勝利音效負責）
  victory: {
    bpm: 112, lead: ['triangle', 0.034], bassV: 0.05, arpV: 0.007,
    bass: 'x.......x...o...', arp: '0.1.2.1.0.1.2.1.', kick: '................', snare: '................', hat: 'x...x...x...x...',
    bars: [
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'E5 - G5 - C6 - G5 -' },
      { r: 'F2', c: ['F4', 'A4', 'C5'], l: 'A5 - F5 - C5 - F5 -' },
      { r: 'G2', c: ['D4', 'G4', 'B4'], l: 'B5 - G5 - D5 - G5 B5' },
      { r: 'C3', c: ['E4', 'G4', 'C5'], l: 'C6 - - G5 E5 - C5 -' }
    ]
  }
};

const BGM = {
  cur: null, step: 0, next: 0, out: null, vol: 0.7, delay: 0, pos: {},
  freq(s) { const o = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, m = /^([A-G]#?)(\d)$/.exec(s); return 440 * Math.pow(2, (o[m[1]] + (m[2] - 4) * 12 - 9) / 12); },
  // 把旋律字串先換成「第幾格開始、佔幾格、頻率」
  compile(tr) {
    if (tr.done) return tr;
    for (const b of tr.bars) {
      const tk = b.l.split(' '), u = 16 / tk.length; b.notes = [];
      tk.forEach((t, i) => { if (t === '-') { const p = b.notes[b.notes.length - 1]; if (p && p.s + p.n === i * u) p.n += u; } else if (t !== '.') b.notes.push({ s: i * u, n: u, f: this.freq(t) }); });
      b.rf = this.freq(b.r); b.cf = b.c.map(n => this.freq(n));
    }
    tr.len = tr.bars.length * 16; tr.done = true; return tr;
  },
  // 場景音樂（resume）從上次停下的那一小節接著放，打完一場戰鬥回來不會每次都從頭
  play(name, delay) { if (this.cur === name || !TRACKS[name]) return; this.stop(0.3); this.cur = name; this.step = TRACKS[name].resume ? (this.pos[name] || 0) : 0; this.next = 0; this.delay = delay || 0; },
  // 淡出：已經排進去的音還掛在舊的音量節點上，一起慢慢變小
  stop(sec) {
    const c = SE.ctx, o = this.out; if (this.cur) this.pos[this.cur] = Math.floor(this.step / 16) * 16;
    this.out = null; this.cur = null; this.next = 0;
    if (o && c) { try { o.gain.setTargetAtTime(0.0001, c.currentTime, (sec || 0.4) / 4); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, (sec || 0.4) * 1000 + 400); } catch (e) { /* 忽略音效錯誤 */ } }
  },
  // 有人說話時把音樂壓低，說完再回來
  duck(sec) { const c = SE.ctx, o = this.out; if (!c || !o) return; try { const t = c.currentTime; o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(this.vol * 0.4, t, 0.04); o.gain.setTargetAtTime(this.vol, t + sec + 0.1, 0.18); } catch (e) { /* 忽略音效錯誤 */ } },
  note(c, out, f, t, d, type, vol) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol, t + Math.max(0.012, d * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03);
  },
  drum(c, out, t, kind) {
    if (kind === 'kick') { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.11); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.16); return; }
    if (!this._nb || this._nb.sampleRate !== c.sampleRate) { const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; this._nb = b; }
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), sn = kind === 'snare', d = sn ? 0.11 : 0.035;
    src.buffer = this._nb; fl.type = sn ? 'bandpass' : 'highpass'; fl.frequency.value = sn ? 1900 : 7000; fl.Q.value = 0.7;
    g.gain.setValueAtTime(sn ? 0.05 : 0.016, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(fl); fl.connect(g); g.connect(out); src.start(t, Math.random() * 0.2); src.stop(t + d + 0.02);
  },
  // 排出某一格（十六分音符）要發的聲音
  sched(c, out, tr, step, t, spb) {
    const b = tr.bars[Math.floor(step / 16) % tr.bars.length], s = step % 16;
    for (const n of b.notes) if (n.s === s) { this.note(c, out, n.f, t, n.n * spb * 0.94, tr.lead[0], tr.lead[1]); if (tr.sub) this.note(c, out, n.f / 2, t, n.n * spb * 0.94, 'triangle', tr.sub); }
    const bs = tr.bass[s]; if (bs !== '.') this.note(c, out, b.rf * (bs === 'o' ? 2 : 1), t, spb * (tr.bassLen || 1.7), 'triangle', tr.bassV);
    const ar = tr.arp[s]; if (ar !== '.') this.note(c, out, b.cf[+ar], t, spb * (tr.arpW ? 1.8 : 0.9), tr.arpW || 'square', tr.arpV);
    if (tr.kick[s] === 'x') this.drum(c, out, t, 'kick');
    if (tr.snare[s] === 'x') this.drum(c, out, t, 'snare');
    if (tr.hat[s] === 'x') this.drum(c, out, t, 'hat');
  },
  // 每個畫格呼叫：把接下來 0.3 秒內的音先排進去。分頁在背景、靜音或快轉時不排
  update() {
    const c = SE.ctx;
    if (!this.cur || !c || c.state !== 'running' || SE.mute || Game.fast || document.hidden) { this.next = 0; return; }
    try {
      const tr = this.compile(TRACKS[this.cur]), spb = 60 / tr.bpm / 4;
      if (!this.out) { this.out = c.createGain(); this.out.gain.value = this.vol; this.out.connect(c.destination); }
      if (!this.next || this.next < c.currentTime - 0.2) { this.next = c.currentTime + 0.06 + this.delay; this.delay = 0; }
      while (this.next < c.currentTime + 0.3) { this.sched(c, this.out, tr, this.step, this.next, spb); this.next += spb; this.step = (this.step + 1) % tr.len; }      // 存的位置超過曲長時這裡會自動繞回去
    } catch (e) { /* 忽略音效錯誤 */ }
  }
};
