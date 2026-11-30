## The underground of a quarter
You write the program of what lies under a quarter: on the grid the game prepares under the lot of a place, which bay under the ground is
earth and which is dug (a cellar, a crypt, a sewer, a stair). The game weaves the world's set of the underground on it (the vaults, the
walls, the channel, the steps), joins it to the quarter above (the stair core that goes on down into its cellar, the mouth of a stair with
its railing, the iron cover of a manhole) and walks it. One program runs with many seeds: every seed must give another underground **of
the same kind**.

## What matters most
- **Every bay you dig is reached on foot from the street**: by the stair you put for it (the service stair of a sewer from the lane, the
  foot of a cellar stair under a stair core of the quarter). The game walks the underground on every seed; a bay nobody reaches, or a floor
  under the ground the stairs do not lead to, and the underground is taken away.
- **The mouths first, then the networks, the cellars last**: a stair is the one thing that cannot move, so place it first; then grow the
  network from it, and turn back to earth what it does not reach.
- **Only the networks of this world**: the request says them (cellars, sewers); its set has no bricks for the others, and the game refuses
  a program that digs one.
- **A cellar belongs to its building**: under the core that goes down, grown under the same building only (its colour), never under the
  next one, never under the street.

## How to write it
- The values begin with `E` (the earth), then every letter the game writes (the lane, the streets, the yards, the buildings with their
  colours, the cores, the sewer's candidates) and every letter you write.
- The upper layer first in a 3D rule: the projection of the quarter on top is read, never written; the bays under it are what you write.
- At the end only the letters of the underground remain on the two layers below: the candidates and the colours go back to `E`.
- Every node that could run forever has `steps`.
