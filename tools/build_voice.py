# -*- coding: utf-8 -*-
"""把「語音/」裡的音檔處理成遊戲用素材，輸出到 assets/<角色>/voice/ 並產生 assets/voice.js。

用法：python tools/build_voice.py [來源資料夾]
需要：numpy、scipy（只有 WAV 會處理；MP3／OGG／M4A 直接複製）

檔名規則：<事件><編號>.<副檔名>，例如 attack1.wav、hurt2.wav。事件名稱見「語音台詞表.md」。
WAV 會做三件事：轉成單聲道 16 位元、裁掉頭尾的空白、把音量拉到一致。
每個角色資料夾裡的 credit.txt 寫的是聲音出處，會顯示在標題畫面：
只寫角色名會當成 VOICEVOX（顯示「VOICEVOX:角色名」），用別的工具就寫成「工具:名稱」，例如 AivisSpeech:モデル名。
"""
import json, os, re, shutil, sys, wave, hashlib
import numpy as np
from scipy.signal import resample_poly

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, '語音')
OUT = os.path.join(ROOT, 'assets')

# 資料夾名稱 → 遊戲裡的角色代號（緹可的資料夾兩種寫法都收）
CHARS = {'諾雅': 'noa', '阿栗': 'ali', '提可': 'tico', '緹可': 'tico'}
EVENTS = ('start', 'attack', 'arts', 'magic', 'combo', 'os', 'spark', 'hurt', 'down', 'win')
MAX_RATE = 24000          # 語音用不到更高的取樣率，超過的降下來省流量
PEAK = 0.89               # 正規化後的最大音量
NAME = re.compile(r'^([a-z]+)(\d*)\.(wav|mp3|ogg|m4a)$', re.I)


def read_wav(path):
    with wave.open(path, 'rb') as w:
        ch, sw, rate, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if sw == 2:
        a = np.frombuffer(raw, dtype='<i2').astype(np.float64) / 32768.0
    elif sw == 1:
        a = (np.frombuffer(raw, dtype=np.uint8).astype(np.float64) - 128.0) / 128.0
    elif sw == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        a = np.where(v >= 1 << 23, v - (1 << 24), v).astype(np.float64) / float(1 << 23)
    elif sw == 4:
        a = np.frombuffer(raw, dtype='<i4').astype(np.float64) / float(1 << 31)
    else:
        raise ValueError('不支援的位元深度：%d' % (sw * 8))
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    return a, rate


def process(path, dst):
    a, rate = read_wav(path)
    if rate > MAX_RATE:
        a = resample_poly(a, MAX_RATE, rate); rate = MAX_RATE
    peak = float(np.max(np.abs(a))) if len(a) else 0.0
    if peak < 1e-4:
        raise ValueError('整段都是靜音')
    # 裁掉頭尾低於最大音量 2% 的部分，各留一點緩衝
    loud = np.nonzero(np.abs(a) > peak * 0.02)[0]
    s, e = max(0, loud[0] - int(rate * 0.01)), min(len(a), loud[-1] + int(rate * 0.06))
    a = a[s:e] * (PEAK / peak)
    fade = min(len(a) // 2, int(rate * 0.008))                 # 頭尾淡入淡出，避免爆音
    if fade > 0:
        ramp = np.linspace(0.0, 1.0, fade); a[:fade] *= ramp; a[-fade:] *= ramp[::-1]
    with wave.open(dst, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
    return len(a) / float(rate)


def main():
    man, notes = {}, []
    # 先清掉舊的輸出，來源刪掉的句子才不會留在遊戲裡
    for key in sorted(set(CHARS.values())):
        d = os.path.join(OUT, key, 'voice')
        if os.path.isdir(d): shutil.rmtree(d)
    for folder, key in CHARS.items():
        src = os.path.join(SRC, folder)
        if not os.path.isdir(src): continue
        lines, total, size, digest = {}, 0.0, 0, hashlib.md5()
        dst_dir = os.path.join(OUT, key, 'voice')
        for fn in sorted(os.listdir(src)):
            m = NAME.match(fn)
            if not m:
                if fn.lower() != 'credit.txt': notes.append('略過 %s/%s（檔名不符合規則）' % (folder, fn))
                continue
            ev, ext = m.group(1).lower(), m.group(3).lower()
            if ev not in EVENTS:
                notes.append('略過 %s/%s（沒有「%s」這種事件）' % (folder, fn, ev)); continue
            os.makedirs(dst_dir, exist_ok=True)
            out_name = fn.lower(); dst = os.path.join(dst_dir, out_name)
            try:
                if ext == 'wav': total += process(os.path.join(src, fn), dst)
                else: shutil.copyfile(os.path.join(src, fn), dst)
            except Exception as ex:
                notes.append('略過 %s/%s（%s）' % (folder, fn, ex)); continue
            size += os.path.getsize(dst)
            with open(dst, 'rb') as f: digest.update(out_name.encode('utf-8') + f.read())
            lines.setdefault(ev, []).append(out_name)
        if not lines: continue
        credit = ''
        cp = os.path.join(src, 'credit.txt')
        if os.path.isfile(cp):
            with open(cp, encoding='utf-8-sig') as f: rows = [r.strip() for r in f.read().splitlines() if r.strip()]
            credit = rows[0] if rows else ''
        if not credit: notes.append('%s 沒有 credit.txt：標題畫面不會顯示這個聲音的出處' % folder)
        # ver：音檔內容的指紋。重做語音後檔名不變，網址帶上它瀏覽器才不會拿舊的暫存檔來播
        man[key] = {'credit': credit, 'ver': digest.hexdigest()[:8], 'lines': lines}
        n = sum(len(v) for v in lines.values())
        print('%s（%s）：%d 句，%.0f KB%s' % (folder, key, n, size / 1024.0, '，共 %.1f 秒' % total if total else ''))
        missing = [e for e in EVENTS if e not in lines]
        if missing: print('  還沒有：' + '、'.join(missing))
    with open(os.path.join(OUT, 'voice.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// 由 tools/build_voice.py 產生，請勿手動修改\n')
        f.write('const VOICE_MANIFEST = ' + json.dumps(man, ensure_ascii=False, indent=1, sort_keys=True) + ';\n')
    if not man: print('沒有找到任何語音檔（來源：%s）。已產生空的 assets/voice.js。' % SRC)
    for s in notes: print('※ ' + s)


if __name__ == '__main__':
    main()
