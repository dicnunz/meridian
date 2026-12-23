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
