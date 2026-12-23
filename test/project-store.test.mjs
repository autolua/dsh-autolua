// Unit tests for LocalProjectStore: directory/zip import + AutoLua project format validation.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { HeadlessError, LocalProjectStore } from '../project.js';

const require = createRequire(import.meta.url);
const JSZip = require('../vendor/jszip.min.cjs');

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-store-'));
const sourceRoot = await mkdtemp(path.join(os.tmpdir(), 'autolua-src-'));
const store = new LocalProjectStore({ projectsRoot: root });

const VALID_INIT = 'app_name = "Demo"\npackage_name = "com.demo.demo"\n';

async function writeFiles(base, files) {
    for (const [rel, content] of Object.entries(files)) {
        const full = path.join(base, ...rel.split('/'));
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, content, 'utf8');
    }
}

async function writeZip(filePath, files) {
    const zip = new JSZip();
    for (const [rel, content] of Object.entries(files)) zip.file(rel, content);
    await writeFile(filePath, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

try {
    // Valid directory import preserves files and ignores VCS/IDE/OS junk.
    const validDir = path.join(sourceRoot, 'ValidDir');
    await writeFiles(validDir, {
        'init.lua': VALID_INIT,
        'main.lua': 'print("main")\n',
        'layout.aly': '{}\n',
        'script.lua': 'print("script")\n',
        'lib/util.lua': 'return {}\n',
        '.git/HEAD': 'ref: refs/heads/main\n',
        'node_modules/ignored.lua': 'ignored\n',
        '.DS_Store': 'junk\n'
    });
    const imported = await store.importProject(validDir);
    assert.equal(imported.project, 'ValidDir');
    assert.equal(store.current.name, 'ValidDir');
    assert.deepEqual(
        [...imported.files].sort(),
        ['init.lua', 'layout.aly', 'lib/util.lua', 'main.lua', 'script.lua'],
        'directory import should keep project files and skip junk'
    );

    // Missing init.lua/main.lua or invalid init fields must be rejected without creating a project.
    const noInit = path.join(sourceRoot, 'BadNoInit');
    await writeFiles(noInit, { 'main.lua': 'print("bad")\n' });
    await assert.rejects(
        () => store.importProject(noInit),
        (e) => e instanceof HeadlessError && e.code === 'INVALID_PROJECT' && e.message.includes('init.lua')
    );
    const badInit = path.join(sourceRoot, 'BadInit');
    await writeFiles(badInit, {
        'init.lua': 'app_name = "BadInit"\n',
        'main.lua': 'print("bad")\n'
    });
    await assert.rejects(
        () => store.importProject(badInit),
        (e) => e instanceof HeadlessError && e.code === 'INVALID_PROJECT' && e.message.includes('package_name')
    );
    const projectNames = (await store.listProjects()).map((p) => p.name);
    assert.ok(!projectNames.includes('BadNoInit') && !projectNames.includes('BadInit'));

    // Zip import: arbitrary extension is accepted, project name strips the last extension.
    const zipPath = path.join(sourceRoot, 'ZipSound.custom');
    await writeZip(zipPath, {
        'init.lua': VALID_INIT,
        'main.lua': 'print("zip")\n',
        'layout.aly': '{}\n',
        'script.lua': 'print("script")\n'
    });
    const zipImported = await store.importProject(zipPath);
    assert.equal(zipImported.project, 'ZipSound');
    assert.ok(zipImported.files.includes('main.lua'));

    // Valid zip but invalid AutoLua project format must be rejected.
    const badZipPath = path.join(sourceRoot, 'BadZip.alp');
    await writeZip(badZipPath, { 'main.lua': 'print("bad")\n' });
    await assert.rejects(
        () => store.importProject(badZipPath),
        (e) => e instanceof HeadlessError && e.code === 'INVALID_PROJECT'
    );

    // Invalid project-relative paths and links must not escape the project root.
    const linkProject = await store.create('LinkProject');
    assert.equal(linkProject.project, 'LinkProject');
    const outsideFile = path.join(sourceRoot, 'outside-secret.txt');
    await writeFile(outsideFile, 'outside', 'utf8');
    await assert.rejects(() => store.readText('../outside-secret.txt'), (e) => e instanceof HeadlessError && e.code === 'INVALID_ARGS');
    let symlinkSupported = true;
    try {
        await symlink(outsideFile, path.join(root, 'LinkProject', 'link.txt'), 'file');
    } catch (error) {
        if (error.code === 'EPERM' || error.code === 'EACCES') symlinkSupported = false;
        else throw error;
    }
    if (symlinkSupported) {
        await assert.rejects(
            () => store.readText('link.txt'),
            (e) => e instanceof HeadlessError && e.code === 'INVALID_ARGS' && e.message.includes('符号链接')
        );
        const linkedDir = path.join(root, 'LinkedProject');
        await symlink(path.join(root, 'LinkProject'), linkedDir, 'dir');
        assert.deepEqual(
            (await store.listProjects()).map((p) => p.name).includes('LinkedProject'),
            false,
            'symlinked project directories should not be listed'
        );
        await assert.rejects(
            () => store.open('LinkedProject'),
            (e) => e instanceof HeadlessError && e.code === 'INVALID_ARGS'
        );
    } else {
        console.log('symlink checks skipped: creating symlinks is not permitted on this platform');
    }

    // Oversized project archives are rejected before extraction.
    const tooManyEntries = new JSZip();
    tooManyEntries.file('init.lua', VALID_INIT);
    tooManyEntries.file('main.lua', 'print("too many")\n');
    for (let i = 0; i < 1999; i++) tooManyEntries.file(`entry-${i}.txt`, 'x');
    const tooManyZip = path.join(sourceRoot, 'TooMany.alp');
    await writeFile(tooManyZip, await tooManyEntries.generateAsync({ type: 'nodebuffer', compression: 'STORE' }));
    await assert.rejects(
        () => store.importProject(tooManyZip),
        (e) => e instanceof HeadlessError && e.code === 'ARCHIVE_TOO_LARGE'
    );

    console.log('AutoLua headless project-store unit tests passed');
} finally {
    store.close();
    await rm(root, { recursive: true, force: true });
    await rm(sourceRoot, { recursive: true, force: true });
}
