"""python -I test_etiqueta.py  (PDF sintetico, sem dados reais)"""
import os
import tempfile

import pymupdf

import etiqueta as e

with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, "sint.pdf")
    doc = pymupdf.open()
    pg = doc.new_page(width=288, height=432)  # 4x6 pol
    pg.draw_rect(pymupdf.Rect(0, 0, 288, 432), fill=(1, 1, 1), color=None)  # fundo branco
    pg.draw_rect(pymupdf.Rect(150, 20, 270, 200), color=(0, 0, 0), width=1)  # fora do centro
    pg.insert_text((160, 100), "TESTE")
    # cabecalho/rodape como o Chrome imprime: texto a esquerda e a direita na mesma linha
    pg.insert_text((2, 9), "MELHOR ENVIO - teste", fontsize=8); pg.insert_text((230, 9), "https://x", fontsize=8)
    pg.insert_text((2, 428), "1 of 2", fontsize=8); pg.insert_text((220, 428), "21/12/2026", fontsize=8)
    pg2 = doc.new_page(width=288, height=432)  # conteudo largo: deve girar
    pg2.draw_rect(pymupdf.Rect(20, 300, 280, 360), color=(0, 0, 0), width=1)
    doc.save(p)
    saida, n = e.converter(p)
    out = pymupdf.open(saida)
    assert n == 2 and out.page_count == 2
    m = e.MARGEM - 0.01
    for pag in out:
        assert abs(pag.rect.width - 100 * e.MM) < 0.01 and abs(pag.rect.height - 150 * e.MM) < 0.01
        c = e.caixa_conteudo(pag)
        assert c.x0 >= m and c.y0 >= m and c.x1 <= pag.rect.width - m and c.y1 <= pag.rect.height - m, c
        assert abs((c.x0 + c.x1) / 2 - pag.rect.width / 2) < 1 and abs((c.y0 + c.y1) / 2 - pag.rect.height / 2) < 1, c
    out.close()
    # pagina vazia e tamanho estranho devem ser recusados
    for tam in [(288, 432), (300, 300)]:
        v = pymupdf.open(); v.new_page(width=tam[0], height=tam[1]); v.save(os.path.join(d, "v.pdf"))
        try:
            e.converter(os.path.join(d, "v.pdf")); raise SystemExit("deveria recusar %s" % (tam,))
        except e.LayoutInesperado:
            pass
print("OK: todos os testes passaram")
