// The themes offered by the Genesis screen (T152, ADR-0134; the frontier, the islands and the far world, T184): plain text, the same free text the player can rewrite.
// A theme is not a seed of its own: what a universe keeps of it is `prompts/theme.md`, like any theme written by hand.
// A theme is a prompt of the Council, so it is English (T310, ADR-0165); the world it makes speaks the language of its universe.
// They are data of the seed's base module `world.settings` (T778, ADR-0443), read from the bundled seed whatever universe is there: the Genesis
// screen, the generator and `upgradeFromSeed` need them before a universe exists, and only the kernel knows of which seed it is made. The copy
// of a universe says its vehicles and its furniture (rides.ts, furniture.ts), never the themes: a universe is recognised by the seed's texts,
// word for word, so a text of the list never changes (`tests/world-settings.test.ts` keeps their prints).

import seedManifest from '../../universe/modules/world.settings/manifest.json';

/** The base module of the catalogues of the settings (T778): the themes, the vehicles, the furniture, the rooms. */
export const SETTINGS_MODULE = 'world.settings';
export const SETTINGS_FILE = 'modules/world.settings/manifest.json';

export interface WorldTheme {
  id: 'medievale' | 'steampunk' | 'moderno' | 'futuristico' | 'western' | 'pirates' | 'space';
  /** The name the Genesis screen shows (the interface, Italian until T239). */
  name: string;
  text: string;
  /**
   * The nature of the world it brings to the Genesis (T437, ADR-0224), as `repairNature` reads it: only what the kernel can make true. The
   * pirates bring the archipelago (T441, ADR-0229); the frontier, the pirates and space bring true relief (T475, ADR-0256; medieval stays
   * hilly); space brings the void, the starry sky, still artificial light, breath/oxygen and three planets (T450); every other theme is a world
   * of today's nature (a theme written by hand starts from today's nature and lets the Physicist set gravity, oxygen, sky and day if the
   * theme asks for them). The climates of its draft (T510, ADR-0261): no snow on the frontier, in the warm seas nor under the rain of the
   * metropolis (the code `n` is cold ground whatever the Cartographer calls it); the jungle stays, its `j` is the thicket of each world (the
   * cactus of the frontier); the others, as a theme written by hand, have them all.
   */
  nature?: Partial<import('./nature').WorldNature>;
  /**
   * The premises of its waters (T701, ADR-0370; docs/design/idrografia.md § 4.6), over those its nature gives (`hydroPremisesOf`): the
   * frontier has half the rain and a land that drinks more (few rivers, dry beds where they end, salt lakes in the hollows: `HYDRO_DRY`); the
   * islands take theirs from the archipelago; every other theme the temperate continent's.
   */
  hydro?: Partial<import('./hydro').HydroPremises>;
}

/** A theme as the module says it (`Manifest.themes`, by its id): its text by lines. */
export interface ThemeSpec extends Omit<WorldTheme, 'id' | 'text'> {
  text: string[];
}

/** What the bundled seed says of the settings, once: the catalogues every reading falls back on. */
const SEED = seedManifest as unknown as { themes: Record<WorldTheme['id'], ThemeSpec>; timeless: string[] };

/** In the order of the module. The first is the seed's own `prompts/theme.md`: a test keeps them equal. */
export const WORLD_THEMES: readonly WorldTheme[] = (Object.entries(SEED.themes) as Array<[WorldTheme['id'], ThemeSpec]>).map(([id, t]) => ({ ...t, id, text: t.text.join('\n') }));

/**
 * The seed's environments that belong to no age (ADR-0134): a Genesis that wrote too few keeps these, and those that say they are for its setting
 * (`environmentFor`), not a castle in a city of neon. A universe of another theme no longer receives them from the seed at a load (T674, ADR-0355:
 * `upgradeFromSeed`): only its Genesis chooses.
 */
export const TIMELESS_LAYOUTS: ReadonlySet<string> = new Set(SEED.timeless);

/**
 * Whether a universe is of the seed's age (T433): its `prompts/theme.md` is the medieval theme as the seed has it, or it has none of its own.
 * A theme written by hand, even a medieval one, is a world of its own.
 */
export function seedAged(theme: string | undefined): boolean {
  return theme === undefined || themeOfText(theme)?.id === WORLD_THEMES[0].id;
}

/** The theme a text is, as it is or with only its blank ends and line endings changed; a text rewritten is no theme of the list. */
export function themeOfText(text: string): WorldTheme | undefined {
  if (typeof text !== 'string') return undefined;
  const plain = (s: string) => s.replace(/\r\n/g, '\n').trim();
  return WORLD_THEMES.find((t) => plain(t.text) === plain(text));
}

/** A setting as `universe.json → setting` says it (T620): a simple name, as a structural set's (`bricks.setting`, bricks.ts). */
export const isSettingName = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v);

/** The setting of the seed's sets each theme of the Genesis builds with (`WORLD_THEMES`): a theme written by hand, none. */
export const THEME_SETTINGS: Readonly<Record<string, string>> = { medievale: 'aurora', steampunk: 'steampunk', moderno: 'neapolis' };

/** The setting of the seed's own world: the one a universe of its age (`seedAged`) is of. */
export const SEED_SETTING: string | undefined = THEME_SETTINGS[WORLD_THEMES[0].id];

/** The settings an environment says it is for (`EnvironmentDef.setting`, T780), read without trusting it; none where it says none. */
export function settingsOf(def: { setting?: unknown } | undefined): string[] {
  const said = def?.setting;
  return (Array.isArray(said) ? said : [said]).filter(isSettingName);
}

/** Why the settings an environment says are written badly: one name or a few, each once. */
export function settingErrors(raw: unknown): string[] {
  if (raw === undefined) return [];
  const said = Array.isArray(raw) ? raw : [raw];
  return said.length > 0 && said.length <= 8 && new Set(said).size === said.length && said.every(isSettingName) ? [] : ["setting: il nome di un'ambientazione, o da 1 a 8 nomi diversi"];
}

/**
 * Whether an environment of the seed is for the world being born (T780, ADR-0446), when its Cartographer wrote too few: one of no age is for every
 * world, one that says its settings for a world of one of them, the others (the castles of Valmora) for none.
 */
export function environmentFor(id: string, def: { setting?: unknown } | undefined, setting: string | undefined): boolean {
  const said = settingsOf(def);
  return said.length ? setting !== undefined && said.includes(setting) : TIMELESS_LAYOUTS.has(id);
}

/**
 * The climates a universe of before takes from its theme (T510, ADR-0261), when its nature does not say them: its `prompts/theme.md` is a
 * theme of the list as it is (`themeOfText`); a theme written by hand, or none, says nothing (all the climates, the world of today).
 * Derived at every reading, never written: the repair costs no call and no commit.
 */
export function themeClimates(theme: string | undefined): import('./nature').Climate[] | undefined {
  const said = theme === undefined ? undefined : themeOfText(theme)?.nature?.climates;
  return said ? [...said] : undefined;
}

/**
 * The premises of the waters a universe takes from its theme (T701), as its climates (`themeClimates`): only a theme of the list as it is
 * says any; a theme written by hand, or none, leaves those of the nature. Derived at every reading, never written.
 */
export function themeHydro(theme: string | undefined): Partial<import('./hydro').HydroPremises> | undefined {
  const said = theme === undefined ? undefined : themeOfText(theme)?.hydro;
  return said ? { ...said } : undefined;
}
