"""Converte PDFs do Melhor Envio (4x6 ou A4) em paginas 100x150 mm para a termica.

Uso: python etiqueta.py [arquivo.pdf ...]   (sem argumento: PDF mais recente em Downloads)
Vetor preservado (show_pdf_page com clip), sem rasterizar.
"""
import glob
import os
import sys

import pymupdf

MM = 72 / 25.4
W, H = 100 * MM, 150 * MM
MARGEM = 3 * MM
# A4 do Melhor Envio: etiqueta e DACE lado a lado (pt, origem no topo)
QUADROS_A4 = [pymupdf.Rect(12.2, 23.5, 293.5, 411.2), pymupdf.Rect(301.0, 23.5, 582.2, 410.5)]


class LayoutInesperado(Exception):
    pass


def _perto(a, b, tol=3):
    return abs(a - b) <= tol


def caixa_conteudo(page, area=None):
    """Uniao de texto, imagens e desenhos visiveis (ignora fundo branco gigante)."""
    area = area or page.rect
    textos = [pymupdf.Rect(b[:4]) for b in page.get_text("blocks") if b[4].strip()]
    graf = [pymupdf.Rect(i["bbox"]) for i in page.get_image_info()]
    for d in page.get_drawings():
        r = pymupdf.Rect(d["rect"])
        if d.get("fill") in (None, (1.0, 1.0, 1.0)) and d.get("color") in (None, (1.0, 1.0, 1.0)):
            continue  # branco sobre branco (fundo da pagina) nao e conteudo
        graf.append(r + (-0.5, -0.5, 0.5, 0.5))  # espessura do traco
    graf = [r & area for r in graf if r.intersects(area)]
    caixa = pymupdf.Rect()  # vazio
    for r in graf:
        caixa = r if caixa.is_empty else caixa | r
    # cabecalho/rodape do navegador (titulo, URL, data) ficam fora da moldura: so conta texto dentro dela
    for r in textos:
        if r.intersects(area) and (caixa.is_empty or r.intersects(caixa + (-2, -2, 2, 2))):
            caixa = (r & area) if caixa.is_empty else caixa | (r & area)
    return caixa


def recortes(page):
    """Lista de (pagina, retangulo) a diagramar; levanta LayoutInesperado."""
    w, h = page.rect.width, page.rect.height
    if (_perto(w, 288) and _perto(h, 432)) or (_perto(w, 432) and _perto(h, 288)):
        caixa = caixa_conteudo(page)
        if caixa.is_empty:
            raise LayoutInesperado("pagina %d sem conteudo" % (page.number + 1))
        return [(page, caixa)]
    if _perto(w, 596, 2) and _perto(h, 842, 2):
        bordas = [pymupdf.Rect(d["rect"]) for d in page.get_drawings()]
        saida = []
        for q in QUADROS_A4:
            if not any(_perto(b.x0, q.x0, 1) and _perto(b.y0, q.y0, 1) and _perto(b.x1, q.x1, 1) and _perto(b.y1, q.y1, 1) for b in bordas):
                raise LayoutInesperado("A4 sem os quadros esperados (layout mudou?)")
            saida.append((page, q + (-0.5, -0.5, 0.5, 0.5)))
        return saida
    raise LayoutInesperado("pagina %d com tamanho inesperado (%.0fx%.0f pt)" % (page.number + 1, w, h))


def diagrama(caixa):
    """Escala, giro e retangulo de destino (centralizado, margem de 3 mm)."""
    aw, ah = W - 2 * MARGEM, H - 2 * MARGEM
    s0 = min(aw / caixa.width, ah / caixa.height)
    s90 = min(aw / caixa.height, ah / caixa.width)
    giro = 90 if s90 > s0 * 1.05 else 0
    s = s90 if giro else s0
    dw, dh = (caixa.height, caixa.width) if giro else (caixa.width, caixa.height)
    dw, dh = dw * s, dh * s
    x, y = (W - dw) / 2, (H - dh) / 2
    return s, giro, pymupdf.Rect(x, y, x + dw, y + dh)


def converter(entrada):
    saida = os.path.splitext(entrada)[0] + " - 10x15.pdf"
    src = pymupdf.open(entrada)
    if src.page_count == 0:
        raise LayoutInesperado("PDF vazio")
    itens = [r for p in src for r in recortes(p)]
    out = pymupdf.open()
    for page, caixa in itens:
        s, giro, dest = diagrama(caixa)
        if not 0.3 < s < 4:
            raise LayoutInesperado("escala estranha (%.2f) na pagina %d" % (s, page.number + 1))
        nova = out.new_page(width=W, height=H)
        nova.show_pdf_page(dest, src, page.number, clip=caixa, rotate=giro, keep_proportion=False)
    out.save(saida)
    out.close()
    src.close()
    return saida, len(itens)


def mais_recente():
    arqs = glob.glob(os.path.join(os.path.expanduser("~"), "Downloads", "MELHOR ENVIO*.pdf"))
    arqs = [a for a in arqs if not a.endswith(" - 10x15.pdf")]
    if not arqs:
        sys.exit("Nenhum PDF 'MELHOR ENVIO' na pasta Downloads. Arraste o PDF para o atalho.")
    a = max(arqs, key=os.path.getmtime)
    if input("Usar o PDF mais recente?\n  %s\n[S/N] " % os.path.basename(a)).strip().lower() not in ("s", "sim"):
        sys.exit("Cancelado.")
    return [a]


def main(args):
    abrir = "--nao-abrir" not in args
    arqs = [a for a in args if a != "--nao-abrir"] or mais_recente()
    erros, ultimo = 0, None
    for a in arqs:
        try:
            ultimo, n = converter(a)
            print("OK: %s (%d etiqueta(s))" % (os.path.basename(ultimo), n))
        except (LayoutInesperado, pymupdf.FileDataError, pymupdf.FileNotFoundError, OSError) as e:
            erros += 1
            print("ERRO em %s: %s. Nenhuma etiqueta gerada para este arquivo." % (os.path.basename(a), e))
    if ultimo and abrir:
        print('\nNo dialogo de impressao escolha a impressora LABEL, tamanho do papel 100x150 mm,\n'
              'escala "Tamanho real"/100% e margens "Nenhuma". Nao use "Ajustar a pagina".')
        os.startfile(ultimo)
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
