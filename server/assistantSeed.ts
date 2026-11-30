// The seed's prompts of the editor's assistant (T626, ADR-0322) for the production server: written into its build, because the server's package
// has no `universe/` (only `dist/`, `dist-server/` and the labs' switch, ADR-0203). Only the files the prompt is made of (`ASSISTANT_PROMPT_FILES`):
// not the rest of the seed. Imported only by the production server (built by Vite); the development server reads the same files from the disk
// (`seedPromptsFrom`).

import type { FileMap } from '../src/kernel/types';
import { ASSISTANT_PROMPT_FILES } from './assistant';

const raw = import.meta.glob(['/universe/prompts/agents/sculptor.md', '/universe/prompts/agents/sculptor/*.md'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const SEED_ASSISTANT_PROMPTS: FileMap = Object.fromEntries(
  Object.entries(raw)
    .map(([p, text]) => [p.replace(/^\/universe\//, ''), text.replace(/\r\n/g, '\n')] as const)
    .filter(([p]) => ASSISTANT_PROMPT_FILES.includes(p)),
);
