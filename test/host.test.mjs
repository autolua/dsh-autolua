import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { apply, name } from '../index.js';
import { TOOL_CATALOG, TOOL_NAMES } from '../tool-catalog.js';

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-host-'));
const tools = new Map();
const disposers = [];
const skillProviders = [];
const skillsMock = {
    registerProvider(create) {
        const provider = create({ signal: new AbortController().signal, invalidate() {} });
        skillProviders.push(provider);
        return () => {};
    }
};
const ctx = {
    tools: {
        register(def) {
            tools.set(def.name, def);
        }
    },
    inject(deps, fn) {
        if (deps.includes('skills')) fn({ skills: skillsMock });
    },
    effect(fn) {
        const cleanup = fn();
        if (typeof cleanup === 'function') disposers.push(cleanup);
    },
    workingDirectory: {
        async ensure() {
            return root;
        }
    }
};

apply(ctx, {});
const exec = { agent: { session: {} }, signal: new AbortController().signal };
try {
    assert.equal(name, 'autolua');
    assert.equal(TOOL_CATALOG.length, 44);
    assert.equal(tools.size, 44);
    for (const toolName of TOOL_NAMES) assert.ok(tools.has(toolName), `missing ${toolName}`);
    for (const legacy of ['autolua_ai', 'autolua_ui_command', 'autolua_package_apk', 'autolua_undo']) {
        assert.equal(tools.has(legacy), false, `${legacy} should be editor-only`);
    }

    assert.equal(skillProviders.length, 1, 'plugin should register one skills provider');
    const candidates = await skillProviders[0].list({});
    const autoluaSkill = candidates.find((s) => s.name === 'autolua');
    assert.ok(autoluaSkill, 'bundled autolua skill should be listed');
    assert.ok(autoluaSkill.whenToUse && autoluaSkill.whenToUse.includes('连接设备'));
    const skillDef = await skillProviders[0].get(autoluaSkill, {});
    assert.ok(skillDef.content.includes('autolua_status'), 'skill body should be loaded from SKILL.md');
    assert.ok(skillDef.whenToUse && skillDef.whenToUse.includes('连接设备'));
    assert.ok(!skillDef.content.startsWith('---'), 'skill frontmatter should be stripped');
    assert.equal(skillDef.resourceBase.kind, 'directory');

    const create = await tools.get('autolua_create_project').execute({ name: 'demo' }, exec);
    assert.equal(create.project, 'demo');
    const write = await tools
        .get('autolua_write_file')
        .execute({ path: 'script.lua', content: 'print("ok")\n' }, exec);
    assert.equal(write.written, true);
    const read = await tools.get('autolua_read_file').execute({ path: 'script.lua' }, exec);
    assert.equal(read.content, 'print("ok")\n');
    const status = await tools.get('autolua_status').execute({}, exec);
    assert.equal(status.project, 'demo');
    assert.equal(status.projectsRoot, path.resolve(root));
    assert.equal(status.mode, 'headless-local');
    const screenshot = tools.get('autolua_screenshot');
    assert.ok(screenshot.output.schema.properties.image);

    console.log('AutoLua headless Host plugin registration test passed');
} finally {
    for (const dispose of disposers) {
        try {
            dispose();
        } catch (_) {}
    }
    await rm(root, { recursive: true, force: true });
}
