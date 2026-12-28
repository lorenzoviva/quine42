// The inventory: 24 slots (the first 6 are the hotbar), weight, the held item, item details and
// actions, an open container next to it, recipes to craft, and the rune hand.
// Drag a slot onto another to swap or combine (the Council decides), out of the window to drop it.
// The panels of the modules (ADR-0028) are here too: a system's is a tab; one a module opens (`ui.open`, ADR-0430: a terminal, a
// chessboard) has the window for itself. What is in a panel is drawn by src/ui/modulepanel.ts.

import type { Container, Kernel } from '../kernel/kernel';
import { HOTBAR, shownOf, totalWeight, type Inventory, type Slot } from '../kernel/inventory';
import { wornSlots, ZONE_WORDS } from '../kernel/wearing';
import { itemIcon, thingGauge, thingTitle } from './hud';
import { $, el } from './dom';
import { closeButton } from './panels';
import { PanelBody } from './modulepanel';
import type { ModulePanel } from '../kernel/modulepanel';
import { runeGlyph } from '../kernel/runes';
import { isThing } from '../kernel/moving';

export class InventoryPanel {
  private root = $('#inventory');
  private sel = 0;
  private busy = '';
  /** 'oggetti', 'crea', or `ui:<panel>` for a panel a module brought into the game. */
  private tab: string = 'oggetti';
  private box: number | null = null;
  /** A bag the player carries, opened (slot index). */
  private bagSlot: number | null = null;
  /** The panel shown was opened by a module (T782): the window is its own, without the tabs nor the phrase, the bag beside it only for its slots. */
  private alone = false;
  /** A tab is being chosen here: the panel opened or closed now is this window's own doing. */
  private choosing = false;
  /** The panel of a module on the page, built once for as long as it is the same one. */
  private body?: PanelBody;
  onClose?: () => void;

  constructor(
    private k: Kernel,
  ) {
    this.root.addEventListener('dragover', (e) => e.preventDefault());
    this.root.addEventListener('drop', (e) => {
      if (e.target !== this.root) return;
      const raw = e.dataTransfer?.getData('slot');
      if (raw) {
        this.k.dropSlot(Number(raw));
        this.render();
      }
    });
    // A click on the veil around closes; a finger's touch there is src/ui/panels.ts's (not with something written, T393).
    this.root.addEventListener('pointerdown', (e) => {
      if (e.target === this.root && e.pointerType !== 'touch') this.close();
    });
    k.bus.on('item:picked', () => this.isOpen && this.render());
    // In a multiplayer game what is carried changes when the server says so (T39b).
    k.bus.on('inventory:changed', () => this.isOpen && this.render());
    k.bus.on('ui:container', ({ id }: { id: number }) => {
      this.choose('oggetti');
      this.box = id;
      this.open();
    });
    // Its module shut it while it was open before them (T856): what is in it is seen no more.
    k.bus.on('ui:container:shut', ({ id }: { id: number }) => {
      if (this.box !== id) return;
      this.close();
      k.message(`${k.nameOf(id)} si richiude.`);
    });
    k.bus.on('ui:bag', ({ slot }: { slot: number }) => {
      this.choose('oggetti');
      this.bagSlot = slot;
      if (this.isOpen) this.render();
      else this.open();
    });
    k.bus.on('ui:panel', (e: { chi: string; panel?: string }) => this.turned(e));
    // The keys of a panel that hears them (a grid with `keys`), before the game's: while its window is open.
    window.addEventListener('keydown', (e) => this.key(e, true), true);
    window.addEventListener('keyup', (e) => this.key(e, false), true);
    window.addEventListener('blur', () => this.body?.keys.release());
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.isOpen) return this.close();
    this.choose(this.tab);
    this.open();
  }

  open(): void {
    this.root.hidden = false;
    this.k.input.inventoryOpen = true;
    this.render();
    this.onClose?.();
    if (this.alone) this.body?.focus();
  }

  close(): void {
    this.root.hidden = true;
    this.box = null;
    this.bagSlot = null;
    this.k.input.inventoryOpen = false;
    if (this.alone) this.tab = 'oggetti';
    this.alone = false;
    this.body = undefined;
    this.k.closePanel();
    this.onClose?.();
  }

  /** What the things in the window said of themselves (T856) when it was last drawn, and when that was looked at. */
  private says0 = '';
  private saidAt = 0;
  /** A thing is being dragged: the window is not drawn again under it for what a thing says. */
  private dragging = false;

  private saidNow(): string {
    const said = (inv?: Inventory) => (inv?.slots ?? []).map((s) => shownOf(s) ?? 0);
    return JSON.stringify([said(this.k.inventory()), this.box !== null ? said(this.k.container(this.box)?.inv) : 0, this.bagSlot !== null ? said(this.k.bag(this.bagSlot)) : 0]);
  }

  /** Every frame (src/main.ts): the panel of a module shows what its fields hold now, and its keys go in their turn. */
  update(now: number): void {
    if (!this.isOpen) return;
    // The oil of a lantern goes down while one looks at it (T856): drawn again when it says something new, twice a second at most.
    if (now - this.saidAt > 500 || now < this.saidAt) {
      this.saidAt = now;
      const said = this.saidNow();
      if (said !== this.says0) {
        this.says0 = said;
        // Not under a line being written, nor a thing being dragged.
        if (!this.dragging && !this.root.querySelector('input:focus')) this.render();
      }
    }
    if (!this.body) return;
    const shown = this.panelShown();
    // The world was put back, or the module is not what it was: what was before the wanderer is no more.
    if (!shown) this.turned({ chi: this.k.wanderer().id });
    else if (shown.panel !== this.body.shown.panel) this.render();
    else this.body.update(now);
  }

  /**
   * A tab of the window. One of a module is opened in the kernel too (T782), which tells the module, and in a game of many the server, what is
   * before the wanderer; the others close it.
   */
  private choose(tab: string): void {
    this.box = null;
    this.bagSlot = null;
    this.alone = false;
    this.tab = tab;
    this.choosing = true;
    if (!tab.startsWith('ui:')) this.k.closePanel();
    else if (!this.k.openPanel(tab.slice(3))) this.tab = 'oggetti';
    this.choosing = false;
  }

  /** Another panel is before the wanderer, or none (T782, `ui:panel`): a module opened or closed it, or a tab of this window did. */
  private turned(e: { chi: string; panel?: string }): void {
    if (this.choosing || e.chi !== this.k.wanderer().id) return;
    const here = this.isOpen && this.tab.startsWith('ui:');
    if (e.panel === undefined) {
      if (!here) return;
      if (this.alone) return this.close();
      this.tab = 'oggetti';
      this.body = undefined;
      return this.render();
    }
    if (here && this.tab === `ui:${e.panel}`) return;
    this.box = null;
    this.bagSlot = null;
    this.alone = true;
    this.tab = `ui:${e.panel}`;
    this.open();
  }

  private key(e: KeyboardEvent, down: boolean): void {
    if (!this.isOpen || !this.body?.key(e, down)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  /** The panel before the wanderer, when it is the one this window is at. */
  private panelShown(): ModulePanel | undefined {
    const o = this.box === null && this.bagSlot === null && this.tab.startsWith('ui:') ? this.k.panelOpen() : undefined;
    return o && this.tab === `ui:${o.panel}` ? this.k.uiPanels().find((p) => p.module === o.module && p.panel.id === o.panel) : undefined;
  }

  private bodyOf(shown: ModulePanel): PanelBody {
    if (this.body?.shown.panel !== shown.panel)
      this.body = new PanelBody(this.k, shown, {
        icon: (item) => itemIcon(this.k, item, 38),
        chosen: () => (this.k.inventory().slots[this.sel] ? this.sel : undefined),
        moved: () => this.render(),
      });
    return this.body!;
  }

  private grid(slots: Array<Slot | null>, opts: { hotbar?: boolean; held?: number | null; worn?: ReadonlySet<number>; sel?: number; onClick: (i: number) => void; onDbl?: (i: number) => void; drag?: string; onDrop?: (from: number, to: number) => void }): HTMLElement {
    const grid = el('div', { class: 'grid' });
    slots.forEach((s, i) => {
      const cell = el('div', { class: `cell${i === opts.sel ? ' sel' : ''}${opts.held === i ? ' held' : ''}${opts.worn?.has(i) ? ' worn' : ''}${opts.hotbar && i < HOTBAR ? ' hotbar' : ''}`, draggable: s && opts.drag ? 'true' : 'false' });
      if (opts.hotbar && i < HOTBAR) cell.append(el('span', { class: 'n' }, String(i + 1)));
      if (s) {
        cell.append(itemIcon(this.k, s.item, 38));
        if (s.count > 1) cell.append(el('span', { class: 'count' }, String(s.count)));
        cell.append(...thingGauge(s));
        cell.title = thingTitle(this.k, s);
      }
      cell.onclick = () => opts.onClick(i);
      if (opts.onDbl) cell.ondblclick = () => opts.onDbl!(i);
      if (opts.drag) {
        cell.ondragstart = (e) => {
          this.dragging = true;
          e.dataTransfer?.setData(opts.drag!, String(i));
        };
        cell.ondragend = () => (this.dragging = false);
        cell.ondragover = (e) => e.preventDefault();
        cell.ondrop = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const raw = e.dataTransfer?.getData(opts.drag!);
          if (raw && opts.onDrop) opts.onDrop(Number(raw), i);
        };
      }
      grid.append(cell);
    });
    return grid;
  }

  /** What a thing's module shows of it (T856), larger: a word, a bar. */
  private says(s: Slot): HTMLElement[] {
    const show = shownOf(s);
    if (!show) return [];
    return [el('div', { class: 'state' }, show.word ? el('span', { class: 'word' }, show.word) : '', ...thingGauge(s))];
  }

  /** What one carries: a click chooses, or puts in what is open beside; a double one uses. */
  private mine(worn: ReadonlySet<number>, box: Container | undefined, bag: Inventory | undefined): HTMLElement {
    const k = this.k;
    const inv = k.inventory();
    return this.grid(inv.slots, {
      hotbar: true,
      held: inv.equipped,
      worn,
      sel: this.sel,
      drag: 'slot',
      onClick: (i) => {
        if (box && inv.slots[i]) k.putIntoContainer(this.box!, i);
        else if (bag && inv.slots[i] && i !== this.bagSlot) k.putIntoBag(this.bagSlot!, i);
        else this.sel = i;
        this.render();
      },
      onDbl: (i) => {
        if (!box && inv.slots[i]) k.useSlot(i);
        this.render();
      },
      onDrop: (from, to) => {
        const a = inv.slots[from];
        const b = inv.slots[to];
        if (a && b && a.item !== b.item) this.askCombine(from, to);
        else {
          k.moveSlot(from, to);
          this.sel = to;
          this.render();
        }
      },
    });
  }

  render(): void {
    const k = this.k;
    const inv = k.inventory();
    const weight = totalWeight(inv, (id) => k.itemInfo(id).spec);
    const box = this.box !== null ? k.container(this.box) : undefined;
    const bag = this.bagSlot !== null && !box ? k.bag(this.bagSlot) : undefined;
    if (this.bagSlot !== null && !bag) this.bagSlot = null;

    // What is worn (T290): marked on its slot, as what is held.
    const worn = new Set(Object.values(wornSlots(inv, (item) => k.wornZone(item))));
    const shown = this.panelShown();
    if (!shown) this.body = undefined;
    else if (this.alone) return this.renderAlone(shown, worn);
    // A line half written in a panel is not lost by what is drawn around it: asked before the panel is taken from the page.
    const back = this.body?.hold();
    const mine = this.mine(worn, box, bag);

    const side = el('div', { class: 'details' });
    if (bag) {
      const bs = this.bagSlot!;
      const close = el('button', {}, 'Chiudi');
      close.onclick = () => {
        this.bagSlot = null;
        this.render();
      };
      const accepts = k.content.get(inv.slots[bs]!.item)?.container?.accepts;
      side.append(
        el('div', { class: 'name' }, k.itemInfo(inv.slots[bs]!.item).name),
        el('div', { class: 'descr' }, `${bag.slots.some(Boolean) ? 'Clic su ciò che c\'è dentro per prenderlo; clic sui tuoi oggetti per metterli dentro.' : 'Vuota. Clic sui tuoi oggetti per metterli dentro.'}${accepts ? ` Ci vanno solo cose «${accepts}».` : ''}${accepts === 'runa' ? ' Clic su una runa: la aggiungi alla frase.' : ''}`),
        this.grid(bag.slots, {
          onClick: (i) => {
            // Runes are composed straight from the pouch; anything else is taken out.
            const it = bag.slots[i]?.item;
            if (it?.startsWith('rune:')) k.composeRune(it.slice(5));
            else k.takeFromBag(bs, i);
            this.render();
          },
        }),
        close,
      );
    } else if (box) {
      const take = el('button', { class: 'primary' }, 'Prendi tutto');
      take.onclick = () => {
        box.inv.slots.forEach((s, i) => s && k.takeFromContainer(this.box!, i));
        this.render();
      };
      side.append(
        el('div', { class: 'name' }, k.nameOf(this.box!)),
        el('div', { class: 'descr' }, box.inv.slots.some(Boolean) ? 'Clic su un oggetto per prenderlo; clic sui tuoi per riporli qui.' : 'Vuoto.'),
        this.grid(box.inv.slots, { onClick: (i) => (k.takeFromContainer(this.box!, i), this.render()) }),
        take,
      );
    } else if (shown) {
      side.append(el('div', { class: 'name' }, shown.panel.title), shown.panel.description ? el('div', { class: 'descr' }, shown.panel.description) : '', this.bodyOf(shown).root);
    } else if (this.tab === 'crea') {
      // What what one carries opens (T489, ADR-0251): the recipes of the things in the bag, with what is still missing; never the world's list.
      const { available, opened } = k.recipes();
      side.append(
        el('div', { class: 'name' }, 'Ricette'),
        // Without the Council (T665, ADR-0349) one crafts by the recipes written: no line for a new one.
        k.councilAbsent('craft.free') ? '' : this.freeLine('Altro… cosa vuoi fabbricare con ciò che porti?', 'Il Concilio valuta…', async (text) => {
          const r = await k.freeCraft(text);
          return r.story;
        }),
        ...(opened.length
          ? opened.map(({ recipe: r, missing }) => {
              const ok = available.has(r.id);
              const btn = el('button', { class: ok ? 'primary' : '' }, 'Crea');
              if (!ok) btn.setAttribute('disabled', '');
              btn.onclick = () => {
                k.craft(r.id);
                this.render();
              };
              const parts = r.inputs.map((i) => `${k.itemInfo(i.item).name} ×${i.count}`).join(' + ');
              const tools = r.tools?.length ? ` (con ${r.tools.map((t) => k.itemInfo(t).name).join(', ')})` : '';
              const lacks = missing.length ? ` — ti manca: ${missing.map((m) => `${k.itemInfo(m.item).name}${m.count > 1 ? ` ×${m.count}` : ''}`).join(', ')}` : '';
              return el('div', { class: `recipe${ok ? ' ok' : ''}` }, el('div', {}, el('b', {}, k.itemInfo(r.output.item).name), r.output.count > 1 ? ` ×${r.output.count}` : ''), el('div', { class: 'parts' }, parts + tools + lacks), btn);
            })
          : [el('div', { class: 'empty' }, 'Niente di ciò che porti sembra servire a fare qualcosa. Raccogli, apri, guarda: le cose dicono a cosa servono.')]),
      );
    } else {
      const s = inv.slots[this.sel];
      if (s) {
        const info = k.itemInfo(s.item);
        const actions = el('div', { class: 'actions' });
        const btn = (label: string, fn: () => void, cls = '') => {
          const b = el('button', { class: cls }, label);
          b.onclick = () => {
            fn();
            this.render();
          };
          actions.append(b);
        };
        const def = k.content.get(s.item);
        const isRune = s.item.startsWith('rune:');
        // A garment is put on and taken off (T290): its button, not «Usa», unless its module says what using it does.
        const zone = k.wornZone(s.item);
        const wears = !!zone && !info.effects && !k.sandbox.has(def?.module ?? '', 'on_use');
        const usable = !wears && !isRune && !def?.container && (!!info.effects || ['food', 'drink', 'medicine', 'light', 'clothing'].includes(info.category) || k.sandbox.has(def?.module ?? '', 'on_use'));
        if (wears) btn(worn.has(this.sel) ? 'Togli' : 'Indossa', () => k.wearSlot(this.sel), 'primary');
        if (def?.container) btn(`Apri (${(s.inv?.slots.filter(Boolean).length ?? 0)}/${def.container.size})`, () => k.useSlot(this.sel), 'primary');
        if (isRune) btn('Aggiungi alla frase', () => k.composeRune(s.item.slice(5)), 'primary');
        if (usable) btn(info.category === 'food' ? 'Mangia' : info.category === 'drink' ? 'Bevi' : info.category === 'magic' ? 'Assorbi' : 'Usa', () => k.useSlot(this.sel), 'primary');
        // A thing of the world goes over the head, and down in front, whole (T292): it is not wielded, nor thrown.
        const thing = isThing(s.item);
        if (info.spec.equippable) btn(inv.equipped === this.sel ? 'Riponi' : thing ? 'Solleva' : 'Impugna', () => k.equipSlot(this.sel), 'primary');
        for (const a of def?.actions ?? []) if (a.effects?.length) btn(a.label, () => k.itemAct(this.sel, a.id), 'primary');
        // What it makes (T489): a recipe it opens that one can make now, from where it is held.
        const { available } = k.recipes();
        const ready = k.content.recipes.filter((x) => available.has(x.id) && (x.inputs.some((i) => i.item === s.item) || (x.tools ?? []).includes(s.item)));
        for (const r of ready.filter((x, i) => ready.findIndex((y) => y.output.item === x.output.item) === i).slice(0, 2)) btn(`Fai ${k.itemInfo(r.output.item).name}`, () => k.craft(r.id), 'primary');
        btn(thing ? 'Posa davanti a te' : 'Getta', () => k.dropSlot(this.sel));
        if (s.count > 1) btn('Getta 1', () => k.dropSlot(this.sel, 1));
        const e = info.effects ?? {};
        const effects = [e.hunger && `fame ${e.hunger > 0 ? '+' : ''}${e.hunger}`, e.thirst && `sete ${e.thirst > 0 ? '+' : ''}${e.thirst}`, e.energy && `energia ${e.energy > 0 ? '+' : ''}${e.energy}`, e.health && `salute ${e.health > 0 ? '+' : ''}${e.health}`].filter(Boolean).join(' · ');
        side.append(
          el('div', { class: 'big' }, itemIcon(k, s.item, 96)),
          el('div', { class: 'name' }, `${info.name}${s.count > 1 ? ` ×${s.count}` : ''}`),
          // What this one says of itself (T856): a bar, a word; a text a module wrote, never markup.
          ...this.says(s),
          el('div', { class: 'descr' }, info.glance),
          el('div', { class: 'props' }, `${info.category} · peso ${info.spec.weight}${info.spec.stackable ? ` · pila fino a ${info.spec.maxStack}` : ''}${thing ? ' · si porta sopra la testa (F per posare)' : info.spec.equippable ? ' · si impugna (F)' : ''}${zone ? ` · si indossa ${ZONE_WORDS[zone]}${worn.has(this.sel) ? ' (indossato)' : ''}` : ''}`),
          effects ? el('div', { class: 'control' }, effects) : '',
          // What one does with it (T489, ADR-0251), in the world's words.
          ...k.itemUseWords(s.item).map((line) => el('div', { class: 'use' }, line)),
          info.tags.length ? el('div', { class: 'props' }, info.tags.join(', ')) : '',
          actions,
          this.freeLine(`Altro… cosa fai con ${info.name.toLowerCase()}?`, 'Il Concilio valuta…', (text) => k.freeItemAction(this.sel, text)),
        );
      } else side.append(el('div', { class: 'empty' }, 'Slot vuoto. Trascina un oggetto su un altro per scambiarli o combinarli; fuori dalla finestra per posarlo. Doppio clic per usare.'));
    }
    if (this.busy) side.append(el('div', { class: 'busy' }, this.busy));

    const hand = k.phrase();
    const runes = el('div', { class: 'runes' });
    hand.tokens.forEach((t, i) => {
      const look = runeGlyph(t, k.content.runes[t]);
      const r = el('span', { class: `rune${i === hand.sel ? ' sel' : ''}`, draggable: 'true', title: k.content.runes[t]?.description ?? t }, `${look.glyph !== t ? `${look.glyph} ` : ''}${t}`);
      if (look.color) r.style.color = look.color;
      r.ondragstart = (e) => e.dataTransfer?.setData('rune', String(i));
      r.ondragover = (e) => e.preventDefault();
      r.ondrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const raw = e.dataTransfer?.getData('rune');
        if (raw) k.moveRune(Number(raw), i);
        this.render();
      };
      r.title = 'clic: togli dalla frase (resta nella borsa)';
      r.onclick = () => {
        k.uncompose(i);
        this.render();
      };
      runes.append(r);
    });
    const inscribe = el('button', { class: 'primary' }, 'Incidi davanti a te (Q)');
    inscribe.onclick = () => {
      k.inscribePhrase();
      this.render();
    };
    const spell = k.incantation();
    const cast = el('button', { class: 'primary' }, `Pronuncia (T): ${k.content.spells[spell.join(' ')]?.name ?? 'incantesimo ignoto'}`);
    cast.onclick = async () => {
      this.close();
      await k.castSpell();
    };

    const tabs = el('div', { class: 'tabs' });
    for (const [id, label] of [['oggetti', 'Oggetti'], ['crea', `Crea (${k.recipes().available.size})`], ...k.uiPanels().flatMap((p) => (p.tab ? [[`ui:${p.panel.id}`, p.panel.title]] : []))] as Array<[string, string]>) {
      const b = el('button', { class: this.tab === id && !box ? 'on' : '' }, label);
      b.onclick = () => {
        this.choose(id);
        this.render();
      };
      tabs.append(b);
    }
    const cap = k.carryCapacity();
    const over = weight > cap;
    this.root.replaceChildren(
      el(
        'div',
        { class: 'window' },
        el('div', { class: 'head' }, el('span', { class: 'title' }, 'Inventario'), tabs, el('span', { class: `weight${over ? ' over comic-badge' : ''}` }, `peso ${Math.round(weight * 10) / 10} / ${Math.round(cap)}${over ? ' — appesantito' : ''}`), el('span', { class: 'hint' }, 'I / Tab per chiudere'), closeButton(() => this.close())),
        el('div', { class: 'body' }, mine, side),
        el(
          'div',
          { class: 'runebar' },
          el('div', { class: 'label' }, 'Frase — le rune che userai: trascinale per riordinarle, clic per toglierle; dalla borsa «Aggiungi alla frase»'),
          hand.tokens.length ? runes : el('div', { class: 'empty' }, 'nessuna runa nella frase'),
          hand.tokens.length ? inscribe : '',
          spell.length ? cast : '',
        ),
      ),
    );
    back?.();
  }

  /** The window of a panel a module opened (T782): the panel, and beside it what one carries when it has slots to put it in. */
  private renderAlone(shown: ModulePanel, worn: ReadonlySet<number>): void {
    const body = this.bodyOf(shown);
    const slots = shown.panel.elements.some((e) => e.type === 'slot');
    // Nothing around it changes with the bag: the panel goes on by itself.
    if (!slots && this.root.contains(body.root)) return;
    const back = body.hold();
    this.root.replaceChildren(
      el(
        'div',
        { class: `window alone${slots ? ' wide' : ''}`, style: `--panel-w:${body.wide}px` },
        el('div', { class: 'head' }, el('span', { class: 'title' }, shown.panel.title), closeButton(() => this.close())),
        el('div', { class: 'body' }, ...(slots ? [this.mine(worn, undefined, undefined)] : []), el('div', { class: 'details' }, shown.panel.description ? el('div', { class: 'descr' }, shown.panel.description) : '', body.root)),
      ),
    );
    back();
  }

  /** A line where the player writes something for the Council to judge; the answer stays below it. */
  private freeLine(placeholder: string, waiting: string, run: (text: string) => Promise<string>): HTMLElement {
    const input = el('input', { type: 'text', placeholder, maxlength: '160', class: 'free' }) as HTMLInputElement;
    const out = el('div', { class: 'reason' });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key !== 'Enter' || !input.value.trim()) return;
      const text = input.value;
      input.disabled = true;
      out.textContent = waiting;
      void run(text).then((story) => {
        this.busy = story;
        this.render();
        setTimeout(() => {
          this.busy = '';
          if (this.isOpen) this.render();
        }, 8000);
      });
    });
    return el('div', { class: 'freeline' }, input, out);
  }

  private askCombine(a: number, b: number): void {
    const inv = this.k.inventory();
    const na = this.k.itemInfo(inv.slots[a]!.item).name;
    const nb = this.k.itemInfo(inv.slots[b]!.item).name;
    const swap = el('button', {}, 'Scambia');
    const combine = el('button', { class: 'primary' }, 'Combina');
    // Without the Council (T665, ADR-0349) only a combination already judged is offered; a new one is not proposed.
    const box = el('div', { class: 'combine' }, el('div', {}, `${na} + ${nb}`), swap, ...(this.k.canCombine(a, b) ? [combine] : []));
    swap.onclick = () => {
      this.k.moveSlot(a, b);
      this.render();
    };
    combine.onclick = async () => {
      this.busy = 'Provi a combinarli…';
      this.render();
      this.busy = await this.k.combine(a, b);
      this.render();
      setTimeout(() => {
        this.busy = '';
        if (this.isOpen) this.render();
      }, 6000);
    };
    this.root.querySelector('.details')?.append(box);
  }
}
