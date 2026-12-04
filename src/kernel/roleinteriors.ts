// The interiors by role (T663, ADR-0347; docs/design/mondo-dalla-libreria.md § 6, the L5 of its chain): the Scenografo chooses the furniture
// of a type of building once for the type (`interior.design`, ADR-0214), but only online and only for the types a wanderer meets; a world
// without the Council kept its buildings bare. Now every structure of the library says its **role** (ADR-0345), and the Scenografo writes at
// the Genesis an interior for every role the world uses (`genesis.interiors`): which pieces of the library's furniture go in which kind of
// room of every building of that role, without a building to measure. A file of the library, `world/interiors.json`.
//
// The order of an interior (`interiorSource`): the type's own choice; else its role's; else, for a complex, the kernel's rules by the
// functions of its rooms (ADR-0326); else none, and the building is entered bare, valid and walkable (the detail that is not generated). The
// first time a place wears a type without a choice of its own (the **dressing**, `Kernel.dressStructure`), the kernel writes on its entry the
// rules of its role, with the author `role:<role>`, and the type keeps them: a choice written does not change, so an interior seen never does.
// A structure the library says **unique** (a station, a palace) is dressed in one place only (`dressed`, the place that wore it first).
//
// Everything here is pure: the file read without trusting it, the reasons why it is written badly (the validator's), the roles to furnish, the
// order of the sources, whether a structure is whole enough to enter the composer's draw.

import { readRules, type InteriorRule, type InteriorSpec } from './furnish';
import { readRole, type Role } from './distributions';
import type { FileMap } from './types';

/** The key of a place (`cx,cy`), as the entry of a structure says where it was dressed first. */
export const PLACE_KEY = /^-?\d{1,6},-?\d{1,6}$/;

/** The file of the interiors by role, in the library of the world. */
export const ROLE_INTERIORS_FILE = 'world/interiors.json';

/**
 * The roles of a building one enters, whose interior the Scenografo writes (the closed axis of ADR-0345 less what is not a building: a ruin,
 * a monument, nature, furniture, a tool).
 */
export const INTERIOR_ROLES: readonly Role[] = ['dwelling', 'shop', 'craft', 'inn', 'worship', 'civic', 'defense', 'farm', 'harbour', 'storage'];

/** The most roles the Genesis furnishes (one call each, § 6.2: six to eight). */
export const ROLE_INTERIORS_MAX = 8;

/** The roles furnished where the world says none it uses (no distribution, no structure with a role yet): the commonest of a settlement. */
export const DEFAULT_INTERIOR_ROLES: readonly Role[] = ['dwelling', 'shop', 'craft', 'inn', 'worship', 'storage'];

/** The author a type's entry says when its interior is its role's, fixed at its first dressing. */
export const ROLE_AUTHOR = 'role:';
export const roleAuthor = (role: Role): string => `${ROLE_AUTHOR}${role}`;

/** Whether an interior was written from a role (`role:<role>`): the role, else undefined. */
export const authorRole = (author: string | undefined): Role | undefined => (author?.startsWith(ROLE_AUTHOR) ? readRole(author.slice(ROLE_AUTHOR.length)) : undefined);

/**
 * A rule of a role's interior: what a rule of a type says, without the area of the ground under the room (there is no building to name it by)
 * nor the stratum under the cellar (no lot to know it from).
 */
const roleRule = (r: InteriorRule): InteriorRule => {
  const { area: _a, stratum: _s, ...rest } = r;
  return rest;
};

/**
 * The interiors by role of a universe, read without trusting them (rule 7): each a role of `INTERIOR_ROLES` with rules the kernel can use over
 * the furniture `known` says (all, if it says nothing), and its author. A file that is missing or broken has none.
 */
export function readRoleInteriors(files: FileMap, known: (id: string) => boolean = () => true): Map<Role, InteriorSpec> {
  const out = new Map<Role, InteriorSpec>();
  const text = files[ROLE_INTERIORS_FILE];
  if (text === undefined) return out;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return out;
  }
  const roles = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as { roles?: unknown }).roles : undefined;
  if (!roles || typeof roles !== 'object' || Array.isArray(roles)) return out;
  for (const role of INTERIOR_ROLES) {
    const spec = (roles as Record<string, unknown>)[role];
    if (!spec || typeof spec !== 'object') continue;
    const rules = readRules(spec, known).rules.map(roleRule);
    if (!rules.length) continue;
    const author = (spec as { author?: unknown }).author;
    out.set(role, { rules, ...(typeof author === 'string' && author.length <= 80 ? { author } : {}) });
  }
  return out;
}

/** The file of the interiors by role, in the order of the axis: the same text on every machine. */
export function writeRoleInteriors(map: ReadonlyMap<Role, InteriorSpec>): string {
  const roles: Record<string, InteriorSpec> = {};
  for (const role of INTERIOR_ROLES) {
    const s = map.get(role);
    if (s?.rules.length) roles[role] = { rules: s.rules.map(roleRule), ...(s.author ? { author: s.author } : {}) };
  }
  return JSON.stringify({ roles }, null, 1) + '\n';
}

/** Why the file of the interiors by role is written badly (the validator's): an object of roles, each a role of a building with its rules. */
export function roleInteriorsFileErrors(text: string): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return [`${ROLE_INTERIORS_FILE}: JSON non valido (${(e as Error).message})`];
  }
  const roles = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as { roles?: unknown }).roles : undefined;
  if (!roles || typeof roles !== 'object' || Array.isArray(roles)) return [`${ROLE_INTERIORS_FILE}: { "roles": { ruolo: { "rules": [...] } } }`];
  const out: string[] = [];
  for (const [role, spec] of Object.entries(roles as Record<string, unknown>)) {
    if (!(INTERIOR_ROLES as readonly string[]).includes(role)) out.push(`${ROLE_INTERIORS_FILE}: «${role}» non è un ruolo di un edificio (${INTERIOR_ROLES.join(', ')})`);
    else if (!spec || typeof spec !== 'object' || !Array.isArray((spec as { rules?: unknown }).rules)) out.push(`${ROLE_INTERIORS_FILE}: ${role}: { "rules": [...] }`);
  }
  return out;
}

/**
 * The roles whose interior the Genesis asks for (§ 6.2): the roles of a building the world uses, those its distributions weigh above zero and
 * those its structures say, in the order of the axis, at most `ROLE_INTERIORS_MAX`; where it says none, the commonest of a settlement.
 */
export function rolesToFurnish(used: Iterable<string>): Role[] {
  const said = new Set<string>(used);
  const roles = INTERIOR_ROLES.filter((r) => said.has(r));
  return (roles.length ? roles : [...DEFAULT_INTERIOR_ROLES]).slice(0, ROLE_INTERIORS_MAX);
}

/** Where a building's interior comes from, in the order of § 6: the type's own, its role's, the kernel's for a complex, none. */
export type InteriorSource = 'own' | 'role' | 'kernel' | 'none';

export function interiorSource(has: { own: boolean; role: boolean; complex: boolean }): InteriorSource {
  return has.own ? 'own' : has.role ? 'role' : has.complex ? 'kernel' : 'none';
}

/**
 * Whether a structure of the library is whole enough for the composer to draw it (§ 6.5): one without a role as ever (a library of before,
 * the test of L5: a type without a role stays as it is today); one with a role only with an interior of its own or of its role, or if it is
 * not a building the Scenografo furnishes (it grows by no rules: nothing to choose).
 */
export const wholeStructure = (s: { role?: Role; furnishable: boolean; own: boolean; roleInterior: boolean }): boolean => !s.role || !s.furnishable || s.own || s.roleInterior;

/** Whether a structure may be dressed in this place (§ 5.5): one not unique anywhere, a unique one only where it was dressed first, or nowhere yet. */
export const mayDress = (s: { unique?: boolean; dressed?: string }, place: string): boolean => !s.unique || s.dressed === undefined || s.dressed === place;

