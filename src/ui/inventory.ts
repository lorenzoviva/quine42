// The inventory: 24 slots (the first 6 are the hotbar), weight, the held item, item details and
// actions, an open container next to it, recipes to craft, and the rune hand.
// Drag a slot onto another to swap or combine (the Council decides), out of the window to drop it.

import type { Kernel } from '../kernel/kernel';
import { HOTBAR, totalWeight } from '../kernel/inventory';
import { wornSlots, ZONE_WORDS } from '../kernel/wearing';
import { itemIcon } from './hud';
import { $, el } from './dom';
import { closeButton } from './panels';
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
      this.box = id;
      this.bagSlot = null;
      this.tab = 'oggetti';
      this.open();
    });
    k.bus.on('ui:bag', ({ slot }: { slot: number }) => {
      this.bagSlot = slot;
      this.box = null;
      this.tab = 'oggetti';
      if (this.isOpen) this.render();
      else this.open();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    this.root.hidden = false;
    this.k.input.inventoryOpen = true;
    this.render();
    this.onClose?.();
  }

  close(): void {
    this.root.hidden = true;
    this.box = null;
    this.bagSlot = null;
    this.k.input.inventoryOpen = false;
    this.onClose?.();
  }

  private grid(slots: Array<{ item: string; count: number } | null>, opts: { hotbar?: boolean; held?: number | null; worn?: ReadonlySet<number>; sel?: number; onClick: (i: number) => void; onDbl?: (i: number) => void; drag?: string; onDrop?: (from: number, to: number) => void }): HTMLElement {
    const grid = el('div', { class: 'grid' });
    slots.forEach((s, i) => {
      const cell = el('div', { class: `cell${i === opts.sel ? ' sel' : ''}${opts.held === i ? ' held' : ''}${opts.worn?.has(i) ? ' worn' : ''}${opts.hotbar && i < HOTBAR ? ' hotbar' : ''}`, draggable: s && opts.drag ? 'true' : 'false' });
      if (opts.hotbar && i < HOTBAR) cell.append(el('span', { class: 'n' }, String(i + 1)));
      if (s) {
        cell.append(itemIcon(this.k, s.item, 38));
        if (s.count > 1) cell.append(el('span', { class: 'count' }, String(s.count)));
        cell.title = this.k.itemInfo(s.item).name;
      }
      cell.onclick = () => opts.onClick(i);
      if (opts.onDbl) cell.ondblclick = () => opts.onDbl!(i);
      if (opts.drag) {
        cell.ondragstart = (e) => e.dataTransfer?.setData(opts.drag!, String(i));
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

  render(): void {
    const k = this.k;
    const inv = k.inventory();
    const weight = totalWeight(inv, (id) => k.itemInfo(id).spec);
    const box = this.box !== null ? k.container(this.box) : undefined;
    const bag = this.bagSlot !== null && !box ? k.bag(this.bagSlot) : undefined;
    if (this.bagSlot !== null && !bag) this.bagSlot = null;

    // What is worn (T290): marked on its slot, as what is held.
    const worn = new Set(Object.values(wornSlots(inv, (item) => k.wornZone(item))));
    const mine = this.grid(inv.slots, {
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
    } else if (this.tab.startsWith('ui:')) {
      this.renderPanel(side, this.tab.slice(3));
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
          el('div', { class: 'descr' }, info.description),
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
    for (const [id, label] of [['oggetti', 'Oggetti'], ['crea', `Crea (${k.recipes().available.size})`], ...k.uiPanels().map((p) => [`ui:${p.panel.id}`, p.panel.title])] as Array<[string, string]>) {
      const b = el('button', { class: this.tab === id && !box ? 'on' : '' }, label);
      b.onclick = () => {
        this.tab = id;
        this.box = null;
        this.bagSlot = null;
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
  }

  /**
   * A panel a module brought into the game (ADR-0028): slots (click with an item selected, or drag an
   * item onto it; click a full slot to take it back), bars and texts bound to the wanderer, buttons.
   */
  private renderPanel(side: HTMLElement, panelId: string): void {
    const k = this.k;
    const p = k.uiPanels().find((x) => x.panel.id === panelId);
    if (!p) {
      this.tab = 'oggetti';
      return;
    }
    const slots = k.slots()[panelId] ?? {};
    const inv = k.inventory();
    const body = el('div', { class: 'panel-ui' });
    for (const e of p.panel.elements) {
      if (e.type === 'slot') {
        const cur = slots[e.id!];
        const cell = el('div', { class: `uislot${cur ? ' full' : ''}`, title: e.accepts?.length ? `ci va: ${e.accepts.join(', ')}` : '' });
        cell.append(cur ? itemIcon(k, cur.item, 38) : el('span', { class: 'hint' }, '+'));
        cell.onclick = () => {
          if (cur) k.unequip(panelId, e.id!);
          else if (inv.slots[this.sel]) k.equip(panelId, e.id!, this.sel);
          else k.message("Seleziona un oggetto dell'inventario, poi clicca lo slot (o trascinalo qui).");
          this.render();
        };
        cell.ondragover = (ev) => ev.preventDefault();
        cell.ondrop = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const raw = ev.dataTransfer?.getData('slot');
          if (raw) k.equip(panelId, e.id!, Number(raw));
          this.render();
        };
        body.append(el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? e.id ?? ''), cell, el('span', { class: 'v' }, cur ? k.itemInfo(cur.item).name : '—')));
      } else if (e.type === 'bar') {
        const v = Number(k.uiValue(e.field)) || 0;
        const max = e.max ?? 100;
        body.append(el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? ''), el('span', { class: 'bar' }, el('span', { class: 'fill', style: `width:${Math.max(0, Math.min(100, (v / max) * 100))}%` })), el('span', { class: 'v' }, `${Math.round(v)}/${max}`)));
      } else if (e.type === 'text') {
        const v = k.uiValue(e.field);
        body.append(el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? ''), el('span', { class: 'v' }, v === undefined ? '' : String(typeof v === 'number' ? Math.round(v * 100) / 100 : v))));
      } else if (e.type === 'button') {
        const b = el('button', { class: 'primary' }, e.label ?? e.id ?? '');
        b.onclick = () => {
          k.uiAction(panelId, e.id!);
          this.render();
        };
        body.append(b);
      }
    }
    side.append(el('div', { class: 'name' }, p.panel.title), p.panel.description ? el('div', { class: 'descr' }, p.panel.description) : '', body);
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
