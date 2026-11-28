// The massings of T559: one for each style of the bench's confirmation round, MarkovJunior programs with the letters of T557's massings
// (../estratti/masse.ts: `@` air · S street or yard · U free ground · O the ring · Y a yard · h a footprint · z a lot left empty · a b c the
// height of a building · H B R its storeys and roof), so that the program of T557 takes them as they are. The sources stand in 3 × 3, 3 × 2
// and 2 × 2 bays (two storeys and the roof's bay): the footprints are those, and a little larger where the set lets the facades repeat.
//
// `ville` (moderna, the author: «villa con vetrate, terrazza e scala esterna»): villas on their own in gardens, 3 × 3, 3 × 2 and now and then
//   2 × 2, a yard all around and many lots left a garden; one or two storeys, never three (a villa, not a block of flats).
// `officine` (steampunk): workshops and engine houses, 3 × 3 to 4 × 3 and 4 × 4, a narrow yard between them, of two or three storeys.
// `locande` (locanda, the author: a low and sparse massing, three storeys at most): small inns and houses facing the main street as T557's
//   taverns of `mesa`, 2 × 2 of one to three storeys (the footprint the set holds beside others, impronte.ts), fewer lots left empty,
//   some set back.

import type { MassingSpec } from '../estratti/masse';

/**
 * The massing is an envelope (../estratti/masse.ts, `roles`): a bay of a building on the ground at the edge of its footprint (`Y`, written
 * last by the massing) may be a room or a porch, one inside it is a room; one above may be a room or a terrace; the roof is a roof; a street
 * is only a street. The rich models have porches and terraces at their edges and stepped volumes: with T557's roles (a footprint all rooms, a
 * storey all rooms) the wave refuses every block of `moderna` and `steampunk`; with porches anywhere, or the air in place of a roof (the
 * air of a set weighs a hundred times a roof), it fills whole footprints with the source's edge bays, a slip of glass or a post.
 */
const ENVELOPE: MassingSpec['roles'] = { '.': ['A'], S: ['S'], H: ['H'], Y: ['H', 'Y'], B: ['B', 'R'], R: ['R'] };
/** The edge of a footprint on the ground: a bay of a building beside the street, written after the yards became street. */
const EDGE = `
  <all>
    <rule in="HS" out="YS"/>
  </all>`;

export const VILLE: MassingSpec = {
  name: 'ville',
  storeys: 3,
  streets: 'cross',
  roles: ENVELOPE,
  xml: `<sequence values="@SUOYhzabHBR" symmetry="(xy)">
  <union symbol="~" values="SOUY"/>
  <!-- the gardens: a footprint at a time at random, with a margin of ground all around that becomes a yard at once -->
  <markov>
    <all>
      <rule in="hU" out="*Y"/>
      <rule in="h*/*U" out="**/*Y"/>
    </all>
    <one>
      <rule in="~~~~~/~UUU~/~UUU~/~UUU~/~~~~~" out="*****/*hhh*/*hhh*/*hhh*/*****" p="1"/>
      <rule in="~~~~~/~UUU~/~UUU~/~~~~~" out="*****/*hhh*/*hhh*/*****" p="1.2"/>
      <rule in="~~~~/~UU~/~UU~/~~~~" out="****/*hh*/*hh*/****" p="0.3"/>
    </one>
  </markov>
  <!-- every villa: a garden (the lot left empty), one storey, two storeys -->
  <markov>
    <all>
      <rule in="zh" out="zz"/>
      <rule in="ah" out="aa"/>
      <rule in="bh" out="bb"/>
    </all>
    <one>
      <rule in="h" out="z" p="0.25"/>
      <rule in="h" out="a" p="0.25"/>
      <rule in="h" out="b" p="0.5"/>
    </one>
  </markov>
  <prl>
    <rule in="@ a" out="R H"/>
    <rule in="@ @ b" out="R B H"/>
  </prl>
  <prl>
    <rule in="U" out="S"/>
    <rule in="O" out="S"/>
    <rule in="Y" out="S"/>
    <rule in="z" out="S"/>
  </prl>
${EDGE}
</sequence>`,
};

export const OFFICINE: MassingSpec = {
  name: 'officine',
  storeys: 4,
  streets: 'cross',
  roles: ENVELOPE,
  xml: `<sequence values="@SUOYhbcHBR" symmetry="(xy)">
  <union symbol="~" values="SOUY"/>
  <!-- the yards: footprints of 3 × 2 to 4 × 4 bays, one at a time at random, a yard all around them at once -->
  <markov>
    <all>
      <rule in="hU" out="*Y"/>
      <rule in="h*/*U" out="**/*Y"/>
    </all>
    <one>
      <rule in="~~~~~~/~UUUU~/~UUUU~/~UUUU~/~UUUU~/~~~~~~" out="******/*hhhh*/*hhhh*/*hhhh*/*hhhh*/******" p="0.4"/>
      <rule in="~~~~~~/~UUUU~/~UUUU~/~UUUU~/~~~~~~" out="******/*hhhh*/*hhhh*/*hhhh*/******" p="1"/>
      <rule in="~~~~~/~UUU~/~UUU~/~UUU~/~~~~~" out="*****/*hhh*/*hhh*/*hhh*/*****" p="1"/>
    </one>
  </markov>
  <!-- the height of every workshop, two or three storeys (the set holds a large footprint of one storey only under a storey: impronte.ts):
       one cell of it at random, then the whole footprint -->
  <markov>
    <all>
      <rule in="bh" out="bb"/>
      <rule in="ch" out="cc"/>
    </all>
    <one>
      <rule in="h" out="b" p="0.65"/>
      <rule in="h" out="c" p="0.35"/>
    </one>
  </markov>
  <prl>
    <rule in="@ @ b" out="R B H"/>
    <rule in="@ @ @ c" out="R B B H"/>
  </prl>
  <prl>
    <rule in="U" out="S"/>
    <rule in="O" out="S"/>
    <rule in="Y" out="S"/>
  </prl>
${EDGE}
</sequence>`,
};

export const LOCANDE: MassingSpec = {
  name: 'locande',
  storeys: 4,
  streets: 'main',
  roles: ENVELOPE,
  xml: `<sequence values="@SUOYhzabcHBR" symmetry="(xy)">
  <union symbol="~" values="SOUY"/>
  <!-- the front on the main street: 2 × 2 footprints whose front row touches the street, a yard around them at once (the set holds a
       3 × 2 only of two storeys and on its own, never across a yard from another building: impronte.ts and the README) -->
  <markov>
    <all>
      <rule in="hU" out="*Y"/>
      <rule in="h*/*U" out="**/*Y"/>
    </all>
    <one>
      <rule in="SSSS/~UU~/~UU~/~~~~" out="****/*hh*/*hh*/****" p="1"/>
    </one>
  </markov>
  <!-- then, fewer, set back, 2 × 2 -->
  <markov>
    <all>
      <rule in="hU" out="*Y"/>
      <rule in="h*/*U" out="**/*Y"/>
    </all>
    <one>
      <rule in="~~~~/~UU~/~UU~/~~~~" out="****/*hh*/*hh*/****" p="1"/>
    </one>
  </markov>
  <!-- the height of every building: none (the lot stays empty), one, two, three storeys -->
  <markov>
    <all>
      <rule in="zh" out="zz"/>
      <rule in="ah" out="aa"/>
      <rule in="bh" out="bb"/>
      <rule in="ch" out="cc"/>
    </all>
    <one>
      <rule in="h" out="z" p="0.2"/>
      <rule in="h" out="a" p="0.35"/>
      <rule in="h" out="b" p="0.35"/>
      <rule in="h" out="c" p="0.1"/>
    </one>
  </markov>
  <prl>
    <rule in="@ a" out="R H"/>
    <rule in="@ @ b" out="R B H"/>
    <rule in="@ @ @ c" out="R B B H"/>
  </prl>
  <prl>
    <rule in="U" out="S"/>
    <rule in="O" out="S"/>
    <rule in="Y" out="S"/>
    <rule in="z" out="S"/>
  </prl>
${EDGE}
</sequence>`,
};
