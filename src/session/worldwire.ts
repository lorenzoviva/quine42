// The channel between the server and the process of a world (T127, ADR-0110). Each message is plain JSON: the world sends a client's
// messages already written, so that the server does not read them twice and never needs to understand them.

import type { ClientMsg } from './protocol';
import type { HandmadeProgram } from '../kernel/handmade';
import type { WorldPace } from '../kernel/worldPace';
import type { WandererPlace } from '../kernel/wandererIds';
import type { KeyHolders, KeyPolicy } from '../kernel/credits';
import type { FormRequest } from '../kernel/forms';
import type { FormMade } from './formsProcess';

export type { KeyHolders, KeyPolicy };

/** What a world needs in order to open, sent over the channel: never in its environment nor on its command line. */
export interface WorldOpen {
  name: string;
  /** This same server: the store is its HTTP route. */
  base: string;
  /** Proves this world to the store for its own universe only. */
  token: string;
  offline?: boolean;
  /** Whether the server has a key: the calls to Gemini go over the channel. */
  gemini?: boolean;
  /** Whether the server has TypeSafe's key: the closed decisions go over the channel (ADR-0157). */
  typesafe?: boolean;
  /**
   * The world goes through OpenRouter over the channel (T363, ADR-0197): with the wanderers' own keys (`players`, the open beta) and/or the key of
   * who hosts (`server`). The keys never come here: only who holds one (`keys`, ids), now and at every change (`setKeys`).
   */
  openrouter?: KeyPolicy;
  /** Claude on the direct route to Anthropic over the channel (T585, ADR-0291): whether Fable may be asked, whether who hosts prefers it to Google's key. */
  anthropic?: { fable: boolean; preferred: boolean };
  keys?: KeyHolders;
  /** Whether the server has accounts: tokens are verified over the channel. */
  verify?: boolean;
  masterUid?: string;
  ledgerFile?: string;
  grantCap?: number;
  /** The origin of this server (T365, ADR-0195): the cards the world stamps name it. */
  server?: string;
  /** A commit to go back to before opening: the world kept dying on what came after. */
  restore?: string;
  /** The universe is private (ADR-0194): by value, the world never reads who its guests are. */
  private?: boolean;
  /** The pace of the world as the server keeps it (T373, ADR-0188 §3): by value, as `private`; normal if not said. */
  pace?: WorldPace;
  /**
   * Where the wanderers stood at the last beat of the world that died (T650): who comes in again stands there, not where the last save of the
   * game (every two minutes) had them. Positions only, read again by the world (`keepPlaces`).
   */
  places?: Record<string, WandererPlace>;
  /**
   * The server has a process of forms beside this world (T658, ADR-0340): the world asks it for its forms (`make`) instead of making them in its own
   * turns; `dir` is the universe's folder of forms, which the world only reads (what comes back is the name of a file there).
   */
  forms?: { dir?: string };
}

/** The calls a route may make to a running world; anything else is not a call. */
export const WORLD_CALLS = ['creditRecharge', 'isAnonymous', 'wallet', 'view', 'keepProfile', 'setPrivate', 'setPace', 'setKeys', 'campaign'] as const;
export type WorldCallName = (typeof WORLD_CALLS)[number];

export type ToWorld =
  | { t: 'apri'; open: WorldOpen }
  | { t: 'client'; cid: number }
  | { t: 'msg'; cid: number; m: ClientMsg }
  | { t: 'chiuso'; cid: number }
  | { t: 'chiedi'; id: number; op: WorldCallName; args: unknown[] }
  | { t: 'risposta'; id: number; ok: boolean; value?: unknown; error?: string }
  | { t: 'ferma' }
  /** The program of a handmade card to check (ADR-0161): a process started only for this (`server/programCheck.ts`) opens no universe. New on the wire, so in English (ADR-0153). */
  | { t: 'check'; id: number; program: HandmadeProgram }
  /** A process started to make a world's forms (T658, ADR-0340): it opens no universe; `dir` is the universe's folder of forms, the only one it writes. */
  | { t: 'forms'; dir?: string }
  /** To the process of forms: a form the world asks for. */
  | { t: 'make'; id: number; q: FormRequest }
  /** To the world: a form its process of forms made (the name of its file in the folder, or its bytes), or why not. */
  | ({ t: 'made' } & FormMade)
  /** To the world: its process of forms stopped; what it asked and did not have is asked again. */
  | { t: 'forms-stopped'; why: string };

export type FromWorld =
  | { t: 'pronto' }
  | { t: 'errore'; motivo: string }
  /** The world's clock is turning: sent from the timer of its ticks. */
  | { t: 'vivo'; tick: number; places?: Record<string, WandererPlace> }
  | { t: 'invia'; cid: number; json: string }
  | { t: 'chiudi'; cid: number }
  | { t: 'chiedi'; id: number; op: 'gemini' | 'verify' | 'typesafe' | 'openrouter' | 'anthropic'; args: unknown[] }
  | { t: 'risposta'; id: number; ok: boolean; value?: unknown; error?: string }
  /** The master set the pace of the world (T373): the server keeps it in `.campaign`, repaired, so that a world that starts again has it. New on the wire, so in English. */
  | { t: 'pace'; pace: WorldPace }
  /** Why the program cannot be a card; empty: it can. */
  | { t: 'checked'; id: number; errors: string[] }
  /** A form the world asks of its process of forms (T658): the server passes it on. */
  | { t: 'make'; id: number; q: FormRequest }
  /** From the process of forms: ready to make forms. */
  | { t: 'forms-ready' }
  /** From the process of forms: a form made, which the server passes on to the world. */
  | ({ t: 'made' } & FormMade);

/** A call to Gemini (or to TypeSafe, or to OpenRouter: the same shape) as it crosses the channel. */
export interface GeminiCall {
  url: string;
  method?: string;
  body?: string;
  /** To OpenRouter (T363): whose key may pay, in order (a wanderer, or the turn of the commons as the kernel sorts it); empty, the server's. */
  payers?: string[];
  /** To OpenRouter (T369): the task of the call (`taskRoute`), by which the gate may send it to the compatible endpoint of who hosts. */
  task?: string;
}
export interface GeminiAnswer {
  status: number;
  text: string;
  /** From OpenRouter (T363): whose key answered, when a wanderer's. */
  paidBy?: string;
}
