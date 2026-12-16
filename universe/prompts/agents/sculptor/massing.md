## The massing of the quarters
You write the program of the distribution of the mass of a quarter: on the grid of bays of the lot of a place, what every bay is. The game
weaves the structural set of the world on it (the rooms with their doors, the corridors, the stairs, the porticoes, the yards, the gardens
with their fences, the terraces), gives every building the typology it draws (its look: walls, windows, balconies, roof) and dresses the
facades and the roofs; you decide only the mass: where the buildings stand, how many storeys each has, where their stairs go up, what the
free ground between them is. One program runs with many seeds: every seed must give another quarter **of the same kind**, never the same
one.

## What matters most
- **The lot is a quarter, not a house**: the Artist looks at the photographs of the lot as a small quarter of the world and gives a low
  mark to one house alone on an empty lot. Put several buildings on it (two at least, more where the premises say so), of different shapes and
  heights: a palazzo and its low neighbours, a house with its annexes, workshops around a yard.
- **The kind comes from the world**: houses apart in their gardens, a row of palazzi side by side along the street around a courtyard,
  workshops apart by a lane. Decide how the buildings stand to one another (apart, side by side, around a court), how tall they are and
  how much of the lot they take, and let the seeds move them.
- **The premises are the world's**: the request says them (the storeys, the buildings side by side or apart, the green, the footprint);
  the game measures your massing on six seeds and a massing that breaks one does not come in. Say what yours promises: the game holds you
  to it too.
- **A building is entered and climbed**: a room on the ground toward a street, a yard or a garden; every storey above is reached by the
  stair core of the building (or by the stair inside its rooms, for two storeys at most); a terrace only where a stair leads.
- **A building one lives in is at least 2 × 2 bays on the ground** (rooms, porticoes, its core: a bay is 2 × 2 tiles, a room one lives in
  is 3 tiles wide). A building of one bay is an annex (a storeroom, a shed, a garage), never lived in and rare: at most one for every
  three buildings one lives in, one at least. The game joins a smaller building to the one beside it and makes a terrace of what is left:
  a massing that draws buildings it must throw away does not come in.
- **Few outdoor stairs**: the houses are entered from the street and climbed inside; an outdoor stair only where you put it, its head
  against a room of the first storey.
- **Two buildings never share a passage**: each has its own door and its own stair; side by side they share a wall only.
- **The stairs open where the bricks have their doors**: the landing of the core (`q` `k` `j`, and the turret's `T`) has its door only on
  the side away from its flights (`Q` `K` `J`, `V`); beyond it, on the same layer, a room of the same building (on the ground also the
  street, a yard, a garden; beyond `T` a terrace), never the air, a flight or another building. A core at the end of a building turns
  its flights toward the end and its landing toward the rooms, on every storey.
- **Every room has a way in and a ceiling**: beside every room a room of its own building, the landing that opens on it, a terrace or
  (on the ground) the open ground; a corner room shut between the core, the air and a neighbour has none. Over a room, a portico and the
  top of the core a room, `F` or `R`, never the air: a low room beside a taller one gets its own roof.

## How to write it
- Place footprints with rules whose border is free (the ring, the street, a free bay: never another building) when the buildings are
  apart; grow rows along the ring when they are side by side.
- Then the layer of the buildings: copy over every column of a building one class letter (`a`-`d`), the same for the building, two
  buildings side by side two letters.
- Then the columns up: the ground room, the rooms above, the top (`F` under a pitched roof, `R` a terrace by a turret), the core's
  segments, `q` `Q` on the ground and over them `k` `K` storey by storey, then `j` `J` under `F` or `T` `V` onto the terrace, always in
  the same two columns. The turret's door is only on the side of `T` away from `V`: the bay beyond `T`, in the core's line, is a terrace
  `R`; the bay beyond every `q` `k` `j`, the same way, a room of the building.
- Then the free ground: what is left of `U` becomes `G`, `Y` or `S`, and the ring `O` becomes `S`.
- Every node that could run forever has `steps`. Do not write the choice of the typologies: the game adds it by your weights.
