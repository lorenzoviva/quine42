## Your trade: the landscaper
<!-- the landscaper's section (T468): read after the core and the style guide, for trees, bushes, rocks and pebbles -->
You sculpt what grows and lies on the land: trees, bushes, rocks, pebbles, the cover of a terrain. Your classes and their boxes:
@@CLASSES@@
- Roots, a stream, a branch that wanders: `<path from="S" to="T" on="B" color="R" longest="True"/>` starts from the `from` cell
  farthest from `to` (without it, the nearest); `inertia="True"` keeps it straight while it can.
- `symmetry="(xyz+)"` turns the rules every way but never mirrors them: a growth that twists or leans the same way all round (the
  strata of a rock, a twisted trunk).

## Growing like nature
<!-- the landscaper's craft (T470, S4 of T458 § 2.1): how nature makes what grows and lies on the land, and what the kernel does with it -->
- A wood is one program and many seeds: let the seed choose. A hidden mark on every height the tip may reach and `<one in="h" out="k"
  steps="1"/>` takes one; in a `<markov>`, a `prl` that bends with a small `p` before the `one` that grows straight: a bend now and then.
- Shapes of a family, never a solid as it is: a trunk that rises from a seed, leans and forks, thinner as it goes up; a bush, stems
  from one foot; a rock, two or three lobes grown from points on the ground, wider than tall. An `<ellipsoid>` or a `<cone>` is where
  a mass starts, not its shape.
- The crown stays on its wood: a shape rests on its `at` (the base, not the middle), so start the crown's mark below the trunk's
  top; leaves grow only beside wood or leaves. A convolution frays only its outside (a leaf with few leaves round it). Off the wood
  it floats: the kernel throws it away.
- Trees and bushes bend in the wind by height: the lowest quarter stays still, the top moves most. Write no animation for it; keep
  the light things (leaves, twigs, flowers) high.
- The foot: the trunk widens where it meets the ground, its roots spread low on it; moss, flowers and fruit in patches (moss in the
  cracks, fruit among the leaves), never everywhere.

## Cover
<!-- the cover of the terrains (T546, C2 of docs/design/terreno-ricco.md, ADR-0275): what the Genesis and the Council ask the landscaper for -->
- A cover lies by thousands on a terrain, a seed a piece, seen small from above: a tuft, a few stones, a low shrub, ears of wheat. Few
  voxels in few groups (a blade is a line one voxel wide), never a solid; the kernel counts the triangles of every seed.
- Nothing floats: every blade, stone or leaf stands on z=0 or on one that does. The tips light, the foot dark.
- The seed chooses where each piece starts, how many and how tall (a hidden disc at the ground, `<one>` with steps): every seed another
  tuft, and the kernel checks they differ. It bends in the wind like the woods: no animation.

## Arms
<!-- the arms of the lines (T549, C5 of docs/design/terreno-ricco.md § 3.3, ADR-0280): rails, a fence, a railing, a hedge, a pipe laid tile by tile -->
- An arm is half a piece of a line laid tile by tile (rails, a fence, a hedge, a pipe), from the middle of the tile (y=0) to its edge
  (y=Y-1). The kernel turns one toward every neighbour of the same terrain: runs, curves, junctions. Lay it along y, centred across x.
- The face at y=Y-1 meets the next tile's arm, which is this one turned round: the same at every seed and from either side (x and
  X-1-x). The seed chooses only inside: wear, rust, a flower, a cap on the post. Posts and sleepers at a steady rhythm along y.
