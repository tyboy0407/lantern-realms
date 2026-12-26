# -*- coding: utf-8 -*-
"""把「美術圖/」裡的原圖處理成遊戲用素材，輸出到 assets/ 並產生 assets/manifest.js。

用法：python tools/build_art.py
需要：Pillow、numpy、scipy

每個角色做兩件事：
  1. 立繪與表情差分：統一畫布大小、去掉 AI 畫上去的假透明格子、縮小存成 WebP。
  2. Q 版動作表：依透明度找出每個姿勢、裁切、算腳底錨點，排成一張圖集。
"""
import glob, hashlib, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '美術圖')
OUT = os.path.join(ROOT, 'assets')

BUST_H = 1152          # 立繪輸出高度（寬 768）
SPRITE_SCALE = 0.4     # 動作表縮放（原圖一個姿勢約 450px 高）
POSES8 = ['stand', 'walk1', 'walk2', 'jump', 'crouch', 'attack', 'kick', 'down']
# 第二張「戰鬥動作表」（可有可無）：檔案存在才會切，沒有的話遊戲會退回上面的八姿勢
POSES_BATTLE = ['ready', 'dash', 'windup', 'cast', 'hurt', 'guard', 'victory', 'attack2']
# 第三張「連續動作表」（可有可無）：上排是一次攻擊拆成四格，下排是走路四格
POSES_SEQ = ['atk1', 'atk2', 'atk3', 'atk4', 'walkA', 'walkB', 'walkC', 'walkD']
SEQ_WALK = POSES_SEQ[4:]
SEQ = {'file': '連續動作表.png', 'cols': 4, 'rows': 2, 'poses': POSES_SEQ, 'steady': SEQ_WALK}
# 第四、五張：走路與跑步的 8 格循環（可有可無）。檔名每個角色不同，寫在各自的設定裡
WK8 = ['wk%d' % i for i in range(1, 9)]; RUN8 = ['run%d' % i for i in range(1, 9)]
def cycle(file, poses): return {'file': file, 'cols': 4, 'rows': 2, 'poses': poses, 'steady': poses}
RUN_AIR = ('run4', 'run8')   # 跑步的騰空格：腳要離地，不能像其他格一樣貼著地面畫
ATLAS_W = 2048         # 圖集超過這個寬度就換行
# 戰鬥分鏡（可有可無，一張 8 格）：待機呼吸和各招式。
#   match：拿哪一格的高度去對齊「備戰」姿勢（招式表的第 8 格都是回到備戰）；沒寫就用 8 格的中位數
#   air：畫在半空中的格子，照它離那一列地面多高來墊高；fly：騰空但高度由程式控制的格子（碎星的跳躍），腳底對齊就好
def act(file, prefix, **kw): return dict({'file': file, 'cols': 4, 'rows': 2, 'poses': ['%s%d' % (prefix, i) for i in range(1, 9)], 'body': True}, **kw)

CHARS = {
    'noa': {
        'dir': '諾雅',
        'bust': {'normal': '金髮冒險者與赤色飄帶.png', 'happy': '金髮少女的歡樂冒險笑容.png',
                 'battle': '金髮藍眸冒險者的戰吼.png', 'hurt': '金髮少女忍痛持劍造型.png'},
        # 圓形頭像取景：圓心與半徑，單位是「立繪寬度」的比例
        'face': {'cx': 0.45, 'cy': 0.362, 'r': 0.255},
        'sheet': {'file': '八姿態Q版劍士精靈圖組.png', 'cols': 4, 'rows': 2, 'poses': POSES8},
        'battle': {'file': '戰鬥動作表.png', 'cols': 4, 'rows': 2, 'poses': POSES_BATTLE},
        'seq': SEQ,
        'walk8': cycle('行走動畫圖.png', WK8), 'run8': cycle('奔跑動畫表.png', RUN8),
        'acts': [act('呼吸連續動作.png', 'id', steady=['id%d' % i for i in range(1, 9)]),
                 act('疾風突.png', 'th', match='th8', air=['th3', 'th4']), act('碎星.png', 'st', match='st8', fly=['st2', 'st3', 'st4']),
                 act('回身斬.png', 'tn', match='tn8'), act('旋輪斬.png', 'wh', match='wh8'),
                 # hd 受傷與倒地、gc 防禦／挑燈／施法、vo 勝利／燃魂：沒有一格是標準的備戰姿勢可以拿來對齊，倍率是比著頭的大小定的
                 act('受傷與倒地.png', 'hd', scale=1.12, fly=['hd6', 'hd7']), act('防禦、挑燈、施法.png', 'gc', scale=1.07), act('勝利與燃魂.png', 'vo', scale=1.07, air=['vo4'])],
        # 連段：第一下用連續格的揮砍，第二下接戰鬥表的上挑
        'swing': ['seq', 'attack2'],
    },
    'ali': {
        'dir': '阿栗',
        'bust': {'normal': '森林斗篷的俏皮弓箭手.png', 'happy': '開心大笑的綠斗篷女弓手.png',
                 'battle': '綠袍弓手的戰吼.png', 'hurt': '綠色斗篷弓手的疼痛瞬間.png'},
        'face': {'cx': 0.49, 'cy': 0.49, 'r': 0.30},
        # 站姿的高度含高馬尾，直接對齊到和諾雅一樣高的話身體會顯得小一號，所以整體放大一點
        'show': 1.15,
        'sheet': {'file': '奇幻精靈弓手動作表情精靈圖.png', 'cols': 4, 'rows': 2, 'poses': POSES8},
        # 備戰姿勢壓得很低，用站姿高度對齊會偏大；這個倍率是對照兩張圖的臉部大小量出來的
        'battle': {'file': '戰鬥動作表.png', 'cols': 4, 'rows': 2, 'poses': POSES_BATTLE, 'scale': 1.07},
        'seq': SEQ,
        'walk8': cycle('行走動畫.png', WK8), 'run8': cycle('奔跑動畫圖.png', RUN8),
        # 走路的第 4、8 格畫成抬膝跳起來（像在小跳步），放進循環會每一步都彈一下，所以跳過
        'walk': ['wk1', 'wk2', 'wk3', 'wk5', 'wk6', 'wk7'],
    },
    'tico': {
        'dir': '提可',
        'bust': {'normal': '紫髮少女與魔法燈籠.png', 'happy': '紫髮魔法少女歡笑立繪.png',
                 'battle': '紫髮魔法少女的戰鬥吶喊.png', 'hurt': '受傷蹙眉的紫髮魔法少女.png'},
        'face': {'cx': 0.53, 'cy': 0.43, 'r': 0.26},
        # 站姿高度含頭頂的大蝴蝶結，稍微放大讓身體和另外兩人差不多
        'show': 1.08,
        'sheet': {'file': '紫髮魔法少女八連動作表情精靈.png', 'cols': 4, 'rows': 2, 'poses': POSES8},
        # 備戰是壓低的弓步，用站姿高度對齊會偏大；倍率是對照兩張圖的臉部大小取的折衷
        'battle': {'file': '戰鬥動作表.png', 'cols': 4, 'rows': 2, 'poses': POSES_BATTLE, 'scale': 1.08},
        # 她的「攻擊」格是舉燈放光（施法），揮杖往下砸的是戰鬥表的第 8 格：
        # 近戰一律用揮杖那格，魔法放出去的瞬間換成舉燈放光
        'swing': ['seq'], 'release': 'attack',
        'seq': SEQ,
        'walk8': cycle('行走動畫表.png', WK8),
        # 走路的第 5、6 格眼睛半閉，改用姿勢相同的第 1、2 格代替
        'walk': ['wk1', 'wk2', 'wk3', 'wk4', 'wk1', 'wk2', 'wk7', 'wk8'],
    },
    # 薇菈是頭目，不是隊員：動作表只有一排 4 個姿勢（站、揮燈、舉燈施法、受傷）
    'vela': {
        'dir': '薇菈',
        'bust': {'normal': '提燈守望者：銀髮海軍少女.png', 'happy': '銀髮軍裝少女與閃耀提燈.png',
                 'battle': '銀燈怒喝的女軍官.png', 'hurt': 'Designer.png'},
        'face': {'cx': 0.50, 'cy': 0.40, 'r': 0.26},
        'sheet': {'file': 'Designer (1).png', 'cols': 4, 'rows': 1, 'poses': ['stand', 'attack', 'cast', 'hurt']},
    },
}


# 敵人的圖：一張圖上有好幾隻的（照列、由左到右寫名字），和一張圖一隻的（頭目）
ENEMY_SHEETS = [
    {'file': os.path.join('怪物', '紙月港-怪物.png'), 'out': 'harbor', 'scale': 0.42,
     'rows': [['blob', 'crane', 'moth', 'anchor'], ['mist', 'crab', 'lucky']]},
]
# ax：腳底在圖寬的哪個比例（沒寫就是正中間）。拖著網子、伸出手杖的，腳不在正中間
ENEMY_SINGLES = {
    'bell': {'file': os.path.join('首領', '紙月港-鐘擺.png'), 'scale': 0.36},
    'lampgran': {'file': os.path.join('首領', '潮巷-提燈婆.png'), 'scale': 0.36, 'ax': 0.40},
    'netman': {'file': os.path.join('怪物', '潮巷-網中人.png'), 'scale': 0.22, 'ax': 0.66},
}


# 要拆出來各自動的部位。座標都是原圖上的：poly 圈出這個部位，pivot 是它轉動的軸心。
# fill：部位拿掉後本體上露出來的洞要怎麼補。box 範圍內的洞，每個點拿同一列 src_x 那一點（或同一行 src_y 那一點）的顏色
ENEMY_PARTS = {
    'bell': {
        'chainL': {'pivot': (300, 590), 'poly': [(298, 548), (228, 562), (196, 598), (150, 598), (60, 640), (0, 640), (0, 1140), (300, 1140), (388, 1010), (388, 868), (240, 868), (246, 700), (262, 655), (298, 640)]},
        'chainR': {'pivot': (885, 470), 'poly': [(885, 395), (885, 525), (935, 545), (970, 585), (970, 860), (1254, 860), (1254, 380), (950, 380)]},
        'clapper': {'pivot': (598, 640), 'poly': [(565, 655), (642, 655), (655, 760), (690, 800), (750, 870), (762, 940), (735, 990), (690, 1035), (672, 1060), (652, 1085), (648, 1130), (600, 1180), (560, 1232), (480, 1232), (425, 1170), (430, 1095), (490, 1062), (560, 1052), (575, 1025), (545, 985), (535, 930), (540, 870), (570, 810), (560, 760)],
                    'fill': [{'box': (555, 655, 652, 750), 'src_x': 654}, {'box': (555, 750, 668, 810), 'src_x': 670}]},
    },
    'crane': {
        'wingB': {'pivot': (555, 343), 'poly': [(448, 138), (440, 150), (462, 305), (528, 397), (583, 292), (580, 278)]},
        'wingF': {'pivot': (505, 360), 'poly': [(384, 284), (470, 316), (462, 305), (528, 397), (488, 404)]},
        'wingR': {'pivot': (640, 365), 'poly': [(794, 284), (660, 320), (648, 336), (622, 402), (652, 402)]},
    },
    'anchor': {
        'rope': {'pivot': (1315, 255), 'poly': [(1183, 213), (1250, 218), (1310, 232), (1326, 262), (1312, 282), (1270, 280), (1183, 278)]},
        'dust': {'pivot': (1215, 430), 'poly': [(1195, 400), (1240, 400), (1240, 455), (1195, 455)]},
    },
    'crab': {
        'claw': {'pivot': (805, 790), 'poly': [(770, 655), (790, 625), (820, 598), (862, 576), (918, 590), (932, 625), (954, 638), (967, 690), (964, 745), (937, 794), (880, 810), (835, 804), (812, 800), (795, 790), (800, 770), (790, 740), (772, 700)]},
    },
    'lampgran': {
        'lantern': {'pivot': (1108, 345), 'poly': [(1075, 350), (1150, 350), (1160, 440), (1190, 455), (1254, 520), (1254, 700), (1180, 760), (1150, 965), (1065, 965), (1050, 760), (995, 700), (995, 520), (1055, 455), (1085, 430)]},
    },
    'moth': {
        'wingL': {'pivot': (985, 292), 'poly': [(985, 292), (850, 258), (800, 264), (780, 300), (788, 350), (830, 363), (862, 360), (930, 344), (945, 320), (955, 298)],
                  'fill': [{'box': (845, 316, 952, 358), 'src_y': 360, 'circle': (907, 387, 61)}]},
        'wingU': {'pivot': (985, 292), 'poly': [(985, 292), (1002, 262), (992, 228), (962, 170), (905, 125), (840, 114), (803, 138), (795, 200), (810, 250), (800, 264), (850, 258)]},
    },
}

# 背景圖：一張圖切成上半（牆、天空）和地板兩張。floor 是原圖上地板開始的那一條線，top 是上緣要裁掉多少。
# 遊戲裡地板線固定在畫面的 284，所以上半縮到 284 高；地板另外放大鋪滿下半，跟角色一起捲動。
# patch：地板那張上要蓋掉的東西（跨過地板線的擺設），用旁邊的地板蓋過去。(目的 x0, y0, x1, y1, 來源 x0)，座標是原圖的
BACKDROPS = {
    'pier': {'file': '紙月港.png', 'top': 50, 'floor': 742},
    'tower': {'file': '燈塔.png', 'top': 70, 'floor': 762, 'patch': [(1250, 762, 1536, 815, 940)]},
    'hub': {'file': '據點小屋.png', 'top': 60, 'floor': 750},
}
COVER = '遊戲封面'      # 副檔名不限（png、jpg、jpeg、webp 都可以），有好幾張就用最新的那張
WALL_H = 568      # 上半存成畫面的兩倍大


def load_rgba(path):
    return Image.open(path).convert('RGBA') if Image.open(path).mode == 'RGBA' else Image.open(path).convert('RGB')


def fit_canvas(im, size):
    """尺寸差一兩個像素的圖補到同樣大小（靠上對齊）。"""
    if im.size == size: return im
    if abs(im.size[0] - size[0]) > 8 or abs(im.size[1] - size[1]) > 8: im = im.resize(size, Image.LANCZOS); return im
    canvas = Image.new(im.mode, size, (0, 0, 0, 0) if im.mode == 'RGBA' else (255, 255, 255))
    canvas.paste(im, (0, 0)); return canvas


def clean_alpha(a):
    """GPT 輸出的透明圖 alpha 最大只有 254，拉滿並清掉接近 0 的雜點。"""
    a = a.astype(np.float32) * (255.0 / max(1, a.max()))
    a[a < 10] = 0
    return np.clip(a, 0, 255).astype(np.uint8)


def remove_fake_checker(rgb, ref_alpha):
    """表情差分的背景是畫上去的灰白格子。用同姿勢、有真透明度的主立繪當參考來去背：
    - 「像格子」= 幾乎沒有彩度而且偏亮
    - 從參考圖完全透明的邊界開始往內淹，只能走像格子的像素，而且不能深入參考圖的實心區
      （白襯衫、白裙擺顏色跟格子一樣，靠這條保護）
    - 頭髮縫隙那種被包住的格子：只要落在參考圖輪廓外就一併清掉
    """
    px = rgb.astype(np.int16)
    sat = px.max(axis=2) - px.min(axis=2)
    val = px.max(axis=2)
    cand = (sat <= 20) & (val >= 135)
    solid = ref_alpha > 200
    deep = ndi.binary_erosion(solid, iterations=14)            # 參考圖的實心深處：絕對保留
    allowed = cand & ~deep
    seeds = np.zeros_like(allowed)
    seeds[0, :] = seeds[-1, :] = seeds[:, 0] = seeds[:, -1] = True
    seeds &= allowed & (ref_alpha < 16)
    lab, _ = ndi.label(allowed)
    ids = np.unique(lab[seeds]); ids = ids[ids > 0]
    bg = np.isin(lab, ids)
    # 被髮絲包住、淹不到的格子：整塊有一半以上落在參考圖的透明區，就當成背景
    n = lab.max()
    if n:
        idx = np.arange(1, n + 1)
        tot = ndi.sum(allowed, lab, idx); clear = ndi.sum(allowed & (ref_alpha < 40), lab, idx)
        pocket = np.zeros(n + 1, bool); pocket[1:] = clear > tot * 0.5
        bg |= pocket[lab]
    # 參考輪廓以外的地方從嚴：只留明顯有顏色或夠深的像素，再把細碎的殘渣（被格子咬成點狀的髮絲）磨掉
    outside = ~ndi.binary_dilation(solid, iterations=3)
    bg |= outside & ~((sat > 70) | (val < 100))
    fg = ~bg
    fg = (fg & ~outside) | ndi.binary_opening(fg & outside, iterations=2)
    lab2, n2 = ndi.label(fg)
    if n2 > 1:
        sizes = ndi.sum(fg, lab2, range(1, n2 + 1))
        keep = np.zeros(n2 + 1, bool); keep[1:] = sizes >= sizes.max() * 0.002
        fg = keep[lab2]
    fg = ndi.binary_erosion(fg, iterations=2)                  # 吃掉一圈格子色的毛邊
    alpha = ndi.gaussian_filter(fg.astype(np.float32), 0.8)
    return np.clip(alpha * 255, 0, 255).astype(np.uint8)


def build_busts(key, cfg, man):
    d = os.path.join(SRC, cfg['dir']); out = os.path.join(OUT, key); os.makedirs(out, exist_ok=True)
    ref = Image.open(os.path.join(d, cfg['bust']['normal']))
    if ref.mode != 'RGBA': sys.exit(f'{key}: 主立繪必須是透明背景')
    size = ref.size; ref_alpha = clean_alpha(np.array(ref.getchannel('A')))
    w = round(BUST_H * size[0] / size[1]); files = {}
    for exp, fn in cfg['bust'].items():
        im = Image.open(os.path.join(d, fn)); real = im.mode == 'RGBA'
        im = fit_canvas(im.convert('RGBA') if real else im.convert('RGB'), size)
        rgb = np.array(im.convert('RGB'))
        alpha = clean_alpha(np.array(im.getchannel('A'))) if real else remove_fake_checker(rgb, ref_alpha)
        res = Image.fromarray(np.dstack([rgb, alpha]), 'RGBA').resize((w, BUST_H), Image.LANCZOS)
        name = 'bust.webp' if exp == 'normal' else f'bust_{exp}.webp'
        res.save(os.path.join(out, name), 'WEBP', quality=90, method=6, exact=False)
        files[exp] = f'assets/{key}/{name}'
        print(f'  bust {exp:7s} {"alpha" if real else "去背 "} -> {name} ({os.path.getsize(os.path.join(out, name)) // 1024} KB)')
    man['bust'] = {'w': w, 'h': BUST_H, 'files': files, 'face': cfg['face']}


def cut_sheet(key, d, sc):
    """把一張動作表切成一個個姿勢，回傳 [(姿勢名, 圖, 腳底錨點 x)]。"""
    im = Image.open(os.path.join(d, sc['file'])).convert('RGBA'); W, H = im.size
    arr = np.array(im); arr[..., 3] = clean_alpha(arr[..., 3]); a = arr[..., 3]
    lab, n = ndi.label(a > 40)
    cw, ch = W / sc['cols'], H / sc['rows']
    boxes = {}; tops = {}; steady = set(sc.get('steady', ())); sc['_bot'] = {}; floaty = set(sc.get('air', ())) | set(sc.get('fly', ()))
    objs = ndi.find_objects(lab); coms = ndi.center_of_mass(a > 40, lab, range(1, n + 1))
    area = [(lab[sl] == i + 1).sum() for i, sl in enumerate(objs)]; big = {}
    for i, com in enumerate(coms):
        cell = (min(sc['rows'] - 1, int(com[0] // ch)), min(sc['cols'] - 1, int(com[1] // cw))); big[cell] = max(big.get(cell, 0), area[i])
    for i, (sl, com) in enumerate(zip(objs, coms)):
        if area[i] < 30: continue                    # 雜點
        if sc.get('body') and area[i] < big[(min(sc['rows'] - 1, int(com[0] // ch)), min(sc['cols'] - 1, int(com[1] // cw)))] * 0.01: continue      # 招式分鏡：離身體很遠的小碎片（隔壁格漏過來的邊角）
        cell = (min(sc['rows'] - 1, int(com[0] // ch)), min(sc['cols'] - 1, int(com[1] // cw)))
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        b = boxes.get(cell); boxes[cell] = (x0, y0, x1, y1) if b is None else (min(b[0], x0), min(b[1], y0), max(b[2], x1), max(b[3], y1))
    tiles = []
    for idx, pose in enumerate(sc['poses']):
        cell = (idx // sc['cols'], idx % sc['cols'])
        if cell not in boxes: sys.exit(f"{key}: {sc['file']} 第 {idx + 1} 格是空的")
        x0, y0, x1, y1 = boxes[cell]; sub = arr[y0:y1, x0:x1]; sa = sub[..., 3] > 40
        h = y1 - y0
        # 錨點：腳底。站/走/蹲/攻擊取最下面一段的重心當腳的位置；跳、踢、倒地、衝刺、單腳舉劍用整體重心
        sc['_bot'][pose] = (cell[0], y1)
        if sc.get('body'):
            # 招式分鏡：劍常常伸得比腳還低、還遠，所以先把劍（亮而沒有顏色的部分）去掉，再用身體最下面一段當腳
            rgb = sub[..., :3].astype(int); body = sa & ~((rgb.max(2) - rgb.min(2) < 34) & (rgb.max(2) > 135)); body = ndi.binary_opening(body, iterations=2)
            if not body.any(): body = sa
            if pose in floaty: ax = ndi.center_of_mass(body)[1]
            else:
                ys = np.where(body.any(1))[0]; lo = ys.max(); band = body[max(0, lo - int(h * 0.14)):lo + 1]; ax = ndi.center_of_mass(band)[1]
        elif pose in ('jump', 'kick', 'down', 'dash', 'cast'): ax = ndi.center_of_mass(sa)[1]
        else:
            band = sa[int(h * 0.88):]; ax = ndi.center_of_mass(band)[1] if band.any() else sa.shape[1] / 2
        t = Image.fromarray(sub, 'RGBA'); tw, th = max(1, round(t.size[0] * SPRITE_SCALE)), max(1, round(t.size[1] * SPRITE_SCALE))
        tiles.append((pose, t.resize((tw, th), Image.LANCZOS), round(ax * SPRITE_SCALE, 1)))
        if pose in steady: tops[pose] = ndi.center_of_mass(sa[:int(h * 0.5)])[1] * SPRITE_SCALE
    if tops:
        # 走路連續格：每格的腳位置都不同，用腳對位的話頭會左右晃。改成讓上半身不動，
        # 再整體平移到「平均起來和用腳對位一樣」的位置，這樣和站姿切換時也不會跳一下
        d = sum(ax - tops[p] for p, _, ax in tiles if p in tops) / len(tops)
        tiles = [(p, t, round(tops[p] + d, 1) if p in tops else ax) for p, t, ax in tiles]
    return tiles


def build_sheet(key, cfg, man):
    d = os.path.join(SRC, cfg['dir']); out = os.path.join(OUT, key); frames = {}
    tiles = cut_sheet(key, d, cfg['sheet'])
    bt = cfg.get('battle')
    if bt and os.path.exists(os.path.join(d, bt['file'])):
        # 戰鬥動作表的角色大小可能和第一張不同：用兩張的站姿高度對齊（ready 對 stand）
        extra = cut_sheet(key, d, bt); h0 = dict((p, t) for p, t, _ in tiles)['stand'].size[1]; h1 = dict((p, t) for p, t, _ in extra)['ready'].size[1]; k = bt.get('scale') or h0 / h1
        tiles += [(p, t.resize((max(1, round(t.size[0] * k)), max(1, round(t.size[1] * k))), Image.LANCZOS), round(ax * k, 1)) for p, t, ax in extra]
        print(f'  battle {len(extra)} 個戰鬥姿勢（縮放 {k:.2f}）')
    sq = cfg.get('seq')
    if sq and os.path.exists(os.path.join(d, sq['file'])):
        # 連續動作表：用「走路」對「走路」的高度來對齊大小（同一種姿勢，比站姿對備戰準）
        extra = cut_sheet(key, d, sq); hh = dict((p, t.size[1]) for p, t, _ in tiles)
        h0 = (hh['walk1'] + hh['walk2']) / 2; h1 = sum(t.size[1] for p, t, _ in extra if p in SEQ_WALK) / len(SEQ_WALK); k = cfg.get('seq_scale') or h0 / h1
        tiles += [(p, t.resize((max(1, round(t.size[0] * k)), max(1, round(t.size[1] * k))), Image.LANCZOS), round(ax * k, 1)) for p, t, ax in extra]
        print(f'  seq {len(extra)} 個連續格（縮放 {k:.2f}）')
    # 走路／跑步循環表：走路用「走路對走路」的高度對齊；跑步身體前傾、高度不能比，所以沿用走路那張的倍率
    kw = None; lift = {}
    for name, label in (('walk8', '走路'), ('run8', '跑步')):
        sc = cfg.get(name)
        if not sc or not os.path.exists(os.path.join(d, sc['file'])): continue
        extra = cut_sheet(key, d, sc); hh = dict((p, t.size[1]) for p, t, _ in tiles)
        if name == 'walk8': kw = (hh['walk1'] + hh['walk2']) / 2 / (sum(t.size[1] for _, t, _ in extra) / len(extra))
        k = sc.get('scale') or kw or 1.0
        tiles += [(p, t.resize((max(1, round(t.size[0] * k)), max(1, round(t.size[1] * k))), Image.LANCZOS), round(ax * k, 1)) for p, t, ax in extra]
        cfg.setdefault(name[:-1], sc['poses'])                     # 沒有另外指定就照順序播 8 格
        if name == 'run8':
            # 騰空格的腿是縮起來的，圖比較矮；照腳底對齊的話頭反而會往下掉。改成和著地格差不多高，讓腳離地
            hs = sorted(round(t.size[1] * k) for p, t, _ in extra if p not in RUN_AIR); med = hs[len(hs) // 2]
            for p, t, _ in extra:
                if p in RUN_AIR: lift[p] = round(max(med * 0.05, med - t.size[1] * k))
        print(f'  {name} {len(extra)} 格{label}循環（縮放 {k:.2f}）')
    # 戰鬥分鏡：待機呼吸、各招式
    for sc in cfg.get('acts', ()):
        if not os.path.exists(os.path.join(d, sc['file'])): continue
        extra = cut_sheet(key, d, sc); hh = dict((p, t.size[1]) for p, t, _ in tiles); eh = dict((p, t.size[1]) for p, t, _ in extra)
        ref = hh.get('ready', hh['stand']); hs = sorted(eh.values()); k = sc.get('scale') or ref / (eh[sc['match']] if sc.get('match') else hs[len(hs) // 2])
        tiles += [(p, t.resize((max(1, round(t.size[0] * k)), max(1, round(t.size[1] * k))), Image.LANCZOS), round(ax * k, 1)) for p, t, ax in extra]
        for p in sc.get('air', ()):
            row, bot = sc['_bot'][p]; base = max(b for q, (r, b) in sc['_bot'].items() if r == row and q not in sc.get('air', ()) and q not in sc.get('fly', ()))
            lift[p] = round(max(0, base - bot) * SPRITE_SCALE * k)
        print(f"  {sc['file']} 8 格（縮放 {k:.2f}）" + (f"，墊高 {[lift[p] for p in sc.get('air', ())]}" if sc.get('air') else ''))
    # 排進圖集：一列排滿就換行
    pad = 2; x = y = pad; rowh = 0; aw = 0; pos = []
    for pose, t, ax in tiles:
        if x + t.size[0] + pad > ATLAS_W and x > pad: x = pad; y += rowh + pad; rowh = 0
        pos.append((x, y)); x += t.size[0] + pad; rowh = max(rowh, t.size[1]); aw = max(aw, x)
    ah = y + rowh + pad
    atlas = Image.new('RGBA', (aw, ah), (0, 0, 0, 0))
    for (pose, t, ax), (x, y) in zip(tiles, pos):
        atlas.paste(t, (x, y)); frames[pose] = {'x': x, 'y': y, 'w': t.size[0], 'h': t.size[1], 'ax': ax, 'ay': t.size[1] + lift.get(pose, 0)}
    atlas.save(os.path.join(out, 'sheet.webp'), 'WEBP', quality=92, method=6)
    print(f'  sheet {len(tiles)} 個姿勢 -> sheet.webp {aw}x{ah} ({os.path.getsize(os.path.join(out, "sheet.webp")) // 1024} KB)')
    man['sheet'] = {'file': f'assets/{key}/sheet.webp', 'standH': frames['stand']['h'], 'frames': frames}
    for k in ('show', 'swing', 'release', 'walk', 'run'):
        if cfg.get(k): man['sheet'][k] = cfg[k]


def cut_blobs(arr, rows):
    """把一張圖上的幾隻怪物各自框出來。先把透明度膨脹，讓水花、亮點這些分開的小碎片併回本體，
    再依重心分到各列，每一列由左到右對上名字。"""
    a = arr[..., 3] > 40; H = a.shape[0]
    lab, n = ndi.label(ndi.binary_dilation(a, iterations=14))
    found = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = (lab[sl] == i + 1) & a[sl]
        if m.sum() < 400: continue
        ys, xs = np.where(m); cy, cx = ndi.center_of_mass(m)
        found.append({'x0': sl[1].start + xs.min(), 'x1': sl[1].start + xs.max() + 1, 'y0': sl[0].start + ys.min(), 'y1': sl[0].start + ys.max() + 1,
                      'cx': sl[1].start + cx, 'cy': sl[0].start + cy, 'mask': (lab == i + 1)})
    out = {}
    for r, names in enumerate(rows):
        row = sorted([f for f in found if int(f['cy'] // (H / len(rows))) == r], key=lambda f: f['cx'])
        if len(row) != len(names): sys.exit(f'第 {r + 1} 列找到 {len(row)} 隻，應該是 {len(names)} 隻')
        for name, f in zip(names, row): out[name] = f
    return out


def build_enemies():
    out_dir = os.path.join(OUT, 'enemy'); os.makedirs(out_dir, exist_ok=True); man = {}
    def scaled(sub, k):
        t = Image.fromarray(sub, 'RGBA'); return t.resize((max(1, round(t.size[0] * k)), max(1, round(t.size[1] * k))), Image.LANCZOS)
    def tiles_of(name, arr, f, k):
        """一隻怪物要放進圖集的圖：本體，加上 ENEMY_PARTS 裡設定要拆出來的部位。回傳 [(部位名或 None, 圖, 資料)]"""
        own = arr.copy(); own[..., 3] = np.where(f['mask'], own[..., 3], 0)      # 只留這一隻自己的像素
        box = (f['x0'], f['y0'], f['x1'], f['y1']); res = []; cutm = np.zeros(arr.shape[:2], bool)
        for pname, pc in ENEMY_PARTS.get(name, {}).items():
            m = Image.new('L', (arr.shape[1], arr.shape[0]), 0); ImageDraw.Draw(m).polygon(pc['poly'], fill=255); m = np.array(m) > 0
            part = own.copy(); part[..., 3] = np.where(m, part[..., 3], 0); ys, xs = np.where(part[..., 3] > 40)
            if not len(xs): sys.exit(f'{name} 的部位 {pname} 是空的')
            px0, py0, px1, py1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
            res.append((pname, scaled(part[py0:py1, px0:px1], k), {'ox': round((px0 - box[0]) * k, 1), 'oy': round((py0 - box[1]) * k, 1), 'px': round((pc['pivot'][0] - box[0]) * k, 1), 'py': round((pc['pivot'][1] - box[1]) * k, 1)}))
            hole = m & (own[..., 3] > 0); own[..., 3] = np.where(m, 0, own[..., 3]); cutm |= m
            for fl in pc.get('fill', []):      # 部位拿掉後露出來的洞：拿旁邊的顏色補上
                x0, y0, x1, y1 = fl['box']
                for yy in range(y0, y1):
                    for xx in range(x0, x1):
                        if not hole[yy, xx]: continue
                        if 'circle' in fl and (xx - fl['circle'][0]) ** 2 + (yy - fl['circle'][1]) ** 2 > fl['circle'][2] ** 2: continue
                        src = arr[yy, fl['src_x']] if 'src_x' in fl else arr[fl['src_y'], xx]
                        if src[3] > 128: own[yy, xx] = src
        if cutm.any():      # 切口旁邊留下來的細屑（部位外框的殘邊）清掉：很細、又貼著切口的小碎片
            solid = own[..., 3] > 40; lab, n = ndi.label(solid); core = ndi.binary_erosion(solid, iterations=4); near = ndi.binary_dilation(cutm, iterations=8)
            for i, sl in enumerate(ndi.find_objects(lab)):
                c = lab[sl] == i + 1
                if not core[sl][c].any() and near[sl][c].any(): own[sl][..., 3] = np.where(c, 0, own[sl][..., 3])
        body = scaled(own[box[1]:box[3], box[0]:box[2]], k)
        return [(None, body, {'ax': round((f['cx'] - box[0]) * k, 1)})] + res
    def pack(groups, fn):
        """groups: [(怪物名, tiles_of 的結果)]，排成一橫列存成一張圖"""
        pad = 2; x = pad; rowh = max(t.size[1] for _, ts in groups for _, t, _ in ts); atlas_parts = []
        for name, ts in groups:
            for pname, t, info in ts: atlas_parts.append((name, pname, t, info, x)); x += t.size[0] + pad
        atlas = Image.new('RGBA', (x, rowh + pad * 2), (0, 0, 0, 0))
        for name, pname, t, info, px in atlas_parts:
            atlas.paste(t, (px, pad)); rec = dict({'x': px, 'y': pad, 'w': t.size[0], 'h': t.size[1]}, **info)
            if pname is None: man[name] = dict({'file': f'assets/enemy/{fn}'}, **rec)
            else: man[name].setdefault('parts', {})[pname] = rec
        atlas.save(os.path.join(out_dir, fn), 'WEBP', quality=92, method=6)
        print(f'  {fn} {atlas.size[0]}x{atlas.size[1]} ({os.path.getsize(os.path.join(out_dir, fn)) // 1024} KB)：' + '、'.join(n + ('+' + str(len(ts) - 1) + ' 部位' if len(ts) > 1 else '') for n, ts in groups))
    for sh in ENEMY_SHEETS:
        path = os.path.join(SRC, sh['file'])
        if not os.path.exists(path): continue
        arr = np.array(Image.open(path).convert('RGBA')); arr[..., 3] = clean_alpha(arr[..., 3])
        blobs = cut_blobs(arr, sh['rows'])
        pack([(name, tiles_of(name, arr, blobs[name], sh['scale'])) for names in sh['rows'] for name in names], sh['out'] + '.webp')
    for name, cfg in ENEMY_SINGLES.items():
        path = os.path.join(SRC, cfg['file'])
        if not os.path.exists(path): continue
        arr = np.array(Image.open(path).convert('RGBA')); arr[..., 3] = clean_alpha(arr[..., 3]); a = arr[..., 3] > 40
        ys, xs = np.where(a); f = {'x0': xs.min(), 'x1': xs.max() + 1, 'y0': ys.min(), 'y1': ys.max() + 1, 'cx': (xs.min() + xs.max() + 1) / 2, 'mask': np.ones_like(a)}
        pack([(name, tiles_of(name, arr, f, cfg['scale']))], name + '.webp')
        if 'ax' in cfg: man[name]['ax'] = round(man[name]['w'] * cfg['ax'], 1)
    return man


def build_backdrops():
    src_dir = os.path.join(SRC, '背景圖'); out_dir = os.path.join(OUT, 'bg'); os.makedirs(out_dir, exist_ok=True); man = {}
    def save(im, name):
        im.save(os.path.join(out_dir, name), 'WEBP', quality=90, method=6)
        print(f'  {name} {im.size[0]}x{im.size[1]} ({os.path.getsize(os.path.join(out_dir, name)) // 1024} KB)')
        return {'file': f'assets/bg/{name}', 'w': im.size[0], 'h': im.size[1]}
    for key, cfg in BACKDROPS.items():
        path = os.path.join(src_dir, cfg['file'])
        if not os.path.exists(path): continue
        im = Image.open(path).convert('RGB'); w, h = im.size; top, fl = cfg['top'], cfg['floor']
        wall = im.crop((0, top, w, fl)); wall = wall.resize((round(w * WALL_H / (fl - top)), WALL_H), Image.LANCZOS)
        for x0, y0, x1, y1, sx in cfg.get('patch', []):
            piece = im.crop((sx, y0, sx + x1 - x0, y1)); mask = Image.new('L', piece.size, 255); px = mask.load()
            for yy in range(piece.size[1]):
                for xx in range(piece.size[0]): px[xx, yy] = round(255 * min(1, xx / 40, (piece.size[0] - 1 - xx) / 40 if x1 < w else 1, (piece.size[1] - 1 - yy) / 14))      # 邊緣漸淡，蓋上去才不會有接縫
            im.paste(piece, (x0, y0), mask)
        man[key] = {'wall': save(wall, key + '_wall.webp'), 'floor': save(im.crop((0, fl, w, h)), key + '_floor.webp'), 'src': {'w': w, 'top': top, 'floor': fl}}
    covers = sorted((p for p in glob.glob(os.path.join(src_dir, COVER + '.*')) if p.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))), key=os.path.getmtime)
    if covers:
        path = covers[-1]; print('  封面用', os.path.basename(path))
        im = Image.open(path).convert('RGB'); man['cover'] = save(im.resize((1440, round(im.size[1] * 1440 / im.size[0])), Image.LANCZOS), 'cover.webp')
    return man


def main():
    # --enemy：只重做敵人的圖（角色和背景照用 manifest.js 裡現有的），調部位的切法時用，快很多
    # --char noa：只重做一個角色（其他角色、敵人、背景照用 manifest.js 裡現有的），加動作表時用
    # --bg：只重做背景和封面
    one = sys.argv[sys.argv.index('--char') + 1] if '--char' in sys.argv else None; only_bg = '--bg' in sys.argv
    if '--enemy' in sys.argv or one or only_bg:
        txt = open(os.path.join(OUT, 'manifest.js'), encoding='utf-8').read()
        grab = lambda name: json.JSONDecoder().raw_decode(txt, txt.index('const ' + name + ' = ') + len('const ' + name + ' = '))[0]
        manifest, bgs = grab('ART_MANIFEST'), grab('BG_ART')
    if one:
        cfg = CHARS[one]; print(one); man = manifest[one] = {}; build_busts(one, cfg, man)
        if 'sheet' in cfg: build_sheet(one, cfg, man)
        enemies = grab('ENEMY_ART')
    elif only_bg: print('bg'); bgs = build_backdrops(); enemies = grab('ENEMY_ART')
    elif '--enemy' in sys.argv: pass
    else:
        manifest = {}
        for key, cfg in CHARS.items():
            print(key); man = manifest[key] = {}
            build_busts(key, cfg, man)
            if 'sheet' in cfg: build_sheet(key, cfg, man)
        print('bg'); bgs = build_backdrops()
    if not one and not only_bg: print('enemy'); enemies = build_enemies()
    # 每個圖檔的網址後面加上內容的指紋（?v=…）。圖換了網址就跟著變，瀏覽器不會再拿快取裡的舊圖出來
    def stamp(o):
        if isinstance(o, dict): return {k: stamp(v) for k, v in o.items()}
        if isinstance(o, list): return [stamp(v) for v in o]
        if isinstance(o, str) and re.match(r'assets/.+\.(webp|png|jpg)(\?v=\w+)?$', o):
            p = o.split('?')[0]; return p + '?v=' + hashlib.sha1(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()[:8]
        return o
    manifest, enemies, bgs = stamp(manifest), stamp(enemies), stamp(bgs)
    with open(os.path.join(OUT, 'manifest.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write("'use strict';\n// 由 tools/build_art.py 產生，請不要手改\nconst ART_MANIFEST = " + json.dumps(manifest, ensure_ascii=False, indent=1) + ';\n')
        f.write('// 敵人的圖：每一隻在圖集裡的位置。ax 是腳底的水平位置\nconst ENEMY_ART = ' + json.dumps(enemies, ensure_ascii=False, indent=1) + ';\n')
        f.write('// 背景圖：wall 上半（牆、天空），floor 地板，cover 遊戲封面\nconst BG_ART = ' + json.dumps(bgs, ensure_ascii=False, indent=1) + ';\n')
    print('manifest.js 已更新')


if __name__ == '__main__':
    main()
