## Examples from MarkovJunior
<!-- the landscaper's third source of examples (T536, A1-11 of T500, docs/design/markov-allineamento.md § 4, ADR-0281): models of MarkovJunior's repository, whole, as the original writes them (MIT licence, the LICENSE beside this file). Each program in a fence runs on our engine voxel by voxel as the original's C# ran it (tests/sculptor-mxgmn.test.ts, lab/banco/conformita/uscite.json). -->
From MarkovJunior by Maxim Gumin (github.com/mxgmn/MarkovJunior, MIT licence, © 2022 Maxim Gumin), whole and as they are: they grow the
same here, seed for seed. They have no palette, no box and no ground of the game, and the first value fills the grid: read them for how
land grows by rules, not for what to draw.

Hills, 40 × 40 × 12: every cell with one below it becomes air, so the ground is the bottom layer; the ground grows into the air one cell
at a time, a cell at random beside it (a `one` with many steps: hills, never a box); a `convolution` then smooths each cell by its
neighbours.
```xml
<sequence values="BA">
  <prl in="B" out="A"/>
  <prl in="A *" out="B *" symmetry="()"/>
  <one in="AB" out="AA" steps="8000"/>
  <convolution neighborhood="NoCorners" periodic="True">
    <rule in="B" out="A" sum="10..18" values="A"/>
    <rule in="A" out="B" sum="10..18" values="B"/>
  </convolution>
</sequence>
```

River, 20 × 20 × 20: two seeds grow until they fill the grid, and where they meet is the river; it widens once, its corners are filled,
its banks are marked; then a few seeds of wood and the banks grow until nothing is left.
```xml
<sequence values="BWRUGE">
  <one in="B" out="W" steps="1"/>
  <one in="B" out="R" steps="1"/>
  <one>
    <rule in="RB" out="RR"/>
    <rule in="WB" out="WW"/>
  </one>
  <all in="RW" out="UU"/>
  <all>
    <rule in="W" out="B"/>
    <rule in="R" out="B"/>
  </all>
  <all in="UB" out="UU" steps="1"/>
  <all in="BU/UB" out="U*/**"/>
  <all in="UB" out="*G"/>
  <one in="B" out="E" steps="13"/>
  <one>
    <rule in="EB" out="*E"/>
    <rule in="GB" out="*G"/>
  </one>
</sequence>
```

OpenCave3D, 40 × 40 × 40: the inside is filled, half of it is emptied at random with a coin (`prl` with `p`, one step), and a
`convolution` like a cellular automaton turns the noise into rock with caves, different at every seed.
```xml
<sequence values="DA">
  <prl in="***/***/*** ***/*D*/*** ***/***/***" out="***/***/*** ***/*A*/*** ***/***/***"/>
  <prl in="A" out="D" p="0.5" steps="1"/>
  <convolution neighborhood="NoCorners">
    <rule in="A" out="D" sum="10..18" values="D"/>
    <rule in="D" out="A" sum="10..16" values="A"/>
  </convolution>
</sequence>
```
