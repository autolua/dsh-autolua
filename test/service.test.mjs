import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { HeadlessService } from '../service.js';

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-test-'));
const svc = new HeadlessService({ projectsRoot: root });

try {
    assert.equal(svc.listTools().length, 44);

    const created = await svc.callTool('autolua_create_project', { name: 'demo' });
    assert.equal(created.project, 'demo');
    assert.deepEqual(created.files, ['init.lua', 'layout.aly', 'main.lua', 'script.lua']);

    const files = await svc.callTool('autolua_list_files', {});
    assert.equal(files.project, 'demo');
    assert.ok(files.files.includes('script.lua'));

    const content = 'local function hello(name)\n    print(name)\nend\nhello("x")\n';
    await svc.callTool('autolua_write_file', { path: 'script.lua', content });
    const read = await svc.callTool('autolua_read_file', { path: 'script.lua' });
    assert.equal(read.content, content);
    assert.equal(read.source, 'local');

    const check = await svc.callTool('autolua_lua_check', { path: 'script.lua' });
    assert.equal(check.ok, true);

    const formatted = await svc.callTool('autolua_format_lua', { path: 'script.lua' });
    assert.equal(formatted.path, 'script.lua');
    assert.ok(formatted.content.includes('function hello(name)'));

    const outline = await svc.callTool('autolua_lua_analyze', { path: 'script.lua', kind: 'outline' });
    assert.equal(outline.kind, 'outline');
    assert.ok(Array.isArray(outline.result));

    const api = await svc.callTool('autolua_api_search', { query: 'Tap', limit: 2 });
    assert.ok(api.total >= 1);
    assert.equal(api.entries.length <= 2, true);

    const renamed = await svc.callTool('autolua_lua_rename', {
        path: 'script.lua',
        line_number: 1,
        column: 16,
        new_name: 'greet',
        write: true
    });
    assert.equal(renamed.kind, 'local');
    assert.ok(renamed.ranges >= 2);
    const afterRename = await svc.callTool('autolua_read_file', { path: 'script.lua' });
    assert.ok(afterRename.content.includes('function greet(name)'));
    assert.ok(afterRename.content.includes('greet("x")'));

    await svc.callTool('autolua_create_file', { path: 'notes/readme.txt', content: 'hello\n' });
    const importedSrc = path.join(root, 'external.txt');
    await writeFile(importedSrc, 'external-data', 'utf8');
    const imported = await svc.callTool('autolua_import_file', { path: importedSrc, dest_dir: 'notes' });
    assert.equal(imported.path, 'notes/external.txt');
    const exported = await svc.callTool('autolua_export_file', {
        path: 'notes/external.txt',
        dest_path: path.join(root, 'exported.txt')
    });
    assert.equal(await readFile(exported.dest, 'utf8'), 'external-data');

    const duplicated = await svc.callTool('autolua_duplicate_file', { path: 'notes/readme.txt' });
    assert.equal(duplicated.path, 'notes/readme_copy.txt');

    const exportedProject = await svc.callTool('autolua_export_project', { path: path.join(root, 'demo-import.alp') });
    assert.ok(exportedProject.bytes > 0);
    const importedProject = await svc.callTool('autolua_import_project', { path: path.join(root, 'demo-import.alp') });
    assert.equal(importedProject.project, 'demo-import');
    assert.ok(importedProject.files.includes('init.lua'));

    const saved = await svc.callTool('autolua_save_project', {});
    assert.equal(saved.saved, true);
    const status = await svc.callTool('autolua_status', {});
    assert.equal(status.project, 'demo-import');
    assert.equal(status.deviceConnected, false);
    assert.equal(status.mode, 'headless-local');

    console.log('AutoLua headless local service tests passed');
} finally {
    svc.dispose();
    await rm(root, { recursive: true, force: true });
}