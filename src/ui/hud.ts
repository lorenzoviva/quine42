// In-world HUD: place, rune hand, hotbar, messages, dialogue, faults, tooltip, banners.

import type { Kernel, HoverInfo } from '../kernel/kernel';
import type { Renderer } from '../render/renderer';
import { HOTBAR, shownOf, type Slot } from '../kernel/inventory';
import { wornSlots } from '../kernel/wearing';
import { $, el } from './dom';
import { ofThe } from '../kernel/corona';
import { runeGlyph } from '../kernel/runes';
import { HELD_NOTICE, HELD_NOTICE_MASTER } from '../kernel/worldPace';
import { pressKey } from './touch';
import { closeButton } from './panels';
import { isStar } from '../render/star';
import { hashStr } from '../kernel/rng';

/** A phone held upright (T388): the short side under this, with fingers, and the game asks to be turned. */
export const UPRIGHT_SMALL = '(orientation: portrait) and (max-width: 600px)';
/** A screen too short for the whole HUD (T388): a phone on its side, a low window. The same threshold is in src/style.css. */
export const COMPACT = '(max-height: 520px)';

/** Where icons come from: photographs of the items' models (src/render/thumbs.ts), set by main. */
export const icons: { get?: (item: string) => Promise<string | undefined>; model?: (model: string, tint?: string, seed?: number) => Promise<string | undefined> } = {};

/** An item's icon: the photograph of its model, its sign in its colour until the photograph is there. */
export function itemIcon(k: Kernel, item: string, size = 32): HTMLElement {
  const info = k.itemInfo(item);
  // An item without a model of its own is the star (T430), and here too it turns and stretches, each out of step.
  const star = isStar(k.itemLook(item).model);
  const delay = star ? `;animation-delay:-${(hashStr(item) % 34) / 10}s` : '';
  const box = el('span', { class: star ? 'icon star' : 'icon', style: `width:${size}px;height:${size}px;color:${info.color};font-size:${Math.round(size * 0.7)}px${delay}` }, info.glyph);
  void icons.get?.(item).then((src) => {
    if (src) box.replaceChildren(el('img', { src, alt: info.name, width: String(size), height: String(size) }));
  });
  return box;
}

/** What a cell says of its thing when pointed at: its name, and the word its module shows of it (T856). */
export function thingTitle(k: Kernel, s: Slot): string {
  const word = shownOf(s)?.word;
  return `${k.itemInfo(s.item).name}${word ? ` — ${word}` : ''}`;
}

/** The bar a thing's module shows of it (T856), or nothing: how full, with its number for who does not see it. */
export function thingGauge(s: Slot): HTMLElement[] {
  const bar = shownOf(s)?.bar;
  if (bar === undefined) return [];
  const full = Math.round(bar * 100);
  return [el('span', { class: `gauge${full <= 15 ? ' low' : ''}`, role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(full) }, el('span', { class: 'fill', style: `width:${full}%` }))];
}

export class Hud {
  private place = $('#place');
  private hand = $('#hand');
  private hotbarEl = $('#hotbar');
  private msgs = $('#messages');
  private dialog = $('#dialog');
  private faults = $('#faults');
  private tip = $('#tooltip');
  private banner = $('#banner');
  private zone = $('#zone');
  private needsEl = $('#needs');
  private questsEl = $('#quests');
  private pausedEl = $('#paused');
  private lastPaused = '';
  private lastQuests = '';
  private lastNeeds = '';
  private lastChunk = '';
  private lastPhrase = '';
  private lastHot = '';
  private lastFaults = '';
  private dialogTimer = 0;
  /** The small window of the controls (T388), opened by «?». */
  private keyHelp = el('div', { id: 'keyhelp', hidden: '', role: 'dialog', 'aria-label': 'comandi' });
  private rotate = el('div', { id: 'rotate', hidden: '' });
  private upright = typeof matchMedia === 'function' ? matchMedia(UPRIGHT_SMALL) : undefined;
  /** Whether the screen asks to be turned: the world is not drawn behind it. */
  rotating = false;

  constructor(
    private kernel: Kernel,
    private renderer: Renderer,
    /** Whether this client is the master's (alone, always): a player's mirror has the local id of a game alone, so the kernel cannot say it. */
    private master = true,
  ) {
    kernel.bus.on('ui:message', ({ text, tone }) => this.message(text, tone));
    kernel.bus.on('ui:dialog', ({ speaker, text }) => this.showDialog(speaker, text));
    kernel.bus.on('zone', ({ zone, first }) => {
      if (zone === 'corona' && first) this.showBanner('OLTRE IL BORDO', "Il tappeto è fermo. Sotto i tuoi piedi scorre il codice sorgente dell'universo.\nE su una runa per riscriverla.");
    });
    kernel.bus.on('rollback', () => this.showBanner('ROLLBACK', "Il mondo è tornato all'ultimo stato valido.", 1800));
    kernel.bus.on('universe:reloaded', () => (this.lastHot = ''));
    this.buildHelp();
    this.buildRotate();
    // On a short screen the corner of the place and the diary start folded: a touch opens them (only there, src/style.css).
    for (const fold of [$('#topleft'), this.questsEl]) {
      fold.classList.add('folded');
      fold.addEventListener('click', () => fold.classList.toggle('folded'));
    }
  }

  get keyHelpOpen(): boolean {
    return !this.keyHelp.hidden;
  }

  toggleKeyHelp(open = this.keyHelp.hidden): void {
    this.keyHelp.hidden = !open;
    $('#helpbtn').classList.toggle('on', open);
  }

  /** «?» and its window: the legend of the keys (the same of the bottom row, which a short screen has not room for), what fingers do, the whole help. */
  private buildHelp(): void {
    const quiet = (b: HTMLElement) => {
      // A button that takes no focus: Space stays the jump, not a click.
      b.tabIndex = -1;
      b.addEventListener('pointerdown', (e) => e.preventDefault());
      return b;
    };
    const button = quiet(el('button', { id: 'helpbtn', type: 'button', 'aria-label': 'comandi', title: 'comandi' }, '?'));
    button.addEventListener('click', () => this.toggleKeyHelp());
    const close = closeButton(() => this.toggleKeyHelp(false));
    const all = quiet(el('button', { class: 'all', type: 'button' }, "Tutto l'aiuto ", el('kbd', {}, 'H')));
    all.addEventListener('click', () => {
      this.toggleKeyHelp(false);
      pressKey({ code: 'KeyH', key: 'h' });
    });
    const legend = document.querySelector('#handbar .keys');
    const keys = el('div', { class: 'list' }, ...[...(legend?.children ?? [])].map((k) => k.cloneNode(true)));
    this.keyHelp.append(
      el('div', { class: 'head' }, el('span', { class: 'title' }, 'Comandi'), close),
      el(
        'p',
        { class: 'touch-only' },
        'Levetta: cammina. Un dito sulla scena gira la vista, due dita avvicinano. Tocco breve: guarda; tocco lungo: il menu del terreno. ',
        el('b', {}, '⋯'),
        ' gli altri comandi, ',
        el('b', {}, '✕'),
        ' chiude.',
      ),
      keys,
      all,
    );
    $('#hud').append(button);
    document.body.append(this.keyHelp);
  }

  /** Upright on a phone: a screen that asks to turn it, the world paused behind (T388). */
  private buildRotate(): void {
    this.rotate.append(
      el('div', { class: 'phone', 'aria-hidden': 'true' }, el('span', {}, 'ᚱ')),
      el('div', { class: 'title comic-title' }, 'Gira il telefono'),
      el('div', { class: 'sub' }, 'Il mondo si guarda in orizzontale.'),
    );
    document.body.append(this.rotate);
  }

  message(text: string, tone: string = 'info'): void {
    const m = el('div', { class: `msg ${tone}` }, text);
    this.msgs.append(m);
    setTimeout(() => m.classList.add('fade'), 4000);
    setTimeout(() => m.remove(), 5000);
    while (this.msgs.children.length > 5) this.msgs.firstChild!.remove();
  }

  showDialog(speaker: string, text: string): void {
    this.dialog.replaceChildren(el('div', { class: 'speaker' }, speaker), el('div', { class: 'text' }, text), closeButton(() => this.hideDialog()));
    this.dialog.hidden = false;
    this.dialogTimer = 8;
  }

  hideDialog(): void {
    this.dialog.hidden = true;
  }

  showBanner(title: string, sub: string, ms = 4500): void {
    this.banner.replaceChildren(el('div', { class: 'title comic-title' }, title), el('div', { class: 'sub' }, sub));
    this.banner.hidden = false;
    this.banner.classList.remove('out');
    setTimeout(() => this.banner.classList.add('out'), ms);
    setTimeout(() => (this.banner.hidden = true), ms + 800);
  }

  update(dt: number): void {
    const k = this.kernel;
    const rotating = !!this.upright?.matches && document.documentElement.classList.contains('touch');
    if (rotating !== this.rotating) {
      this.rotating = rotating;
      this.rotate.hidden = !rotating;
    }
    if (this.dialogTimer > 0 && (this.dialogTimer -= dt) <= 0) this.hideDialog();

    const chunk = k.zone === 'corona' ? null : k.chunkHere();
    const chunkKey = chunk ? chunk.name + chunk.glance : k.zone;
    if (chunkKey !== this.lastChunk) {
      this.lastChunk = chunkKey;
      this.place.replaceChildren(
        el('div', { class: 'name comic-title' }, chunk?.name ?? (k.zone === 'corona' ? 'Corona' : '…')),
        el('div', { class: 'descr' }, chunk?.glance ?? (k.zone === 'corona' ? "Il codice sorgente dell'universo." : 'Il Cartografo sta disegnando…')),
      );
      this.place.classList.remove('fresh');
      void this.place.offsetWidth;
      this.place.classList.add('fresh');
    }

    // The world held by the master (T373): outside the world, for as long as it is (rule 0: nothing in the world says it).
    const paused = k.paceHeld() ? (this.master ? HELD_NOTICE_MASTER : HELD_NOTICE) : '';
    if (paused !== this.lastPaused) {
      this.lastPaused = paused;
      this.pausedEl.textContent = paused;
      this.pausedEl.hidden = !paused;
    }

    if (k.zone === 'corona') {
      const p = k.wandererPos();
      const tile = k.corona.at(Math.floor(p.x), Math.floor(p.y));
      this.zone.hidden = false;
      this.zone.textContent = tile?.path ? `§ ${tile.path}${tile.line ? ` : riga ${tile.line}` : ''} — E per riscrivere` : 'Corona — cammina sul codice';
    } else this.zone.hidden = true;

    const hand = k.phrase();
    const phraseKey = `${hand.tokens.join('\u0001')}|${hand.sel}`;
    if (phraseKey !== this.lastPhrase) {
      this.lastPhrase = phraseKey;
      this.hand.replaceChildren(
        ...hand.tokens.map((t, i) => {
          const look = runeGlyph(t, k.content.runes[t]);
          const span = el('span', { class: `slot${i === hand.sel ? ' sel' : ''}${look.color ? ' magic' : ''}` }, el('b', {}, look.glyph), look.label ? el('small', {}, look.label) : '');
          if (look.color) span.style.color = look.color;
          return span;
        }),
      );
      const spell = k.incantation();
      if (spell.length) this.hand.append(el('span', { class: 'cast' }, el('kbd', {}, 'T'), ` ${k.content.spells[spell.join(' ')]?.name ?? 'incantesimo ignoto'}`));
      this.hand.hidden = hand.tokens.length === 0;
    }

    const inv = k.inventory();
    const hotKey = JSON.stringify([inv.slots.slice(0, HOTBAR), inv.slots.slice(0, HOTBAR).map(shownOf), inv.equipped, inv.worn ?? null]);
    if (hotKey !== this.lastHot) {
      this.lastHot = hotKey;
      // What is worn (T290), read as the inventory reads it.
      const worn = new Set(Object.values(wornSlots(inv, (item) => k.wornZone(item))));
      this.hotbarEl.replaceChildren(
        ...inv.slots.slice(0, HOTBAR).map((s, i) => {
          const cell = el('div', { class: `hot${inv.equipped === i ? ' held' : ''}${worn.has(i) ? ' worn' : ''}`, title: s ? thingTitle(k, s) : '' }, el('span', { class: 'n' }, String(i + 1)));
          if (s) {
            cell.append(itemIcon(k, s.item, 30));
            if (s.count > 1) cell.append(el('span', { class: 'count' }, String(s.count)));
            cell.append(...thingGauge(s));
          }
          return cell;
        }),
      );
    }

    // The wanderer's diary: requests accepted, what they ask.
    const qs = k.quests();
    const qk = JSON.stringify(qs);
    if (qk !== this.lastQuests) {
      this.lastQuests = qk;
      this.questsEl.hidden = !qs.length;
      this.questsEl.replaceChildren(el('div', { class: 'h' }, 'Missioni', el('span', { class: 'n' }, ` ${qs.length}`)), ...qs.map((q) => el('div', { class: 'q' }, el('b', {}, `${q.da}: `), q.obiettivo, el('span', {}, `«${q.testo}» — ${q.titolo}`))));
    }

    const n = k.needs();
    if (n) {
      const bars: Array<[string, number, string]> = [['fame', n.hunger, 'var(--neon-orange)'], ['sete', n.thirst, 'var(--neon-cyan)'], ['energia', n.energy, 'var(--neon-green)'], ['salute', n.health, 'var(--neon-pink)'], ['mana', n.mana ?? 0, 'var(--neon-purple)']];
      // The breath (T446): only in a world that counts it, where the kernel gave the needs their oxygen.
      if (typeof n.oxygen === 'number') bars.push(['ossigeno', n.oxygen, 'var(--neon-yellow)']);
      const key = bars.map((b) => Math.round(b[1])).join(',') + Object.keys(k.states()).join('|');
      if (key !== this.lastNeeds) {
        this.lastNeeds = key;
        const stati = Object.keys(k.states());
      this.needsEl.replaceChildren(...(stati.length ? [el('div', { class: 'need' }, el('span', { class: 'l' }, stati.join(' · ')))] : []), ...bars.map(([label, v, color]) => el('div', { class: `need${v < 25 ? ' low' : ''}`, title: `${label} ${Math.round(v)}` }, el('span', { class: 'l' }, label), el('span', { class: 'bar' }, el('span', { class: 'fill', style: `width:${Math.max(0, Math.min(100, v))}%;background:${color}` })))));
      }
    }

    const faults = k.faults.list();
    const fKey = faults.map((f) => f.key + f.message).join('|');
    if (fKey !== this.lastFaults) {
      this.lastFaults = fKey;
      this.faults.hidden = faults.length === 0;
      const head = k.repo.head();
      this.faults.replaceChildren(
        el('div', { class: 'title' }, `⚠ ${faults.length} anomali${faults.length === 1 ? 'a' : 'e'} nella simulazione`),
        ...faults.slice(0, 4).map((f) => el('div', { class: 'fault' }, el('b', {}, f.key), ' ', f.message.slice(0, 140))),
        el('div', { class: 'hint' }, `R — torna a «${head.message}» (${head.id})`),
      );
    }

    this.updateTooltip();
  }

  private updateTooltip(): void {
    const m = this.renderer.mouse;
    if (!m) {
      this.tip.hidden = true;
      return;
    }
    const r = this.renderer.toReal(m.x, m.y);
    const info = this.kernel.hoverAt(r.x, r.y);
    const content = info && this.describe(info);
    if (!content) {
      this.tip.hidden = true;
      return;
    }
    this.tip.replaceChildren(...content);
    this.tip.hidden = false;
    const x = Math.min(m.x + 16, window.innerWidth - this.tip.offsetWidth - 8);
    const y = Math.min(m.y + 16, window.innerHeight - this.tip.offsetHeight - 8);
    this.tip.style.transform = `translate(${x}px, ${y}px)`;
  }

  private describe(info: HoverInfo): Node[] | null {
    switch (info.kind) {
      case 'player':
        return [el('div', { class: 'h' }, 'Tu'), el('div', {}, 'Sei sempre al centro.')];
      case 'rune': {
        const out: Node[] = [el('div', { class: 'h rune' }, `runa «${info.token}»`)];
        if (info.symbol !== null && info.symbol !== 'nil') out.push(el('div', { class: 'val' }, `${info.token} = ${info.symbol}`));
        if (info.doc) out.push(el('div', { class: 'doc' }, info.doc));
        if (info.line && info.line.src !== info.token) out.push(el('div', { class: 'code' }, info.line.src));
        if (info.line?.error) out.push(el('div', { class: 'err' }, info.line.error));
        else if (info.line?.result && info.line.src !== info.token) out.push(el('div', { class: 'val' }, `→ ${info.line.result}`));
        out.push(el('div', { class: 'src' }, info.source === 'player' ? 'incisa da te' : 'trovata nel mondo'));
        return out;
      }
      case 'entity':
        return [el('div', { class: 'h' }, info.name), el('div', { class: 'doc' }, info.description), ...(info.extra ? [el('div', { class: 'src' }, info.extra)] : [])];
      case 'tile':
        return null;
      case 'code':
        return [el('div', { class: 'h code' }, info.tile.path ?? info.folder ?? '')];
      case 'studio': {
        const it = info.item;
        const LOOK: Record<string, string> = { libro: 'un libro: il manifest di un modulo', cristallo: 'un cristallo: codice Lua', pergamena: 'una pergamena: testo', tavoletta: 'una tavoletta: dati' };
        const what =
          it.kind === 'file' ? `${LOOK[it.look ?? ''] ?? ''} — ${it.lines} righe` : it.kind === 'sprite' ? 'un modello in mostra' : it.kind === 'tile' ? 'un campione di terreno' : it.kind === 'layout' ? "un ambiente, provato su una bozza" : it.label;
        return [
          el('div', { class: 'h code' }, it.kind === 'file' ? (it.path ?? '') : it.label),
          el('div', { class: 'doc' }, `${what}, in «${info.building}»`),
          ...(info.recent ? [el('div', { class: 'val' }, `✦ modificato di recente — ${info.recent}`)] : []),
          el('div', { class: 'src' }, it.kind === 'file' ? 'E per aprirlo' : it.kind === 'sprite' || it.kind === 'tile' ? 'E per guardarlo (e farlo ridipingere)' : it.kind === 'layout' ? 'E per guardarlo' : 'E'),
        ];
      }
      case 'door':
        return [el('div', { class: 'h' }, info.building), el('div', { class: 'doc' }, `ci ${info.teams.length > 1 ? 'lavorano le squadre' : 'lavora la squadra'} ${info.teams.map(ofThe).join(' e ')}`), el('div', { class: 'src' }, 'E alla porta per entrare')];
      case 'agent':
        return [el('div', { class: 'h' }, info.agent === 'liaison' ? 'Il Referente del Concilio' : `${info.name} del Concilio`), ...(info.doing ? [el('div', { class: 'doc' }, info.doing)] : []), el('div', { class: 'src' }, 'E per parlarci')];
    }
    return null;
  }
}
