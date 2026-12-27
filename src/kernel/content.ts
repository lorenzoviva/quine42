// The content registry: items, recipes, loot tables and layouts, gathered from every module.
// Content is mostly data (text is cheap): items arrive in packs of dozens, each with category,
// weight, effects and tags; loot tables pick by tag, so every new pack enriches every chest.

import { Rng } from './rng';
import { runeGlyph } from './runes';
import { internalName, italianName } from './internalNames';
import { isThing, thingItem, thingModule, thingWeight } from './moving';
import type { StampDef } from './stamps';
import type { ItemDef, ItemSpec, EnvironmentDef, LootTable, MagicRune, ModuleEntry, Recipe, Spell } from './types';

export const CATEGORY_GLYPHS: Record<string, string> = {
  food: 'ò', drink: 'Ů', medicine: '+', tool: '⚒', weapon: '†', material: '▪', light: '☼', clothing: 'Ʌ', container: '◘', magic: '✦', misc: '•',
};

/**
 * Whether a word names an item's category (T307a): a loot table, a bag or a slot that says a category says it as a tag, often in the
 * language of the world (`cibo`): the category it names is the internal one (`food`).
 */
export const isCategory = (d: Pick<ItemDef, 'category'>, word: string): boolean => d.category === word || d.category === internalName('categorie', word);

export function normName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b(il|lo|la|i|gli|le|un|uno|una|di|del|della|dei|delle|da|the|an?|of)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function specOf(d: ItemDef | undefined): ItemSpec | undefined {
  if (!d) return undefined;
  return { stackable: d.stack > 1, maxStack: Math.max(1, d.stack), weight: d.weight, equippable: !!d.equippable };
}

export class Content {
  readonly items = new Map<string, ItemDef>();
  recipes: Recipe[] = [];
  loot: Record<string, LootTable> = {};
  layouts: Record<string, EnvironmentDef> = {};
  /** Stamp shapes from data modules (`world.stamps`, T779): current shapes and custom shapes written by the Cartographer. */
  stamps: Record<string, StampDef> = {};
  /** Magic runes by token, incantations by sequence of tokens ("fuoco luce"). */
  runes: Record<string, MagicRune> = {};
  spells: Record<string, Spell> = {};
  /** Which module defines each item / layout (for writing updates back). */
  readonly itemSource = new Map<string, string>();
  /**
   * The things of the world one can take (T292, ADR-0168), by module: what each is as an item while carried (`thing:<module>`).
   * Not among the items: no pack, loot table or name of the Council's finds them, only `get` by their id.
   */
  readonly things = new Map<string, ItemDef>();

  rebuild(modules: ModuleEntry[]): void {
    this.items.clear();
    this.itemSource.clear();
    this.things.clear();
    this.recipes = [];
    this.loot = {};
    this.layouts = {};
    this.stamps = {};
    this.runes = {};
    this.spells = {};
    for (const m of modules) {
      const man = m.manifest;
      if (man.kind === 'item') {
        const app = man.appearance;
        this.items.set(man.id, {
          id: man.id,
          name: man.name,
          description: man.description ?? '',
          ...(man.glance ? { glance: man.glance } : {}),
          category: (man.tags?.map((t) => internalName('categorie', t)).find((t) => t in CATEGORY_GLYPHS) as ItemDef['category']) ?? 'misc',
          weight: man.item?.weight ?? 1,
          stack: man.item?.stackable ? man.item.maxStack : 1,
          tags: man.tags ?? [],
          glyph: app?.glyph ?? '?',
          color: app?.color ?? '#aaa',
          ...(app?.look ? { look: app.look } : {}),
          ...(app?.model ? { model: app.model } : {}),
          equippable: man.item?.equippable,
          module: man.id,
          ...(man.actions?.length ? { actions: man.actions } : {}),
        });
        this.itemSource.set(man.id, man.id);
      }
      if (man.kind === 'entity' && man.takeable === true && !man.persona) {
        const app = man.appearance;
        this.things.set(man.id, {
          id: thingItem(man.id),
          name: man.name,
          description: man.description || man.name,
          ...(man.glance ? { glance: man.glance } : {}),
          category: 'misc',
          weight: thingWeight(man.physics?.mass),
          stack: 1,
          tags: [...(man.tags ?? [])],
          glyph: app?.glyph ?? '?',
          color: app?.color ?? '#aaa',
          ...(app?.look ? { look: app.look } : {}),
          ...(app?.model ? { model: app.model } : {}),
          equippable: true,
        });
      }
      for (const it of man.items ?? []) {
        // A place or a bonus in the Italian of before T310b (a pack not yet ported) is the one it means.
        const slot = it.slot ? { slot: internalName('posti', it.slot) } : {};
        const bonus = it.bonus ? { bonus: Object.fromEntries(Object.entries(it.bonus).map(([k, v]) => [internalName('bonus', k), v])) } : {};
        this.items.set(it.id, { ...it, ...slot, ...bonus, tags: [...new Set([...(it.tags ?? []), it.category])] });
        this.itemSource.set(it.id, man.id);
      }
      this.recipes.push(...(man.recipes ?? []));
      Object.assign(this.loot, man.loot ?? {});
      Object.assign(this.layouts, man.layouts ?? {});
      Object.assign(this.stamps, man.stamps ?? {});
      Object.assign(this.runes, man.runes ?? {});
      Object.assign(this.spells, man.spells ?? {});
    }
  }

  /**
   * Runes are items too (`rune:<token>`): small, light, stackable, kept in slots or in a rune pouch.
   * They are not written in any pack: every token is a rune.
   */
  get(id: string): ItemDef | undefined {
    const d = this.items.get(id);
    if (d) return d;
    const thing = thingModule(id);
    if (thing !== undefined) return this.things.get(thing);
    if (!id.startsWith('rune:')) return undefined;
    const token = id.slice(5);
    if (!token || token.length > 24) return undefined;
    const magic = this.runes[token];
    const look = runeGlyph(token, magic);
    return {
      id,
      name: magic ? `Runa ${magic.name} («${token}»)` : `Runa «${token}»`,
      description: magic ? `Runa magica (${italianName('elementi', magic.element)}): ${magic.description}. Come codice è la parola «${token}».` : `Un frammento del codice del mondo: la parola «${token}». Incisa sul tappeto, si esegue.`,
      category: magic ? 'magic' : 'misc',
      weight: 0.02,
      stack: 50,
      tags: magic ? ['runa', 'magica'] : ['runa'],
      glyph: look.glyph,
      color: magic?.color ?? '#ffcf5c',
    };
  }

  /** Finds an item by a name a model or the player used ("una corda" → item.corda). */
  byName(name: string): ItemDef | undefined {
    const n = normName(name);
    if (!n) return undefined;
    let best: ItemDef | undefined;
    for (const d of this.items.values()) {
      const dn = normName(d.name);
      if (dn === n) return d;
      if (!best && (dn.includes(n) || n.includes(dn)) && Math.min(dn.length, n.length) >= 4) best = d;
    }
    return best;
  }

  withTag(tag: string): ItemDef[] {
    return [...this.items.values()].filter((d) => d.tags.includes(tag) || isCategory(d, tag));
  }

  /** Rolls a loot table: items found in a chest, a drawer, on the ground. */
  roll(tableId: string, rng: Rng, favour: string[] = []): Array<{ item: string; count: number }> {
    const table = this.loot[tableId] ?? this.loot.comune;
    if (!table) return [];
    const [lo, hi] = table.rolls;
    const rolls = lo + rng.int(Math.max(1, hi - lo + 1));
    const out: Array<{ item: string; count: number }> = [];
    // A chest holds no furniture (T292): a thing of the world is never loot.
    const entries = table.entries.filter((e) => (e.item ? !!this.get(e.item) && !isThing(e.item) : this.withTag(e.tag ?? '').length));
    const total = entries.reduce((s, e) => s + e.weight, 0);
    for (let i = 0; i < rolls && total > 0; i++) {
      let r = rng.next() * total;
      const e = entries.find((x) => (r -= x.weight) < 0) ?? entries[0];
      let item = e.item;
      if (!item) {
        const pool = this.withTag(e.tag!);
        // Things people talked about turn up more often, if they fit.
        const wanted = pool.filter((d) => favour.includes(d.id));
        item = (wanted.length && rng.chance(0.5) ? rng.pick(wanted) : rng.pick(pool)).id;
      }
      const min = e.min ?? 1;
      const max = Math.max(min, e.max ?? 1);
      out.push({ item, count: min + rng.int(max - min + 1) });
    }
    // Magic hides inside things: any chest or drawer may hold something from the "magia" table.
    if (tableId !== 'magia' && tableId !== 'terreno' && this.loot.magia && rng.chance(0.18)) out.push(...this.roll('magia', rng));
    return out;
  }

  craftable(has: (item: string) => number): Recipe[] {
    return this.recipes.filter((r) => r.inputs.every((i) => has(i.item) >= i.count) && (r.tools ?? []).every((t) => has(t) > 0));
  }
}
