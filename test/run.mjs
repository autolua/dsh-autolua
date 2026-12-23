// Runs all Node tests owned by dsh-autolua (local projects + DevServer mock).
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const files = readdirSync(testDir)
    .filter((name) => name.endsWith('.test.mjs'))
    .sort();
let failed = 0;
for (const name of files) {
    const result = spawnSync(process.execPath, [path.join(testDir, name)], { stdio: 'inherit' });
    if (result.status !== 0) {
        failed++;
    }
}
if (failed) {
    console.error(`${failed} test file(s) failed`);
    process.exit(1);
}
console.log('All dsh-autolua tests passed');
