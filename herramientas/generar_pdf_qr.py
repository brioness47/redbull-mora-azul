"""Genera los PDF imprimibles con los QR por canal.

Uso (necesita: pip install pymupdf qrcode):
    python herramientas/generar_pdf_qr.py

Salida:
    qr/QR_carteles.pdf  -> 1 cartel tamaño carta por canal
    qr/QR_volantes.pdf  -> 4 volantes por hoja carta (una hoja por canal), para recortar
"""
from pathlib import Path

import fitz  # PyMuPDF
import qrcode
from qrcode.constants import ERROR_CORRECT_M

BASE = "https://moraazul.insforge.site"
RAIZ = Path(__file__).resolve().parent.parent
OUT = RAIZ / "qr"
LATA = RAIZ / "herramientas" / "lata-alta.png"

CANALES = [
    ("grupos", "Grupos estudiantiles"),
    ("campus", "Campus"),
    ("life", "Clases LiFE"),
    ("evento", "Eventos"),
]

FUENTES = {
    "din": "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf",
    "arial": "/System/Library/Fonts/Supplemental/Arial.ttf",
    "arialb": "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
}


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


MORADO = rgb("4B2C7B")
MORADO_OSC = rgb("3B1D72")
ETIQUETA = rgb("523382")
AZUL_OSC = rgb("123574")
MARINO = rgb("081F3B")
TEXTO_2 = rgb("203256")
TEXTO_3 = rgb("4A5670")
QR_COLOR = rgb("2A1458")
BLANCO = (1, 1, 1)
CLARO = rgb("C9D3E6")
GRIS = rgb("C9CFDB")


def url(src):
    return f"{BASE}/?src={src}" if src else f"{BASE}/"


def matriz(texto):
    qr = qrcode.QRCode(error_correction=ERROR_CORRECT_M, border=0, box_size=1)
    qr.add_data(texto)
    qr.make(fit=True)
    return qr.get_matrix()


def dibujar_qr(page, rect, texto):
    """QR vectorial (sin pixelado) con zona de silencio de 4 módulos."""
    m = matriz(texto)
    n = len(m)
    total = n + 8
    lado = min(rect.width, rect.height)
    mod = lado / total
    x0 = rect.x0 + (rect.width - lado) / 2 + 4 * mod
    y0 = rect.y0 + (rect.height - lado) / 2 + 4 * mod
    page.draw_rect(fitz.Rect(rect.x0 + (rect.width - lado) / 2, rect.y0 + (rect.height - lado) / 2,
                             rect.x0 + (rect.width + lado) / 2, rect.y0 + (rect.height + lado) / 2),
                   color=None, fill=BLANCO)
    shape = page.new_shape()
    for fila, valores in enumerate(m):
        col = 0
        while col < n:
            if valores[col]:
                ini = col
                while col < n and valores[col]:
                    col += 1
                shape.draw_rect(fitz.Rect(x0 + ini * mod, y0 + fila * mod, x0 + col * mod, y0 + (fila + 1) * mod + 0.02))
            else:
                col += 1
    shape.finish(color=None, fill=QR_COLOR, width=0)
    shape.commit()


def preparar(page):
    for nombre, ruta in FUENTES.items():
        page.insert_font(fontname=nombre, fontfile=ruta)


def texto(page, x, y, s, fuente, tam, color, centro=None, derecha=None):
    f = fitz.Font(fontfile=FUENTES[fuente])
    ancho = f.text_length(s, fontsize=tam)
    if centro is not None:
        x = centro - ancho / 2
    if derecha is not None:
        x = derecha - ancho
    page.insert_text((x, y), s, fontname=fuente, fontsize=tam, color=color)
    return ancho


def caja(page, rect, s, fuente, tam, color, align=0, interlineado=1.25):
    return page.insert_textbox(rect, s, fontname=fuente, fontsize=tam, color=color, align=align, lineheight=interlineado)


def cartel(doc, src, nombre):
    W, H = fitz.paper_size("letter")
    page = doc.new_page(width=W, height=H)
    preparar(page)
    M = 43

    # Banda superior
    page.draw_rect(fitz.Rect(0, 0, W, 44), color=None, fill=MORADO_OSC)
    texto(page, M, 27.5, "PROYECTO ACADÉMICO DEL TEC", "arialb", 10.5, BLANCO)
    texto(page, 0, 27.5, "EQUIPO 1", "arialb", 10.5, BLANCO, derecha=W - M)

    # Etiqueta
    et = "EDICIÓN LIMITADA · PROPUESTA"
    ancho = fitz.Font(fontfile=FUENTES["arialb"]).text_length(et, fontsize=10)
    page.draw_rect(fitz.Rect(M, 70, M + ancho + 18, 92), color=None, fill=ETIQUETA)
    texto(page, M + 9, 85, et, "arialb", 10, BLANCO)

    # Título
    texto(page, M, 152, "¿TE LATE UN RED BULL", "din", 60, MORADO)
    texto(page, M, 210, "SABOR MORA AZUL?", "din", 60, AZUL_OSC)
    texto(page, M, 242, "Danos tu opinión en 1 minuto. Es anónima.", "arial", 17, TEXTO_2)

    # Marco con QR
    marco = fitz.Rect(M, 264, M + 330, 264 + 374)
    page.draw_rect(marco, color=MORADO, width=4.5, radius=0.05)
    dibujar_qr(page, fitz.Rect(marco.x0 + 8, marco.y0 + 8, marco.x1 - 8, marco.y0 + 8 + 314), url(src))
    texto(page, 0, marco.y1 - 16, "ESCANÉAME CON TU CÁMARA", "din", 25, MORADO_OSC, centro=(marco.x0 + marco.x1) / 2)

    # Lata
    alto = 420
    ancho_lata = alto * 439 / 1149
    cx = (marco.x1 + W - M) / 2
    page.insert_image(fitz.Rect(cx - ancho_lata / 2, 228, cx + ancho_lata / 2, 228 + alto), filename=str(LATA))

    texto(page, M, 668, url(src).replace("https://", ""), "arial", 13, TEXTO_2)

    # Pie
    page.draw_rect(fitz.Rect(0, H - 76, W, H), color=None, fill=MARINO)
    caja(page, fitz.Rect(M, H - 62, W - M - 150, H - 10),
         "Proyecto académico del Tec con Red Bull como socio formador. No es un sitio oficial de Red Bull "
         "ni vende productos: mide el interés por un sabor que todavía no existe.",
         "arial", 8.5, CLARO)
    texto(page, 0, H - 22, f"Canal: {nombre}", "arialb", 8.5, BLANCO, derecha=W - M)


def volante(page, r, src, nombre):
    cx = (r.x0 + r.x1) / 2
    et = "PROYECTO ACADÉMICO DEL TEC"
    ancho = fitz.Font(fontfile=FUENTES["arialb"]).text_length(et, fontsize=7)
    page.draw_rect(fitz.Rect(cx - ancho / 2 - 7, r.y0 + 20, cx + ancho / 2 + 7, r.y0 + 35), color=None, fill=ETIQUETA)
    texto(page, 0, r.y0 + 30.3, et, "arialb", 7, BLANCO, centro=cx)
    texto(page, 0, r.y0 + 64, "¿TE LATE UN RED BULL", "din", 25, MORADO, centro=cx)
    texto(page, 0, r.y0 + 88, "SABOR MORA AZUL?", "din", 25, AZUL_OSC, centro=cx)
    texto(page, 0, r.y0 + 105, "Opina en 1 minuto. Es anónima.", "arial", 10, TEXTO_2, centro=cx)
    lado = 196
    marco = fitz.Rect(cx - lado / 2 - 5, r.y0 + 115, cx + lado / 2 + 5, r.y0 + 115 + lado + 10)
    page.draw_rect(marco, color=MORADO, width=3, radius=0.06)
    dibujar_qr(page, fitz.Rect(marco.x0 + 5, marco.y0 + 5, marco.x1 - 5, marco.y1 - 5), url(src))
    texto(page, 0, marco.y1 + 22, "ESCANÉAME", "din", 19, MORADO_OSC, centro=cx)
    texto(page, 0, r.y1 - 14, f"No es un sitio oficial de Red Bull · Canal: {nombre}", "arial", 6.5, TEXTO_3, centro=cx)


def volantes(doc, src, nombre):
    W, H = fitz.paper_size("letter")
    page = doc.new_page(width=W, height=H)
    preparar(page)
    mitad_x, mitad_y = W / 2, H / 2
    # Líneas de corte
    page.draw_line((mitad_x, 0), (mitad_x, H), color=GRIS, width=0.6, dashes="[4 3] 0")
    page.draw_line((0, mitad_y), (W, mitad_y), color=GRIS, width=0.6, dashes="[4 3] 0")
    for x0, y0 in [(0, 0), (mitad_x, 0), (0, mitad_y), (mitad_x, mitad_y)]:
        volante(page, fitz.Rect(x0, y0, x0 + mitad_x, y0 + mitad_y), src, nombre)


def main():
    OUT.mkdir(exist_ok=True)
    doc = fitz.open()
    for src, nombre in CANALES:
        cartel(doc, src, nombre)
    doc.set_metadata({"title": "QR carteles · Red Bull sabor mora azul", "author": "Equipo 1"})
    doc.save(OUT / "QR_carteles.pdf", garbage=4, deflate=True)

    doc = fitz.open()
    for src, nombre in CANALES:
        volantes(doc, src, nombre)
    doc.set_metadata({"title": "QR volantes · Red Bull sabor mora azul", "author": "Equipo 1"})
    doc.save(OUT / "QR_volantes.pdf", garbage=4, deflate=True)
    print("✓ qr/QR_carteles.pdf y qr/QR_volantes.pdf")


if __name__ == "__main__":
    main()
