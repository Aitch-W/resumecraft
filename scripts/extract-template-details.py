import zipfile, json, sys
import xml.etree.ElementTree as ET

NS = {'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'a': 'http://schemas.openxmlformats.org/drawingml/2006/main'}
KEYS = ['实习经历', '项目经历', '教育背景', '教育经历', '技能', '自我评价', '校园', '荣誉', '证书', '工作经历', '个人简介', '基本信息', '求职意向', '个人介绍', '获奖']
BASE = 'D:/BaiduNetdiskDownload/50套序言简历模板（PPT+WORD格式）-2026版/50套-序言简历模板/PPT格式/简历%03d.pptx'
EMU_PT = 12700.0

def shape_geom(sp):
    spPr = sp.find('p:spPr', NS)
    info = {'geom': None, 'fill': None, 'x': None, 'y': None, 'w': None, 'h': None, 'ln': None}
    if spPr is None:
        return info
    g = spPr.find('a:prstGeom', NS)
    if g is not None: info['geom'] = g.get('prst')
    f = spPr.find('a:solidFill/a:srgbClr', NS)
    if f is not None: info['fill'] = f.get('val')
    xf = spPr.find('a:xfrm', NS)
    if xf is not None:
        off, ext = xf.find('a:off', NS), xf.find('a:ext', NS)
        if off is not None:
            info['x'] = round(int(off.get('x')) / EMU_PT, 1)
            info['y'] = round(int(off.get('y')) / EMU_PT, 1)
        if ext is not None:
            info['w'] = round(int(ext.get('cx')) / EMU_PT, 1)
            info['h'] = round(int(ext.get('cy')) / EMU_PT, 1)
    ln = spPr.find('a:ln/a:solidFill/a:srgbClr', NS)
    if ln is not None: info['ln'] = ln.get('val')
    if spPr.find('a:blipFill', NS) is not None: info['blip'] = True
    return info

def run_info(r):
    rPr = r.find('a:rPr', NS)
    info = {}
    if rPr is not None:
        if rPr.get('sz'): info['sz'] = int(rPr.get('sz')) // 100
        if rPr.get('b'): info['b'] = rPr.get('b')
        fill = rPr.find('a:solidFill/a:srgbClr', NS)
        if fill is not None: info['color'] = fill.get('val')
        ea = rPr.find('a:ea', NS)
        if ea is not None: info['ea'] = ea.get('typeface')
        latin = rPr.find('a:latin', NS)
        if latin is not None: info['latin'] = latin.get('typeface')
    return info

def iter_shapes(root):
    # walk spTree so grouped shapes are included; track parent offsets
    tree = root.find('p:cSld/p:spTree', NS)
    if tree is None:
        return
    def walk(node, dx, dy):
        for child in node:
            tag = child.tag.split('}')[-1]
            if tag in ('sp', 'pic'):
                yield child, dx, dy, tag
            elif tag == 'grpSp':
                xf = child.find('p:grpSpPr/a:xfrm', NS)
                ndx, ndy = dx, dy
                if xf is not None:
                    off = xf.find('a:off', NS)
                    chOff = xf.find('a:chOff', NS)
                    if off is not None and chOff is not None:
                        ndx = dx + (int(off.get('x')) - int(chOff.get('x'))) / EMU_PT
                        ndy = dy + (int(off.get('y')) - int(chOff.get('y'))) / EMU_PT
                yield from walk(child, ndx, ndy)
    yield from walk(tree, 0, 0)

out = {}
for n in range(1, 51):
    try:
        zf = zipfile.ZipFile(BASE % n)
        xml = zf.read('ppt/slides/slide1.xml')
    except Exception as e:
        out[n] = {'error': str(e)}
        continue
    root = ET.fromstring(xml)
    sections, names, fills, pics, fonts = [], [], [], [], set()
    for sp, dx, dy, tag in iter_shapes(root):
        g = shape_geom(sp)
        if tag == 'pic':
            g['geom'] = 'pic-' + (g['geom'] or 'rect')
            g['x'] = round((g['x'] or 0) + dx, 1) if g['x'] is not None else None
            g['y'] = round((g['y'] or 0) + dy, 1) if g['y'] is not None else None
            pics.append(g)
            continue
        g['x'] = round((g['x'] or 0) + dx, 1) if g['x'] is not None else None
        g['y'] = round((g['y'] or 0) + dy, 1) if g['y'] is not None else None
        texts = [t.text or '' for t in sp.iter('{%s}t' % NS['a'])]
        text = ''.join(texts).strip()
        if not text:
            if g['fill'] and g['w'] and g['h']:
                fills.append(g)
            continue
        runs = [run_info(r) for r in sp.iter('{%s}r' % NS['a'])]
        for r in runs:
            if r.get('ea'): fonts.add(r['ea'])
        entry = {'text': text[:24], **g, 'runs': runs[:4]}
        if any(k in text for k in KEYS) and len(text) <= 14:
            sections.append(entry)
        elif runs and runs[0].get('sz', 0) >= 18 and len(text) <= 12:
            names.append(entry)
    # attach nearby background fills behind each section heading
    for sec in sections:
        if sec['x'] is None:
            continue
        near = []
        for f in fills:
            if f['x'] is None or f['w'] is None:
                continue
            # fill overlaps heading box horizontally and vertically within tolerance
            sx0, sx1 = sec['x'] - 8, sec['x'] + (sec['w'] or 100) + 8
            sy0, sy1 = sec['y'] - 10, sec['y'] + (sec['h'] or 20) + 10
            fx0, fx1 = f['x'], f['x'] + f['w']
            fy0, fy1 = f['y'], f['y'] + f['h']
            if fx0 < sx1 and fx1 > sx0 and fy0 < sy1 and fy1 > sy0 and f['h'] < 60:
                near.append(f)
        sec['bg'] = near[:3]
    out[n] = {'sections': sections[:8], 'names': names[:3], 'fills': fills[:40], 'pics': pics[:6], 'fonts': sorted(fonts)}

with open(sys.argv[1] if len(sys.argv) > 1 else 'dev/template-details.json', 'w', encoding='utf-8') as fp:
    json.dump(out, fp, ensure_ascii=False, indent=1)
print('written', len(out), 'templates')
