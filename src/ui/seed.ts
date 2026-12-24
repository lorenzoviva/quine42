// What no longer follows the seed, for the master (T772, ADR-0420): the files of the seed this universe rewrote or deleted, those that miss a
// correction first, each with «Riprendi dal seme» (two clicks) or why it stays the world's. The same rows in the Direction and in the console;
// the kernel decides and commits (on a mirror the world does). Only the master sees it.

import type { Kernel } from '../kernel/kernel';
import type { SeedRow } from '../kernel/seeddrift';
import { el } from './dom';

const STATE: Record<SeedRow['state'], string> = { behind: 'il seme è cambiato', deleted: 'cancellato', rewritten: 'riscritto' };

/** The file pressed once: a second press within five seconds takes it back (no browser dialog: it would stop the page). */
let arming: { path: string; until: number } | undefined;

/** The rows, or nothing where there is no seed to compare with. `again` redraws; what the last try came to goes through it. */
export function seedSection(k: Kernel, said: string, again: (said: string) => void): HTMLElement[] {
  const v = k.seedView();
  if (!v) return [];
  const behind = v.rows.filter((r) => r.state === 'behind').length;
  const head = !v.rows.length
    ? 'Ogni file del seme segue le correzioni del kernel.'
    : `${v.rows.length} file del seme sono di questo mondo e non ricevono più le correzioni del kernel${behind ? `; ${behind === 1 ? 'di uno' : `di ${behind}`} il seme ha una versione nuova` : ''}. Riprendere un file lo riscrive com'è nel seme, con un commit: quello di ora resta nella storia.`;
  const row = (r: SeedRow): HTMLElement => {
    const what = [el('span', { class: 'path' }, r.path), ` — ${STATE[r.state]}`];
    if (r.held !== undefined) return el('div', { class: 'item', 'data-seed': r.path }, ...what, el('span', { class: 'note' }, `; non si riprende: ${r.held}`));
    const armed = arming?.path === r.path && arming.until > Date.now();
    const b = el('button', { class: armed ? 'danger' : '', 'data-seed-take': r.path }, armed ? 'Sicuro? Riprendi' : 'Riprendi dal seme') as HTMLButtonElement;
    b.onclick = () => {
      if (!(arming?.path === r.path && arming.until > Date.now())) {
        arming = { path: r.path, until: Date.now() + 5000 };
        return again(said);
      }
      arming = undefined;
      b.disabled = true;
      void k
        .takeFromSeed(r.path)
        .then((a) => (a.ok ? `✓ ${a.text ?? `${r.path} è di nuovo quello del seme`}` : `✗ ${a.reason ?? 'nessuna risposta'}`))
        .catch((e: Error) => `✗ ${e.message}`)
        .then(again);
    };
    return el('div', { class: 'item', 'data-seed': r.path }, ...what, ' ', b);
  };
  return [
    el('div', { class: 'note', 'data-seed-head': '' }, head),
    ...v.rows.map(row),
    ...(v.examples ? [el('div', { class: 'note' }, `${v.examples} moduli d'esempio del seme li ha tolti la Genesi: non tornano.`)] : []),
    ...(said ? [el('div', { class: 'note', 'data-seed-said': '' }, said)] : []),
  ];
}
