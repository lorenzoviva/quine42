// The compatible endpoint (T369, ADR-0336): a server that speaks OpenAI's chat format (vLLM, Ollama, llama.cpp, on one's own GPU or on RunPod
// or Vast.ai), which the server of who hosts puts in place of OpenRouter for the tasks an open-weight model holds. Its address comes only from
// the server's environment (`QUINE_MODELLI_URL`, server/compatibleModels.ts): never from `universe.json`, a client or the wire (SSRF). This file
// is what the kernel and the gate share: the header with which the adapter names the task of a call, the tasks the bench says an open model
// holds (lab/banco/aperti, docs/design/modelli-aperti.md), and the body as a plain OpenAI server takes it.

/** The header with which OpenRouterAiModels names the task of a call (`task`, or `task:specialty` for the Sculptor): the gate routes by it. */
export const TASK_HEADER = 'x-quine-task';

/** What a route of a task looks like: a task of the census (`genesis.bible`, `npc.reply`) and, for the Sculptor, its specialty. */
export const TASK_ROUTE_RE = /^[a-z][a-z]*(\.[a-z]+){0,3}(:[a-z]{2,20})?$/;

/** The model an answer of the compatible endpoint says (`compatibile/<model>`): what the ledger writes, never an id of OpenRouter. */
export const COMPATIBLE_PREFIX = 'compatibile/';

/**
 * The tasks the bench of T369 says an open-weight model holds (docs/design/modelli-aperti.md § 3): tasks of a game being played (not the
 * Genesis, once a universe and with programs the replay does not run) whose every case the four models of the bench that one GPU serves
 * (Gemma 4 31B, Mistral Small 4, Qwen 3.8 27B, gpt-oss-120b) answered as the game takes it: JSON, the schema, the fourth wall, the language of
 * the world, the Lua API. The others stay where they are (Google's models, OpenRouter, the direct route): the Sculptor, the Cartographer's plans,
 * the item packs, the Artist that looks at photos. `QUINE_MODELLI_COMPITI` narrows or widens it on a server; nothing else does.
 */
export const OPEN_WEIGHT_TASKS: readonly string[] = [
  'npc.reply',
  'npc.dialogue',
  'npc.sheet',
  'text.examine',
  'craft.free',
  'content.define',
  'content.recipes',
  'content.review',
  'forge.code',
  'forge.review',
  'referente.coordinate',
  'agent.chat',
];

/** The route of a call: the task, and the Sculptor's specialty where it has one; undefined if it is not one (it then never leaves OpenRouter). */
export function taskRoute(task: unknown, specialty?: unknown): string | undefined {
  if (typeof task !== 'string') return undefined;
  const route = typeof specialty === 'string' && specialty ? `${task}:${specialty}` : task;
  return route.length <= 64 && TASK_ROUTE_RE.test(route) ? route : undefined;
}

/**
 * Whether a list of routes takes a call's: the route itself, or its task alone (a list that says `model.sculpt` takes every specialty; one that
 * says `model.sculpt:joiner` only the joiner's).
 */
export function routeTaken(routes: ReadonlySet<string>, route: string | undefined): boolean {
  if (!route) return false;
  return routes.has(route) || routes.has(route.split(':')[0]);
}

const text = (c: unknown): string =>
  typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p && typeof p === 'object' && typeof (p as { text?: unknown }).text === 'string' ? (p as { text: string }).text : '')).join('') : '';

/** The most tokens an answer may ask of a compatible endpoint: a program of the Sculptor fits, a runaway answer does not keep a GPU for ever. */
export const COMPATIBLE_MAX_TOKENS = 16_000;

/**
 * The body of a chat call as a plain OpenAI server takes it, from the one the gate made for OpenRouter (`chatRequest`): the model of the endpoint,
 * the system as one text (the marks of Anthropic's cache mean nothing there), the user's parts as they are (a text, or a text and the photos),
 * the temperature, the JSON Schema of `response_format` (vLLM and Ollama hold an answer to it), a ceiling of tokens. Nothing of OpenRouter's
 * routing (`provider`, `reasoning`): an endpoint that does not know a field may refuse it.
 */
export function compatibleBody(body: Record<string, unknown>, model: string, cap = COMPATIBLE_MAX_TOKENS): Record<string, unknown> {
  const messages = (Array.isArray(body.messages) ? body.messages : []).flatMap((m) => {
    if (!m || typeof m !== 'object') return [];
    const { role, content } = m as { role?: unknown; content?: unknown };
    if (role === 'system') return [{ role: 'system', content: text(content) }];
    if (role === 'user' || role === 'assistant') return [{ role, content: typeof content === 'string' || Array.isArray(content) ? content : '' }];
    return [];
  });
  const limit = Number.isInteger(cap) && cap > 0 ? Math.min(cap, COMPATIBLE_MAX_TOKENS) : COMPATIBLE_MAX_TOKENS;
  const asked = body.max_tokens;
  return {
    model,
    messages,
    ...(typeof body.temperature === 'number' && Number.isFinite(body.temperature) ? { temperature: body.temperature } : {}),
    ...(body.response_format && typeof body.response_format === 'object' ? { response_format: body.response_format } : {}),
    max_tokens: typeof asked === 'number' && Number.isInteger(asked) && asked > 0 ? Math.min(asked, limit) : limit,
  };
}

/** The model of an answer of the compatible endpoint, for the ledger: `compatibile/<model>` as the gate wrote it, or undefined. */
export function compatibleModelOf(answer: unknown): string | undefined {
  const m = answer && typeof answer === 'object' ? (answer as { model?: unknown }).model : undefined;
  return typeof m === 'string' && m.startsWith(COMPATIBLE_PREFIX) && m.length <= 160 && /^[\w./:@+-]+$/.test(m) ? m : undefined;
}
