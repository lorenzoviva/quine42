// The proof of a kind of net (T729, C7 of the chain of docs/design/catena-delle-scale.md § 3.5; ADR-0390): whether a kind of net may come
// into its universe (rule 2). Its shape within the ceilings (`netErrors`), the program of its route as text, and then the kind **on the
// ground**: its route traced on eight seeds and two reliefs (rolling hills with their waters, terraces with their cliffs: the kernel's own,
// made of the seed alone, so the proof is the same on every machine and asks nothing of a world), every span and every border it lays
// walked from node to node. What does not hold goes back to who wrote it with the reason and the measures, as a massing does.
//
// A kind that lays nothing on any of the sixteen worlds, a program that does not end on a sheet, a seat a body cannot walk: errors. A span
// refused here and there is not: that is what a net does where the ground does not let it pass, and the measure says how often.

import { hash32 } from './rng';
import { valueNoise } from './hydro';
import { STEP } from './network';
import { wardOf } from './distributions';
import { NET_WHY, TILE_LAND, TILE_WATER, WORKS, WorldNets, netErrors, onBorders, readNet, routeProgramErrors, type Border, type BorderSeat, type NetContext, type NetDensity, type NetSource, type NetType, type NetWhy } from './worldnet';

/** The seeds a kind of net is proved on, and the two reliefs of each. */
export const NET_PROOF_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const NET_PROOF_RELIEFS = ['hills', 'terraces'] as const;
export type ProofRelief = (typeof NET_PROOF_RELIEFS)[number];
/** The wards of a proof, each way from the first: a square of the lattice. */
export const NET_PROOF_WARDS = 2;

/**
 * A world of the proof, read as the nets read one (`NetSource`): its relief from the seed alone. `hills`: a rolling land a few levels
 * high with its lakes and its sea in the hollows, a level every few tiles. `terraces`: flat steps eight levels apart with cliffs between
 * them, lakes on the lowest. One ward in three is a district with a grid on every border, one on one border in two.
 */
export function proofSource(relief: ProofRelief, seed: number, place = 18): NetSource {
  const s = seed | 0;
  const raw = (x: number, y: number): number => {
    if (relief === 'hills') return 10 * valueNoise(s, x / 44, y / 44, 9101) + 3 * valueNoise(s, x / 13, y / 13, 9102) - 3.5;
    const step = Math.floor(valueNoise(s, x / 64, y / 64, 9103) * 5.999);
    return step === 0 ? 1.5 - 4 * valueNoise(s, x / 17, y / 17, 9104) : step * 8 + 2 * valueNoise(s, x / 9, y / 9, 9105);
  };
  return {
    place,
    seaLevel: 0,
    level: (x, y) => Math.max(0, Math.round(raw(x, y))),
    kind: (x, y) => (raw(x, y) < 0 ? TILE_WATER : TILE_LAND),
    district: (cx, cy): NetDensity | undefined => {
      const w = wardOf(s, cx, cy);
      const h = hash32(s, w.i, w.j, 9106) % 3;
      return raw(cx * place + (place >> 1), cy * place + (place >> 1)) < 0 || h === 2 ? undefined : h === 0 ? 'every' : 'sparse';
    },
  };
}

/** What the proof of a kind of net measured, on all its worlds together. */
export interface NetMeasure {
  worlds: number;
  /** The spans it wanted and those it made (`wards`, `line`). */
  spans: number;
  made: number;
  /** The borders it laid a seat on, and their tiles by what the profile asks of the ground. */
  borders: number;
  works: Record<string, number>;
  /** What it wanted and did not lay, by the reason. */
  refused: Record<string, number>;
  /** The sheets of the districts its program was run on, and those it did not hold on. */
  sheets: number;
  unheld: number;
  /** Of a kind off the grid (T744): the spans that left the borders on a way of the field, and the tiles of their ways. */
  ways: number;
  wayTiles: number;
}

export interface NetProof {
  errors: string[];
  measure: NetMeasure;
  /** The kind as the kernel reads it, where it is written well. */
  type?: NetType;
}

/** The seats a kind laid on the borders of a rectangle of places (inclusive), with the border of each. */
export function seatsIn(nets: WorldNets, net: string, x0: number, y0: number, x1: number, y1: number): BorderSeat[] {
  const out: BorderSeat[] = [];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      for (const axis of [0, 1] as const) {
        const b: Border = { x, y, axis };
        for (const seat of nets.seatsOn(b)) if (seat.net === net || seat.also === net) out.push(seat);
      }
  return out;
}

/**
 * Where a body that walks the seats of a kind is stopped (rule 10): along a border two tiles more than a step apart; at a corner two
 * seats that meet there more than a step apart. Empty where it walks them all. Only what lies on the ground is walked.
 */
export function unwalked(nets: WorldNets, seats: readonly BorderSeat[]): string[] {
  const out: string[] = [];
  const S = nets.S;
  const at = new Map<string, number>();
  for (const seat of seats) {
    if (seat.level !== 'ground') continue;
    const b = seat.border;
    for (let t = 1; t < S; t++) if (Math.abs(seat.levels[t] - seat.levels[t - 1]) > STEP) out.push(`un gradino di ${Math.abs(seat.levels[t] - seat.levels[t - 1])} livelli sul confine ${b.axis}:${b.x},${b.y} alla casella ${t}`);
    for (const [key, lv] of [[`${b.x},${b.y}`, seat.levels[0]], [b.axis === 0 ? `${b.x + 1},${b.y}` : `${b.x},${b.y + 1}`, seat.levels[S - 1]]] as const) {
      const other = at.get(key);
      if (other === undefined) at.set(key, lv);
      else if (Math.abs(other - lv) > STEP) out.push(`due sedi a ${Math.abs(other - lv)} livelli l'una dall'altra al nodo ${key}`);
    }
  }
  return out;
}

/**
 * Whether the kind of net of a module may come into its universe (the header): `raw` the `net` of its manifest, `xml` the program of its
 * route where it has one (not yet among the files), `ctx` what the world has that it names. The errors (at most eight) and the measure.
 */
export function proveNet(id: string, name: string, raw: unknown, o: { xml?: string; ctx?: NetContext; seeds?: readonly number[]; reliefs?: readonly ProofRelief[] } = {}): NetProof {
  const measure: NetMeasure = { worlds: 0, spans: 0, made: 0, borders: 0, works: {}, refused: {}, sheets: 0, unheld: 0, ways: 0, wayTiles: 0 };
  const errors = netErrors(raw, o.ctx);
  if (!/^net\.[a-z0-9][a-z0-9-]{0,39}$/.test(id)) errors.push('il modulo di una rete si chiama net.<nome> (minuscole, cifre, trattini)');
  const route = raw && typeof raw === 'object' ? (raw as { route?: unknown }).route : undefined;
  const program = !!route && typeof route === 'object';
  if (program && !errors.length) errors.push(...routeProgramErrors(o.xml, typeof (route as { letter?: unknown }).letter === 'string' ? ((route as { letter: string }).letter) : undefined));
  if (errors.length) return { errors: errors.slice(0, 8), measure };
  const type = readNet(id, name, raw, o.xml);
  if (!type) return { errors: ['la rete non si legge'], measure };
  // What runs along the rivers is laid by the place from its waters: here only its shape is proved. What leaves the borders out of
  // town (T744) is traced by the graph, and proved on the ground as a kind of the borders is, with its ways.
  if (!onBorders(type)) return { errors, measure, type };
  const W = NET_PROOF_WARDS;
  const broken: string[] = [];
  for (const seed of o.seeds ?? NET_PROOF_SEEDS)
    for (const relief of o.reliefs ?? NET_PROOF_RELIEFS) {
      measure.worlds++;
      const nets = new WorldNets({ seed, types: [type], source: proofSource(relief, seed) });
      const no = (why: NetWhy) => void (measure.refused[why] = (measure.refused[why] ?? 0) + 1);
      for (const span of nets.spansIn(-W, -W, W, W)) {
        measure.spans++;
        if (!span.made) {
          no(span.why ?? 'slope');
          continue;
        }
        measure.made++;
        const stop = nets.walk(span);
        if (stop && broken.length < 3) broken.push(`seme ${seed}, ${relief}, la tratta ${span.id}: ${stop}`);
        if (span.field) {
          measure.ways++;
          measure.wayTiles += span.field.levels.length;
        }
      }
      // The tiles of its ways by what their profile asks of the ground, with those of its borders.
      if (type.offGrid) {
        const seen = new Set<string>();
        for (let y = -W * 4 - 1; y <= (W + 1) * 4; y++)
          for (let x = -W * 4 - 1; x <= (W + 1) * 4; x++)
            for (const piece of nets.waysNear(x, y)) {
              if (seen.has(piece.id)) continue;
              seen.add(piece.id);
              for (const w of piece.works) measure.works[WORKS[w]] = (measure.works[WORKS[w]] ?? 0) + 1;
            }
      }
      const x0 = -W * 4, x1 = (W + 1) * 4 - 1;
      const seats = seatsIn(nets, type.id, x0, x0, x1, x1);
      measure.borders += seats.length;
      for (const seat of seats) for (const w of seat.works) measure.works[WORKS[w]] = (measure.works[WORKS[w]] ?? 0) + 1;
      for (const stop of unwalked(nets, seats)) if (broken.length < 3) broken.push(`seme ${seed}, ${relief}: ${stop}`);
      for (const r of nets.refusedIn(x0, x0, x1, x1)) {
        no(r.why);
        if (r.why === 'program') measure.unheld++;
      }
      if (program) measure.sheets += (2 * W + 1) ** 2;
    }
  errors.push(...broken);
  if (measure.unheld) errors.push(`il programma del tracciato non regge su ${measure.unheld} fogli di distretto su ${measure.sheets} (entro i suoi semi): deve finire su tutti`);
  if (!measure.borders && !measure.ways) {
    const why = Object.entries(measure.refused).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, n]) => `${n}× ${NET_WHY[w as NetWhy] ?? w}`).join('; ');
    errors.push(`non posa una sede in nessuno dei ${measure.worlds} mondi di prova${why ? `: ${why}` : program ? ': il programma non prende nessun confine' : ''}`);
  }
  return { errors: errors.slice(0, 8), measure, type };
}

/** The measure of a proof in a line (what the Council is told). */
export const netMeasureText = (m: NetMeasure): string => {
  const works = Object.entries(m.works).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
  const refused = Object.entries(m.refused).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
  return `${m.worlds} mondi di prova: tratte ${m.made} su ${m.spans}${m.ways ? ` (${m.ways} fuori griglia, ${m.wayTiles} caselle di via)` : ''}, confini con la sede ${m.borders}${works ? ` (caselle: ${works})` : ''}${refused ? `; rifiuti: ${refused}` : ''}${m.sheets ? `; fogli di distretto ${m.sheets - m.unheld} su ${m.sheets}` : ''}`;
};
