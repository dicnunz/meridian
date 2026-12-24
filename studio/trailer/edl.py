from dataclasses import dataclass
from pathlib import Path
T=Path(__file__).resolve().parent
L=T/'lab'; sources=L/'source'; masters=L/'master'
HALL=sources/'Meridian-Waterworks.mp4'
# Grading controls per camera. Brightness, contrast, chroma, split-tone warmth, scatter, granularity, corner falloff.
looks={
 'iron':(3.6,1.036,1.053,.4,1.03,.83,.050),
 'brass':(6.6,1.025,1.055, .65,.97,.81,.043),
 'paper':(-1.7,1.029,.923,-.28,.48,.77,.109),
 'door':(2.6,1.035,1.045,.34,.98,.8,.043),
 'pass':(-.8,1.047,1.027,-.12,.79,.75,.047),
 'day':(.95,1.041,1.007,.24,1.01,.8,.057),
 'lake':(1.2,1.047,1.03,.32,.87,.81,.043),
 'wood':(1.6,1.024,.975,.41,.96,.85,.065),
 'claret':(3.3,1.032,1.06,.42,1.12,.8,.075),
 'drive':(3.7,1.026,1.017,.58,1.06,.78,.05),
 'field':(.75,1.05,1.015,.38,.81,.79,.065),
 'ridge':(-1.4,1.036,1.011,.25,.98,.8,.06)
}
@dataclass
class Cut:
 at:int; name:str; reel:str; start:int; grade:str; scale:float=1.; x:float=.5; y:float=.5
 @property
 def out(self):return masters/(self.name+'.mp4')
 @property
 def count(self):return self.end-self.at
 @property
 def size(self):return {'HALL':(2560,1440),'BOAT':(1920,1080),'AUTO':(1440,810)}.get(self.reel)
 @property
 def video(self):return self.reel in ('HALL','BOAT','AUTO')
 @property
 def first(self):return self.at/30
 @property
 def last(self):return self.end/30
 @property
 def duration(self):return self.count/30
 @property
 def inset(self):return self.start/30
# Every first frame is inclusive, at a fixed 30fps. All moving plates have unique source frames.
cuts=[
 Cut(   0,'works','HALL',0,'iron',1, .5,.47),
 Cut(  65,'shaft','HALL',155,'iron',1.08,.62,.41),
 Cut( 105,'stop','HALL',291,'brass',1.082,.53,.91),
 Cut( 181,'watch','HALL',611,'brass',1.15,.853,.34),
 Cut( 240,'letter','letter',0,'paper',1.19,.5,.391),
 Cut( 325,'door','HALL',703,'door',1,.5,.29),
 Cut( 386,'pass','pass',0,'pass'),
 Cut( 583,'quay','BOAT',1,'day',1,.5,.43),
 Cut( 644,'lever','BOAT',128,'brass',1,.5,.92),
 Cut( 690,'hull','BOAT',205,'lake',1,.5,.31),
 Cut( 766,'grove','grove',1,'wood'),
 Cut( 854,'wake','BOAT',346,'lake',1,.5,.72),
 Cut( 959,'coupe','car',0,'claret'),
 Cut( 981,'entry22','AUTO',14,'claret',1,.5,.5),
 Cut(1029,'gate','AUTO',111,'drive',1,.5,.88),
 Cut(1107,'flight','AUTO',271,'drive',1,.5,.55),
 Cut(1171,'home','home',0,'ridge'),
 Cut(1257,'title','TITLE',0,'title')]
def update():
 global by
 by={q.name:q for q in cuts}
 for i,c in enumerate(cuts):c.end=cuts[i+1].at if i+1<len(cuts) else 1440
update()
if __name__=='__main__':
 for c in cuts:print(f'{c.at:4d} {c.name:9} {c.count:3d} / {c.first:5.2f}–{c.last:5.2f}   {c.reel:7} {c.inset:4.2f}–{c.inset+c.duration:4.2f}')
