// ═══════════════════════════════════════════
// lua-definition — 同文件跳转定义 (luaparse AST → 符号索引)
// ═══════════════════════════════════════════

function _parser() {
    return globalThis.luaparse;
}

// 节点 → { startLine, startCol, endLine, endCol } (luaparse 列从 0 起, Monaco 从 1 起)
function rng(n) {
    return {
        startLine: n.loc.start.line,
        startCol: n.loc.start.column + 1,
        endLine: n.loc.end.line,
        endCol: n.loc.end.column + 1
    };
}

// 取 MemberExpression 的点分全名: t.bar / a.b.c
function baseNameOf(node) {
    if (!node) return null;
    if (node.type === 'Identifier') return node.name;
    if (node.type === 'MemberExpression') {
        const b = baseNameOf(node.base);
        const f = node.identifier;
        if (b && f && f.type === 'Identifier') return b + '.' + f.name;
        return null;
    }
    return null;
}

function defFromIdent(id) {
    return { key: id.name, ...rng(id), isFunction: false };
}

function defFromMember(member) {
    const field = member.identifier;
    if (!field || field.type !== 'Identifier') return null;
    const base = baseNameOf(member.base);
    return { key: base ? base + '.' + field.name : field.name, ...rng(field), isFunction: false };
}

// init[i] 是否为函数 (function() end 在 luaparse 里是 identifier=null 的 FunctionDeclaration)
function isFuncInit(init, i) {
    const v = init && init[i];
    return !!v && (v.type === 'FunctionDeclaration' || v.type === 'FunctionExpression');
}

// 递归收集定义: local 变量 / 函数 / 函数参数 / 表字段赋值
export function collectDefinitions(node, defs) {
    if (!node || typeof node !== 'object') return;
    switch (node.type) {
        case 'LocalStatement':
            // local x = 1 → 非函数; local f = function() → 函数
            (node.variables || []).forEach((v, i) => {
                if (v && v.type === 'Identifier') {
                    const d = defFromIdent(v);
                    d.isFunction = isFuncInit(node.init, i);
                    defs.push(d);
                }
            });
            break;
        case 'FunctionDeclaration': {
            const id = node.identifier;
            if (id) {
                if (id.type === 'Identifier') {
                    const d = defFromIdent(id);
                    d.isFunction = true;
                    defs.push(d);
                } else if (id.type === 'MemberExpression') {
                    const d = defFromMember(id);
                    if (d) {
                        d.isFunction = true;
                        defs.push(d);
                    }
                }
            }
            // 参数无法断定是否函数, 默认不参与跳转
            (node.parameters || []).forEach((p) => {
                if (p && p.type === 'Identifier') defs.push(defFromIdent(p));
            });
            break;
        }
        case 'AssignmentStatement':
            // foo = function() → 函数; t.bar = 值 → 非函数; t.bar = function() → 函数
            (node.variables || []).forEach((v, i) => {
                if (!v) return;
                if (v.type === 'Identifier') {
                    if (isFuncInit(node.init, i)) {
                        const d = defFromIdent(v);
                        d.isFunction = true;
                        defs.push(d);
                    }
                } else if (v.type === 'MemberExpression') {
                    const d = defFromMember(v);
                    if (d) {
                        d.isFunction = isFuncInit(node.init, i);
                        defs.push(d);
                    }
                }
            });
            break;
    }
    for (const k in node) {
        if (k === 'loc' || k === 'range') continue;
        const val = node[k];
        if (Array.isArray(val)) val.forEach((c) => collectDefinitions(c, defs));
        else collectDefinitions(val, defs);
    }
}

function parseAst(code) {
    const p = _parser();
    if (!p) return null;
    return p.parse(code, { locations: true, ranges: true, extendedIdentifiers: true, luaVersion: '5.3' });
}

// 解析整份源码 → 定义索引 (key: 符号名或点分全名, 及首行首列)
export function buildDefinitionIndex(code) {
    const ast = parseAst(code);
    if (!ast) return [];
    const defs = [];
    collectDefinitions(ast, defs);
    return defs;
}

function refFromIdent(id) {
    return { key: id.name, ...rng(id) };
}

// 收集所有出现处 (定义 + 调用 + 取值)。t.bar 记作 t.bar, 且 t 本身也算一次引用
function collectReferences(node, refs) {
    if (!node || typeof node !== 'object') return;
    switch (node.type) {
        case 'Identifier':
            refs.push(refFromIdent(node));
            return;
        case 'MemberExpression': {
            const field = node.identifier;
            if (field && field.type === 'Identifier') {
                const base = baseNameOf(node.base);
                refs.push({ ...refFromIdent(field), key: base ? base + '.' + field.name : field.name });
            }
            collectReferences(node.base, refs);
            collectReferences(node.index, refs);
            return;
        }
    }
    for (const k in node) {
        if (k === 'loc' || k === 'range') continue;
        const val = node[k];
        if (Array.isArray(val)) val.forEach((c) => collectReferences(c, refs));
        else collectReferences(val, refs);
    }
}

// 解析整份源码 → 引用索引 (定义 + 所有调用点)
export function buildReferenceIndex(code) {
    const ast = parseAst(code);
    if (!ast) return [];
    const refs = [];
    collectReferences(ast, refs);
    return refs;
}

// 一次解析, 同时产出定义 + 引用索引
export function buildIndexes(code) {
    const ast = parseAst(code);
    if (!ast) return { defs: [], refs: [] };
    const defs = [];
    const refs = [];
    collectDefinitions(ast, defs);
    collectReferences(ast, refs);
    return { defs, refs };
}

// 未使用 local 诊断: local 名字在全文只出现一次(= 声明本身) → 未使用
export function buildDiagnostics(code) {
    const ast = parseAst(code);
    if (!ast) return [];
    const refs = [];
    collectReferences(ast, refs);
    const count = new Map();
    refs.forEach((r) => {
        if (r.key.indexOf('.') < 0) count.set(r.key, (count.get(r.key) || 0) + 1);
    });
    const diags = [];
    (function walk(node) {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'LocalStatement') {
            (node.variables || []).forEach((v) => {
                if (v && v.type === 'Identifier' && (count.get(v.name) || 0) <= 1) {
                    diags.push({ line: v.loc.start.line, name: v.name });
                }
            });
        }
        for (const k in node) {
            if (k === 'loc' || k === 'range') continue;
            const val = node[k];
            if (Array.isArray(val)) val.forEach(walk);
            else walk(val);
        }
    })(ast);
    return diags;
}

// ── 大纲 (document symbols): 函数/表字段 的树
function outlineBlock(stmts) {
    const out = [];
    (stmts || []).forEach((s) => {
        const sym = outlineStatement(s);
        if (!sym) return;
        if (sym.range) out.push(sym);
        else (sym.children || []).forEach((c) => out.push(c)); // 容器语句展平
    });
    return out;
}

function outlineStatement(stmt) {
    if (!stmt || typeof stmt !== 'object') return null;
    switch (stmt.type) {
        case 'FunctionDeclaration': {
            const id = stmt.identifier;
            if (!id) return null;
            const nameNode = id.type === 'Identifier' ? id : id.identifier;
            if (!nameNode) return null;
            return {
                name: id.type === 'Identifier' ? id.name : baseNameOf(id),
                kind: id.type === 'Identifier' ? 'function' : 'field',
                range: rng(stmt),
                nameRange: rng(nameNode),
                children: outlineBlock(stmt.body)
            };
        }
        // local 变量不进大纲 (只需函数/表方法)
        case 'AssignmentStatement': {
            const v = stmt.variables && stmt.variables[0];
            const init = stmt.init && stmt.init[0];
            const isFn = init && (init.type === 'FunctionDeclaration' || init.type === 'FunctionExpression');
            if (!v || !isFn) return null;
            const nameNode = v.type === 'Identifier' ? v : v.identifier;
            if (!nameNode) return null;
            return {
                name: v.type === 'Identifier' ? v.name : baseNameOf(v),
                kind: v.type === 'Identifier' ? 'function' : 'field',
                range: rng(stmt),
                nameRange: rng(nameNode),
                children: outlineBlock(init.body)
            };
        }
        case 'IfStatement':
        case 'WhileStatement':
        case 'RepeatStatement':
        case 'DoStatement':
        case 'ForNumericStatement':
        case 'ForGenericStatement':
            return { range: null, children: outlineBlock(stmt.body) };
    }
    return null;
}

// 解析整份源码 → 大纲树
export function buildOutline(code) {
    const ast = parseAst(code);
    if (!ast) return [];
    return outlineBlock(ast.body);
}

// 根据点击位置解析出符号 key (支持 t.bar / a.b:c 链式)
export function resolveClickKey(model, position) {
    const word = model.getWordAtPosition(position);
    if (!word) return null;
    const line = model.getLineContent(position.lineNumber);
    const before = line[word.startColumn - 2];
    if (before === '.' || before === ':') {
        let i = word.startColumn - 3;
        while (i >= 0 && /[a-zA-Z0-9_.]/.test(line[i])) i--;
        const base = line.substring(i + 1, word.startColumn - 2);
        if (/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)*$/.test(base)) return base + '.' + word.word;
    }
    return word.word;
}

// ═══════════════════════════════════════════
// ── 以下为 F2 重命名扩展 (仅新增, 不改动上面原有函数) ──
// ═══════════════════════════════════════════

// Lua 关键字 — 单一数据源, Monaco tokenizer 也复用 (见 editor-lua-config.js)
export const LUA_KEYWORDS = [
    'and',
    'break',
    'do',
    'else',
    'elseif',
    'end',
    'false',
    'for',
    'function',
    'goto',
    'if',
    'in',
    'local',
    'nil',
    'not',
    'or',
    'repeat',
    'return',
    'then',
    'true',
    'until',
    'while'
];
const keywordSet = new Set(LUA_KEYWORDS);

function stripBom(code) {
    return code.charCodeAt(0) === 0xfeff ? ' ' + code.slice(1) : code;
}

// ── 降级词法扫描: 找出所有 "裸标识符" (跳过字符串/注释/表字段), 供解析失败时使用 ──
function tokenizeIdentifiers(code) {
    const tokens = [];
    const n = code.length;
    let i = 0;
    let line = 1;
    let col = 1;
    const advance = () => {
        if (code[i] === '\n') {
            line++;
            col = 1;
        } else if (code[i] !== '\r') col++;
        i++;
    };
    const isIdentStart = (c) => {
        const cp = c.charCodeAt(0);
        return (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122) || cp === 95 || cp >= 128;
    };
    const isIdentPart = (c) => {
        const cp = c.charCodeAt(0);
        return (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122) || (cp >= 48 && cp <= 57) || cp === 95 || cp >= 128;
    };

    while (i < n) {
        const c = code[i];
        if (c.charCodeAt(0) === 0xfeff) {
            advance();
            continue;
        }
        // 注释
        if (c === '-' && code[i + 1] === '-') {
            if (code[i + 2] === '[') {
                let eq = 0;
                let j = i + 3;
                while (code[j] === '=') {
                    eq++;
                    j++;
                }
                if (code[j] === '[') {
                    const close = ']' + '='.repeat(eq) + ']';
                    const found = code.indexOf(close, j + 1);
                    const endIdx = found === -1 ? n : found + close.length;
                    while (i < endIdx) advance();
                    continue;
                }
            }
            while (i < n && code[i] !== '\n') advance();
            continue;
        }
        // 长字符串 [=[...]=] / [[...]]
        if (c === '[') {
            let eq = 0;
            let j = i + 1;
            while (code[j] === '=') {
                eq++;
                j++;
            }
            if (code[j] === '[') {
                const close = ']' + '='.repeat(eq) + ']';
                const found = code.indexOf(close, j + 1);
                const endIdx = found === -1 ? n : found + close.length;
                while (i < endIdx) advance();
                continue;
            }
        }
        // 单引号/双引号字符串
        if (c === "'" || c === '"') {
            const q = c;
            advance();
            while (i < n) {
                if (code[i] === '\\') {
                    advance();
                    if (i < n) advance();
                    continue;
                }
                if (code[i] === q) {
                    advance();
                    break;
                }
                advance();
            }
            continue;
        }
        // 标识符
        if (isIdentStart(c)) {
            const startLine = line;
            const startCol = col;
            const startIdx = i;
            while (i < n && isIdentPart(code[i])) advance();
            // 表字段 t.bar 里的 bar 不算裸标识符 (与 resolveClickKey 的点分解析一致)
            const prev = code[startIdx - 1];
            if (prev !== '.' && prev !== ':') {
                tokens.push({ key: code.slice(startIdx, i), startLine, startCol, endLine: line, endCol: col });
            }
            continue;
        }
        advance();
    }
    return tokens;
}

function memberKey(member) {
    const field = member.identifier;
    if (!field || field.type !== 'Identifier') return null;
    const base = baseNameOf(member.base);
    return base ? base + '.' + field.name : field.name;
}

// ── 作用域感知符号表 ──
// 返回:
//   ok         解析是否成功
//   locals     [{ name, kind:'local'|'param'|'forvar'|'function', defRange, scopeRange, refs:[] }]
//   globals    Map<key, { key, defs:[range], refs:[range], isFunction }>  (仅含本文件有定义的符号)
//   flatDefs   [{ key, range..., isFunction }]  (buildDefinitionIndex 兼容)
//   flatRefs   [{ key, range... }]              (buildReferenceIndex 兼容)
//   tokens     [{ key, range... }]              (仅 !ok 时, token 降级)
function buildSymbols(code) {
    let ast;
    try {
        ast = parseAst(stripBom(code));
    } catch (e) {
        ast = null;
    }
    if (!ast) {
        return {
            ok: false,
            locals: [],
            globals: new Map(),
            flatDefs: [],
            flatRefs: [],
            tokens: tokenizeIdentifiers(code)
        };
    }

    const locals = [];
    const globals = new Map();
    const flatDefs = [];
    const flatRefs = [];
    const globalRefsByName = new Map();
    const scopeStack = [];

    const currentScope = () => scopeStack[scopeStack.length - 1];
    const pushScope = (range) =>
        scopeStack.push({ range: range || { startLine: 1, startCol: 0, endLine: 0, endCol: 0 }, locals: new Map() });
    const popScope = () => scopeStack.pop();

    function declareLocal(name, defRange, kind) {
        const sym = { name, kind, defRange, scopeRange: currentScope().range, refs: [] };
        currentScope().locals.set(name, sym);
        locals.push(sym);
        flatDefs.push({ key: name, ...defRange, isFunction: kind === 'function' });
        flatRefs.push({ key: name, ...defRange });
        return sym;
    }

    function resolveLocal(name) {
        for (let i = scopeStack.length - 1; i >= 0; i--) {
            const sym = scopeStack[i].locals.get(name);
            if (sym) return sym;
        }
        return null;
    }

    function globalSym(key) {
        if (!globals.has(key)) globals.set(key, { key, defs: [], refs: [], isFunction: false });
        return globals.get(key);
    }

    // 普通标识符引用: 先就近解析到局部符号, 否则记为全局引用
    function recordRef(name, range) {
        const sym = resolveLocal(name);
        if (sym) {
            sym.refs.push(range);
            flatRefs.push({ key: name, ...range });
            return;
        }
        flatRefs.push({ key: name, ...range });
        if (!globalRefsByName.has(name)) globalRefsByName.set(name, []);
        globalRefsByName.get(name).push(range);
    }

    // 表字段引用 t.bar: 不参与局部解析, 直接按全名记为全局引用
    function recordGlobalRef(key, range) {
        flatRefs.push({ key, ...range });
        if (!globalRefsByName.has(key)) globalRefsByName.set(key, []);
        globalRefsByName.get(key).push(range);
    }

    function blockScopeRange(block) {
        if (!block || !block.length) return null;
        const first = block[0];
        const last = block[block.length - 1];
        if (!first.loc || !last.loc) return null;
        return { startLine: first.loc.start.line, startCol: 1, endLine: last.loc.end.line, endCol: 999999 };
    }

    function walkBlock(stmts, parentNode) {
        pushScope(blockScopeRange(stmts) || (parentNode && rng(parentNode)));
        (stmts || []).forEach(walkStatement);
        popScope();
    }

    function walkFunctionDecl(node) {
        const id = node.identifier;
        if (id) {
            if (id.type === 'Identifier') {
                if (node.isLocal) {
                    declareLocal(id.name, rng(id), 'function');
                } else {
                    const g = globalSym(id.name);
                    g.isFunction = true;
                    g.defs.push(rng(id));
                    flatDefs.push({ key: id.name, ...rng(id), isFunction: true });
                    recordRef(id.name, rng(id));
                }
            } else if (id.type === 'MemberExpression') {
                const key = memberKey(id);
                if (key) {
                    const fr = rng(id.identifier);
                    const g = globalSym(key);
                    g.isFunction = true;
                    g.defs.push(fr);
                    flatDefs.push({ key, ...fr, isFunction: true });
                    recordGlobalRef(key, fr);
                }
            }
        }
        pushScope(blockScopeRange(node.body) || rng(node));
        (node.parameters || []).forEach((p) => {
            if (p.type === 'Identifier') declareLocal(p.name, rng(p), 'param');
        });
        (node.body || []).forEach(walkStatement);
        popScope();
    }

    function walkExpr(node) {
        if (!node || typeof node !== 'object') return;
        switch (node.type) {
            case 'Identifier':
                recordRef(node.name, rng(node));
                return;
            case 'MemberExpression': {
                const field = node.identifier;
                if (field && field.type === 'Identifier') {
                    const base = baseNameOf(node.base);
                    recordGlobalRef(base ? base + '.' + field.name : field.name, rng(field));
                }
                walkExpr(node.base);
                walkExpr(node.index);
                return;
            }
            case 'CallExpression':
                walkExpr(node.base);
                (node.arguments || []).forEach(walkExpr);
                return;
            case 'FunctionDeclaration':
            case 'FunctionExpression':
                walkFunctionDecl(node);
                return;
            case 'TableConstructorExpression':
                (node.fields || []).forEach((f) => {
                    walkExpr(f.key);
                    walkExpr(f.value);
                });
                return;
            case 'IndexExpression':
                walkExpr(node.base);
                walkExpr(node.index);
                return;
            case 'BinaryExpression':
            case 'LogicalExpression':
                walkExpr(node.left);
                walkExpr(node.right);
                return;
            case 'UnaryExpression':
                walkExpr(node.argument);
                return;
            case 'ConditionalExpression':
                walkExpr(node.condition);
                walkExpr(node.consequent);
                walkExpr(node.alternate);
                return;
            default:
                for (const k in node) {
                    if (k === 'loc' || k === 'range') continue;
                    const v = node[k];
                    if (Array.isArray(v)) v.forEach(walkExpr);
                    else if (v && typeof v === 'object') walkExpr(v);
                }
        }
    }

    function walkStatement(node) {
        if (!node || typeof node !== 'object') return;
        switch (node.type) {
            case 'LocalStatement':
                (node.init || []).forEach(walkExpr);
                (node.variables || []).forEach((v, i) => {
                    if (v && v.type === 'Identifier') {
                        declareLocal(v.name, rng(v), isFuncInit(node.init, i) ? 'function' : 'local');
                    }
                });
                return;
            case 'FunctionDeclaration':
                walkFunctionDecl(node);
                return;
            case 'AssignmentStatement':
                (node.variables || []).forEach((v, i) => {
                    if (!v) return;
                    const isFn = isFuncInit(node.init, i);
                    if (v.type === 'Identifier') {
                        recordRef(v.name, rng(v));
                        if (!resolveLocal(v.name)) {
                            const g = globalSym(v.name);
                            g.isFunction = g.isFunction || isFn;
                            g.defs.push(rng(v));
                            flatDefs.push({ key: v.name, ...rng(v), isFunction: g.isFunction });
                        }
                    } else if (v.type === 'MemberExpression') {
                        const key = memberKey(v);
                        if (key) {
                            const fr = rng(v.identifier);
                            const g = globalSym(key);
                            g.isFunction = g.isFunction || isFn;
                            g.defs.push(fr);
                            flatDefs.push({ key, ...fr, isFunction: g.isFunction });
                            recordGlobalRef(key, fr);
                        }
                    }
                });
                (node.init || []).forEach(walkExpr);
                return;
            case 'CallStatement':
                walkExpr(node.expression);
                return;
            case 'IfStatement':
                (node.clauses || []).forEach((cl) => {
                    walkExpr(cl.condition);
                    walkBlock(cl.body, cl);
                });
                return;
            case 'WhileStatement':
                walkExpr(node.condition);
                walkBlock(node.body, node);
                return;
            case 'RepeatStatement':
                pushScope(blockScopeRange(node.body) || rng(node));
                (node.body || []).forEach(walkStatement);
                walkExpr(node.condition);
                popScope();
                return;
            case 'DoStatement':
                walkBlock(node.body, node);
                return;
            case 'ForNumericStatement':
                walkExpr(node.start);
                walkExpr(node.end);
                walkExpr(node.step);
                pushScope(blockScopeRange(node.body) || rng(node));
                if (node.variable && node.variable.type === 'Identifier') {
                    declareLocal(node.variable.name, rng(node.variable), 'forvar');
                }
                (node.body || []).forEach(walkStatement);
                popScope();
                return;
            case 'ForGenericStatement':
                (node.iterators || []).forEach(walkExpr);
                pushScope(blockScopeRange(node.body) || rng(node));
                (node.variables || []).forEach((v) => {
                    if (v && v.type === 'Identifier') declareLocal(v.name, rng(v), 'forvar');
                });
                (node.body || []).forEach(walkStatement);
                popScope();
                return;
            case 'ReturnStatement':
                (node.arguments || []).forEach(walkExpr);
                return;
            default:
                for (const k in node) {
                    if (k === 'loc' || k === 'range') continue;
                    const v = node[k];
                    if (Array.isArray(v)) v.forEach(walkExpr);
                    else if (v && typeof v === 'object') walkExpr(v);
                }
        }
    }

    pushScope({ startLine: 1, startCol: 1, endLine: 1e9, endCol: 1e9 });
    (ast.body || []).forEach(walkStatement);
    popScope();

    // 把按名收集的全局引用挂到有定义的全局符号上
    for (const [key, g] of globals) {
        g.refs = (globalRefsByName.get(key) || []).slice();
    }

    return { ok: true, locals, globals, flatDefs, flatRefs, tokens: [] };
}

// ── 重命名目标解析 ──
// 优先级: 局部符号(按作用域) > 全局符号(按键) > token 降级(仅解析失败时)
// opts.skipWords: Set<string>, 降级时跳过这些词(内置函数等)
export function resolveRenameTarget(model, position, code, opts) {
    const key = resolveClickKey(model, position);
    if (!key) return null;
    const s = buildSymbols(code);
    if (!s.ok) {
        if (key.indexOf('.') >= 0) return null;
        if (keywordSet.has(key)) return null;
        const skip = opts && opts.skipWords;
        if (skip && skip.has(key)) return null;
        const ranges = s.tokens.filter((t) => t.key === key);
        if (!ranges.length) return null;
        return { kind: 'fallback', key, defRanges: [], allRanges: ranges };
    }
    if (key.indexOf('.') >= 0) {
        const g = s.globals.get(key);
        if (!g || !g.defs.length) return null;
        return { kind: 'global', key, defRanges: g.defs.slice(), allRanges: dedupe(g.defs.concat(g.refs)) };
    }
    const local = pickLocalAt(s.locals, key, position);
    if (local) {
        return {
            kind: 'local',
            key,
            defRanges: [local.defRange],
            allRanges: dedupe([local.defRange].concat(local.refs))
        };
    }
    const g = s.globals.get(key);
    if (g && g.defs.length) {
        return { kind: 'global', key, defRanges: g.defs.slice(), allRanges: dedupe(g.defs.concat(g.refs)) };
    }
    return null;
}

function inRange(pos, r) {
    if (!r) return false;
    if (pos.lineNumber < r.startLine || pos.lineNumber > r.endLine) return false;
    if (pos.lineNumber === r.startLine && pos.column < r.startCol) return false;
    if (pos.lineNumber === r.endLine && pos.column > r.endCol) return false;
    return true;
}

function rangeBeforeOrAt(r, pos) {
    return r.startLine < pos.lineNumber || (r.startLine === pos.lineNumber && r.startCol <= pos.column);
}

function scopeSpan(r) {
    return (r.endLine - r.startLine) * 100000 + r.endCol;
}

// 在位置处解析最内层同名局部符号 (声明须先于光标, 同作用域取后声明;
// 参数/循环变量的作用域从函数体开始, 定义位置可能落在作用域外, 故光标落在定义处也算命中)
function pickLocalAt(locals, name, pos) {
    let best = null;
    for (const l of locals) {
        if (l.name !== name) continue;
        if (!inRange(pos, l.scopeRange) && !inRange(pos, l.defRange)) continue;
        if (!rangeBeforeOrAt(l.defRange, pos)) continue;
        if (!best) {
            best = l;
            continue;
        }
        const bSpan = scopeSpan(best.scopeRange);
        const lSpan = scopeSpan(l.scopeRange);
        if (lSpan < bSpan) {
            best = l;
        } else if (lSpan === bSpan && rangeBeforeOrAt(best.defRange, l.defRange)) {
            best = l;
        }
    }
    return best;
}

function dedupe(ranges) {
    const seen = new Set();
    const out = [];
    for (const r of ranges) {
        const k = r.startLine + ':' + r.startCol + ':' + r.endLine + ':' + r.endCol;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(r);
    }
    return out;
}
