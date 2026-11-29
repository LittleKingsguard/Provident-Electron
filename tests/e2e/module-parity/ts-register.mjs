// tests/e2e/module-parity/ts-register.mjs — registers `ts-hooks.mjs` for the parity host's Node boot.
//
// `node --import ./tests/e2e/module-parity/ts-register.mjs ./tests/e2e/module-parity/host.ts <arm>`. The registration is
// the loader's, the hook is the file beside it, and neither is an application concern.
import { register } from 'node:module'

register('./ts-hooks.mjs', import.meta.url)
