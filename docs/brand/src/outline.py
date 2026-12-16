"""Shape a word in a variable font at given axis values and return its glyph outlines
as SVG path data (y down, baseline at 0), plus per-glyph boxes and advances."""
import io, json, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen


def outline(font_path, text, axes, size=1000, tracking=0.0):
    tt = TTFont(font_path)
    inst = instantiateVariableFont(tt, axes) if 'fvar' in tt else tt
    buf = io.BytesIO(); inst.flavor = None; inst.save(buf)
    data = buf.getvalue()
    face = hb.Face(data); f = hb.Font(face)
    upem = face.upem
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(f, b, {'kern': True, 'liga': True})
    tt2 = TTFont(io.BytesIO(data)); gs = tt2.getGlyphSet(); order = tt2.getGlyphOrder()
    k = size / upem
    x = 0; glyphs = []
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        name = order[info.codepoint]
        sp = SVGPathPen(gs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
        ox = x + pos.x_offset * k
        tp = TransformPen(sp, (k, 0, 0, -k, ox, -pos.y_offset * k))
        gs[name].draw(tp)
        bp = BoundsPen(gs); gs[name].draw(bp)
        xmin, ymin, xmax, ymax = bp.bounds or (0, 0, 0, 0)
        glyphs.append({'name': name, 'd': sp.getCommands(), 'x': ox,
                       'box': [ox + xmin * k, -ymax * k, ox + xmax * k, -ymin * k], 'adv': pos.x_advance * k})
        x += pos.x_advance * k + tracking * size
    return {'glyphs': glyphs, 'width': x - tracking * size, 'upem': upem}


if __name__ == '__main__':
    font, text, axes = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
    tracking = float(sys.argv[4]) if len(sys.argv) > 4 else 0
    print(json.dumps(outline(font, text, axes, tracking=tracking)))
