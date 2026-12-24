// Kernel console: the simulator's view of the universe. Log, faults, commits, modules,
// the AI gateway, the agent, import/export.

import type { Kernel } from '../kernel/kernel';
import type { GuestsView } from '../kernel/universes';
import { tallyLine } from '../kernel/ai/usage';
import { feePercent } from '../kernel/credits';
import { $, el } from './dom';
import { closeButton } from './panels';
import { feedLine } from './feed';
import { paceRow } from './pace';
import { seedSection } from './seed';

type Tab = 'log' | 'faults' | 'commits' | 'modules' | 'ai' | 'agent' | 'universe';

const TABS: Array<[Tab, string]> = [
  ['log', 'Log'],
  ['faults', 'Anomalie'],
  ['commits', 'Commit'],
  ['modules', 'Moduli'],
  ['ai', 'Concilio'],
  ['agent', 'Agente'],
  ['universe', 'Universo'],
];

export class Console {
  private root = $('#console');
  private tabs = el('div', { class: 'tabs' });
  private body = el('div', { class: 'body' });
  private tab: Tab = 'log';
  private timer = 0;
  onEdit?: (path: string) => void;
  onClose?: () => void;
  onGenesis?: () => void;
  /** The master of a multiplayer game (T42d): a copy of the universe with another master, under a new name. */
  onClone?: (nome: string, master: string, titolari: 'restano' | 'master') => Promise<string | null>;
  /** The master of a multiplayer game (ADR-0194): the guests and the invites of a private universe, through the store. */
  guests?: (method: 'GET' | 'POST' | 'DELETE', body?: Record<string, unknown>) => Promise<GuestsView>;
  /** The universe's name on the server, for the invite's link: the folder's, which universe.json may not say. */
  universeName?: string;
  dev = false;

  constructor(private kernel: Kernel) {
    const close = closeButton(() => this.close());
    this.root.append(el('div', { class: 'head' }, el('span', { class: 'brand' }, 'RUNE // kernel'), this.tabs, close), this.body);
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
      e.stopPropagation();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(tab?: Tab): void {
    if (tab) this.tab = tab;
    this.root.hidden = false;
    this.render();
    this.timer = window.setInterval(() => {
      if (this.tab === 'log' || this.tab === 'faults' || this.tab === 'ai') this.render();
    }, 700);
  }

  close(): void {
    this.root.hidden = true;
    clearInterval(this.timer);
    this.cardNote = '';
    this.seedSaid = '';
    this.arming = undefined;
    // Read again at the next opening; an invite's link is not shown twice.
    this.guestsSeen = undefined;
    this.guestsNote = '';
    this.inviteLink = '';
    this.guestArming = undefined;
    this.onClose?.();
  }

  private render(): void {
    this.tabs.replaceChildren(
      ...TABS.map(([id, label]) => {
        const b = el('button', { class: id === this.tab ? 'on' : '' }, label + (id === 'faults' && this.kernel.faults.size ? ` (${this.kernel.faults.size})` : ''));
        b.onclick = () => {
          this.tab = id;
          this.render();
        };
        return b;
      }),
    );
    const scroll = this.body.scrollTop;
    this.body.replaceChildren(...this.content());
    if (this.tab !== 'log') this.body.scrollTop = scroll;
    else this.body.scrollTop = this.body.scrollHeight;
  }

  private content(): Node[] {
    const k = this.kernel;
    const time = (t: number) => new Date(t).toLocaleTimeString();
    switch (this.tab) {
      case 'log':
        return k.logs.slice(-200).map((l) => el('div', { class: `row src-${l.source}` }, el('span', { class: 't' }, time(l.time)), el('span', { class: 's' }, l.source), l.message));
      case 'faults': {
        const list = k.faults.list();
        if (!list.length) return [el('div', { class: 'empty' }, 'Nessuna anomalia. La simulazione è integra.')];
        return list.map((f) => el('div', { class: 'row fault' }, el('span', { class: 's' }, f.key), `${f.message}  ×${f.count}`));
      }
      case 'commits': {
        const head = k.repo.head().id;
        const rows = k.repo.log().map((c) => {
          const b = el('button', {}, c.id === head ? 'HEAD' : 'checkout');
          if (c.id === head) b.setAttribute('disabled', '');
          b.onclick = () => {
            k.rollback(c.id);
            this.render();
          };
          return el('div', { class: 'row' }, el('span', { class: 'id' }, c.id), el('span', { class: 's' }, c.author), `${c.message} — ${time(c.time)}`, b);
        });
        const branch = k.publisher?.branch() ?? [];
        const publish = el('button', { class: 'primary' }, `Pubblica il ramo (${branch.length} file)`);
        publish.onclick = () => void k.publisher?.publish().then(() => this.render());
        // In a multiplayer game these are the master's branch (T42b): R and checkout move it, «Pubblica» gives it to the world.
        const note = k.publisher ? `Il tuo ramo: ${branch.length ? branch.join(', ') : 'uguale al mondo'}.` : '';
        return [el('div', { class: 'note' }, `Ogni universo è un repository. ${k.repo.isDirty() ? '⚠ modifiche non committate (universo rotto)' : 'Nessuna modifica in sospeso.'} ${note}`), ...(branch.length ? [el('div', { class: 'row' }, publish)] : []), ...rows];
      }
      case 'modules':
        return [...k.modules.values()].map((m) => {
          const id = m.manifest.id;
          const broken = k.faults.list().filter((f) => f.key.startsWith(`module:${id}:`));
          const row = el(
            'div',
            { class: `row${broken.length ? ' fault' : ''}` },
            el('span', { class: 'id' }, id),
            el('span', { class: 's' }, m.manifest.kind),
            `${m.manifest.name}${broken.length ? ` — ${broken[0].message}` : ''}`,
          );
          if (this.dev) {
            const b = el('button', {}, 'modifica');
            b.onclick = () => this.onEdit?.(m.logicPath ?? m.manifestPath);
            row.append(b);
          }
          return row;
        });
      case 'ai': {
        const u = k.ai.usage;
        return [
          ...(k.isMaster() ? [paceRow(k, () => this.tab === 'ai' && this.isOpen && this.render()), this.coverByNameRow(), this.settingRow()] : []),
          el('div', { class: 'note' }, `Modelli: ${k.ai.name} (${k.config.ai.textModel}). Chiamate ${u.text}/${k.ai.limits.text}, errori ${u.failures} (scadute ${u.timeouts}), token ${u.inputTokens} (cache ${u.cachedTokens}) → ${u.outputTokens} + ragionamento ${u.thoughtTokens}. Costo: ${tallyLine(k.usage.session)}. Ogni proposta passa dall'Arbitro e dal validatore.`),
          ...k.feed().slice(-150).reverse().map((e) => feedLine(e)),
        ];
      }
      case 'agent': {
        const input = el('textarea', { placeholder: 'Es: un fabbro che parla di spade incantate', rows: '3' });
        const out = el('div', { class: 'note' });
        const go = el('button', { class: 'primary' }, 'Chiedi all\'agente');
        go.onclick = async () => {
          if (!input.value.trim()) return;
          go.setAttribute('disabled', '');
          out.textContent = 'L\'agente sta scrivendo…';
          const r = await k.askAgent(input.value.trim());
          out.textContent = r.ok ? `✓ ${r.summary}. Validato, committato e caricato a caldo: comparirà nei nuovi luoghi.` : `✗ ${r.summary}`;
          go.removeAttribute('disabled');
        };
        const locked = !k.exitedOnce && !this.dev;
        if (locked) return [el('div', { class: 'empty' }, 'L\'agente parla solo con chi è uscito dalla simulazione.')];
        return [el('div', { class: 'note' }, 'L\'agente che genera il mondo. Chiedigli un nuovo abitante.'), input, go, out];
      }
      case 'universe': {
        const exp = el('button', {}, 'Esporta universo (.json)');
        exp.onclick = () => {
          const blob = new Blob([k.repo.export()], { type: 'application/json' });
          const a = el('a', { href: URL.createObjectURL(blob), download: `${k.config.name}.universe.json` });
          a.click();
        };
        const file = el('input', { type: 'file', accept: '.json' });
        file.onchange = async () => {
          const f = file.files?.[0];
          if (!f) return;
          try {
            k.repo.import(await f.text());
            k.rollback();
          } catch (e) {
            alert((e as Error).message);
          }
        };
        const genesis = el('button', { class: 'primary' }, 'Nuova genesi…');
        genesis.onclick = () => {
          this.close();
          this.onGenesis?.();
        };
        const flush = el('button', {}, 'Dimentica i luoghi generati (cache)');
        flush.onclick = async () => {
          await k.chunkStore.clear();
          flush.textContent = 'Cache svuotata: i luoghi nuovi verranno rigenerati';
        };
        const reset = el('button', { class: 'danger' }, 'Riparti dal seme del kernel (nuovo universo)');
        reset.onclick = async () => {
          if (!confirm(`L'universo «${k.config.name}» verrà messo da parte (universes/.trash) e ne nascerà uno nuovo dal seme del kernel. Procedere?`)) return;
          await k.repo.backend?.reset().catch(() => undefined);
          try {
            localStorage.removeItem(`rune:repo:${k.config.name}`);
          } catch {
            /* nothing to remove */
          }
          void k.chunkStore.clear().then(() => location.reload());
        };
        const clone: HTMLElement[] = [];
        if (this.onClone && k.gameSetup().mode === 'multiplayer') {
          const nome = el('input', { type: 'text', placeholder: 'nome del clone' }) as HTMLInputElement;
          const master = el('input', { type: 'text', placeholder: 'id del nuovo master' }) as HTMLInputElement;
          const pass = el('input', { type: 'checkbox' }) as HTMLInputElement;
          const out = el('div', { class: 'note' });
          const go = el('button', {}, 'Clona con un altro master');
          go.onclick = async () => {
            go.disabled = true;
            try {
              const head = await this.onClone!(nome.value.trim(), master.value.trim(), pass.checked ? 'master' : 'restano');
              out.textContent = `Nato «${nome.value.trim()}» (${head ?? 'senza commit'}): lo stesso mondo e le stesse carte, il master è ${master.value.trim()}. Si apre con ?universo=${nome.value.trim()}.`;
            } catch (e) {
              out.textContent = `Clone non fatto: ${(e as Error).message}`;
            } finally {
              go.disabled = false;
            }
          };
          clone.push(
            el('div', { class: 'note' }, 'Il master non cambia: per un altro master si clona l\x27universo (storia, luoghi, viandanti e carte; non il ramo non pubblicato).'),
            el('div', { class: 'row' }, nome, master),
            el('div', { class: 'row' }, pass, ' le mie carte passano al nuovo master'),
            el('div', { class: 'row' }, go),
            out,
          );
        }
        const creditiRows: HTMLElement[] = [];
        if (k.gameSetup().mode === 'multiplayer') {
          // Others' balances do not reach this client (ADR-0104): only their names, and its own balance.
          const me = k.wanderer().id;
          const wanderers = new Map(k.wanderers().map((w) => [w.id, w.name]));
          for (const p of k.players()) wanderers.set(p.id, p.name);
          const target = el('select', {}) as HTMLSelectElement;
          for (const [id, nome] of wanderers) {
            target.append(el('option', { value: id }, `${nome} (${id})${id === me ? ` — ${k.creditsOf(id).toFixed(3)} crediti` : ''}`));
          }
          const amt = el('input', { type: 'number', step: '1', min: '0.1', value: '5', style: 'width: 5rem;' }) as HTMLInputElement;
          const assegna = el('button', {}, 'Assegna crediti');
          const msg = el('span', { class: 'note' });
          assegna.onclick = () => {
            const id = target.value;
            const n = parseFloat(amt.value);
            if (!id || isNaN(n) || n <= 0) return;
            void k.grantCredits(id, n).then((r) => {
              msg.textContent = r.ok ? `Assegnati ${n} crediti a ${id}` : `Crediti non assegnati a ${id}: ${r.motivo ?? 'nessuna risposta'}`;
            });
          };
          creditiRows.push(
            el('div', { class: 'note' }, `Crediti dei viandanti (multigiocatore, T45a): spese comuni divise tra i connessi, ${k.platformFee > 0 ? `costo modello + ${feePercent(k.platformFee)} piattaforma` : 'solo il costo del modello, senza commissione'}. Crediti esauriti o anonimo → modelli locali. Le ricariche a mano hanno un tetto al giorno per universo.`),
            el('div', { class: 'row' }, target, amt, assegna, msg),
          );
        }
        return [
          el('div', { class: 'note' }, `Universo «${k.config.name}» — seme ${k.config.seed} — ${Object.keys(k.files).length} file — ${k.ecs.count()} entità — ${k.chunks.size} chunk`),
          el('div', { class: 'note' }, k.repo.backend ? `Due repository: il kernel (il seme, immutabile) e questo universo, un repository git su disco in universes/${k.config.name}/ — ogni commit valido vi viene scritto; la partita si salva da sola.` : 'Nessun repository su disco (hosting statico): l\'universo vive nel browser.'),
          ...this.broughtCards(),
          ...(k.isMaster() ? seedSection(k, this.seedSaid, (said) => {
            this.seedSaid = said;
            this.render();
          }) : []),
          el('div', { class: 'row' }, exp),
          el('div', { class: 'row' }, 'Importa: ', file),
          el('div', { class: 'row' }, genesis),
          el('div', { class: 'row' }, flush),
          ...clone,
          ...this.guestRows(),
          ...creditiRows,
          el('div', { class: 'row' }, reset),
        ];
      }
    }
  }

  /** What the store last said of the guests, and the link of an invite just made: shown once, never kept. */
  private guestsSeen?: GuestsView;
  private guestsNote = '';
  private inviteLink = '';
  /** A guest whose «Togli» was pressed once: a second press takes them out (no browser dialog: it would stop the page). */
  private guestArming?: { id: string; until: number };

  /**
   * The private universe (ADR-0194): whether it is, its guests and its invites, and the gestures that change them. In a private universe only the
   * master and the guests come in; to anyone else it does not exist. An invite's link is shown once: the server keeps only its fingerprint.
   */
  private guestRows(): HTMLElement[] {
    const k = this.kernel;
    if (!this.guests || k.gameSetup().mode !== 'multiplayer') return [];
    const box = el('div', { class: 'guests', 'data-guests': '' });
    const ask = (method: 'GET' | 'POST' | 'DELETE', body?: Record<string, unknown>, done?: string) =>
      this.guests!(method, body)
        .then((v) => {
          this.guestsSeen = v;
          if (v.token) this.inviteLink = `${location.origin}/?universo=${encodeURIComponent(this.universeName ?? k.config.name)}#invito=${v.token}`;
          if (done) this.guestsNote = done;
        })
        .catch((e: Error) => (this.guestsNote = `✗ ${e.message}`))
        .finally(() => this.tab === 'universe' && this.isOpen && this.render());
    const v = this.guestsSeen;
    if (!v) {
      if (!this.guestsNote) void ask('GET');
      box.append(el('div', { class: 'note' }, this.guestsNote ? `Ospiti e inviti: ${this.guestsNote}` : 'Ospiti e inviti: lettura…'));
      return [box];
    }
    const day = (ms: number) => new Date(ms).toLocaleDateString('it-IT');
    const toggle = el('button', { class: v.private ? '' : 'primary' }, v.private ? 'Rendi pubblico' : 'Rendi privato');
    toggle.onclick = () => void ask('POST', { op: 'private', value: !v.private }, v.private ? '✓ ora l’universo è pubblico: entra chiunque abbia un account' : '✓ ora l’universo è privato: chi era nel mondo è fra gli ospiti');
    const rows: HTMLElement[] = [
      el('div', { class: 'note' }, `Ospiti e inviti: questo universo è ${v.private ? 'PRIVATO: entrano solo il master e gli ospiti, agli altri non esiste (né nell’elenco né per nome)' : 'pubblico: entra chiunque abbia un account'}. Un invito vale 7 giorni e un uso se non dici altro; chi lo usa diventa ospite e da lì entra col suo account.`),
      el('div', { class: 'row' }, toggle),
    ];
    for (const g of v.guests) {
      const armed = this.guestArming?.id === g.id && this.guestArming.until > Date.now();
      const out = el('button', { class: armed ? 'danger' : '' }, armed ? `Sicuro? Togli ${g.id}` : 'Togli');
      out.onclick = () => {
        if (!(this.guestArming?.id === g.id && this.guestArming.until > Date.now())) {
          this.guestArming = { id: g.id, until: Date.now() + 5000 };
          return this.render();
        }
        this.guestArming = undefined;
        void ask('DELETE', { guest: g.id }, `✓ ${g.id} non è più un ospite: se era nel mondo ne è uscito`);
      };
      rows.push(el('div', { class: 'row', 'data-guest': g.id }, el('span', { class: 'id' }, g.id), `${g.note ? `«${g.note}» · ` : ''}dal ${day(g.since)}${g.invite ? ' con un invito' : ''}`, out));
    }
    for (const i of v.invites) {
      const revoke = el('button', {}, 'Revoca');
      revoke.onclick = () => void ask('DELETE', { invite: i.id }, '✓ invito revocato');
      rows.push(el('div', { class: 'row', 'data-invite': i.id }, el('span', { class: 's' }, 'invito'), `${i.note ? `«${i.note}» · ` : ''}${i.left} su ${i.uses} usi · scade il ${day(i.expires)}`, revoke));
    }
    const id = el('input', { type: 'text', placeholder: 'id del viandante' }) as HTMLInputElement;
    const note = el('input', { type: 'text', placeholder: 'nota (facoltativa)', maxlength: '80' }) as HTMLInputElement;
    const add = el('button', {}, 'Aggiungi ospite');
    add.onclick = () => {
      const who = id.value.trim();
      if (who) void ask('POST', { op: 'add', id: who, ...(note.value.trim() ? { note: note.value.trim() } : {}) }, `✓ ${who} è un ospite`);
    };
    const days = el('input', { type: 'number', min: '1', max: '30', value: '7', style: 'width: 4rem;' }) as HTMLInputElement;
    const uses = el('input', { type: 'number', min: '1', max: '20', value: '1', style: 'width: 4rem;' }) as HTMLInputElement;
    const inviteNote = el('input', { type: 'text', placeholder: 'per chi (facoltativo)', maxlength: '80' }) as HTMLInputElement;
    const make = el('button', {}, 'Crea invito');
    make.onclick = () => void ask('POST', { op: 'invite', days: Number(days.value) || 7, uses: Number(uses.value) || 1, ...(inviteNote.value.trim() ? { note: inviteNote.value.trim() } : {}) }, '✓ invito creato');
    rows.push(el('div', { class: 'row' }, id, note, add), el('div', { class: 'row' }, 'giorni ', days, ' usi ', uses, inviteNote, make));
    if (this.inviteLink) {
      const link = el('input', { type: 'text', readonly: '', value: this.inviteLink, 'data-invite-link': '' }) as HTMLInputElement;
      const copy = el('button', {}, 'Copia');
      copy.onclick = () => void navigator.clipboard?.writeText(link.value).then(() => (copy.textContent = 'Copiato'));
      const hide = el('button', {}, 'Nascondi');
      hide.onclick = () => {
        this.inviteLink = '';
        this.render();
      };
      rows.push(el('div', { class: 'note' }, 'Il link dell’invito si vede solo ora: mandalo a chi inviti. Il server ne tiene solo l’impronta.'), el('div', { class: 'row' }, link, copy, hide));
    }
    if (this.guestsNote) rows.push(el('div', { class: 'note', 'data-guests-note': '' }, this.guestsNote));
    box.append(...rows);
    return [box];
  }

  /** What was said of the last card taken away (or not), until the console closes. */
  private cardNote = '';
  /** The card whose «Togli» was pressed once: a second press takes it away (no browser dialog: it would stop the page). */
  private arming?: { id: string; until: number };

  /** What the last file taken back from the seed came to (T772), until the console closes. */
  private seedSaid = '';

  /** What the last change of the cover by the name said (T546), beside its row until the next. */
  private coverSaid = '';

  /**
   * The master's switch of the cover by the name (T546, ADR-0275, D6 A of T509): a terrain of before that says no cover takes the seed's its
   * name says; off, it stays bare. One commit of the terrains' manifest; in a multiplayer game it is the master's branch that carries it.
   */
  private coverByNameRow(): HTMLElement {
    const k = this.kernel;
    const on = k.coverByNameOn();
    const b = el('button', { 'data-cover-by-name': on ? 'on' : 'off' }, on ? 'Spegni' : 'Accendi');
    b.onclick = () => {
      const r = k.setCoverByName(!on);
      this.coverSaid = r.ok ? `✓ ${r.text}` : `✗ ${r.reason}`;
      this.render();
    };
    return el(
      'div',
      { class: 'row' },
      `Copertura dal nome: ${on ? 'accesa' : 'spenta'} `,
      b,
      el('span', { class: 'note' }, ` I terreni che non dicono una copertura prendono quella del seme che dice il loro nome (prato, bosco, grano, sabbia).${this.coverSaid ? ` ${this.coverSaid}` : ''}`),
    );
  }

  private settingSaid = '';

  /**
   * The master's choice of the world's setting (T620, ADR-0310): of which structural set its complexes are woven (`universe.json → setting`),
   * among its modules', or none (read from the theme, T676c). One commit; the complexes still stand only where the world builds them.
   */
  private settingRow(): HTMLElement {
    const k = this.kernel;
    const now = k.config.setting ?? '';
    const choice = el('select', { 'data-setting': now }, el('option', { value: '' }, 'dal tema'), ...k.complexSettings().map((s) => el('option', { value: s }, s))) as HTMLSelectElement;
    choice.value = now;
    choice.onchange = () => {
      const r = k.setSetting(choice.value || null);
      this.settingSaid = r.ok ? `✓ ${r.text}` : `✗ ${r.reason}`;
      this.render();
    };
    const read = k.complexModule()?.setting;
    return el(
      'div',
      { class: 'row' },
      'Ambientazione: ',
      choice,
      el('span', { class: 'note' }, ` Il set strutturale dei complessi del mondo${read ? ` (ora ${read})` : ' (ora nessuno)'}; i complessi ${k.config.complexes ? 'sono accesi' : 'sono spenti'}.${this.settingSaid ? ` ${this.settingSaid}` : ''}`),
    );
  }

  /**
   * The cards brought before the Genesis (T296, ADR-0172): where each came from, whether it works in this world (and why not), and the master's
   * gesture that takes it away with a commit. Only the master has this console; a player's never shows it.
   */
  private broughtCards(): HTMLElement[] {
    const k = this.kernel;
    const cards = k.broughtCards();
    if (!cards.length && !this.cardNote) return [];
    const head = el('div', { class: 'note' }, `Le carte portate (${cards.length}): ${cards.some((c) => c.broken) ? 'quelle che non funzionano in questo mondo sono isolate (chi le usava veste il modello generico, il suono tace).' : 'funzionano tutte in questo mondo.'} Togliere una carta la toglie da questo universo con un commit: chi la usava torna al modello generico della sua classe e il Concilio ne fa un altro entro i suoi tetti. La carta resta dove è nata e nella collezione del suo autore.`);
    const rows = cards.map((c) => {
      const what = c.kind === 'sound' ? 'suono' : `modello${c.class ? ` (${c.class})` : ''}`;
      const from = c.from === '.handmade' ? 'fatta a mano' : `da «${c.from}»`;
      const copies = c.copies.length ? ` · anche come ${c.copies.join(', ')}` : '';
      const state = c.broken ? `⚠ non funziona: ${c.broken.reason}` : 'funziona';
      const armed = this.arming?.id === c.id && this.arming.until > Date.now();
      const b = el('button', { class: armed ? 'danger' : '' }, armed ? `Sicuro? Togli «${c.name}»` : 'Togli');
      b.onclick = () => {
        if (!(this.arming?.id === c.id && this.arming.until > Date.now())) {
          this.arming = { id: c.id, until: Date.now() + 5000 };
          return this.render();
        }
        this.arming = undefined;
        b.setAttribute('disabled', '');
        void k
          .removeCard(c.id)
          .then((r) => (this.cardNote = r.ok ? `✓ ${r.text ?? `«${c.name}» è tolta`}` : `✗ «${c.name}» non è tolta: ${r.reason ?? 'nessuna risposta'}`))
          .catch((e: Error) => (this.cardNote = `✗ «${c.name}» non è tolta: ${e.message}`))
          .finally(() => this.render());
      };
      return el('div', { class: `row${c.broken ? ' fault' : ''}`, 'data-card': c.id }, el('span', { class: 'id' }, c.id), el('span', { class: 's' }, what), `«${c.name}» · ${from}${copies} — ${state}`, b);
    });
    return [head, ...rows, ...(this.cardNote ? [el('div', { class: 'note', 'data-card-note': '' }, this.cardNote)] : [])];
  }
}
