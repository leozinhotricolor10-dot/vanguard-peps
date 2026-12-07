"""
Infográfico "COMO UTILIZAR?" de produto (Vanguard Labs), vertical 1080x1620.

  - Ilustrações (personagem Dra. Vanguard, fundo, texturas dos cartões): geradas no ComfyUI e salvas em
    assets/ (prompts, modelos e seeds em assets/geracao.json). Este script NÃO chama o ComfyUI.
  - Textos, cartões, ícones, logo e frasco: desenhados por código (Pillow). O frasco é a foto real
    do produto (assets/produtos/<foto> na raiz do site), nunca imagem de IA.

Uso:
  python gerar_infografico.py dados/p41.json           # ilustrações fixas de assets/ (reproduzível)
  python gerar_infografico.py dados/p41.json --comfy   # as mais novas de <output do ComfyUI>/vanguard/
                                                       # (personagem, fundo, card1..card4); faltou -> assets/
  Pasta de output do ComfyUI: variável COMFYUI_OUTPUT (padrão: a do ComfyUI Desktop desta máquina).

Saída: saida/<saida>.png (1080x1620) e saida/<saida>.jpg (qualidade 90).
O script avisa (ATENCAO) se algum texto não coube, sobrepôs outro ou usou caractere sem desenho na fonte.
Dependências: Python 3 + Pillow + numpy. Fontes: Montserrat (instalada) e Segoe Fluent Icons (Windows 11).
"""
import glob
import json
import os
import sys

import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
FOTOS = os.path.join(ROOT, "assets", "produtos")
LOGO_IMG = os.path.join(ROOT, "pwa", "logo-original.png")
ASSETS = os.path.join(HERE, "assets")
SAIDA = os.path.join(HERE, "saida")
COMFY_OUT = os.environ.get("COMFYUI_OUTPUT", r"C:\Users\leona\AppData\Local\Comfy-Desktop\ComfyUI-Shared\output")
USAR_COMFY = False


def ilustracao(nome_assets, prefixo):
    """Caminho da ilustração: no modo --comfy, a mais nova de output/vanguard/<prefixo>_*.png; senão assets/."""
    if USAR_COMFY:
        achados = glob.glob(os.path.join(COMFY_OUT, "vanguard", prefixo + "_*.png"))
        if achados:
            f = max(achados, key=lambda a: (os.path.getmtime(a), a))   # empate no lote -> maior número
            print("  %-10s <- ComfyUI %s" % (prefixo, os.path.basename(f)))
            return f
        print("  %-10s <- assets/%s (não achei vanguard/%s_*.png no ComfyUI)" % (prefixo, nome_assets, prefixo))
    return os.path.join(ASSETS, nome_assets)

S = 2                       # renderiza em 2x e reduz no final (texto mais nítido)
W, H = 1080, 1620
FONT_DIRS = [r"C:\Windows\Fonts", os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts")]
ICON_FONT = r"C:\Windows\Fonts\SegoeIcons.ttf"

PINK = (255, 46, 160)
PINK_L = (255, 140, 205)
WHITE = (246, 244, 248)
GREY = (200, 192, 204)
PANEL = (10, 2, 10, 215)

ICONES = {  # Segoe Fluent Icons (ícones de linha)
    "gota": "\uEB42", "relogio": "\uE81C", "girar": "\uE895", "termometro": "\uE9CA", "sol": "\uE706",
    "cadeado": "\uE72E", "aviso": "\uE7BA", "molecula": "\uEBD2", "cubo": "\uF158", "check": "\uE73E",
    "escudo": "\uEA18", "etiqueta": "\uE8EC", "caixa": "\uE7B8", "conversa": "\uE8BD", "grafico": "\uE9D2",
    "coracao": "\uE95E", "folha": "\uE8BE",
}

PROBLEMAS = []


# ----------------------------------------------------------------------------------------------
# Fontes e texto
# ----------------------------------------------------------------------------------------------
_fc = {}


def F(weight, size):
    key = (weight, round(size * S))
    if key not in _fc:
        for d in FONT_DIRS:
            p = os.path.join(d, "Montserrat-%s.ttf" % weight)
            if os.path.exists(p):
                _fc[key] = ImageFont.truetype(p, round(size * S))
                break
        else:
            raise SystemExit("Fonte Montserrat-%s.ttf não encontrada." % weight)
    return _fc[key]


def ICON(size):
    return ImageFont.truetype(ICON_FONT, round(size * S))


_notdef = {}


def checar_glifos(texto, font, onde):
    """Acusa caractere sem desenho na fonte (sairia como quadradinho)."""
    def assin(ch):
        im = Image.new("L", (int(font.size * 2), int(font.size * 2)), 0)
        ImageDraw.Draw(im).text((2, 2), ch, font=font, fill=255)
        return im.tobytes()
    k = (font.path, font.size)
    if k not in _notdef:
        _notdef[k] = assin("\U000F0000")
    for ch in set(texto):
        if not ch.isspace() and assin(ch) == _notdef[k]:
            PROBLEMAS.append("%s: caractere sem glifo %r" % (onde, ch))


def quebrar(texto, font, maxw_px):
    """Quebra em linhas; depois estreita a largura enquanto o número de linhas não muda (evita palavra órfã).
    Espaço inquebrável ( ) mantém palavras juntas, ex.: '8 °C'."""
    linhas = _quebrar(texto, font, maxw_px)
    if len(linhas) > 1:
        lo, hi = maxw_px * 0.5, maxw_px
        while hi - lo > 2:
            mid = (lo + hi) / 2
            if len(_quebrar(texto, font, mid)) == len(linhas):
                hi = mid
            else:
                lo = mid
        linhas = _quebrar(texto, font, hi)
    return linhas


def _quebrar(texto, font, maxw_px):
    linhas, atual = [], ""
    for p in texto.split(" "):
        if not p:
            continue
        t = (atual + " " + p).strip()
        if font.getlength(t) <= maxw_px or not atual:
            atual = t
        else:
            linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    return linhas


# ----------------------------------------------------------------------------------------------
# Tela em camadas (coordenadas lógicas 1080x1620)
# ----------------------------------------------------------------------------------------------
class Tela:
    def __init__(self, base):
        self.base = base.convert("RGBA")
        sz = self.base.size
        self.panel = Image.new("RGBA", sz, (0, 0, 0, 0))
        self.glow = Image.new("RGBA", sz, (0, 0, 0, 0))
        self.text = Image.new("RGBA", sz, (0, 0, 0, 0))
        self.dp, self.dg, self.dt = ImageDraw.Draw(self.panel), ImageDraw.Draw(self.glow), ImageDraw.Draw(self.text)
        self.caixas = []          # (nome, x0, y0, x1, y1) de cada texto, para checar sobreposição
        self.limites = []         # (nome, caixa do texto, área permitida)

    def box(self, x0, y0, x1, y1, r=16, fill=PANEL, borda=PINK, w=2, glow=True):
        b = [x0 * S, y0 * S, x1 * S, y1 * S]
        if fill:
            self.dp.rounded_rectangle(b, r * S, fill=fill)
        if borda:
            self.dp.rounded_rectangle(b, r * S, outline=borda + (255,), width=round(w * S))
            if glow:
                self.dg.rounded_rectangle(b, r * S, outline=borda + (210,), width=round(w * S * 3))

    def icone(self, nome, cx, cy, size, cor=PINK_L, glow=True):
        f = ICON(size)
        self.dt.text((cx * S, cy * S), ICONES[nome], font=f, fill=cor + (255,), anchor="mm")
        if glow:
            self.dg.text((cx * S, cy * S), ICONES[nome], font=f, fill=PINK + (170,), anchor="mm")

    def icone_circulo(self, nome, cx, cy, r, size):
        bb = [(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S]
        self.dp.ellipse(bb, fill=(24, 4, 20, 255), outline=PINK + (255,), width=round(1.6 * S))
        self.dg.ellipse(bb, outline=PINK + (190,), width=4 * S)
        self.icone(nome, cx, cy, size, glow=False)

    def linha_txt(self, nome, x, y, txt, weight, size, cor, maxw, align="left", tracking=0.0, min_size=None):
        """Uma linha; reduz a fonte até caber em maxw. y = topo da caixa."""
        s = size
        while True:
            f = F(weight, s)
            lw = (f.getlength(txt) + tracking * S * (len(txt) - 1)) / S
            if lw <= maxw or s <= (min_size or size * 0.7):
                break
            s -= 0.5
        if lw > maxw + 0.5:
            PROBLEMAS.append("%s: '%s' passou da largura (%.0f > %.0f)" % (nome, txt, lw, maxw))
        checar_glifos(txt, f, nome)
        dx = {"left": 0, "center": (maxw - lw) / 2, "right": maxw - lw}[align]
        px = (x + dx) * S
        base = y * S + f.getmetrics()[0]          # linha de base comum a todas as letras
        for ch in txt:
            self.dt.text((px, base), ch, font=f, fill=cor + (255,), anchor="ls")
            px += f.getlength(ch) + tracking * S
        bb = f.getbbox(txt, anchor="ls")
        self.caixas.append((nome, x + dx, (base + bb[1]) / S, x + dx + lw, (base + bb[3]) / S))
        return lw, s

    def paragrafo(self, nome, x, y, txt, weight, size, cor, maxw, maxh, lh=1.28, min_size=None, align="left",
                  vcenter=False):
        """Bloco que cabe em maxw x maxh; diminui a fonte até caber; acusa se não couber."""
        s = size
        while True:
            f = F(weight, s)
            linhas = quebrar(txt, f, maxw * S)
            alt = len(linhas) * s * lh
            larg = max(f.getlength(l) for l in linhas) / S
            if (alt <= maxh and larg <= maxw) or s <= (min_size or size * 0.75):
                break
            s -= 0.5
        if alt > maxh + 0.5 or larg > maxw + 0.5:
            PROBLEMAS.append("%s: texto não coube (%d linhas, fonte %.1f)" % (nome, len(linhas), s))
        checar_glifos(txt, f, nome)
        y0 = y + (maxh - alt) / 2 if vcenter else y
        for i, l in enumerate(linhas):
            lw = f.getlength(l) / S
            dx = {"left": 0, "center": (maxw - lw) / 2}[align]
            self.dt.text(((x + dx) * S, (y0 + i * s * lh + (s * lh - s) / 2) * S), l, font=f,
                         fill=cor + (255,), anchor="lt")
        self.caixas.append((nome, x, y0, x + maxw, y0 + alt))
        return y0 + alt

    def finalizar(self):
        out = self.base
        out = Image.alpha_composite(out, self.glow.filter(ImageFilter.GaussianBlur(7 * S)))
        out = Image.alpha_composite(out, self.panel)
        a = self.text.split()[3].filter(ImageFilter.GaussianBlur(2.5 * S))
        sombra = Image.new("RGBA", out.size, (0, 0, 0, 0))
        sombra.putalpha(a.point(lambda v: min(255, int(v * 1.7))))
        out = Image.alpha_composite(out, sombra)
        out = Image.alpha_composite(out, self.text)
        return out.convert("RGB")


# ----------------------------------------------------------------------------------------------
# Imagens
# ----------------------------------------------------------------------------------------------
def cover(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def brilho(w, h, cor, alpha):
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., :3] = cor
    arr[..., 3] = (np.clip(1 - r, 0, 1) ** 2 * alpha * 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def mascara_bordas(w, h, esq, dir_, topo, baixo):
    """Máscara 0..255 que esmaece cada borda na largura indicada (px)."""
    xs = np.arange(w, dtype=np.float32)
    ys = np.arange(h, dtype=np.float32)
    mx = np.minimum(np.clip(xs / max(esq, 1), 0, 1), np.clip((w - 1 - xs) / max(dir_, 1), 0, 1))
    my = np.minimum(np.clip(ys / max(topo, 1), 0, 1), np.clip((h - 1 - ys) / max(baixo, 1), 0, 1))
    m = np.outer(my, mx)
    m = m * m * (3 - 2 * m)          # suaviza a rampa
    return Image.fromarray((m * 255).astype(np.uint8), "L")


def recortar_fundo_preto(im, limiar=22):
    """Alfa da personagem: some o preto que encosta nas bordas de cima e dos lados da imagem
    (o preto da roupa, cercado pelo jaleco, fica)."""
    lum = np.asarray(im.convert("L")).astype(np.float32)
    escuro = lum < limiar
    rot, _ = ndimage.label(escuro)
    borda = set(np.unique(rot[0, :])) | set(np.unique(rot[:, 0])) | set(np.unique(rot[:, -1]))
    borda.discard(0)
    fundo = np.isin(rot, list(borda))
    fundo = ndimage.binary_opening(fundo, iterations=2)
    a = Image.fromarray(((~fundo) * 255).astype(np.uint8))
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2.5))
    out = im.convert("RGBA")
    out.putalpha(a)
    return out


def logo_v():
    """Recorta o 'V' do logo original e pinta de rosa."""
    src = np.asarray(Image.open(LOGO_IMG).convert("RGB")).astype(np.float32)
    crop = src[234:359, 65:215]
    a = np.clip((np.maximum(crop[..., 1], crop[..., 2]) - 40) / 110.0, 0, 1)
    rgb = np.zeros_like(crop)
    t = np.linspace(0, 1, crop.shape[0])[:, None]
    for c in range(3):
        rgb[..., c] = PINK_L[c] * (1 - t) + PINK[c] * t
    im = Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), "RGBA")
    return im.crop(im.getbbox())


def frasco(foto, altura):
    """Recorta o frasco da foto padronizada (fundo preto) com bordas suaves; o preto vira transparente."""
    im = Image.open(os.path.join(FOTOS, foto)).convert("RGB")
    im = im.crop((215, 180, 585, 975))
    k = altura * S / im.height
    im = im.resize((round(im.width * k), round(altura * S)), Image.LANCZOS)
    mask = Image.new("L", im.size, 0)
    pad = im.width * 0.06
    ImageDraw.Draw(mask).rounded_rectangle([pad, im.height * 0.01, im.width - pad, im.height * 0.985],
                                           radius=im.width * 0.16, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(im.width * 0.03))
    lum = np.asarray(im.convert("L")).astype(np.float32)
    a = (np.asarray(mask).astype(np.float32) / 255.0) * np.clip((lum - 6) / 26.0, 0, 1)
    im = im.convert("RGBA")
    im.putalpha(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0 * S)))
    return im


def colar(base, im, x, y, mask=None, opacidade=1.0):
    """Cola RGBA em coordenadas lógicas."""
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    if mask is not None:
        a = np.asarray(im.split()[3]).astype(np.float32) * (np.asarray(mask).astype(np.float32) / 255.0)
        im.putalpha(Image.fromarray(a.astype(np.uint8)))
    if opacidade < 1:
        im.putalpha(im.split()[3].point(lambda v: int(v * opacidade)))
    camada = Image.new("RGBA", base.size, (0, 0, 0, 0))
    camada.paste(im, (round(x * S), round(y * S)))
    return Image.alpha_composite(base, camada)


# ----------------------------------------------------------------------------------------------
# Composição
# ----------------------------------------------------------------------------------------------
def montar(d):
    # fundo da IA, escurecido para o texto ler bem
    fundo = cover(Image.open(ilustracao(d["fundo"], "fundo")).convert("RGB"), W * S, H * S)
    fundo = Image.fromarray((np.asarray(fundo).astype(np.float32) * 0.62).astype(np.uint8)).convert("RGBA")
    fundo = Image.alpha_composite(fundo, Image.new("RGBA", fundo.size, (6, 0, 6, 70)))
    fundo = colar(fundo, brilho(560 * S, 520 * S, PINK, 0.30), 260, 30)        # atrás do título
    fundo = colar(fundo, brilho(420 * S, 560 * S, PINK, 0.35), 690, 40)        # atrás do frasco

    # personagem (fundo preto da imagem some nas bordas esmaecidas)
    dra = Image.open(ilustracao(d["personagem"], "personagem")).convert("RGB")
    dra = recortar_fundo_preto(dra.crop((0, 30, dra.width, dra.height - 40)))
    alt = 470
    larg = round(dra.width * alt / dra.height)
    dra = dra.resize((larg * S, alt * S), Image.LANCZOS)
    fundo = colar(fundo, brilho(larg * S, alt * S, PINK, 0.25), 18, 108)
    fundo = colar(fundo, dra, 18, 108, mask=mascara_bordas(larg * S, alt * S, 2, 2, 2, 80 * S))

    # frasco (foto real) + reflexo
    fr = frasco(d["foto"], 440)
    fx = 742 + (300 - fr.width / S) / 2
    fy = 96
    refl = fr.transpose(Image.FLIP_TOP_BOTTOM).crop((0, 0, fr.width, round(fr.height * 0.18)))
    refl_m = mascara_bordas(refl.width, refl.height, 1, 1, 1, refl.height)
    refl_m = refl_m.point(lambda v: int(v * 0.22))
    fundo = colar(fundo, refl, fx, fy + fr.height / S + 2, mask=refl_m)
    fundo = colar(fundo, fr, fx, fy)

    t = Tela(fundo)

    # moldura neon
    t.box(14, 14, W - 14, H - 14, r=26, fill=None, borda=PINK, w=2.4)

    # logo
    v = logo_v()
    vh = 44
    v = v.resize((round(v.width * vh * S / v.height), vh * S), Image.LANCZOS)
    t.panel.alpha_composite(v, (44 * S, 40 * S))
    t.dg.bitmap((44 * S, 40 * S), v.split()[3], fill=PINK + (150,))
    vx = 44 + v.width / S + 12
    t.linha_txt("logo1", vx, 41, "VANGUARD", "Bold", 21, WHITE, 200, tracking=2.5)
    t.linha_txt("logo2", vx, 67, "LABS", "SemiBold", 15, PINK_L, 200, tracking=5)

    # título central
    cx0, cw = d.get("coluna_titulo", [372, 352])     # [x, largura]; nome longo pode alargar
    ts = 104
    while ts > 40 and F("Black", ts).getlength(d["nome"]) / S > cw:
        ts -= 0.5
    ty = 128 + (104 - ts) * 0.55          # nome longo fica menor: desce para centralizar no espaço
    _, ts = t.linha_txt("titulo", cx0, ty, d["nome"], "Black", ts, WHITE, cw, align="center", min_size=40)
    ft = F("Black", ts)
    t.dg.text(((cx0 + cw / 2) * S, ty * S + ft.getmetrics()[0]), d["nome"], font=ft, fill=PINK + (230,), anchor="ms")
    t.linha_txt("subtitulo", cx0, 262, d["subtitulo"], "Bold", 30, PINK, cw, align="center", tracking=3,
                min_size=18)
    t.linha_txt("mg", cx0, 306, d["mg"], "SemiBold", 22, GREY, cw, align="center", tracking=6)
    # selo "COMO UTILIZAR?"
    t.box(cx0 + 26, 372, cx0 + cw - 26, 432, r=30, fill=(40, 4, 30, 230), borda=PINK, w=2)
    t.linha_txt("chamada", cx0 + 26, 389, d["chamada"], "ExtraBold", 26, WHITE, cw - 52, align="center", tracking=1.5)
    # fio decorativo
    t.dp.line([(cx0 + 70) * S, 468 * S, (cx0 + cw - 70) * S, 468 * S], fill=PINK + (150,), width=S)
    t.paragrafo("intro", cx0 + 10, 484, "Guia rápido de reconstituição e armazenamento.", "Medium", 17, GREY,
                cw - 20, 50, align="center")

    # cartões 2x2
    gx, gy, gap = 34, 590, 18
    cwid = (W - 2 * gx - gap) / 2
    chei = 392
    for i, c in enumerate(d["cards"]):
        x0 = gx + (i % 2) * (cwid + gap)
        y0 = gy + (i // 2) * (chei + gap)
        cartao(t, c, x0, y0, cwid, chei)

    # rodapé
    fy0 = 1404
    t.dp.line([60 * S, fy0 * S, (W - 60) * S, fy0 * S], fill=PINK + (120,), width=S)
    v2 = logo_v()
    v2 = v2.resize((round(v2.width * 52 * S / v2.height), 52 * S), Image.LANCZOS)
    t.panel.alpha_composite(v2, (52 * S, (fy0 + 26) * S))
    t.dg.bitmap((52 * S, (fy0 + 26) * S), v2.split()[3], fill=PINK + (150,))
    lx = 52 + v2.width / S + 12
    t.linha_txt("rod_logo1", lx, fy0 + 28, "VANGUARD", "Bold", 19, WHITE, 170, tracking=2)
    t.linha_txt("rod_logo2", lx, fy0 + 54, "LABS", "SemiBold", 14, PINK_L, 170, tracking=5)

    ix0, ix1 = 330, W - 40
    n = len(d["rodape_icones"])
    passo = (ix1 - ix0) / n
    for k, (ic, rot) in enumerate(d["rodape_icones"]):
        cx = ix0 + passo * (k + 0.5)
        t.icone_circulo(ic, cx, fy0 + 42, 25, 24)
        t.linha_txt("rod_" + rot, cx - passo / 2 + 4, fy0 + 76, rot, "Bold", 13, WHITE, passo - 8, align="center",
                    tracking=1)

    t.linha_txt("lema", 40, fy0 + 118, d["lema"], "Bold", 20, PINK, W - 80, align="center", tracking=3)
    t.linha_txt("aviso", 40, fy0 + 160, d["aviso"], "Medium", 15, GREY, W - 80, align="center")

    checar_sobreposicao(t.caixas)
    return t.finalizar()


def cartao(t, c, x0, y0, w, h):
    x1, y1 = x0 + w, y0 + h
    # textura da IA no canto superior direito, esmaecida
    if c.get("arte"):
        aw, ah = round(w * 0.56), 170
        arte = cover(Image.open(ilustracao(c["arte"], "card" + str(int(c["num"])))).convert("RGB"), aw * S, ah * S)
        m = mascara_bordas(aw * S, ah * S, int(aw * S * 0.75), 14 * S, 14 * S, int(ah * S * 0.7))
        t.base = colar(t.base, arte, x1 - aw - 3, y0 + 3, mask=m, opacidade=0.55)
    t.box(x0, y0, x1, y1, r=18, fill=(12, 2, 12, 150), borda=PINK, w=2)

    # número + título
    t.linha_txt("c%s_num" % c["num"], x0 + 22, y0 + 20, c["num"], "Black", 44, PINK, 70)
    t.linha_txt("c%s_tit" % c["num"], x0 + 94, y0 + 22, c["titulo"], "ExtraBold", 27, WHITE, w - 116, min_size=20)
    t.linha_txt("c%s_sub" % c["num"], x0 + 94, y0 + 56, c["subtitulo"], "Bold", 16, PINK_L, w - 116, tracking=1.5)
    t.dp.line([(x0 + 22) * S, (y0 + 90) * S, (x1 - 22) * S, (y0 + 90) * S], fill=PINK + (110,), width=S)

    itens = c["itens"]
    topo = y0 + 104
    fim = y1 - (88 if c.get("destaque") else 14)
    passo = (fim - topo) / len(itens)
    for k, (ic, txt) in enumerate(itens):
        cy = topo + passo * (k + 0.5)
        t.icone_circulo(ic, x0 + 46, cy, 21, 19)
        t.paragrafo("c%s_i%d" % (c["num"], k), x0 + 80, cy - passo / 2 + 4, txt, "Medium", 19, WHITE,
                    w - 80 - 20, passo - 8, lh=1.25, min_size=16, vcenter=True)

    if c.get("destaque"):
        bx0, by0, bx1, by1 = x0 + 18, y1 - 82, x1 - 18, y1 - 16
        t.box(bx0, by0, bx1, by1, r=12, fill=(120, 10, 78, 200), borda=PINK_L, w=1.6, glow=True)
        t.paragrafo("c%s_dest" % c["num"], bx0 + 14, by0 + 4, c["destaque"], "ExtraBold", 16, WHITE,
                    bx1 - bx0 - 28, by1 - by0 - 8, lh=1.2, min_size=13, align="center", vcenter=True)


def checar_sobreposicao(caixas):
    for i in range(len(caixas)):
        for j in range(i + 1, len(caixas)):
            a, b = caixas[i], caixas[j]
            if a[1] < b[3] - 1 and b[1] < a[3] - 1 and a[2] < b[4] - 1 and b[2] < a[4] - 1:
                PROBLEMAS.append("sobreposição: %s x %s" % (a[0], b[0]))


def main():
    global USAR_COMFY
    USAR_COMFY = "--comfy" in sys.argv[2:]
    if len(sys.argv) < 2:
        raise SystemExit("uso: python gerar_infografico.py dados/<produto>.json")
    caminho = sys.argv[1]
    if not os.path.isabs(caminho):
        caminho = os.path.join(HERE, caminho) if not os.path.exists(caminho) else caminho
    with open(caminho, encoding="utf-8") as fp:
        d = json.load(fp)
    img = montar(d).resize((W, H), Image.LANCZOS)
    os.makedirs(SAIDA, exist_ok=True)
    png = os.path.join(SAIDA, d["saida"] + ".png")
    jpg = os.path.join(SAIDA, d["saida"] + ".jpg")
    img.save(png, optimize=True)
    img.save(jpg, quality=90, optimize=True, progressive=True)
    print("OK:", png, img.size)
    print("OK:", jpg)
    if PROBLEMAS:
        print("\nATENCAO - revise antes de usar:")
        for p in PROBLEMAS:
            print("  -", p)
        sys.exit(2)


if __name__ == "__main__":
    main()
