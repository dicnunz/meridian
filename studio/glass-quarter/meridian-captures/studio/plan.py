"""Meridian in a Minute. Picture edit decisions, in beats at 128.
The picture column is the starting *finished* source frame, zero-based.
Duration to the next record. No repeats, time warps, generated frames,
burn-in, end card or letterbox. Audio stays on the 48 kHz source clock.
"""
from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path
import json, math, sys
FPS=60
TOTAL=60*FPS
beat=Fraction(15,32)
def frame(t):
    return math.floor(t*FPS+.5)
def beat_at(count):
    return frame(beat*count)
@dataclass
class Edit:
    pos:int
    name:str
    start:int
    lev:float
    head:float
    tail:float
    action:str
    length:int=0
    @property
    def end(self):return self.start+self.length
    @property
    def src(self):return self.start/FPS
    @property
    def tc(self):return self.pos/FPS
    @property
    def sec(self):return self.length/FPS
    @property
    def stop(self):return self.tc+self.sec
    @property
    def report(self):return Path('proof')/(self.name+'-review.json')
    @property
    def metadata(self):return json.loads(self.report.read_text())
    @property
    def file(self):return Path('Clips')/self.metadata['name']
def cut(beats,name,f,level=-25,head=.08,tail=.15,action=''):
    return Edit(beat_at(beats),name,f,level,head,tail,action)
edits=[
 # The wide shot of the farm already shows the whole world curling overhead.
 # Match the lake, then cut on the red bridge towers to the driver's seat.
 cut(0,   'sky',19,      -25.6,0,  .16, 'Over the farm'),
 cut(8,   'sky',1445,    -23.8,.24,.50, 'Dive to the bridge'),
 cut(16,  'bridge',267,  -21.8,.38,.14, 'Pass the red car'),
 cut(22,  'bridge',810,  -22.5,.13,.37, 'Slip the gap'),
 # The red car becomes a dark launch. Change to the view over the bow
 # as the boat turns. At beat 44, break the surface into the reflection.
 cut(28,  'skiff',324,   -24.3,.28,.18, 'Skiff wake'),
 cut(32,  'skiff',750,   -22.4,.15,.20, 'Under the arch'),
 cut(40,  'reef',395,    -22.5,.09,.16, 'Swim under the trout'),
 cut(43,  'reef',698,    -22.5,.13,.36, 'See the cylinder reflected'),
 # One thrown ball gives way to another. Keep the actual ball impact at
 # frame 174 of Larkspur, then follow all the way through the score.
 cut(48,  'basil',63,    -22.9,.29,.09, 'Fetch'),
 cut(53.5,'basil',839,   -24.5,.08,.24, 'Scratch behind the ears'),
 cut(56,  'bat',118,     -21.5,.22,.07, 'Home plate'),
 cut(59.5,'bat',431,     -22.4,.08,.52, 'Hit the scoreboard'),
 # The flight up out of the lake echoes the opening. Carry the bank
 # through the landscape, then match the points of light at blue hour.
 cut(64,  'plane',52,    -24.1,.17,.16, 'Floatplane spray'),
 cut(70,  'plane',432,   -24.0,.14,.21, 'Starboard bank'),
 cut(76,  'plane',921,   -25.4,.22,.34, 'Juniper Falls'),
 cut(82,  'sky',708,     -26.3,.34,.49, 'Around the axis'),
 cut(88,  'fluke',0,     -25.7,0,  .42, 'One drone'),
 # The orchestra drops out at 45 seconds and leaves the player on the organ.
 cut(96,  'fluke',225,   -17.95,.18,.12, 'Whale and calf'),
 cut(100, 'fluke',727,   -18.2,.11,.52, 'Lights over the whole city'),
 cut(104, 'orbit',345,   -21.6,.35,.11, 'Launch tube'),
 cut(112, 'orbit',930,   -27.2,.17,0,   'Saturn')
]
def score(edits,total):
    for i,e in enumerate(edits):
        nextframe=edits[i+1].pos if i+1<len(edits) else total
        e.length=nextframe-e.pos
        assert e.length>20 and e.start>=0
        if e.report.is_file():
            assert e.end<=e.metadata['frames'],e
    assert sum(e.length for e in edits)==total
    return edits
score(edits,TOTAL)
if __name__=='__main__':
    for e in edits:
        print('%05.2f  %5s  %4d - %4d   %2.2f  %s'%(e.tc,e.name,e.start,e.end-1,e.sec,e.action))
