import zipfile, json, sys, collections
import xml.etree.ElementTree as ET

A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
BASE = 'D:/BaiduNetdiskDownload/50套序言简历模板（PPT+WORD格式）-2026版/50套-序言简历模板/PPT格式/简历%03d.pptx'
SOURCES = list(range(1, 51))
KEYS = ['实习经历','项目经历','教育背景','教育经历','技能','自我评价','校园','荣誉','证书','工作经历','个人简介','基本信息','求职意向','获奖']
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
for n in SOURCES:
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
    sz=pres.find(P+'sldSz'); pw=int(sz.get('cx'))/EMU; ph=int(sz.get('cy'))/EMU
    root=ET.fromstring(zf.read('ppt/slides/slide1.xml'))
    shapes=[]
    def walk(node,dx,dy):
        for ch in node:
            tag=ch.tag.split('}')[-1]
            if tag=='sp':
                spPr=ch.find(P+'spPr'); x=y=w=h=None; geom=fill=None
                if spPr is not None:
                    xf=spPr.find(A+'xfrm')
                    if xf is not None:
                        o,e=xf.find(A+'off'),xf.find(A+'ext')
                        if o is not None: x,y=int(o.get('x'))/EMU+dx,int(o.get('y'))/EMU+dy
                        if e is not None: w,h=int(e.get('cx'))/EMU,int(e.get('cy'))/EMU
                    g=spPr.find(A+'prstGeom'); geom=g.get('prst') if g is not None else None
                    fill=rc(spPr.find(A+'solidFill'))
                    blip=spPr.find(A+'blipFill') is not None
                txt=''.join(tt.text or '' for tt in ch.iter(A+'t')).strip()
                runs=[]
                for r in ch.iter(A+'r'):
                    rPr=r.find(A+'rPr'); ri={}
                    if rPr is not None:
                        if rPr.get('sz'): ri['sz']=int(rPr.get('sz'))//100
                        if rPr.get('b'): ri['b']=rPr.get('b')
                        ri['color']=rc(rPr.find(A+'solidFill'))
                    runs.append(ri)
                algn=None; pPr=ch.find('.//'+A+'pPr')
                if pPr is not None: algn=pPr.get('algn')
                shapes.append(dict(text=txt,x=x,y=y,w=w,h=h,geom=geom,fill=fill,blip=blip,runs=runs,algn=algn))
            elif tag=='grpSp':
                xf=ch.find(P+'grpSpPr/'+A+'xfrm'); ndx,ndy=dx,dy
                if xf is not None:
                    o,c=xf.find(A+'off'),xf.find(A+'chOff')
                    if o is not None and c is not None: ndx,ndy=dx+(int(o.get('x'))-int(c.get('x')))/EMU,dy+(int(o.get('y'))-int(c.get('y')))/EMU
                walk(ch,ndx,ndy)
    walk(root.find(P+'cSld/'+P+'spTree'),0,0)
    # top banner: filled shape at y~0 spanning most width, tall
    banner=None
    for s in shapes:
        if s['fill'] and s['y'] is not None and s['y']<5 and s['w'] and s['w']>pw*0.8 and s['h'] and s['h']>60:
            banner={'fill':s['fill'],'h':round(s['h'],1)}
    # secondary strip right below banner
    strip=None
    if banner:
        for s in shapes:
            if s['fill'] and s['y'] is not None and abs(s['y']-banner['h'])<3 and s['w'] and s['w']>pw*0.8 and s['h'] and s['h']<60:
                strip={'fill':s['fill'],'h':round(s['h'],1)}
    # section heading bands: filled thin shapes NOT at top
    bands=[]
    for s in shapes:
        if s['fill'] and s['h'] and s['h']<40 and s['y'] is not None and s['y']>60 and s['w'] and s['w']>pw*0.5:
            bands.append({'fill':s['fill'],'h':round(s['h'],1),'relW':round(s['w']/pw,2)})
    secs=[]
    for s in shapes:
        if not s['text'] or len(s['text'])>14 or not any(k in s['text'] for k in KEYS): continue
        eng=None
        for o in shapes:
            if o is s or not o['text'] or o['y'] is None or s['y'] is None: continue
            if abs(o['y']-s['y'])<4 and all(ord(c)<128 for c in o['text']) and len(o['text'])>2:
                eng={'sz':o['runs'][0].get('sz') if o['runs'] else None,'algn':o['algn']}
        inline = '/' in s['text']
        secs.append({'text':s['text'],'sz':s['runs'][0].get('sz') if s['runs'] else None,
                     'color':s['runs'][0].get('color') if s['runs'] else None,
                     'x':round(s['x']) if s['x'] is not None else None,'algn':s['algn'],
                     'en':'inline' if inline else ('right' if eng else 'none'),
                     'enSz':eng['sz'] if eng else None})
    names=[{'text':s['text'],'sz':s['runs'][0].get('sz') if s['runs'] else None,'color':s['runs'][0].get('color') if s['runs'] else None,
            'x':round(s['x']) if s['x'] is not None else None,'algn':s['algn']}
           for s in shapes if s['text'] and s['runs'] and s['runs'][0].get('sz',0)>=18 and len(s['text'])<=14]
    side=[]
    for s in shapes:
        if s['fill'] and s['h'] and s['h']>ph*0.55 and s['w'] and s['w']<pw*0.42:
            side.append({'fill':s['fill'],'x':round(s['x']),'w':round(s['w']),'h':round(s['h'])})
    photos=[{'geom':s['geom'],'x':round(s['x']),'y':round(s['y']),'w':round(s['w']),'h':round(s['h'])}
            for s in shapes if s.get('blip') and s['w'] and s['w']<220 and s['h'] and s['h']<220]
    out[n]={'pageW':round(pw),'pageH':round(ph),'banner':banner,'strip':strip,'bands':bands[:6],
            'sections':secs[:6],'names':names[:2],'accent1':theme.get('accent1'),'side':side[:3],'photos':photos[:3]}
json.dump(out, open(sys.argv[1],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for n,t in out.items():
    s0=t['sections'][0] if t['sections'] else {}
    print(n,'banner',t['banner'],'strip',t['strip'],'bands',len(t['bands']),t['bands'][:1],
          '| head',s0.get('sz'),s0.get('en'),s0.get('enSz'),'color',s0.get('color'),
          '| name',[(x['sz'],x['color']) for x in t['names']])
