"""Compose the screen and print edition of the Meridian field guide."""
from pathlib import Path
from math import sin, cos, pi, hypot
from functools import lru_cache
import argparse
import json
import re
from reportlab import rl_config
rl_config.useA85=False
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.lib.pagesizes import A5

FOLDER=Path(__file__).resolve().parent
FONT=Path('/usr/share/fonts/truetype')
for key,path in {
    'Text':'open-sans/OpenSans-Regular.ttf',
    'Lead':'open-sans/OpenSans-Semibold.ttf',
    'Bold':'open-sans/OpenSans-Bold.ttf',
    'Display':'noto/NotoSerif-Regular.ttf',
    'Italic':'noto/NotoSerif-Italic.ttf',
    'Keys':'dejavu/DejaVuSansMono.ttf',
    'Mono':'dejavu/DejaVuSansMono-Bold.ttf',
}.items():
    pdfmetrics.registerFont(TTFont(key,str(FONT/path)))

parser=argparse.ArgumentParser()
parser.add_argument('file',nargs='?',type=Path,default=FOLDER/'Meridian-field-guide.pdf')
parser.add_argument('--report',type=Path)
args=parser.parse_args()
data=json.loads((FOLDER/'atlas.json').read_text())
places={p['id']:p for p in data['places']}
W,H=A5
L=28
R=W-L
B=R-L
INK='#153139'
TEAL='#126261'
PINE='#133D41'
DARK='#0A272F'
PALE='#E8EFE9'
MID='#415D60'
RULE='#C6D3CC'
PAPER='#FCFBF6'
GOLD='#F6C26D'
COPPER='#96421E'
WHITE='#FFFFFF'
MINT='#9FE1CA'
pdf=canvas.Canvas(str(args.file),pagesize=A5,pageCompression=1,invariant=1,pdfVersion=(1,6))
pdf.setAuthor('Meridian')
pdf.setTitle('Meridian  /  Field guide')
pdf.setSubject('A route map and controls for exploring the orbital habitat')
pdf.setCreator('Meridian • on-board library')
pdf.showOutline()
pdf.setViewerPreference('DisplayDocTitle','true')
pdf.setCatalogEntry('Lang','en-US')
sections={}
used=set()
reports=[]
links=[]
data_figures=[]
n=0

@lru_cache(None)
def col(s):
    return HexColor(s)

@lru_cache(16384)
def measure(s,font,size):
    return pdfmetrics.stringWidth(s,font,size)

def rect(x,y,w,h,fill=PAPER,stroke=None,weight=1,r=0):
    pdf.setLineWidth(weight)
    if fill:pdf.setFillColor(col(fill))
    if stroke:pdf.setStrokeColor(col(stroke))
    if r:pdf.roundRect(x,H-y-h,w,h,r,fill=bool(fill),stroke=bool(stroke))
    else:pdf.rect(x,H-y-h,w,h,fill=bool(fill),stroke=bool(stroke))

def path(pts,color=RULE,weight=.65,dash=(),curved=False,fill=None):
    pdf.saveState()
    pdf.setStrokeColor(col(color))
    pdf.setLineWidth(weight)
    pdf.setLineCap(1)
    pdf.setLineJoin(1)
    if dash:pdf.setDash(list(dash))
    q=pdf.beginPath()
    q.moveTo(pts[0][0],H-pts[0][1])
    if curved:
        for i in range(1,len(pts),3):
            u,v,w=pts[i:i+3]
            q.curveTo(u[0],H-u[1],v[0],H-v[1],w[0],H-w[1])
    else:
        for x,y in pts[1:]:q.lineTo(x,H-y)
    if fill:
        q.close()
        pdf.setFillColor(col(fill))
    pdf.drawPath(q,fill=bool(fill),stroke=bool(weight))
    pdf.restoreState()

def rule(y,x=L,w=B,color=RULE):path([(x,y),(x+w,y)],color)

def disc(x,y,r,fill=INK,stroke=None,weight=.8):
    pdf.setLineWidth(weight)
    if stroke:pdf.setStrokeColor(col(stroke))
    if fill:pdf.setFillColor(col(fill))
    pdf.circle(x,H-y,r,stroke=bool(stroke),fill=bool(fill))

def txt(x,y,s,font='Text',size=10.6,color=INK,align='l',space=0,limit=None):
    s=str(s)
    width=measure(s,font,size)+(len(s)-1)*space
    if limit is not None and width>limit+.02:reports.append([n,'long',s,round(width-limit,2)])
    start=x-width/2 if align=='c' else x-width if align=='r' else x
    if start<-.03 or start+width>W+.03 or y<0 or y>H:
        reports.append([n,'bounds',s,round(start,2),round(start+width,2),round(y,2)])
    obj=pdf.beginText(start,H-y)
    obj.setFont(font,size)
    obj.setCharSpace(space)
    obj.setFillColor(col(color))
    obj.textOut(s)
    obj.setCharSpace(0)
    pdf.drawText(obj)
    return width

def wrap(s,w,size,font='Text'):
    lines=[]
    line=[]
    used=0
    bold=False
    for word in s.split(' '):
        if not word:continue
        if word.startswith('*'):bold=True
        current='Bold' if bold else font
        if '*' in word[1:]:bold=False
        word=word.replace('*','')
        width=measure(word,current,size)
        gap=measure(' ',font,size)
        if line and used+gap+width>w:
            lines.append(line)
            line=[]
            used=0
        if line:used+=gap
        line.append((word,current,width))
        used+=width
    if line:lines.append(line)
    assert not bold, s
    return lines

def para(x,y,s,w=B,size=10.7,lead=15.75,color=INK,font='Text'):
    for row in wrap(s,w,size,font):
        pos=x
        run=[]
        before=''
        for word,current,width in row:
            if before!=current:
                if run:
                    pos+=txt(pos,y,' '.join(run),before,size,color)+measure(' ',font,size)
                run=[]
                before=current
            run.append(word)
        if run:txt(pos,y,' '.join(run),before,size,color)
        y+=lead
    return y

def link(x,y,w,h,target,title):
    box=(x,H-y-h,x+w,H-y)
    pdf.linkRect(title,'p'+str(target),box,relative=0,thickness=0)
    links.append([n,target,title])

def fig_begin(s):
    value=('FEFF'+s.encode('utf-16-be').hex()).upper()
    pdf.addLiteral('/Figure << /Alt <'+value+'> >> BDC')
def fig_end():
    pdf.addLiteral('EMC')

def plate(name,x,y,w,h,description,focus=(.5,.5),stretch=False):
    image=FOLDER/'plates'/(name+'.jpg')
    if name=='relief':image=FOLDER/'relief.jpg'
    used.add(image.name)
    # Let ReportLab identify each image by content across checkout paths.
    src=ImageReader(str(image))
    iw,ih=src.getSize()
    scale=max(w/iw,h/ih)
    pw,ph=(w,h) if stretch else (iw*scale,ih*scale)
    xx=x-(pw-w)*focus[0]
    yy=y-(ph-h)*focus[1]
    fig_begin(description)
    pdf.saveState()
    clip=pdf.beginPath()
    clip.rect(x,H-y-h,w,h)
    pdf.clipPath(clip,stroke=0)
    pdf.drawImage(src,xx,H-yy-ph,pw,ph,mask=None)
    pdf.restoreState()
    fig_end()
    data_figures.append([n,image.name,description,round(72*min(iw/pw,ih/ph))])

def orbit(x,y,r,color=GOLD):
    pdf.saveState()
    pdf.translate(x,H-y)
    pdf.scale(r/16,r/16)
    pdf.setStrokeColor(col(color))
    pdf.setFillColor(col(color))
    pdf.setLineWidth(1.5)
    pdf.circle(0,0,16,fill=0,stroke=1)
    pdf.saveState()
    pdf.rotate(-37)
    pdf.ellipse(-9,-16,9,16,stroke=1,fill=0)
    pdf.restoreState()
    q=pdf.beginPath()
    q.moveTo(-16,-6)
    q.curveTo(-26,-19,1,-4,13,5)
    q.curveTo(19.7,10.3,20.3,12.3,15,11)
    q.moveTo(-11,0)
    q.curveTo(-2.3,0,5,4,11,12)
    pdf.drawPath(q,stroke=1)
    pdf.circle(14,6,2.4,stroke=0,fill=1)
    pdf.restoreState()

def begin(title,section='',dark=False,cover=False):
    global n
    n+=1
    sections[n]=title
    pdf.bookmarkPage('p'+str(n),fit='Fit')
    pdf.addOutlineEntry(f'{n:02d}   '+title,'p'+str(n),level=0)
    rect(0,0,W,H,DARK if dark else PAPER)
    if cover:return
    orbit(L+7,26,7,GOLD if dark else TEAL)
    txt(L+22,29,'MERIDIAN', 'Bold',8.35, WHITE if dark else TEAL,space=1.8)
    txt(R,29,section.upper(),'Mono',8,GOLD if dark else COPPER,'r',.56)
    rule(41,color='#33606A' if dark else RULE)
    txt(L,73,title,'Display',22.6,WHITE if dark else INK,limit=B)

def end(dark=False,cover=False):
    if not cover:
        rule(H-37,color='#41646B' if dark else RULE)
        for x,word,target in [(L,'Map  02',2),(L+76,'Index  03',3),(L+161,'Controls  16',16)]:
            txt(x,H-19,word,'Lead',8.9,MINT if dark else TEAL)
            link(x-2,H-34,69,27,target,word)
        txt(R,H-19,f'{n:02d}  /  16','Mono',8.55,WHITE if dark else INK,'r')
    pdf.showPage()

def label(x,y,s,ink=COPPER,limit=None):
    txt(x,y,s.upper(),'Mono',8.6,ink,'l',.54,limit)

def stop(x,y,i,dark=False,page=None):
    rect(x,y-10,22,13.7,GOLD if dark else TEAL,r=2.8)
    txt(x+11,y+.15,f'{i:02d}','Mono',8.7,DARK if dark else WHITE,'c')
    if page:link(x-2,y-14,26,24,page,'See '+places[i]['name'])

def block(y,i,title,s,dark=False,maxheight=0,size=10.75):
    if i:
        stop(L,y,i,dark,3)
        xx=L+29
    else:xx=L
    txt(xx,y,title,'Bold',11.5,GOLD if dark else TEAL,limit=R-xx)
    last=para(L,y+17,s,size=size,lead=size*1.46,color=WHITE if dark else INK)
    if maxheight and last>y+maxheight:reports.append([n,'height',title,round(last-y,1)])
    return last+15

def hero(name,alt,h=174,focus=(.5,.5)):
    plate(name,L,90,B,h,alt,focus)
    return 90+h

def pair(y,a,b,h=111,ratio=.5):
    width=(B-6)*ratio
    plate(a[0],L,y,width,h,*a[1:])
    plate(b[0],L+width+6,y,B-width-6,h,*b[1:])
    return y+h

def finish(y,dark=False):
    # y includes the space to the baseline following a paragraph.
    floor=y-30
    if floor>547:reports.append([n,'last baseline',round(floor,1)])
    end(dark)

def rail(y,numbers,word='MAP',dark=False):
    label(L,y,word,GOLD if dark else COPPER)
    for j,i in enumerate(numbers):
        stop(L+36+28*j,y,i,dark,3)

nav={1:4,2:9,3:11,4:13,5:11,6:10,7:8,8:14,9:4,10:13,11:14,12:9,13:7,14:14,15:9,16:13,17:12,18:12,19:12,20:12,21:7,22:4,23:10,24:10,25:10,26:10,27:12,28:12,29:9,30:8,31:8,32:6,33:14,34:5}


def chart():
    width=B
    height=width*data['L']/data['C']
    x0=L
    y0=105
    k=width/data['C']
    def project(d):
        return x0+width/2+d['x']*k,y0+height/2+d['z']*k
    plate('relief',x0,y0,width,height,'Unrolled map of Meridian. North is up. The left and right edges join. Locations are named in the facing index.',stretch=True)
    label(L,96,'100 km north to south')
    txt(R,96,'94.25 km around','Lead',9,TEAL,'r')
    for z in data['rings']:
        y=y0+height/2+z*k
        path([(L+.4,y),(R-.4,y)],DARK,1.2)
        path([(L+.4,y),(R-.4,y)],'#FDF0C5',.78,(3,2.7))
    path([project(v) for v in data['tram']],DARK,2.4)
    path([project(v) for v in data['tram']],GOLD,1.35)
    # The actual anchor is the projected point of the first stop in a
    # group. The other pins are all within a few typographic points.
    labels=[
      ([17],87,20),([5,32],81,47),([8],156,24),([11],223,15),
      ([1,13,21,22,30,34],136,73),([9],243,62),([3],222,132),
      ([12],136,121),([23],304,99),([25],65,179),([18,27],134,171),
      ([10],166,211),([4,16],72,214),([24],132,252),
      ([6],317,192),([19,28],270,255),([2,15,29,31],64,285),
      ([26],145,302),([20],189,345),([7],258,306),([14],149,368),([33],297,368)
    ]
    assert sorted(i for group,_,_ in labels for i in group)==list(range(1,35))
    boxes=[]
    for group,ox,oy in labels:
        x=ox+x0
        y=oy+y0
        a,b=project(places[group[0]])
        for i in group:
            u,v=project(places[i])
            assert hypot(a-u,b-v)<4
        cols=len(group) if len(group)<=3 else len(group)//2
        rows=len(group)//cols
        w=cols*16+5
        h=rows*12+3
        boxes.append((x-w/2,y-h/2,w,h))
        path([(x,y),(a,b)],DARK,2.4)
        path([(x,y),(a,b)],PAPER,.87)
        disc(a,b,2.6,GOLD,DARK,1.03)
    for j,((group,ox,oy),(x,y,w,h)) in enumerate(zip(labels,boxes)):
        assert x>L and x+w<R and y>y0 and y+h<y0+height
        for x1,y1,w1,h1 in boxes[:j]:
            assert x>x1+w1 or x+w<x1 or y>y1+h1 or y+h<y1,(j,x,y,x1,y1)
        cols=len(group) if len(group)<=3 else len(group)//2
        rect(x,y,w,h,DARK,'#C2D4C7',.6,3.4)
        for pos,i in enumerate(group):
            xx=x+10.5+16*(pos%cols)
            yy=y+7.5+12*(pos//cols)
            txt(xx,yy+3,f'{i:02d}','Mono',8.9,WHITE,'c')
            link(xx-7.95,yy-5.98,15.9,11.96,nav[i],places[i]['name'])
    # Physical units in this bar use the same transformation as the pins.
    x=L+11
    y=y0+height-13
    rect(x-5,y-19,20_000*k+10,25,DARK,r=3)
    txt(x,y-7,'20 km','Mono',8.5,WHITE)
    path([(x,y-3),(x,y),(x+20000*k,y),(x+20000*k,y-3)],WHITE,1.4)
    x=R-18
    y=y0+21
    rect(x-10,y-14,20,33,DARK,r=3)
    path([(x,y-10),(x+5,y+2),(x,y),(x-5,y+2)],WHITE,0,fill=WHITE)
    txt(x,y+14,'N','Mono',8.6,WHITE,'c')
    y=y0+height+16
    path([(L,y-3),(L+19,y-3)],DARK,2.25)
    path([(L,y-3),(L+19,y-3)],'#FDF0C5',.96,(3,2.7))
    txt(L+25,y,'Express','Lead',9,INK)
    path([(L+94,y-3),(L+113,y-3)],DARK,2.65)
    path([(L+94,y-3),(L+113,y-3)],GOLD,1.56)
    txt(L+119,y,'Zenith tram','Lead',9,INK)
    txt(R,y,'Tap a number for its page','Lead',9,TEAL,'r')
    para(L,y+18,'The east and west edges join. Nearby stops share a marker. Use *M* to zoom in. Pin *14* opens the exterior flight from anywhere.',B,10.1,14.2)

def index():
    para(L,96,'Press *M* and choose a number in the game. In this guide, select a name to open its page. Each stop is a place you can explore.',B,10.7,15)
    gutter=16
    width=(B-gutter)/2
    for j in range(2):
        x=L+j*(width+gutter)
        label(x,141,'Stop')
        txt(x+width,141,'PAGE','Mono',8.6,COPPER,'r',.54)
        rule(148,x,width)
        for r in range(17):
            i=j*17+r+1
            y=163+r*22.6
            txt(x,y,f'{i:02d}','Mono',9.1,TEAL)
            title=places[i]['name']
            txt(x+20,y,title,'Lead',10.35,INK,limit=width-39)
            txt(x+width,y,f'{nav[i]:02d}','Mono',8.95,MID,'r')
            if r<16:rule(y+7.2,x,width,'#DAE0D8')
            link(x-2,y-13,width+4,21,nav[i],title)

def paths_diagram():
    route=data['paths']
    woods=data['woodSites']
    box=[L,94,210,256]
    rect(*box,PINE,r=2)
    ox=L+18
    oy=94+29
    m=.317
    point=lambda x,z:(ox+(x+17529.449)*m,oy+(z+39058.06)*m)
    fig_begin('Alder Trail. Start at the northwest entrance. Follow gold signs clockwise from North fork to East ridge and Beach fork. A teal shortcut connects West ridge and East ridge. A cream spur leads to the pier.')
    for p,ink,w,dash in zip(route,[WHITE,GOLD,MINT,WHITE],[2,3,2.1,2.2],[(),(),(4,3),()]):
        path([point(*a) for a in p['track']],ink,w,dash)
    q=data['pier']
    path([point(a['x'],a['z']) for a in q],WHITE,1.9)
    pins=[places[32]]+woods
    coords=[(L+12,113,'Entrance'),(L+98,337,'Heron lookout'),(L+43,136,'North fork'),(L+106,214,'East ridge'),(L+143,298,'Beach fork'),(L+54,276,'West ridge')]
    for d,(x,y,name) in zip(pins,coords):
        a,b=point(d['x'],d['z'])
        width=measure(name,'Lead',8.2)
        path([(a,b),(x+width*.5,y-3)],'#BAD2CD',.7)
        rect(x-2,y-9,width+4,12,PINE,r=1)
        txt(x,y,name,'Lead',8.2,WHITE)
        disc(a,b,2.6,WHITE,DARK)
    txt(L+192,114,'N','Mono',8.4,WHITE,'c')
    path([(L+188,123),(L+192,117),(L+196,123)],WHITE,1)
    path([(L+192,117),(L+192,132)],WHITE,.95)
    path([(L+13,333),(L+13,336),(L+13+100*m,336),(L+13+100*m,333)],WHITE,1.3)
    txt(L+13,329,'100 m','Keys',8,WHITE)
    fig_end()
    x=L+224
    plate('Meridian-Buck',x,94,R-x,104,'A stag stands near the woodland path.',(.33,.5))
    label(x,220,'Trail key')
    for i,(name,num,ink,dash) in enumerate([
        ('Lake circuit',1,'#B6690B',()),('Ridge path',2,TEAL,(3,2)),('Entrance',0,INK,()),('Lookout',3,INK,())]):
        y=242+i*21
        path([(x,y-3.2),(x+12,y-3.2)],ink,1.9,dash)
        txt(x+18,y,name,'Lead',9.85,INK)
        txt(R,y,f"{route[num]['length']:,.0f} m",'Keys',8.7,INK,'r')
    rule(319,x,R-x)
    txt(x,337,'Marked paths','Bold',9.4,TEAL)
    txt(R,337,f"{data['networkLength']/1000:.2f} km",'Mono',9,TEAL,'r')

def chord(y):
    # Horizontal axis is distance along the cable, not surface distance.
    def point(i,z):
        return L+8+(B-16)*i/200,y+67-52*z/11000
    row=data['tram']
    rect(L,y,B,90,PINE,r=2)
    fig_begin('The two terraces are each 1.06 km up. The Zenith tram follows a chord through the cylinder, reaching 10.95 km above the surface at its midpoint.')
    path([point(i,d['y']) for i,d in enumerate(row)],GOLD,1.9)
    for i,key in [(0,'Harbour'),(100,'Midpoint'),(200,'Sierra')]:
        d=row[i]
        a,b=point(i,d['y'])
        x=L+8 if i==0 else R-8 if i==200 else W/2
        align='l' if i==0 else 'r' if i==200 else 'c'
        path([(a,b+(35 if i==100 else 0)),(a,y+67)],'#84ACA3',.9,(2,1.6))
        disc(a,b,3,GOLD,DARK,.66)
        txt(x,y+81,key,'Lead',8.5,WHITE,align)
        if i==100:
            txt(x,b+16,'10.95 km','Bold',10.4,GOLD,align)
            txt(x,b+30,'0.27 g','Mono',8.9,WHITE,align)
        else:txt(x,b-20,'1.06 km','Mono',8.8,WHITE,align)
    txt(L+9,y+15,'HEIGHT OVER FLOOR','Mono',7.9,WHITE,space=.3)
    txt(R-9,y+15,'34.51 KM LINE','Mono',7.9,WHITE,'r',.3)
    fig_end()


# 01
begin('First steps',dark=True,cover=True)
plate('Meridian-Haven',0,0,W,291,'The road at Haven Ridge winds downhill past a barn. Lakes and farms curve upward on the opposite side of the cylinder.',(.46,.46))
orbit(L+12,325,12)
txt(L+38,329,'MERIDIAN','Bold',11,WHITE,space=3.28)
txt(R,329,'ORBITAL HABITAT','Mono',8.7,GOLD,'r',.75)
txt(L,383,'Field guide','Display',39,WHITE)
rule(402,color='#365961')
txt(L,427,'Start at Haven Ridge','Bold',13,GOLD)
para(L,449,'Drag to look up. The land above you is reachable. Press *F* and hold *W* to fly toward it, then use *G* to land. Stay on foot with *W A S D* or press *J* for a guided tour.',B,11.45,17.6,WHITE)
for j,(title,target) in enumerate([('Habitat map',2),('All 34 stops',3),('Controls',16)]):
    wide=(B-24)/3
    x=L+(wide+12)*j
    rule(529,x,wide,'#597979')
    txt(x,550,title,'Lead',10.75,WHITE)
    txt(x+wide,550,str(target).zfill(2),'Mono',9.14,GOLD,'r')
    link(x,526,wide,39,target,title)
end(cover=True)

# 02
begin('The inner surface','Habitat map')
chart()
end()
# 03
begin('All 34 stops','Index')
index()
end()

# 04
begin('Down the farm road','On foot')
y=hero('Meridian-Meadow','The farmhouse and barn on a grassy slope below the reservoir road.',181)
y=block(y+26,1,'Mail from the far end','Look for the roadside mailbox. Step close and press *X* to lift the lid. Press *X* again to read five postcards. Pick one and set a bearing to its sender’s location.')
y=block(y,22,'A porch on Laurel Lane','Take the map to *22*. Try the porch swing with *X*, then hold *Space*. Inside, look for a light switch. Sit on a sofa near a television and press *C* to watch the habitat channel.')
y=block(y,9,'The grain fields','For a long view through the wheat, go to *09* and set the hour near sunset with *T*. For the tractor, return to the barn at Haven Ridge. *X* gets you aboard and *C* looks back at the implement.')
finish(y)

# 05
begin('Above Haven Ridge','Observation flight',True)
y=hero('Meadow-flight','Red, gold and navy observation balloon above the wheat field.',181,(.5,.42))
y=block(y+27,34,'Take the steps up','Press *X* beside the basket. The winch pays out up to 612 m of cable. Look down at the brass altimeter. A gust can move the basket sideways and slightly reduce its height.',True)
y=block(y,0,'Move around the rim','Use *R* to pause the winch and *A* or *D* to walk around the rim. Try *C* to orbit the balloon, then return to the basket. *W* and *S* let you wind the line yourself.',True)
plate('Meridian-Balloon',L,y,B*.41,86,'The tethered balloon over the lake and the causeway.')
xx=L+B*.41+14
label(xx,y+12,'Returning to the meadow',GOLD)
para(xx,y+32,'At the top, press *R* to descend. *X* returns straight to the field. Save a view with *M* if you want to come back.',R-xx,10.2,14.2,WHITE)
if y+86>548:reports.append([n,'image bottom',y+86])
end(True)

# 06
begin('Alder Trail','Woodland walk')
paths_diagram()
y=block(378,32,'Follow the gold marks','Start at the trail board. At North fork, turn east for the long way round. The ridge path cuts between East ridge and West ridge. Cream signs point to the pier at Heron lookout.')
y=block(y,0,'Watch the edge of the clearing','Hold *Q* while walking to slow down. Deer may lift their heads, step away or bolt if you approach quickly. Use the wheel to zoom or *Shift + P* to focus a photograph.')
finish(y)

# 07
begin('Behind Juniper Falls','On the water')
y=hero('05-106','A skiff faces the falls between two dark cliffs.',173,(.5,.57))
y=block(y+25,13,'Look for the walkway','At the falls, follow the railing to see the water from behind. *K* launches the lake skiff. Use *W* and *S* for power and *A* and *D* to steer. *C* switches views. Look down for the chart at the helm.')
y=block(y,21,'Under the surface','Press *U* from the boat to dive. From land, the same key takes you to Sunfish Shoal. Swim where you look with *W*, use *Q* to descend or *E* to rise and *C* for the dive lamp. *X* surfaces.')
pair(y,('Meridian-Helm','Chart and compass at the wooden steering wheel.'),('Shoal','Fish and submerged rocks at Sunfish Shoal.'),87)
if y+87>548:reports.append([n,'image bottom',y+87])
end()

# 08
begin('Floatplane circuits','Air docks')
y=hero('Air-dock','Yellow floatplane moored at Haven Air Dock.',177)
y=block(y+25,30,'Haven · 17.0 km','Walk to the yellow floatplane and press *X*. Choose *R* at the dock for a sightseeing circuit. Switch between cabin and outside views with *C*. Press *X* to return to the dock.')
y=block(y,31,'Aurora · 15.0 km','Try flying this circuit yourself. Hold *W* for power, *E* to raise the nose and *A* or *D* to bank. Reduce power with *S* and lower the nose with *Q*. Aim for a gentle touchdown over open water.')
y=block(y,7,'A different way up','Crown Array starts in free flight at 6,700 m. Use *W* to fly where you look and *E* or *Q* to change altitude. *R* holds a level course. Set your top speed in Environment with *T*.')
finish(y)

# 09
begin('A day in Port Aurora','Market & sport')
y=hero('Grove','A covered aisle between fruit stalls at Grove Market.',158)
y=block(y+24,29,'Pick up a café order','Use *X* at a market stall and follow the shopping list. Bring all three items to Orbit café. The bearing updates as you go. Press *Backspace* to cancel an order.')
y=block(y,2,'Meet a neighbor','Approach someone on foot and press *E* to say hello. Press it again to pin their suggestion. For a view of the waterfront, look for the tower lift.')
y=block(y,12,'Batting practice','Press *X* at home plate. Aim with *W A S D* and swing with *Space* when the indicator turns gold. *C* follows the ball.')
y=block(y,15,'Aurora Courts','Press *X* on the court. Aim with *A* and *D*. Use *W* for a drive or *S* for a lob. Time the stroke with *Space*. Exit with *X*.')
finish(y)

# 10
begin('From street to rooftop','Shops & gardens')
y=pair(91,('12-106','The two Solstice towers and elevated walkways.'),('Garden','The glazed Winter Garden and its indoor planting.'),135,.47)
y=block(y+25,6,'Walk between the towers','Start at Solstice. Look up to see the two sky bridges and take the lift. Use *X* at the landing to call the car or skip the ride.')
y=block(y,23,'Lightwell Gallery','Photographs you take with *P* appear on the gallery walls. Press *I* to browse the latest five or return to where you took one.')
y=block(y,24,'Books and provisions','Visit Juniper Books, then choose *26* for Copper Market. Zoom the map all the way in to see individual entrances, shops and parked cars.')
y=block(y,25,'The Winter Garden','A gold edge around a shop on the detailed map marks a lift to a roof garden. Climb the steps, head inside and use *X* at the lift.')
finish(y)


# 11
begin('Around the cylinder','Roads & cycling')
y=hero('08-106','Suspension towers and the road across Glasswater.',168,(.5,.66))
y=block(y+25,3,'Cross Glasswater','Press *V* for the nearest road or *X* beside the door of a shared car. *W* and *S* accelerate and reverse. *A* and *D* steer. *Space* brakes. Try *C* for a different view or *Y* for the garage.')
y=block(y,0,'Let the car follow the road','Use *R* for cruise. To follow a route, open *M*, pick a destination and choose *Drive*. Walk the last stretch from the drop-off point. To leave a shared car, stop clear of traffic and press *X*.')
y=block(y,5,'Cycle through Verdant Reach','On open ground, press *L* and hold *W* to pedal. Steer onto the road and tap *R* for pedal assist. Use *E* for the bell, *Shift* for a sprint and *Space* to brake. Dismount with *X*.')
finish(y)

# 12
begin('Above the rail lines','Trains & tram')
y=pair(90,('17-106','A white and orange express on the elevated guideway.'),('Tram','Window seats in the Zenith tram cabin.'),98)
y=block(y+26,17,'Watch an express go by','Look for the departure board on the terraces at *17*, *18*, *19* or *20*. Press *N* to board a train. Walk down the aisle and use *X* to sit. *R* changes the view. Press *F* to fly alongside.')
y=block(y,27,'Ride the Zenith tram','Choose Harbour Tram at *27* or Sierra Tram at *28*. Board with *X*. The ride takes about five minutes. Use *C* to look back at the cable from outside or *R* to skip to the other end.')
chord(y)
para(L,y+108,'The car follows a straight line through the cylinder. As the ground curves away, you feel lighter. Halfway across, the pull drops to about a quarter of Earth’s gravity.',B,10.35,14.7)
if y+138>548:reports.append([n,'diagram caption',y+138])
end()

# 13
begin('From snow to sunlight','Listening posts')
y=hero('16-106','Radio telescopes on the snowy ridge at Kestrel Heights.',168)
y=block(y+26,4,'Land at the array','At Kestrel Heights you arrive just above the snow. Press *G* to touch down. Walk between the dishes, turn and look for your tracks. *Z* turns on the flashlight after dark.')
y=block(y,16,'Listen to the receiver','Go straight to the Signal room. Enable sound with *B* and press *X* at the tuning desk. Keep pressing to cycle through four synthesized signals, from a polar chorus to echoes from the rings.')
y=block(y,10,'Step onto Helios Walk','The walkway is 14,460 m above the surface. Step onto the moving belt and watch the ground turn into a wall of lakes and clouds. Try a jump here, then compare it with one at the farm.')
finish(y)

# 14
begin('Through the south lock','Orbital flight',True)
y=hero('23-106','The outside of Meridian against the rings of the planet.',176)
y=block(y+24,33,'Depart from South Terminal','Walk to the survey craft and press *X*. Watch the lock open as you travel down the launch tube. Use *C* for the cabin or *R* to skip the launch. *X* in orbit guides you back to the terminal.',True)
y=block(y,14,'Orbit the cylinder','For an immediate trip outside, press *O*. Steer with *W A S D*. Rise or descend with *E* or *Q*. *R* engages orbit. Press *O* again to go back inside.',True)
y=block(y,11,'See the rings from inside','Visit Cassini Hall for the observatory. At North Aperture, stop *08*, set the hour to 22:00 in Environment and look through the end of the cylinder.',True)
finish(y,True)

# 15
begin('Keeping a view','Light & sound')
plate('Meridian-Portrait',L,92,143,189,'A resident with an umbrella, photographed with shallow focus in the rain.',(.5,.34))
plate('14-106',L+149,92,B-149,92,'A rainy night drive seen through the windshield.')
plate('21-106',L+149,190,B-149,91,'The golden orrery at Cassini Hall.')
y=block(307,0,'Wait for the light','Press *T* to set the hour, weather, field of view and graphics quality. Try a rainy night in Port Aurora or a clear afternoon on the farm. With adaptive quality, hold still to let the view sharpen.')
y=block(y,0,'Make a photograph','Use *Shift + P* to pause and frame the shot. Tap the scene to focus. *P* saves the picture. The last five stay in the gallery for this session. Keep the downloads to save them after closing the game.')
y=block(y,0,'Listen as you move','Press *B* for ambient sound. The tour plays the score, *An Acre of Sky*. For music while exploring, open Environment and set Music to Always. *H* hides or restores the interface.')
finish(y)

# 16
begin('Controls at a glance','Quick reference')
rows=[
    ('W A S D','Move or steer'),
    ('Mouse / arrows','Look around. Esc releases the mouse.'),
    ('Shift / Q','Run or stroll on foot'),
    ('Space','Jump, brake or play a stroke'),
    ('X / E','Use a nearby object or greet a neighbor'),
    ('C / R','Change view or cruise in most vehicles'),
    ('G / V / Y','Walk, drive or open the garage'),
    ('L / N','Cycle or board the express'),
    ('K / U','Launch a skiff or dive'),
    ('F / O','Fly freely or go into orbit'),
    ('M / T','Map or Environment'),
    ('J / ?','Take the tour or show controls'),
    ('I / P','View the gallery or save a photo'),
    ('B / Z / H','Sound, flashlight or interface')
]
for j,(keys,action) in enumerate(rows):
    y=104+j*20.6
    txt(L,y,keys,'Mono',9.35,TEAL,limit=98)
    txt(L+104,y,action,'Text',10.42,INK,limit=B-104)
    rule(y+6,color='#DCE2DC')
y=block(411,0,'Return to a favorite spot','Open *M* and choose *Save position*. Choose one of your last 24 stops in the list, then press *Recall*. A Session label means the save lasts until the page closes.',size=10.35)
y=block(y,0,'Touch and controllers','Drag the stick to move and swipe to look. For controller mappings, open *Controls* and expand *Gamepad*. The activity at the top changes as you travel.',size=10.35)
finish(y)

assert n==16
pdf.save()
if args.report:
    args.report.write_text(json.dumps(dict(sections=sections,links=links,images=data_figures,warnings=reports),indent=2,ensure_ascii=False))
unused=sorted({p.name for p in (FOLDER/'plates').glob('*.jpg')}-used)
print(n,'pages,',len(links),'links,',len(data_figures),'plates,',args.file.stat().st_size,'bytes')
if unused:print('Unused plates',unused)
if reports:
    for issue in reports:print(issue)
    raise SystemExit('Review the layout warnings.')

