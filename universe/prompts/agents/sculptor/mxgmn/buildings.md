## Growing a building by rules: an excerpt from MarkovJunior
<!-- the mason's and the architect's third source of examples (T536, A1-11 of T500, docs/design/markov-allineamento.md § 4, ADR-0281): an excerpt, never the whole model (SeaVilla and ModernHouse are 20 000 and 30 000 characters, the author's answer 7 of T500), only what grows by rules; the lines as the original writes them, in its order (MIT licence, the LICENSE beside this file). The whole models run on our engine voxel by voxel as the original's C# ran them (tests/mj-conformita.test.ts), and tests/sculptor-mxgmn.test.ts checks that every element here is theirs, in their order, and that each piece compiles. -->
From SeaVilla and ModernHouse by Maxim Gumin (github.com/mxgmn/MarkovJunior, MIT licence, © 2022 Maxim Gumin): pieces of the only
buildings of the original, the parts that grow by rules, as they are. There they run on a coarse grid of nodes and edges that a `wfc`
laid before (hills of tiles, a partition into rooms); a structure of yours writes the same kind of loop on its plan. Each is a
`markov`: at every step the first child that matches, so the order of the children is the preference, and the loop ends when no child
matches.

SeaVilla, the bridges, a head that tries and undoes: R starts beside a node S over the void; it goes on two cells at a time, laying the
deck a under it and a node at every other cell; when it meets a node across it connects; when it can do neither it fails (r) and goes
back the way it came, undoing its deck; a bridge that would join nothing is cancelled. One head at a time, until no start is left.
```xml
<markov comment="draw all possible bridges">
  <one in="YR/BB/*B/SB" out="*r/**/**/**" comment="cancel purposeless bridge"/>
  <one in="BYB/BRB/BBB/BSB BhB/BBB/BBB/AaA" out="***/*B*/***/*** ***/*a*/*a*/***" comment="connect"/>
  <one comment="continue">
    <rule in="BSB/BRB/BBB/BBB/BBB *a*/BBB/BBB/BBB/BBB" out="***/*B*/***/*Y*/*R* ***/*a*/*a*/*h*/***"/>
    <rule in="BYB/BRB/BBB/BBB/BBB *h*/BBB/BBB/BBB/BBB" out="***/*B*/***/*S*/*R* ***/*a*/*a*/*a*/***"/>
  </one>
  <one comment="retract">
    <rule in="BBB/BBB/BYB/BrB *a*/BaB/BhB/BBB" out="*r*/***/*B*/*B* *B*/*B*/*B*/***"/>
    <rule in="BBB/BBB/BSB/BrB *a*/BaB/BaB/BBB" out="*r*/***/*B*/*B* *B*/*B*/*B*/***"/>
  </one>
  <one in="R" out="r" comment="fail"/>
  <one in="BSB/BBB AaA/BBB" out="***/*R* ***/***" comment="start"/>
</markov>
<prl in="r" out="B"/>
```

SeaVilla, a path that its goal stops: the longest path from the ends x to the goal l over the walkways (i, o, x); when it reaches l,
l becomes R, no goal is left and the loop ends.
```xml
<markov>
  <one in="lW" out="R*" symmetry="(xyz)"/>
  <path from="x" to="l" on="iox" color="W" longest="True"/>
</markov>
```

ModernHouse, the corridors, gates joined in pairs: when no goal is left, a gate A becomes the goal R (`one`, last: only when nothing
else matches); the gate farthest from it draws the longest corridor W to it, straight while it can (`inertia`); then both ends are
marked as done (F, N), and the next pair begins. A gate the corridors could not reach is joined to them after the loop.
```xml
<markov>
  <one>
    <rule in="WR" out="*F" />
    <rule in="WA" out="*N" />
  </one>
  <path from="A" to="R" on="aOS" color="W" longest="True" inertia="True" />
  <one in="A" out="R" />
</markov>
<path from="R" to="W" on="aOS" color="h" inertia="True" comment="some gates could have been blocked, so connect them to the main path" />
```

ModernHouse, the rooms, a walker that opens doors: on the grid of rooms, R is the walker's head, n a node it has passed, Y one not yet
reached, the edge it crosses becomes A, and above each edge is the wall it goes through: r already open, h an inner wall (it opens it),
U a window. In this order it moves to a node not reached, joins another head, loops back to a node passed or sprouts a new
head from one, through an open edge before a wall; through a window only when nothing else matches; it walks until every room is reached. (The original's loop also holds an `all` before these,
which retracts the windows over the main path.)
```xml
<markov>
  <one in="***r*** Raa*aaY" out="******* nAA*AAR" comment="move through unobstructed edge" />
  <one in="***h*** Raa*aaY" out="***r*** nAA*AAR" comment="move through inner wall" />
  <one in="***r*** Raa*aaR" out="******* nAA*AAn" comment="connect through unobstructed edge" />
  <one in="***h*** Raa*aaR" out="***r*** nAA*AAn" comment="connect through inner wall" />
  <one in="***r*** Raa*aan" out="******* nAA*AA*" comment="loop through unobstructed edge" />
  <one in="***h*** Raa*aan" out="***r*** nAA*AA*" comment="loop through inner wall" />
  <one in="***r*** naa*aaY" out="******* *AA*AAR" comment="sprout through unobstructed edge" />
  <one in="***h*** naa*aaY" out="***r*** *AA*AAR" comment="sprout through inner wall" />
  <one in="***U*** Raa*aaY" out="***r*** nAA*AAR" comment="move through window" />
  <one in="***U*** Raa*aaR" out="***r*** nAA*AAn" comment="connect through window" />
  <one in="***U*** Raa*aan" out="***r*** nAA*AA*" comment="loop through window" />
  <one in="***U*** naa*aaY" out="***r*** *AA*AAR" comment="sprout through window" />
</markov>
```
