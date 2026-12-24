"""Build a second-screen flight card using the antipodes test's own frames."""
from pathlib import Path
from math import sin, cos, pi, isclose
from argparse import ArgumentParser
import json
from reportlab import rl_config
rl_config.useA85 = False
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader

parser = ArgumentParser(description=__doc__)
parser.add_argument('flight', type=Path, help='Directory containing the antipodes crossing.json and photographs')
parser.add_argument('output', nargs='?', type=Path, default=Path('Meridian-Flight-Card.pdf'))
args = parser.parse_args()
log = json.loads((args.flight/'crossing.json').read_text())
trace = {r['name']: r for r in log['observations']}
R = 15000
farm = trace['01-farm']
lake = trace['13-swim']
assert not log['errors'] and lake['wet'] and log['wraps']==1
assert abs(lake['x']-farm['x']+pi*R)<1 and abs(lake['z']-farm['z'])<1
assert isclose(farm['cruise'],115) and abs(trace['04-height']['y']-13500)<50
assert round(lake['x']/-1000,2)==47.12 and round(lake['z']/-1000,2)==25.18
assert all(not r['gl'] and not r['lost'] for r in trace.values())

for name,relative in {
    'Body':'open-sans/OpenSans-Regular.ttf',
    'Bold':'open-sans/OpenSans-Bold.ttf',
    'Display':'noto/NotoSerif-Regular.ttf',
    'Keys':'dejavu/DejaVuSansMono-Bold.ttf',
}.items():
    pdfmetrics.registerFont(TTFont(name, '/usr/share/fonts/truetype/'+relative))
W,H = 432,768
doc = canvas.Canvas(str(args.output), pagesize=(W,H), invariant=1, pageCompression=1, pdfVersion=(1,6))
doc.setCreator('Meridian')
doc.setTitle('Meridian  /  Across the sky')
doc.setAuthor('Meridian')
doc.setSubject('A keyboard flight from Haven Ridge to the lake overhead')
doc.setViewerPreference('DisplayDocTitle','true')
doc.setCatalogEntry('Lang','en-US')
ink,teal,muted,paper,dark = '#123238','#135E5B','#385457','#FCFBF6','#0B272F'
mint,gold,white,line = '#A4E4CF','#FFD184','#FFFFFF','#C8D4CD'
def width(s,font,size):
    return pdfmetrics.stringWidth(s,font,size)
def label(x,y,s,font='Body',size=12,color=ink,w=None,center=False,spacing=0):
    advance = width(s,font,size)+max(0,len(s)-1)*spacing
    if w is not None: assert advance<=w+.05, (s,advance,w)
    if center: x-=advance/2
    assert x>=0 and x+advance<=W and 0<y<H, (s,x,y)
    text = doc.beginText(x,H-y)
    text.setFont(font,size)
    text.setFillColor(HexColor(color))
    text.setCharSpace(spacing)
    text.textOut(s)
    text.setCharSpace(0)
    doc.drawText(text)
    return advance
def box(x,y,w,h,paint):
    doc.setFillColor(HexColor(paint))
    doc.rect(x,H-y-h,w,h,stroke=False,fill=True)
def ring(x,y,r,paint,weight=0):
    if weight:
        doc.setStrokeColor(HexColor(paint))
        doc.setLineWidth(weight)
    else: doc.setFillColor(HexColor(paint))
    doc.circle(x,H-y,r,fill=not weight,stroke=bool(weight))
def stroke(verts,paint,thick=1):
    p=doc.beginPath()
    p.moveTo(verts[0][0],H-verts[0][1])
    for x,y in verts[1:]: p.lineTo(x,H-y)
    doc.setStrokeColor(HexColor(paint))
    doc.setLineWidth(thick)
    doc.setLineJoin(1)
    doc.setLineCap(1)
    doc.drawPath(p)
def copy(x,y,lines,w=218,size=12.1,leading=16.4,paint=ink):
    for line in lines:
        label(x,y,line,'Body',size,paint,w)
        y+=leading
def image(name,y):
    f=args.flight/(name+'.jpg')
    jpg=ImageReader(str(f))
    assert jpg.getSize()==(1008,567)
    doc.drawImage(jpg,22,H-y-94.5,168,94.5)
def section(x,y,r):
    # The viewpoint faces north. Positive circumferential travel goes right.
    ring(x,y,r,'#699890',2.1)
    ring(x,y,r+3,'#467779',.6)
    for i in range(72):
        a=i*pi/36
        pts=[(x+b*sin(a),y+b*cos(a)) for b in (r-2,r-(6 if i%6==0 else 3.3))]
        stroke(pts,'#659690',.6)
    ring(x,y,1.45,white)
    stroke([(x-r+5,y),(x-5,y)],'#507777',.55)
    stroke([(x+10,y),(x+r-5,y)],'#507777',.55)
    points=[]
    for i,q in enumerate(trace.values()):
        theta=((q['x']-farm['x'])/R)%(2*pi)
        radius=r*(1-q['y']/R)
        if i and 4<=i<=8:
            for step in range(1,13):
                t=angle+(theta-angle)*step/13
                points.append((x+sin(t)*radius,y+cos(t)*radius))
        points.append((x+sin(theta)*radius,y+cos(theta)*radius))
        angle=theta
    stroke(points,gold,1.95)
    for a,b in (points[0],points[-1]):
        ring(a,b,4,dark)
        ring(a,b,2.8,gold)
    for direction in (-1,1):
        Y=y+direction*r*.47
        stroke([(x-3.2,Y+2),(x,Y-2),(x+3.2,Y+2)],gold,1.55)
    label(x,y-r-9,'LAKE','Keys',8.3,mint,center=True,spacing=1.1)
    label(x,y+r+15,'FARM','Keys',8.3,mint,center=True,spacing=1.1)

box(0,0,W,H,paper)
box(0,0,W,194,dark)
label(22,27,'MERIDIAN   /   FREE FLIGHT','Keys',9.3,mint,230,spacing=1)
label(21,65,'Across the sky','Display',27.5,white,235)
copy(22,92,['Fly from Haven Ridge to the lake','directly above the farmhouse.'],231,12.6,17,white)
label(22,138,'KEYBOARD ROUTE','Keys',9.4,gold,spacing=1.1)
label(22,161,'%.2f km flown'%(log['distanceMetres']/1000),'Bold',13.6,white,116)
label(133,161,'30 km diameter','Body',12.4,mint,112)
section(335,96,66)
steps=[
    ('01-farm','01','Face north','M   F   T',[
        'Travel to 01 · Haven Ridge. Press F',
        'to fly. Press T and set Flight',
        'instruments to Always. Turn until',
        'the compass reads 000°.'
    ]),
    ('04-height','02','Climb','SHIFT + E',[
        'Aim for 13,500 m on the lower left.',
        'Release early and coast. Use E or Q',
        'to adjust. Look down and keep',
        'facing north.'
    ]),
    ('09-opposite','03','Circle the light','SHIFT + D',[
        'Release Shift near 40 E and D near',
        '46 E. Tap D to cross from E to W.',
        'Aim for 47.12 W, 25.18 N. Tap A',
        'to slide back if you go too far.'
    ]),
    ('13-swim','04','Swim','SHIFT + Q   G',[
        'Descend toward the causeway.',
        'Release Shift for the last 1,000 m.',
        'Stop over open water beside the',
        'bridge and press G to swim.'
    ])
]
for i,(name,num,title,keys,lines) in enumerate(steps):
    top=211+i*125
    if i: stroke([(22,top-15),(410,top-15)],line,.65)
    image(name,top)
    box(22,top,27,19,dark)
    label(35.5,top+13.1,num,'Keys',9.8,gold,center=True)
    w=label(203,top+13,title,'Bold',14.35,teal,150)
    keyWidth=width(keys,'Keys',10.5)
    assert 203+w+9<410-keyWidth
    label(410-keyWidth,top+12.5,keys,'Keys',10.5,muted)
    copy(203,top+36,lines,207,11.85,16.7)
box(0,699,W,69,'#E0EDE6')
label(22,722,'FIND YOUR WAY BACK','Keys',9.4,teal,spacing=1.05)
copy(22,743,['Press M at the lake and choose Save position. Travel to 01 · Haven','Ridge. Choose your save and press Recall to come back for a swim.'],388,11.3,15.2,ink)
doc.showPage()
doc.save()
print(args.output, args.output.stat().st_size, 'bytes')

