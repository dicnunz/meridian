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
 # Red cables align on the change in perspective. Overtakes under both arches.
 cut(0,   'sky',1445,   -23.6,0,  .55, 'Freefall'),
 cut(8,   'bridge',321, -21.5,.38,.11, 'Pass the truck'),
 cut(12,  'bridge',842, -22.7,.10,.42, 'Slip the gap'),
 # One set of wings, then a second set of hands at the wheel. Two wakes.
 cut(16,  'plane',67,   -24.6,.37,.14, 'Floatplane spray'),
 cut(20,  'plane',445,  -24.3,.13,.41, 'Starboard bank'),
 cut(24,  'skiff',748,  -21.9,.20,.26, 'Through the arch'),
 cut(32,  'falls',118,  -22.7,.17,.23, 'Over the crest'),
 cut(40,  'reef',395,   -23.6,.08,.18, 'Under the trout'),
 cut(43,  'reef',698,   -22.5,.18,.41, 'Break the surface'),
 # A thrown ball becomes a pitch. Save the crack of the bat.
 cut(48,  'basil',143,  -22.5,.28,.10, 'Basil catches'),
 cut(53,  'basil',827,  -24.0,.10,.21, 'The reward'),
 cut(56,  'bat',112,    -19.8,.22,.10, 'Home plate'),
 cut(60,  'bat',383,    -21.0,.10,.55, 'Hit the scoreboard'),
 # Reflections through the cabin glass into the carousel bulbs.
 cut(64,  'tram',36,    -25.0,.44,.10, 'Walk the aisle'),
 cut(68,  'tram',464,   -22.0,.11,.10, 'Flash over the tracks'),
 cut(72,  'tram',898,   -24.5,.13,.45, 'North Gate'),
 cut(76,  'fair',404,   -26.5,.34,.10, 'The carousel'),
 cut(80,  'fair',980,   -25.3,.13,.24, 'Sun Wheel'),
 cut(84,  'wings',34,   -24.3,.32,.31, 'Blue wings'),
 cut(88,  'moons',389,  -29.8,.19,.19, 'Jellyfish'),
 cut(92,  'fluke',56,   -24.4,.14,.13, 'Under the wing of a drone'),
 # Leave the sky organ entirely exposed at 45 s.
 cut(96,  'fluke',225,  -18.0,.13,.12, 'Reveal the whales'),
 cut(100, 'fluke',727,  -18.0,.09,.52, 'Lights over the whole city'),
 cut(104, 'orbit',345,  -21.7,.35,.11, 'Launch tube'),
 cut(112, 'orbit',930,  -26.1,.14,0,   'Saturn')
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
