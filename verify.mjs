// One-command verification for the dsh-autolua DSH plugin.
// Usage: node verify.mjs   (or: npm run verify)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const result = spawnSync(process.execPath, [path.join(root, 'test', 'run.mjs')], {
    cwd: root,
    stdio: 'inherit',
    env: process.env
});

if (result.error) {
    console.error(`[FAIL] dsh-autolua verification: ${result.error.message}`);
    process.exit(1);
}
if (result.status !== 0) {
    console.error(`[FAIL] dsh-autolua verification: exit ${result.status}`);
    process.exit(1);
}
console.log('[PASS] dsh-autolua verification');
