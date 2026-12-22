# Animal meshes and diagnostics

Run from the project root. The game ships the meshes and lighting, so a normal build needs only Node. Regenerating the meshes uses numpy, scipy and VTK. The visibility bake uses C++20, OpenMP and Embree 4. Point EMBREE_INCLUDE at its include directory if needed.

```sh
python3 tools/valley/fauna/dairy.py
python3 tools/deercoat.py
python3 tools/hounds/coat.py
python3 tools/valley/fauna/pastern.py
tools/valley/fauna/coats.sh 1536
```

Rebuild the joint weights after any change to a rest mesh. Rebuild coat lighting after any change to geometry or vertex order, even for small parts such as the collar. The game checks receiver counts when it binds each mesh.

```sh
node tools/deer.js
node tools/gait.js
node tools/valley/fauna/tread.js
for k in 0 1 2
do
  node tools/valley/fauna/stress.js "$k"
  node tools/valley/fauna/trot.js 0,1,2 "$k"
  node tools/valley/fauna/leap.js 0,1,2 "$k"
done
node tools/valley/fauna/lights.js qa/fauna
node tools/hounds/plates.js qa/hounds
```

The first three tests sample joint lengths, hoof placement and grazing on the actual terrain. The next three deform each continuous hide and test nonadjacent triangles for intersections. They exclude overlapping accessories, teeth and individual fibres. For the last two tests, use MERIDIAN_MESA=1 on the headless Linux machine.
