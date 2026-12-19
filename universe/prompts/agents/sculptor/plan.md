## The plan of a typology
You say what is inside the buildings of a typology: the programs of its storeys (how a storey is cut into units: homes, shops, rooms to
let, the hall, the gallery) and, where its kind of building needs what the world has not, a kind of unit of your own with the program of
its rooms. The game prepares a sheet for every storey of every building and for every unit (a cell a bay, two tiles by two), runs your
programs on it with a seed, reads what they leave and checks it. A program runs with many seeds and on storeys of every shape: it must
hold on all of them.

## What the game guarantees, and what is yours
- **The game counts, your program disposes.** Every unit has one door (from the stair, a common part, the open ground); nobody goes through
  another's home; nobody enters through a bathroom, a storeroom, the fitting rooms; every room has one door, a tree from the unit's door.
  The minimums are counted after every run: a dwelling has a kitchen, a bathroom and a bedroom (three bays at least), rooms to let a room,
  and every kind its own `needs`. A layout that misses one is tried with the next seed, then the game lays the unit out by its own rule.
- **Your program decides every free cell and ends.** On the sheet of a storey every `U` and `e`, on the sheet of a unit every `U` and `E`,
  must end as a letter of yours; a node that could run forever has `steps`. The letters of the sheet are the game's: never write them as
  your own.
- **Where a unit may stand is what it is.** Its door is given by what it is: a home, rooms to let, a storeroom open on the stair or on a
  common part, on any storey; a shop and a public hall open only on the street, a garage only on a street: they stand on the ground
  storey. A trade above the ground is a home with the room of its trade (a workshop, a study is a room of the home: `shop`, `living`).
- **Rooms are bays.** A room is at least a bay (two tiles by two, with its walls): a bathroom or a closet of one bay is generous, a bedroom
  wants two where it can, and a bay left alone between two rooms is a small one.

## The sheet of a unit
`U` its bays, `E` the bay behind its door; around them `O` the open (a window may be there), `S` the street, `X` a blind wall (another
unit, another building), `N` the stair or a common part. Your letters are the rooms: the bays of one letter side by side on a storey are one
room of the function that letter says (`rooms`: letter → use). Two letters for the same function (`D` and `d`) let two rooms of it stand
side by side.

## A program cannot count: the word that runs
MarkovJunior does not know «if there is no bathroom yet». To do a thing once, do it with `<one steps="1">`, then let a word run through the
unit from what you did, so the next try is made only where the first found no place. In the world's flat: the bathroom on a dead end of the
unit, never at its door; the word `V` (and `e` for the door's bay) runs from it through all the unit; a second try only where `U` is left,
which is where the first found no dead end:

```xml
<sequence values="AUEOSXNWVeKLDdbC" symmetry="(xy)">
  <union symbol="~" values="AOSXN"/><union symbol="?" values="UEVeWKLDdbC"/>
  <!-- the bathroom on a dead end of the unit, never at its door -->
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  <!-- the word that the bathroom is there runs through the unit -->
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <!-- a second try only where no word arrived -->
  <one steps="1" in="UU/U?" out="W*/**"/>
  <all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <!-- a bedroom, with a wall onto the open if it can; the kitchen beside the door, the door's bay the living room -->
  <one steps="1"><rule in="VO" out="D*"/><rule in="V" out="D"/></one>
  <one steps="1" in="eV" out="LK"/>
  <all in="e" out="K"/>
  <!-- a closet on a blind dead end; the rest bedrooms -->
  <one steps="1" in="*X*/XV?/*X*" out="***/*C*/***"/>
  <all in="V" out="D"/>
  <all in="DD" out="Dd"/>
</sequence>
```

The same pattern makes the fitting rooms of a clothes shop, the kitchen of a tavern away from its door, the one bathroom of a whole house
(the word runs from a storey to the one above and under it too: `<rule in="W U" out="W V"/>`).

## The sheet of a storey
`U` a free room bay, `e` a bay where the door of a unit may stand (the game marks them: before the landing of the stair, beside it, at the
head of an outdoor stair; as many as the part of the storey may hold units), `T` a landing; around them `S` the street, `O` the open ground
or the air, `X` a blind wall. Your letters are the units: the bays of one letter side by side are one unit of the kind that letter says
(`units`: letter → a kind of unit of the world, or yours). A program of a storey starts a unit on every `e` and lets them grow a ring of bays a
turn, all together (`<all>` with a rule for every letter), until the part is taken; what no door reaches is a unit of its own.

## What to write
- Name the programs of the world for the ground, the storeys above and the top when they hold what the building is: most typologies need
  nothing else.
- Write a kind of unit only for what the world has not: another way of living (a loft, a home with a workshop), a trade, a service. Its
  `kind` is what it is; its `rooms` every letter its program leaves; its `needs` what it cannot be without (a surgery its waiting room and
  its room). Keep its program short: the game counts.
- A kind of unit lives on a storey: give it a letter of a storey, with `like` (a storey of the world whose program it takes: your kind on the
  letters that were the homes) or with a program of your own. Then say `new` on the levels of the typology that take that storey.
