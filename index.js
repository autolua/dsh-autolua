// dsh-autolua — Host-only AutoLua plugin.
// It edits local project directories and talks directly to the phone DevServer
// WebSocket protocol, with no WebEditor page or browser bridge involved.
import { rmSync } from 'node:fs';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HeadlessService } from './service.js';
import { TOOL_CATALOG, AUTOLUA_IMAGE_TYPES } from './tool-catalog.js';

export const name = 'autolua';
export const inject = ['tools', 'workingDirectory'];

const IMAGE_TYPES = new Set(AUTOLUA_IMAGE_TYPES);

const GENERIC_OUTPUT = {
    schema: { type: 'object', additionalProperties: true, properties: {} },
    render: (_args, value) => [{ type: 'text', text: formatJson(value) }]
};

const SCREENSHOT_OUTPUT = {
    schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
            message: { type: 'string' },
            file_path: { type: 'string' },
            image: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    attachmentId: { type: 'string' },
                    mediaType: { type: 'string', enum: AUTOLUA_IMAGE_TYPES },
                    bytes: { type: 'integer' },
                    width: { type: 'integer' },
                    height: { type: 'integer' },
                    name: { type: 'string' }
                },
                required: ['attachmentId', 'mediaType', 'bytes', 'width', 'height']
            }
        },
        required: ['message']
    },
    render: (_args, value) => {
        const content = [{ type: 'text', text: value.message }];
        if (value.image) content.push({ type: 'image', attachment: value.image });
        return content;
    }
};

function formatJson(value) {
    try {
        return JSON.stringify(value, null, 2);
    } catch (_) {
        return String(value);
    }
}

function sniffImageMime(bytes) {
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
        return 'image/png';
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes.length >= 6) {
        const sig = String.fromCharCode(...bytes.subarray(0, 6));
        if (sig === 'GIF87a' || sig === 'GIF89a') return 'image/gif';
    }
    return '';
}

function mimeToExtension(mimeType) {
    if (mimeType === 'image/jpeg') return 'jpg';
    if (mimeType === 'image/webp') return 'webp';
    if (mimeType === 'image/gif') return 'gif';
    return 'png';
}

async function sessionProjectRoot(ctx, exec) {
    if (!exec?.agent) return undefined;
    const workingDirectory =
        ctx.workingDirectory || (typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined);
    if (!workingDirectory || typeof workingDirectory.ensure !== 'function') return undefined;
    return workingDirectory.ensure(exec.agent, exec.signal);
}

function toolDefinition(ctx, service, spec) {
    return {
        name: spec.name,
        description: spec.description,
        parameters: spec.parameters,
        output: GENERIC_OUTPUT,
        async execute(args, exec) {
            if (args === null || typeof args !== 'object' || Array.isArray(args)) {
                throw new Error('参数必须是 JSON 对象');
            }
            const projectsRoot = await sessionProjectRoot(ctx, exec);
            return service.callTool(spec.name, args, projectsRoot ? { projectsRoot } : undefined);
        }
    };
}

function screenshotDefinition(ctx, service, spec, screenshotTemp) {
    return {
        name: spec.name,
        description: spec.description,
        parameters: spec.parameters,
        output: SCREENSHOT_OUTPUT,
        async execute(args, exec) {
            const projectsRoot = await sessionProjectRoot(ctx, exec);
            const result = await service.callTool(
                'autolua_screenshot',
                args || {},
                projectsRoot ? { projectsRoot } : undefined
            );
            const image = result?.image;
            if (!image || typeof image.base64 !== 'string') throw new Error('设备返回的截图数据无效');
            const bytes = Buffer.from(image.base64, 'base64');
            if (!bytes.length) throw new Error('截图数据为空');
            const declared = typeof image.mimeType === 'string' ? image.mimeType.toLowerCase() : '';
            const mediaType = IMAGE_TYPES.has(declared) ? declared : sniffImageMime(bytes) || 'image/png';
            const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const ext = mimeToExtension(mediaType);
            let filePath = '';
            try {
                if (!screenshotTemp.dir) {
                    screenshotTemp.dir = await mkdtemp(path.join(os.tmpdir(), 'autolua-screenshots-'));
                }
                const candidate = path.join(screenshotTemp.dir, `autolua-${stamp}.${ext}`);
                await writeFile(candidate, bytes, { mode: 0o600 });
                filePath = candidate;
            } catch (_) {}
            let imageValue;
            let note = '';
            const attachments = typeof ctx.get === 'function' ? ctx.get('attachments') : ctx.attachments;
            if (attachments) {
                try {
                    const ref = await attachments.saveImage({
                        data: new Uint8Array(bytes),
                        mediaType,
                        name: path.basename(filePath || `autolua-${stamp}.${ext}`)
                    });
                    imageValue = {
                        attachmentId: ref.attachmentId,
                        mediaType: ref.mediaType,
                        bytes: ref.bytes,
                        width: ref.width,
                        height: ref.height,
                        ...(ref.name ? { name: ref.name } : {})
                    };
                    note = ' The image is attached to this tool result.';
                } catch (e) {
                    note = ` Image attachment failed: ${e.message || e}.`;
                }
            } else if (filePath) {
                note = ' No attachment store is available; use read_image on the saved file if supported.';
            }
            const message =
                `Screenshot captured (${bytes.length} bytes)` + (filePath ? ` and saved to ${filePath}.` : '.') + note;
            return {
                message,
                ...(filePath ? { file_path: filePath } : {}),
                ...(imageValue ? { image: imageValue } : {})
            };
        }
    };
}

const SKILL_DIR = fileURLToPath(new URL('./skills/autolua/', import.meta.url));
const SKILL_FILE = fileURLToPath(new URL('./skills/autolua/SKILL.md', import.meta.url));
const SKILL = {
    name: 'autolua',
    description:
        '编写、修改、运行和排查 AutoLua 工程与 Lua 脚本时使用：当前工程优先、文件职责、API 查询、连接设备、截图取色和运行校验。',
    whenToUse: '用户要求写脚本、改 AutoLua 工程、做 Android 自动化、写布局、连接设备、截图/取色或排查 Lua 脚本时。',
    invocation: { modelInvocable: true, userInvocable: true },
    provider: 'autolua',
    source: 'bundled',
    resourceBase: { kind: 'directory', path: SKILL_DIR },
    rank: 600,
    locator: SKILL_FILE
};

function stripFrontmatter(text) {
    return String(text || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

function registerSkill(ctx) {
    if (typeof ctx.inject !== 'function') return;
    ctx.inject(['skills'], (skillCtx) => {
        skillCtx.skills.registerProvider(() => ({
            name: SKILL.provider,
            list: () => Promise.resolve([SKILL]),
            async get() {
                const content = stripFrontmatter(await readFile(SKILL_FILE, 'utf8'));
                return {
                    name: SKILL.name,
                    description: SKILL.description,
                    ...(SKILL.whenToUse ? { whenToUse: SKILL.whenToUse } : {}),
                    invocation: SKILL.invocation,
                    provider: SKILL.provider,
                    source: SKILL.source,
                    resourceBase: SKILL.resourceBase,
                    content
                };
            }
        }));
    });
}

export function apply(ctx, config = {}) {
    const service = new HeadlessService(config);
    const screenshotTemp = { dir: null };
    if (typeof ctx.effect === 'function') {
        ctx.effect(() => {
            return () => {
                if (screenshotTemp.dir) {
                    try {
                        rmSync(screenshotTemp.dir, { recursive: true, force: true });
                    } catch (_) {}
                    screenshotTemp.dir = null;
                }
                service.dispose();
            };
        });
    }
    registerSkill(ctx);
    for (const spec of TOOL_CATALOG) {
        const def =
            spec.name === 'autolua_screenshot'
                ? screenshotDefinition(ctx, service, spec, screenshotTemp)
                : toolDefinition(ctx, service, spec);
        ctx.tools.register(def);
    }
}
