'use strict';
// ═════════════════════════ 手機觸控按鍵 ═════════════════════════
// 左邊是可滑動的方向盤（可斜按，例如邊走邊跳），右邊是動作鍵。
// 觸控只是把按鍵狀態寫進 Input，遊戲邏輯完全不用知道輸入來自鍵盤還是手指。
const Touch = {
  on: false, held: {},
  init() {
    const want = matchMedia('(pointer: coarse)').matches || /[?&]touch=1/.test(location.search);
    if (want) this.enable();
    else addEventListener('touchstart', () => this.enable(), { once: true, passive: true });   // 觸控筆電：第一次碰到螢幕才出現
  },
  set(k, down) {
    down = !!down; if (!!this.held[k] === down) return;
    this.held[k] = down;
    if (down && !Input._down[k]) Input._tap[k] = 1;
    Input._down[k] = down;
  },
  enable() {
    if (this.on) return; this.on = true;
    document.body.classList.add('touch');
    const root = document.getElementById('touch'); root.hidden = false;
    // 擋掉長按選單、雙擊放大、下拉重新整理
    for (const ev of ['contextmenu', 'selectstart', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
    document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    this.initPad(document.getElementById('pad'));
    root.querySelectorAll('[data-k]').forEach(b => this.initButton(b));
    addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
  },
  releaseAll() { for (const k in this.held) this.set(k, false); document.querySelectorAll('#touch .on').forEach(e => e.classList.remove('on')); },
  initButton(b) {
    const k = b.dataset.k;
    const down = e => { e.preventDefault(); SE.unlock(); try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('on'); this.set(k, true); if (navigator.vibrate) navigator.vibrate(8); };
    const up = e => { e.preventDefault(); b.classList.remove('on'); this.set(k, false); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  },
  initPad(pad) {
    let pid = null;
    const dirs = { left: pad.querySelector('.l'), right: pad.querySelector('.r'), up: pad.querySelector('.u'), down: pad.querySelector('.d') };
    const apply = st => { for (const k in dirs) { this.set(k, st[k]); dirs[k].classList.toggle('on', !!st[k]); } };
    const read = e => {
      const r = pad.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
      const ax = Math.abs(dx), ay = Math.abs(dy), dead = R * 0.2, st = {};
      // 主方向一定成立；副方向要夠斜（超過主方向的 55%）才算，避免選單裡誤觸斜向
      if (ax > dead && ax >= ay * 0.55) st[dx < 0 ? 'left' : 'right'] = true;
      if (ay > dead && ay >= ax * 0.55) st[dy < 0 ? 'up' : 'down'] = true;
      apply(st);
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); SE.unlock(); if (pid !== null) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (_) { } read(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); read(e); } });
    const end = e => { if (e.pointerId !== pid) return; pid = null; apply({}); };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('lostpointercapture', end);
  }
};
