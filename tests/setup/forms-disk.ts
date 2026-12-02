// The forms on disk, for the tests (ADR-0108): vitest gives every test file its own modules, so the cache of the process would not outlive a
// file and each file would pay its first boot (about 10 s). `setupFiles` in vite.config.ts loads this. The files are those of a world's
// process (`src/session/formsDisk.ts`, T658), in a folder of their own named by the version of the engine (`server/formsEngine.ts`); the
// folder can be deleted at any time.

import path from 'node:path';
import { sharedForms } from '../../src/kernel/forms';
import { diskForms } from '../../src/session/formsDisk';
import { engineVersion } from '../../server/formsEngine';

export { diskForms, engineVersion };

sharedForms.backing = diskForms(path.join(process.cwd(), 'node_modules/.cache/quine-forms', engineVersion()));
