import zipfile, json, sys
import xml.etree.ElementTree as ET

NS = {'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'a': 'http://schemas.openxmlformats.org/drawingml/2006/main'}
BASE = 'D:/BaiduNetdiskDownload/50套序言简历模板（PPT+WORD格式）-2026版/50套-序言简历模板/PPT格式/简历%03d.pptx'
KEYS = ['实习经历', '项目经历', '教育背景', '教育经历', '技能', '自我评价', '校园', '荣誉', '证书', '工作经历', '个人简介', '基本信息', '求职意向', '获奖']
EMU = 12700.0

def apply_mods(hexv, el):
    r, g, b = int(hexv[0:2], 16) / 255, int(hexv[2:4], 16) / 255, int(hexv[4:6], 16) / 255
    for m in el:
        tag = m.tag.split('}')[-1]
        v = int(m.get('val')) / 100000
        if tag == 'lumMod':
            r, g, b = [min(1, c * v) for c in (r, g, b)]
        elif tag == 'lumOff':
            r, g, b = [min(1, c + v) for c in (r, g, b)]
        elif tag == 'shade':
            r, g, b = [c * v for c in (r, g, b)]
        elif tag == 'tint':
            r, g, b = [c * v + (1 - v) for c in (r, g, b)]
    return '%02X%02X%02X' % (round(r * 255), round(g * 255), round(b * 255))

def resolve_color(el, theme, clrmap):
    if el is None:
        return None
    s = el.find('a:srgbClr', NS)
    if s is not None:
        return apply_mods(s.get('val'), s)
    sc = el.find('a:schemeClr', NS)
    if sc is not None:
        name = clrmap.get(sc.get('val'), sc.get('val'))
        base = theme.get(name)
        if base:
            return apply_mods(base, sc)
        return 'scheme:' + name
    return None

out = {}
for n in range(1, 26):
    zf = zipfile.ZipFile(BASE % n)
    theme = {}
    t = ET.fromstring(zf.read('ppt/theme/theme1.xml'))
    for c in t.find('.//a:clrScheme', NS):
        v = c[0]
        theme[c.tag.split('}')[-1]] = v.get('val') or v.get('lastClr')
    clrmap = {}
    try:
        m = ET.fromstring(zf.read('ppt/slideMasters/slideMaster1.xml'))
        cm = m.find('p:clrMap', NS)
        if cm is not None:
            clrmap = dict(cm.attrib)
    except KeyError:
        pass
    pres = ET.fromstring(zf.read('ppt/presentation.xml'))
    sz = pres.find('p:sldSz', NS)
    pw = int(sz.get('cx')) / EMU if sz is not None else 720
    root = ET.fromstring(zf.read('ppt/slides/slide1.xml'))
    shapes = []

    def walk(node, dx, dy):
        for child in node:
            tag = child.tag.split('}')[-1]
            if tag == 'sp':
                spPr = child.find('p:spPr', NS)
                x = y = w = h = None
                geom = fill = ln = None
                if spPr is not None:
                    xf = spPr.find('a:xfrm', NS)
                    if xf is not None:
                        off, ext = xf.find('a:off', NS), xf.find('a:ext', NS)
                        if off is not None:
                            x, y = int(off.get('x')) / EMU + dx, int(off.get('y')) / EMU + dy
                        if ext is not None:
                            w, h = int(ext.get('cx')) / EMU, int(ext.get('cy')) / EMU
                    g = spPr.find('a:prstGeom', NS)
                    if g is not None:
                        geom = g.get('prst')
                    fill = resolve_color(spPr.find('a:solidFill', NS), theme, clrmap)
                    lnEl = spPr.find('a:ln', NS)
                    if lnEl is not None:
                        ln = resolve_color(lnEl.find('a:solidFill', NS), theme, clrmap)
                texts = [tt.text or '' for tt in child.iter('{%s}t' % NS['a'])]
                text = ''.join(texts).strip()
                runs = []
                for r in child.iter('{%s}r' % NS['a']):
                    rPr = r.find('a:rPr', NS)
                    ri = {}
                    if rPr is not None:
                        if rPr.get('sz'):
                            ri['sz'] = int(rPr.get('sz')) // 100
                        if rPr.get('b'):
                            ri['b'] = rPr.get('b')
                        ri['color'] = resolve_color(rPr.find('a:solidFill', NS), theme, clrmap)
                    runs.append(ri)
                algn = None
                pPr = child.find('.//a:pPr', NS)
                if pPr is not None:
                    algn = pPr.get('algn')
                shapes.append({'text': text, 'x': x, 'y': y, 'w': w, 'h': h, 'geom': geom, 'fill': fill, 'ln': ln, 'runs': runs, 'algn': algn})
            elif tag == 'grpSp':
                xf = child.find('p:grpSpPr/a:xfrm', NS)
                ndx, ndy = dx, dy
                if xf is not None:
                    off, chOff = xf.find('a:off', NS), xf.find('a:chOff', NS)
                    if off is not None and chOff is not None:
                        ndx = dx + (int(off.get('x')) - int(chOff.get('x'))) / EMU
                        ndy = dy + (int(off.get('y')) - int(chOff.get('y'))) / EMU
                walk(child, ndx, ndy)

    walk(root.find('p:cSld/p:spTree', NS), 0, 0)
    secs = []
    for s in shapes:
        if not s['text'] or len(s['text']) > 14:
            continue
        if not any(k in s['text'] for k in KEYS):
            continue
        bands = []
        for f in shapes:
            if f['text'] or not f['fill'] or f['x'] is None or s['x'] is None:
                continue
            if f['h'] and f['h'] > 60:
                continue
            if (f['x'] - 6 <= s['x'] + (s['w'] or 80) and f['x'] + f['w'] >= s['x'] - 6
                    and f['y'] - 8 <= s['y'] + (s['h'] or 16) and f['y'] + f['h'] >= s['y'] - 8):
                bands.append({'fill': f['fill'], 'geom': f['geom'], 'w': round(f['w'], 1), 'h': round(f['h'], 1), 'x': round(f['x'], 1), 'relW': round(f['w'] / pw, 2)})
        eng = None
        for o in shapes:
            if o is s or not o['text'] or o['y'] is None or s['y'] is None:
                continue
            if abs(o['y'] - s['y']) < 4 and all(ord(c) < 128 for c in o['text']) and len(o['text']) > 2:
                eng = {'text': o['text'], 'sz': o['runs'][0].get('sz') if o['runs'] else None, 'algn': o['algn'], 'color': o['runs'][0].get('color') if o['runs'] else None}
        secs.append({'text': s['text'], 'sz': s['runs'][0].get('sz') if s['runs'] else None,
                     'color': s['runs'][0].get('color') if s['runs'] else None, 'bands': bands, 'eng': eng})
    names = [{'text': s['text'], 'sz': s['runs'][0].get('sz') if s['runs'] else None,
              'color': s['runs'][0].get('color') if s['runs'] else None}
             for s in shapes if s['text'] and s['runs'] and s['runs'][0].get('sz', 0) >= 18 and len(s['text']) <= 14]
    out[n] = {'pageW': round(pw), 'theme': {k: theme[k] for k in ('accent1', 'accent2', 'accent3', 'dk1', 'lt2', 'dk2') if k in theme},
              'sections': secs[:6], 'names': names[:2]}

json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else 'dev/template-styles.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for n, t in out.items():
    s0 = t['sections'][0] if t['sections'] else {}
    print(n, 'accent1=' + t['theme'].get('accent1', '?'), '|', s0.get('text'), 'sz', s0.get('sz'), 'color', s0.get('color'),
          'bands', [(b['fill'], b['relW'], b['h']) for b in s0.get('bands', [])], 'eng', s0.get('eng'))
