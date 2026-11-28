import zipfile, json, sys
import xml.etree.ElementTree as ET

A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
BASE = 'D:/BaiduNetdiskDownload/50套序言简历模板（PPT+WORD格式）-2026版/50套-序言简历模板/PPT格式/简历%03d.pptx'
EMU = 12700.0

def mods(hexv, el):
    r,g,b = int(hexv[0:2],16)/255, int(hexv[2:4],16)/255, int(hexv[4:6],16)/255
    for m in el:
        t=m.tag.split('}')[-1]; v=int(m.get('val'))/100000
        if t in ('lumMod','shade'): r,g,b=[min(1,c*v) for c in (r,g,b)]
        elif t=='lumOff': r,g,b=[min(1,c+v) for c in (r,g,b)]
        elif t=='tint': r,g,b=[c*v+(1-v) for c in (r,g,b)]
    return '%02X%02X%02X'%(round(r*255),round(g*255),round(b*255))

out={}
for n in range(1,51):
    zf=zipfile.ZipFile(BASE%n)
    t=ET.fromstring(zf.read('ppt/theme/theme1.xml'))
    theme={x.tag.split('}')[-1]:(x[0].get('val') or x[0].get('lastClr')) for x in t.find('.//'+A+'clrScheme')}
    m=ET.fromstring(zf.read('ppt/slideMasters/slideMaster1.xml'))
    cm=m.find(P+'clrMap'); clrmap=dict(cm.attrib) if cm is not None else {}
    def rc(el):
        if el is None: return None
        s=el.find(A+'srgbClr')
        if s is not None: return mods(s.get('val'),s)
        sc=el.find(A+'schemeClr')
        if sc is not None:
            nm=clrmap.get(sc.get('val'),sc.get('val')); b=theme.get(nm)
            return mods(b,sc) if b else 'scheme:'+nm
        return None
    pres=ET.fromstring(zf.read('ppt/presentation.xml'))
    sz=pres.find(P+'sldSz'); pw=int(sz.get('cx'))/EMU
    root=ET.fromstring(zf.read('ppt/slides/slide1.xml'))
    shapes=[]
    def walk(node,dx,dy):
        for ch in node:
            tag=ch.tag.split('}')[-1]
            if tag=='sp':
                spPr=ch.find(P+'spPr'); x=y=w=h=None; fill=None
                if spPr is not None:
                    xf=spPr.find(A+'xfrm')
                    if xf is not None:
                        o,e=xf.find(A+'off'),xf.find(A+'ext')
                        if o is not None: x,y=int(o.get('x'))/EMU+dx,int(o.get('y'))/EMU+dy
                        if e is not None: w,h=int(e.get('cx'))/EMU,int(e.get('cy'))/EMU
                    fill=rc(spPr.find(A+'solidFill'))
                txt=''.join(tt.text or '' for tt in ch.iter(A+'t')).strip()
                shapes.append(dict(text=txt,x=x,y=y,w=w,h=h,fill=fill))
            elif tag=='grpSp':
                xf=ch.find(P+'grpSpPr/'+A+'xfrm'); ndx,ndy=dx,dy
                if xf is not None:
                    o,c=xf.find(A+'off'),xf.find(A+'chOff')
                    if o is not None and c is not None: ndx,ndy=dx+(int(o.get('x'))-int(c.get('x')))/EMU,dy+(int(o.get('y'))-int(c.get('y')))/EMU
                walk(ch,ndx,ndy)
    walk(root.find(P+'cSld/'+P+'spTree'),0,0)
    thin=[s for s in shapes if s['fill'] and s['h'] and s['h']<40 and s['y'] is not None and s['y']>60]
    bands=[{'fill':s['fill'],'x':round(s['x'],1),'y':round(s['y'],1),'w':round(s['w'],1),'h':round(s['h'],1)} for s in thin if s['w'] and s['w']>pw*0.5]
    bars=[{'fill':s['fill'],'x':round(s['x'],1),'y':round(s['y'],1),'w':round(s['w'],1),'h':round(s['h'],1)} for s in thin if s['w'] and s['w']<=12 and s['h']>=8]
    out[n]={'bands':bands[:8],'bars':bars[:12]}
json.dump(out, open(sys.argv[1],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for n,t in out.items():
    print(n,'bands',[(b['fill'],b['h'],b['x']) for b in t['bands'][:3]],'bars',[(b['fill'],b['w'],b['h'],b['x'],b['y']) for b in t['bars'][:6]])