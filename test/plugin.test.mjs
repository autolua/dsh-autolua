import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as plugin from '../index.js';
import { HeadlessService } from '../service.js';
import { TOOL_BY_NAME } from '../tool-catalog.js';

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-plugin-'));
const rootA = path.join(root, 'session-a');
const rootB = path.join(root, 'session-b');

try {
    assert.equal(plugin.name, 'autolua');
    assert.deepEqual(plugin.inject, ['tools', 'workingDirectory']);
    assert.equal('Config' in plugin, false, 'plugin should not declare a runtime Config');

    const connectTool = TOOL_BY_NAME.autolua_device_connect;
    assert.match(connectTool.description, /WebSocket/);
    assert.deepEqual(Object.keys(connectTool.parameters.properties), ['ip']);

    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    assert.equal(pkg.exports['./client'], undefined);
    assert.equal(pkg.dsh.client, undefined);
    assert.equal(pkg.dependencies, undefined);
    assert.ok(!pkg.files.includes('client.js'));
    assert.ok(pkg.files.includes('adb.js'));
    assert.ok(!pkg.files.includes('docs'));
    assert.ok(pkg.files.includes('README.md'));
    assert.ok(pkg.files.includes('README.en.md'));
    assert.equal(pkg.license, 'MIT');
    assert.equal(pkg.author, 'AutoLua Team');
    assert.ok(pkg.files.includes('LICENSE'));
    assert.ok(pkg.files.includes('THIRD_PARTY_NOTICES.md'));
    for (const image of ['demo/login_result.png', 'demo/natural-language-codegen.png', 'demo/run-and-troubleshoot.png']) {
        assert.ok(pkg.files.includes(image), `missing ${image} in package files`);
    }
    assert.ok(!pkg.files.includes('demo/promote.png'));
    assert.equal(pkg.engines.dsh, '>=0.2.2-rc.5');
    const licenseText = await readFile(new URL('../LICENSE', import.meta.url), 'utf8');
    assert.match(licenseText, /MIT License/);
    assert.match(licenseText, /Copyright \(c\) 2026 AutoLua Team/);
    const notices = await readFile(new URL('../THIRD_PARTY_NOTICES.md', import.meta.url), 'utf8');
    for (const name of ['JSZip', 'pako', 'Luamin', 'luaparse', 'ws']) assert.ok(notices.includes(name));

    for (const [file, detail, marker, sections] of [
        ['en.json', 'README.en.md', '## Installation', ['## Requirements', '## Usage', '## Security and permissions', '## Known limitations and troubleshooting', '## License']],
        ['zh.json', 'README.md', '## 安装', ['## 环境要求', '## 使用', '## 安全与权限', '## 已知限制与排查', '## License']]
    ]) {
        const meta = JSON.parse(await readFile(new URL(`../locale/${file}`, import.meta.url), 'utf8')).meta;
        assert.equal(meta.detail, detail);
        const doc = await readFile(new URL(`../${detail}`, import.meta.url), 'utf8');
        assert.ok(doc.includes(marker));
        for (const section of sections) assert.ok(doc.includes(section), `missing ${section} in ${detail}`);
    }
    for (const file of ['README.md', 'README.en.md']) {
        const readme = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
        assert.ok(!/##\s*(Configuration|配置|Verification|验证|Promo|推广图)/i.test(readme));
        const headings = file === 'README.md'
            ? ['## 功能', '## 演示', '## 环境要求', '## 安装', '## 使用', '## 安全与权限', '## 已知限制与排查', '## License']
            : ['## Features', '## Demo', '## Requirements', '## Installation', '## Usage', '## Security and permissions', '## Known limitations and troubleshooting', '## License'];
        let previous = -1;
        for (const heading of headings) {
            const index = readme.indexOf(heading);
            assert.ok(index > previous, `${heading} missing or out of order in ${file}`);
            previous = index;
        }
        assert.ok(readme.includes('dsh plugin --profile web add'));
        assert.ok(readme.includes('npx @deepseek-ai/dsh@0.3.0-rc.4 plugin --profile web add'));
        assert.ok(readme.includes('npx @deepseek-ai/dsh@0.3.0-rc.4 web'));
        assert.ok(readme.includes('demo/login_result.png'));
        assert.ok(readme.includes('demo/natural-language-codegen.png'));
        assert.ok(readme.includes('demo/run-and-troubleshoot.png'));
        assert.ok(!readme.includes('demo/promote1.png'));
        assert.ok(!readme.includes('demo/promote2.png'));
        assert.ok(!readme.includes('demo/promote.png'));
        assert.ok(!/<table>/i.test(readme));
    }
    for (const image of ['demo/login_result.png', 'demo/natural-language-codegen.png', 'demo/run-and-troubleshoot.png']) {
        const bytes = await readFile(new URL(`../${image}`, import.meta.url));
        assert.ok(bytes.length > 0);
    }
    await assert.rejects(() => readFile(new URL('../demo/promote.png', import.meta.url)));

    const skill = await readFile(new URL('../skills/autolua/SKILL.md', import.meta.url), 'utf8');
    assert.ok(skill.includes('autolua_device_connect { ip }'));
    assert.ok(skill.includes('WebSocket'));
    assert.ok(skill.includes('本地端口转发'));
    assert.ok(/ADB/i.test(skill));
    assert.ok(!/WebEditor|autolua_ai|autolua_ui_command|autolua_package_apk|autolua_undo/.test(skill));
    const skillFrontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert.ok(skillFrontmatter, 'skill needs frontmatter');
    assert.match(skillFrontmatter[1], /name:\s*autolua/);
    assert.match(skillFrontmatter[1], /whenToUse:/);
    for (const ref of ['language.md', 'automation.md', 'demo-patterns.md', 'android-sdk.md']) {
        const content = await readFile(new URL(`../skills/autolua/references/${ref}`, import.meta.url), 'utf8');
        assert.ok(content.length > 100);
        assert.ok(!/WebEditor|autolua_ai|autolua_ui_command|autolua_package_apk|autolua_undo/.test(content));
    }
    assert.ok(skill.includes('参考资料（按需加载）'));

    const svc = new HeadlessService({});
    try {
        assert.deepEqual(svc.dev.ports, [8080, 8081, 8082, 8083, 8084, 8085]);
        await svc.callTool('autolua_create_project', { name: 'demo' }, { projectsRoot: rootA });
        await svc.callTool('autolua_create_project', { name: 'demo' }, { projectsRoot: rootB });
        const statusA = await svc.callTool('autolua_status', {}, { projectsRoot: rootA });
        const statusB = await svc.callTool('autolua_status', {}, { projectsRoot: rootB });
        assert.equal(statusA.project, 'demo');
        assert.equal(statusA.projectsRoot, path.resolve(rootA));
        assert.equal(statusB.project, 'demo');
        assert.equal(statusB.projectsRoot, path.resolve(rootB));

        await assert.rejects(
            () => svc.callTool('autolua_device_connect', { ip: '手机' }),
            (error) => error.code === 'DEVICE_CONNECT_FAILED'
        );
    } finally {
        svc.dispose();
    }

    console.log('AutoLua plugin metadata, session directory, and natural-language device guidance tests passed');
} finally {
    await rm(root, { recursive: true, force: true });
}
