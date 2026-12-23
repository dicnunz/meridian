# People at street level

The six cuts use the same coordinate chart as the original head. Short pigment stays under the ends of the hairs. A second layer of curved, tapered tufts grows from individual triangles, with length, width, colour, grey coverage, comb and density selected per cut. Each tuft samples the four animation channels on its own triangle. The smaller version keeps the silhouette and a sparser layer of tufts. Distant heads use a projection sampled from the dressed close model.

Material 9 reserves 8.569–8.833 for the wet edge of an eyelid, 8.955–9 for beard cover, and 9–9.431 for the collar blend. Material 10.25 marks the tufts. Every shaft uses a UV chart running from root to tip. Stay off the collar blend when planting roots. Moving the head should never tug on the hairs via the shoulder joint.

The incisors have UVs for the cutting edge, neck and sides. The lower lip unrolls during speech. Each eye has a variable pupil, irregular collarette, limbal ring, fine radial and circumferential fibres, vessel colour, moving reflections, tear film, and a highlight split across the cornea. The far atlas carries each person's pigment.

## Rebuild and inspect

Run from the project root. The two shell tools need a C++20 compiler, Embree 4 headers and library, OpenMP, and ImageMagick. Set `EMBREE_INCLUDE` to the parent of `embree4`. On the test machine the default points at a temporary development include tree. The lighting solver uses a cosine distribution with 640 directions. It measures both sides of fibres and filters the scalp and eyelash masks before accumulating light. The distant projection uses five samples on each axis.

```sh
bash tools/valley/people/light.sh 640
node tools/valley/people/comb.js
bash tools/valley/people/polar.sh 5
for name in barber bite mouth iris wink eyebrow shelter rim crown variants
do
  node "tools/valley/people/$name.js" || exit 1
done
node tools/ensemble.js
node tools/chorus.js
node tools/heads.js jaw 0,1,2,3,5,6,9,10,12,13,14,15,16,19,22,23 macro 560 2
node tools/heads.js look 0,1,2,3,5,6,9,10,12,13,14,15,16,19,22,23 rehearse 560 2
```

The last two commands render production geometry and shaders under controlled light with the game camera close to the subject. They isolate the face and exclude the world and final exposure pass. Use the game to judge the result in context. The browser tests accept `MERIDIAN_MESA=1` on a CPU renderer.

## Seated groups

The terrace, market, harbour and high railway use a shared conversation clock for each group. It runs independently of visibility. Eyes move toward the next speaker ahead of the turn of the face. The lips close within a syllable and the eyebrows, fingers and head respond over the longer phrase. A listener can smile and nod while someone else has the floor. These are ambient conversations. In the streets that have voices the envelope controls the background murmur. The animation does not claim to match a spoken recording.

The height of each seat, distance to the front edge and height of the table dictate the arm path. The forearm pivots around a solved elbow. The shortest tables keep the leading hand above the rim. Elsewhere the person raises it from the knee, sweeps around the edge, turns the palm, then settles. Grip releases on emphasis. A single patron rests with both forearms down.

Run these from the project root to reconstruct the real seating plan and clothes. The optional first argument is a saved set of terrace positions for rapid tuning. Omit it for release checks.

```sh
node tools/valley/people/diners.js
SAMPLES=440 node tools/valley/people/china.js
SAMPLES=55 node tools/valley/people/touch.js
node tools/valley/people/hem.js 6
```

The first test tracks speaker changes and wrist and elbow continuity. The second poses the close sleeves, skin and finger morphs and checks vertices against the tabletops and conservative service volumes at the actual offsets. The third compares the moving hand triangles with the fitted shirt and trouser triangles, including the folded hem. These are sampled checks. Inspect hands at the terraces and café, particularly at the beginning and end of a gesture.
