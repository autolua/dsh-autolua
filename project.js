// Local AutoLua project storage. This replaces the browser WebEditor project /
// file services for the headless plugin: every project is a normal directory
// on disk and every edit is a normal local file operation.
import { createRequire } from 'node:module';
import { mkdir, readdir, readFile, rename, rm, stat, lstat, writeFile, copyFile } from 'node:fs/promises';
import { lstatSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
    formatProjectValidationError,
    isIgnoredProjectEntry,
    normalizeProjectPath,
    validateProjectStructure
} from './lib/project-format.js';

const require = createRequire(import.meta.url);
const JSZip = require('./vendor/jszip.min.cjs');

const MAX_ARCHIVE_BYTES = 256 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 2000;
const MAX_ZIP_ENTRY_BYTES = 64 * 1024 * 1024;
const MAX_ZIP_TOTAL_BYTES = 256 * 1024 * 1024;

function archiveLimitMegabytes(bytes) {
    return Math.round(bytes / (1024 * 1024));
}

export class HeadlessError extends Error {
    constructor(code, message) {
        super(message);
        this.name = 'HeadlessError';
        this.code = code;
    }
}

function fail(code, message) {
    throw new HeadlessError(code, message);
}

function validateProjectName(name) {
    const n = String(name ?? '').trim();
    if (!n) fail('INVALID_ARGS', 'name 必须是非空工程名');
    if (n === '.' || n === '..' || n.includes('/') || n.includes('\\') || n.includes('\0')) {
        fail('INVALID_ARGS', `非法工程名: ${n}`);
    }
    if (/[:*?"<>|]/.test(n)) fail('INVALID_ARGS', `非法工程名: ${n}`);
    return n;
}

function safeNamePart(name) {
    return String(name)
        .replace(/[^A-Za-z0-9_]/g, '_')
        .replace(/^_+/, '')
        .toLowerCase();
}

function resolveInside(root, rel, { allowRoot = false } = {}) {
    const normalized = normalizeProjectPath(rel);
    const rootFull = path.resolve(root);
    if (!normalized) {
        if (allowRoot) return rootFull;
        fail('INVALID_ARGS', '路径不能为空');
    }
    const parts = normalized.split('/');
    if (parts.some((part) => part === '..')) fail('INVALID_ARGS', `路径越界: ${rel}`);
    const full = path.resolve(rootFull, ...parts);
    const rootWithSep = rootFull.endsWith(path.sep) ? rootFull : rootFull + path.sep;
    if (full !== rootFull && !full.startsWith(rootWithSep)) fail('INVALID_ARGS', `路径越界: ${rel}`);
    // Reject symbolic links anywhere below the project root so an in-project
    // link cannot redirect read/write/delete operations outside the project.
    let current = rootFull;
    for (const part of parts) {
        current = path.join(current, part);
        let info;
        try {
            info = lstatSync(current);
        } catch (error) {
            if (error.code === 'ENOENT') break;
            throw error;
        }
        if (info.isSymbolicLink()) fail('INVALID_ARGS', `路径包含符号链接，禁止访问: ${rel}`);
    }
    return full;
}

async function assertNotSymlinkProject(root, name) {
    const dir = path.join(path.resolve(root), name);
    let info;
    try {
        info = await lstat(dir);
    } catch (error) {
        if (error.code === 'ENOENT') return dir;
        throw error;
    }
    if (info.isSymbolicLink()) fail('INVALID_ARGS', `工程目录不能是符号链接: ${name}`);
    return dir;
}

function relOf(root, full) {
    return path.relative(root, full).split(path.sep).join('/');
}

async function pathType(full) {
    try {
        const s = await lstat(full);
        return s.isDirectory() ? 'dir' : s.isFile() ? 'file' : 'other';
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
}

async function walkFiles(root, dir = root, prefix = '') {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    const files = [];
    for (const entry of entries) {
        const isDir = entry.isDirectory();
        if (isIgnoredProjectEntry(entry.name, isDir)) continue;
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (isDir) files.push(...(await walkFiles(root, path.join(dir, entry.name), rel)));
        else if (entry.isFile()) files.push(rel);
    }
    return files;
}

async function walkDirs(root, dir = root, prefix = '') {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    const dirs = [];
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (isIgnoredProjectEntry(entry.name, true)) continue;
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        const children = await readdir(path.join(dir, entry.name), { withFileTypes: true });
        if (!children.some((c) => !isIgnoredProjectEntry(c.name, c.isDirectory()))) dirs.push(rel);
        dirs.push(...(await walkDirs(root, path.join(dir, entry.name), rel)));
    }
    return dirs;
}

async function projectStats(dir) {
    const files = await walkFiles(dir);
    let size = 0;
    let updatedAt = 0;
    for (const rel of files) {
        const s = await stat(path.join(dir, ...rel.split('/')));
        size += s.size;
        updatedAt = Math.max(updatedAt, s.mtimeMs);
    }
    return { files, size, updatedAt };
}

function templateFiles(name) {
    const pkg = 'com.autolua.' + (safeNamePart(name) || 'project');
    return {
        'init.lua': [
            `-- ${name}`,
            '',
            `app_name = "${name}"`,
            `package_name = "${pkg}"`,
            'app_code = "1"',
            'app_ver = "1.0"',
            'theme = "Theme_AppCompat_DayNight_NoActionBar"',
            ''
        ].join('\n'),
        'layout.aly': [
            '-- layout.aly',
            '{',
            '    LinearLayout,',
            '    orientation = "vertical",',
            '    layout_width = "fill",',
            '    layout_height = "fill",',
            '    padding = "24dp",',
            '    { TextView, text = "Hello AutoLua", textSize = "20sp" },',
            '}',
            ''
        ].join('\n'),
        'main.lua': [
            '-- main.lua',
            'import "android.os.*"',
            'import "layout"',
            '',
            'activity.setContentView(layout)',
            '',
            'function onCreate()',
            `    print("${name}", "onCreate")`,
            'end',
            ''
        ].join('\n'),
        'script.lua': ['-- script.lua', `print("${name}", "hello from headless")`, ''].join('\n')
    };
}

function assertArchiveSize(size, label = '压缩包') {
    if (Number.isFinite(size) && size > MAX_ARCHIVE_BYTES) {
        fail(
            'ARCHIVE_TOO_LARGE',
            `${label}大小超过限制 (${archiveLimitMegabytes(MAX_ARCHIVE_BYTES)} MB)`
        );
    }
}

function zipFileNames(zip, label = '压缩包') {
    const limit = zip.files || {};
    const names = [];
    let declaredTotal = 0;
    for (const [name, entry] of Object.entries(limit)) {
        if (!entry || entry.dir) continue;
        const declared = entry._data && entry._data.uncompressedSize;
        if (Number.isFinite(declared)) {
            if (declared > MAX_ZIP_ENTRY_BYTES) {
                fail('ARCHIVE_TOO_LARGE', `${label}中的文件过大: ${name}`);
            }
            declaredTotal += declared;
            if (declaredTotal > MAX_ZIP_TOTAL_BYTES) {
                fail('ARCHIVE_TOO_LARGE', `${label}解压后的内容超过限制 (${archiveLimitMegabytes(MAX_ZIP_TOTAL_BYTES)} MB)`);
            }
        }
        names.push(name);
        if (names.length > MAX_ZIP_ENTRIES) {
            fail('ARCHIVE_TOO_LARGE', `${label}文件数量超过限制 (${MAX_ZIP_ENTRIES})`);
        }
    }
    return names;
}

async function readZipEntry(zip, name, state, label = '压缩包') {
    const data = await zip.file(name).async('nodebuffer');
    if (data.byteLength > MAX_ZIP_ENTRY_BYTES) {
        fail('ARCHIVE_TOO_LARGE', `${label}中的文件过大: ${name}`);
    }
    state.total += data.byteLength;
    if (state.total > MAX_ZIP_TOTAL_BYTES) {
        fail('ARCHIVE_TOO_LARGE', `${label}解压后的内容超过限制 (${archiveLimitMegabytes(MAX_ZIP_TOTAL_BYTES)} MB)`);
    }
    return data;
}

function zipPaths(buffer) {
    assertArchiveSize(buffer.byteLength);
    return JSZip.loadAsync(buffer);
}

export class LocalProjectStore {
    constructor({ projectsRoot } = {}) {
        this.root = path.resolve(
            String(projectsRoot || process.env.AUTOLUA_HEADLESS_ROOT || path.join(process.cwd(), 'project'))
        );
        this.current = null;
        this.activeFile = '';
    }

    currentOrFail() {
        if (!this.current) {
            fail('NO_PROJECT', '当前没有打开的本地工程；请先调用 autolua_open_project 或 autolua_create_project');
        }
        return this.current;
    }

    async ensureRoot() {
        await mkdir(this.root, { recursive: true });
    }

    async listProjects() {
        await this.ensureRoot();
        const entries = await readdir(this.root, { withFileTypes: true });
        const projects = [];
        for (const entry of entries) {
            if (!entry.isDirectory()) continue;
            if (isIgnoredProjectEntry(entry.name, true)) continue;
            const dir = path.join(this.root, entry.name);
            const stats = await projectStats(dir);
            projects.push({
                name: entry.name,
                path: dir,
                fileCount: stats.files.length,
                size: stats.size,
                updatedAt: stats.updatedAt
            });
        }
        projects.sort((a, b) => a.name.localeCompare(b.name));
        return projects;
    }

    async open(name) {
        const n = validateProjectName(name);
        const dir = await assertNotSymlinkProject(this.root, n);
        const kind = await pathType(dir);
        if (kind !== 'dir') fail('PROJECT_NOT_FOUND', `本地工程不存在: ${n}`);
        this.current = { name: n, dir };
        this.activeFile = '';
        const files = await walkFiles(dir);
        return { project: n, path: dir, files };
    }

    close() {
        const name = this.current?.name || '';
        this.current = null;
        this.activeFile = '';
        return { project: name, closed: true };
    }

    async create(name) {
        const n = validateProjectName(name);
        await this.ensureRoot();
        const dir = path.join(this.root, n);
        if (await pathType(dir)) fail('PROJECT_EXISTS', `本地工程已存在: ${n}`);
        await mkdir(dir, { recursive: true });
        const files = templateFiles(n);
        for (const [rel, content] of Object.entries(files)) {
            await writeFile(path.join(dir, rel), content, 'utf8');
        }
        this.current = { name: n, dir };
        this.activeFile = 'main.lua';
        return { project: n, path: dir, files: Object.keys(files) };
    }

    async rename(name, newName) {
        const from = validateProjectName(name);
        const to = validateProjectName(newName);
        if (from === to) fail('INVALID_ARGS', '新旧工程名相同');
        const fromDir = await assertNotSymlinkProject(this.root, from);
        const toDir = path.join(this.root, to);
        if ((await pathType(fromDir)) !== 'dir') fail('PROJECT_NOT_FOUND', `本地工程不存在: ${from}`);
        if (await pathType(toDir)) fail('PROJECT_EXISTS', `目标工程已存在: ${to}`);
        await rename(fromDir, toDir);
        if (this.current?.name === from) this.current = { name: to, dir: toDir };
        return { from, to, path: toDir };
    }

    async remove(name) {
        const n = validateProjectName(name);
        const dir = await assertNotSymlinkProject(this.root, n);
        if ((await pathType(dir)) !== 'dir') fail('PROJECT_NOT_FOUND', `本地工程不存在: ${n}`);
        await rm(dir, { recursive: true, force: true });
        if (this.current?.name === n) this.close();
        return { project: n, deleted: true };
    }

    async listFiles() {
        const { dir } = this.currentOrFail();
        const files = await walkFiles(dir);
        const emptyDirs = await walkDirs(dir);
        return { project: this.current.name, files, emptyDirs };
    }

    async save() {
        const { dir, name } = this.currentOrFail();
        const validation = await validateProjectStructure(await walkFiles(dir), async (rel) => {
            const full = resolveInside(dir, rel);
            return (await pathType(full)) === 'file' ? readFile(full, 'utf8') : '';
        });
        if (!validation.ok) fail('INVALID_PROJECT', formatProjectValidationError(validation));
        const stats = await projectStats(dir);
        return { project: name, saved: true, files: stats.files.length, bytes: stats.size };
    }

    async readText(rel) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const full = resolveInside(dir, normalized);
        if ((await pathType(full)) !== 'file') fail('FILE_NOT_FOUND', `文件不存在: ${normalized}`);
        const buf = await readFile(full);
        if (buf.subarray(0, 1024).includes(0)) fail('BINARY_FILE', `文件不是文本: ${normalized}`);
        this.activeFile = normalized;
        return { path: normalized, content: buf.toString('utf8'), bytes: buf.byteLength, source: 'local' };
    }

    async writeText(rel, content) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        if (!normalized) fail('INVALID_ARGS', 'path 不能为空');
        const full = resolveInside(dir, normalized);
        const kind = await pathType(full);
        if (kind === 'dir') fail('FILE_EXISTS', `目标是目录: ${normalized}`);
        await mkdir(path.dirname(full), { recursive: true });
        const text = String(content ?? '');
        await writeFile(full, text, 'utf8');
        this.activeFile = normalized;
        return { path: normalized, bytes: Buffer.byteLength(text), written: true, source: 'local' };
    }

    async createFile(rel, content = '') {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const full = resolveInside(dir, normalized);
        const kind = await pathType(full);
        if (kind) fail('FILE_EXISTS', `路径已存在: ${normalized}`);
        await mkdir(path.dirname(full), { recursive: true });
        const text = String(content ?? '');
        await writeFile(full, text, 'utf8');
        this.activeFile = normalized;
        return { path: normalized, created: true, bytes: Buffer.byteLength(text) };
    }

    async deleteFile(rel) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const full = resolveInside(dir, normalized);
        const kind = await pathType(full);
        if (!kind) fail('FILE_NOT_FOUND', `路径不存在: ${normalized}`);
        if (kind === 'dir') fail('IS_DIRECTORY', `目标是目录，不能用删除文件接口: ${normalized}`);
        await rm(full, { force: true });
        if (this.activeFile === normalized) this.activeFile = '';
        return { path: normalized, deleted: true };
    }

    async renameFile(rel, newRel) {
        const { dir } = this.currentOrFail();
        const srcRel = normalizeProjectPath(rel);
        const dstRel = normalizeProjectPath(newRel);
        const src = resolveInside(dir, srcRel);
        const dst = resolveInside(dir, dstRel);
        if ((await pathType(src)) !== 'file') fail('FILE_NOT_FOUND', `文件不存在: ${srcRel}`);
        if (await pathType(dst)) fail('FILE_EXISTS', `目标已存在: ${dstRel}`);
        await mkdir(path.dirname(dst), { recursive: true });
        await rename(src, dst);
        if (this.activeFile === srcRel) this.activeFile = dstRel;
        return { from: srcRel, to: dstRel, renamed: true };
    }

    async createDirectory(rel) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const full = resolveInside(dir, normalized);
        const kind = await pathType(full);
        if (kind) fail('FILE_EXISTS', `路径已存在: ${normalized}`);
        await mkdir(full, { recursive: true });
        return { path: normalized, created: true };
    }

    async moveFile(rel, destDir) {
        const { dir } = this.currentOrFail();
        const srcRel = normalizeProjectPath(rel);
        const d = normalizeProjectPath(destDir);
        const dstRel = d ? `${d}/${path.posix.basename(srcRel)}` : path.posix.basename(srcRel);
        if (srcRel === dstRel) fail('INVALID_ARGS', '源路径与目标路径相同');
        return this.renameFile(srcRel, dstRel);
    }

    async duplicateFile(rel) {
        const { dir } = this.currentOrFail();
        const srcRel = normalizeProjectPath(rel);
        const src = resolveInside(dir, srcRel);
        if ((await pathType(src)) !== 'file') fail('FILE_NOT_FOUND', `文件不存在: ${srcRel}`);
        const dirPart = path.posix.dirname(srcRel);
        const base = path.posix.basename(srcRel);
        const dot = base.lastIndexOf('.');
        const ext = dot > 0 ? base.slice(dot) : '';
        const stem = dot > 0 ? base.slice(0, dot) : base;
        let target = '';
        for (let i = 1; i <= 200; i++) {
            const suffix = i === 1 ? '_copy' : `_copy${i}`;
            target = (dirPart === '.' ? '' : dirPart + '/') + stem + suffix + ext;
            if (!(await pathType(resolveInside(dir, target)))) break;
            target = '';
        }
        if (!target) fail('FILE_EXISTS', '无法为复制文件找到可用名称');
        const buf = await readFile(src);
        await writeFile(resolveInside(dir, target), buf);
        return { source: srcRel, path: target, duplicated: true, bytes: buf.byteLength };
    }

    async importFile(sourcePath, destDir = '', zipPath = '') {
        const { dir } = this.currentOrFail();
        const src = path.resolve(String(sourcePath || ''));
        const st = await stat(src).catch(() => null);
        if (!st || !st.isFile()) fail('FILE_NOT_FOUND', `本机文件不存在: ${sourcePath}`);
        const data = await readFile(src);
        const baseName = path.basename(src);
        if (zipPath) {
            const targetRel = normalizeProjectPath(zipPath);
            const targetFull = resolveInside(dir, targetRel);
            const existing = await pathType(targetFull);
            let zip;
            if (existing === 'file') {
                assertArchiveSize((await stat(targetFull)).size, '目标压缩包');
                zip = await JSZip.loadAsync(await readFile(targetFull));
            } else zip = new JSZip();
            if (data.byteLength > MAX_ZIP_ENTRY_BYTES) {
                fail('ARCHIVE_TOO_LARGE', `文件过大，无法加入压缩包: ${baseName}`);
            }
            const innerDir = normalizeProjectPath(destDir);
            zip.file(innerDir ? `${innerDir}/${baseName}` : baseName, data);
            const output = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
            assertArchiveSize(output.byteLength, '目标压缩包');
            await mkdir(path.dirname(targetFull), { recursive: true });
            await writeFile(targetFull, output);
            return { path: targetRel, added: baseName, bytes: data.byteLength, nested: true };
        }
        const d = normalizeProjectPath(destDir);
        const rel = d ? `${d}/${baseName}` : baseName;
        const full = resolveInside(dir, rel);
        if ((await pathType(full)) === 'dir') fail('FILE_EXISTS', `目标是目录: ${rel}`);
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, data);
        return { path: rel, added: true, bytes: data.byteLength };
    }

    async exportFile(rel, destPath, overwrite = false) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const src = resolveInside(dir, normalized);
        if ((await pathType(src)) !== 'file') fail('FILE_NOT_FOUND', `文件不存在: ${normalized}`);
        let dest = path.resolve(String(destPath || path.join(os.tmpdir(), path.basename(normalized))));
        const dstKind = await pathType(dest);
        if (dstKind === 'dir') dest = path.join(dest, path.basename(normalized));
        if ((await pathType(dest)) && !overwrite) fail('FILE_EXISTS', `目标文件已存在: ${dest}`);
        await mkdir(path.dirname(dest), { recursive: true });
        await copyFile(src, dest);
        return { path: normalized, dest: dest, bytes: (await stat(dest)).size };
    }

    async exportDirectory(relDir, destPath, overwrite = false) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(relDir) || '.';
        const src = resolveInside(dir, normalized, { allowRoot: true });
        if ((await pathType(src)) !== 'dir') fail('DIRECTORY_NOT_FOUND', `目录不存在: ${normalized}`);
        if (!destPath) fail('INVALID_ARGS', 'dest_path 不能为空');
        const dest = path.resolve(String(destPath));
        if ((await pathType(dest)) && !overwrite) fail('FILE_EXISTS', `目标已存在: ${dest}`);
        await mkdir(dest, { recursive: true });
        const files = await walkFiles(dir, src, normalized === '.' ? '' : normalized);
        for (const rel of files) {
            const from = resolveInside(dir, rel);
            const to = path.join(dest, ...path.relative(src, from).split(path.sep));
            await mkdir(path.dirname(to), { recursive: true });
            await copyFile(from, to);
        }
        return { dir: normalized, dest: dest, files: files.length };
    }

    async zipProjectDir(dir) {
        const files = await walkFiles(dir);
        if (files.length > MAX_ZIP_ENTRIES) {
            fail('PROJECT_TOO_LARGE', `工程文件数量超过限制 (${MAX_ZIP_ENTRIES})`);
        }
        const zip = new JSZip();
        let total = 0;
        for (const rel of files) {
            const data = await readFile(resolveInside(dir, rel));
            if (data.byteLength > MAX_ZIP_ENTRY_BYTES) {
                fail('PROJECT_TOO_LARGE', `工程中的文件过大: ${rel}`);
            }
            total += data.byteLength;
            if (total > MAX_ZIP_TOTAL_BYTES) {
                fail('PROJECT_TOO_LARGE', `工程总大小超过限制 (${archiveLimitMegabytes(MAX_ZIP_TOTAL_BYTES)} MB)`);
            }
            zip.file(rel, data);
        }
        return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    }

    async exportProject(destPath, overwrite = false) {
        const { dir, name } = this.currentOrFail();
        const bytes = await this.zipProjectDir(dir);
        let dest = destPath
            ? path.resolve(String(destPath))
            : path.join(os.tmpdir(), 'autolua-exports', `${name}.alp`);
        if ((await pathType(dest)) === 'dir') dest = path.join(dest, `${name}.alp`);
        if ((await pathType(dest)) && !overwrite) fail('FILE_EXISTS', `目标文件已存在: ${dest}`);
        await mkdir(path.dirname(dest), { recursive: true });
        await writeFile(dest, bytes);
        return { project: name, path: dest, bytes: bytes.byteLength };
    }

    async exportAllProjects(destPath, overwrite = false) {
        await this.ensureRoot();
        const projects = await this.listProjects();
        const zip = new JSZip();
        let totalFiles = 0;
        let totalBytes = 0;
        for (const project of projects) {
            const dir = path.join(this.root, project.name);
            const files = await walkFiles(dir);
            totalFiles += files.length;
            if (totalFiles > MAX_ZIP_ENTRIES) {
                fail('ARCHIVE_TOO_LARGE', `全部工程文件数量超过限制 (${MAX_ZIP_ENTRIES})`);
            }
            for (const rel of files) {
                const data = await readFile(resolveInside(dir, rel));
                if (data.byteLength > MAX_ZIP_ENTRY_BYTES) {
                    fail('ARCHIVE_TOO_LARGE', `工程中的文件过大: ${project.name}/${rel}`);
                }
                totalBytes += data.byteLength;
                if (totalBytes > MAX_ZIP_TOTAL_BYTES) {
                    fail('ARCHIVE_TOO_LARGE', `全部工程总大小超过限制 (${archiveLimitMegabytes(MAX_ZIP_TOTAL_BYTES)} MB)`);
                }
                zip.file(`${project.name}/${rel}`, data);
            }
        }
        let dest = destPath
            ? path.resolve(String(destPath))
            : path.join(os.tmpdir(), 'autolua-exports', `all-projects-${Date.now()}.zip`);
        if ((await pathType(dest)) === 'dir') dest = path.join(dest, `all-projects-${Date.now()}.zip`);
        if ((await pathType(dest)) && !overwrite) fail('FILE_EXISTS', `目标文件已存在: ${dest}`);
        await mkdir(path.dirname(dest), { recursive: true });
        const bytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
        await writeFile(dest, bytes);
        return { projects: projects.map((p) => p.name), path: dest, bytes: bytes.byteLength };
    }

    async importProject(sourcePath) {
        await this.ensureRoot();
        const src = path.resolve(String(sourcePath || ''));
        const st = await stat(src).catch(() => null);
        if (!st) fail('FILE_NOT_FOUND', `导入路径不存在: ${sourcePath}`);
        let name;
        let zip;
        if (st.isDirectory()) {
            name = validateProjectName(path.basename(src));
            const files = await walkFiles(src);
            if (files.length > MAX_ZIP_ENTRIES) {
                fail('ARCHIVE_TOO_LARGE', `工程文件数量超过限制 (${MAX_ZIP_ENTRIES})`);
            }
            zip = new JSZip();
            let total = 0;
            for (const rel of files) {
                const data = await readFile(resolveInside(src, rel));
                if (data.byteLength > MAX_ZIP_ENTRY_BYTES) {
                    fail('ARCHIVE_TOO_LARGE', `工程中的文件过大: ${rel}`);
                }
                total += data.byteLength;
                if (total > MAX_ZIP_TOTAL_BYTES) {
                    fail('ARCHIVE_TOO_LARGE', `工程总大小超过限制 (${archiveLimitMegabytes(MAX_ZIP_TOTAL_BYTES)} MB)`);
                }
                zip.file(rel, data);
            }
        } else {
            name = validateProjectName(path.basename(src).replace(/\.[^.]+$/, '') || path.basename(src));
            assertArchiveSize(st.size, '导入压缩包');
            zip = await zipPaths(await readFile(src));
        }
        const paths = zipFileNames(zip, '导入压缩包');
        const validation = await validateProjectStructure(paths, (p) => (zip.file(p) ? zip.file(p).async('string') : ''));
        if (!validation.ok) fail('INVALID_PROJECT', formatProjectValidationError(validation));
        const targetDir = path.join(this.root, name);
        if (await pathType(targetDir)) fail('PROJECT_EXISTS', `本地已存在同名工程: ${name}`);
        await mkdir(targetDir, { recursive: true });
        const extracted = { total: 0 };
        for (const rel of paths) {
            const normalized = normalizeProjectPath(rel);
            if (!normalized || normalized.startsWith('..') || normalized.includes('/../')) continue;
            const full = resolveInside(targetDir, normalized);
            await mkdir(path.dirname(full), { recursive: true });
            await writeFile(full, await readZipEntry(zip, rel, extracted, '导入压缩包'));
        }
        this.current = { name, dir: targetDir };
        this.activeFile = '';
        return { project: name, files: paths, path: targetDir };
    }

    async importPulledProject(name, bytes) {
        const n = validateProjectName(name);
        assertArchiveSize(bytes.byteLength, '手机工程压缩包');
        const zip = await zipPaths(bytes);
        const paths = zipFileNames(zip, '手机工程压缩包');
        const validation = await validateProjectStructure(paths, (p) => (zip.file(p) ? zip.file(p).async('string') : ''));
        if (!validation.ok) fail('INVALID_PROJECT', '手机工程不是有效 AutoLua 工程: ' + formatProjectValidationError(validation));
        const targetDir = path.join(this.root, n);
        if (await pathType(targetDir)) fail('PROJECT_EXISTS', `本地已存在同名工程: ${n}`);
        await mkdir(targetDir, { recursive: true });
        const extracted = { total: 0 };
        for (const rel of paths) {
            const normalized = normalizeProjectPath(rel);
            if (!normalized || normalized.startsWith('..') || normalized.includes('/../')) continue;
            const full = resolveInside(targetDir, normalized);
            await mkdir(path.dirname(full), { recursive: true });
            await writeFile(full, await readZipEntry(zip, rel, extracted, '手机工程压缩包'));
        }
        this.current = { name: n, dir: targetDir };
        this.activeFile = '';
        return { project: n, files: paths, pulledBytes: bytes.byteLength, path: targetDir };
    }

    async writeScreenshot(rel, bytes, overwrite = false) {
        const { dir } = this.currentOrFail();
        const normalized = normalizeProjectPath(rel);
        const full = resolveInside(dir, normalized);
        if (await pathType(full)) {
            if (!overwrite) fail('FILE_EXISTS', `文件已存在: ${normalized}（需要 overwrite=true 才覆盖）`);
        }
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, bytes);
        return { path: normalized, bytes: bytes.byteLength };
    }

    projectFilePath(rel) {
        const { dir } = this.currentOrFail();
        return resolveInside(dir, normalizeProjectPath(rel));
    }
}