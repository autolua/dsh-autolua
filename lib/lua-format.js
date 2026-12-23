// ═══════════════════════════════════════════
// lua-format — 纯 Lua 代码格式化 (输入源码, 返回格式化后的源码)
// ═══════════════════════════════════════════
// lua-format (luamin.js) 的 tokenizer 会把 -- 注释当空白吸收进 token.LeadingWhite,
// 但三处 bug 导致注释丢失: `--[[ ]]` 长注释整段删、末尾注释删、行内注释吞换行。
// 这里用"注释先换占位符 → 格式化 → 还原"的方式绕过。占位符用函数调用形式
// (luamin 不接受裸标识符作语句), 格式化后还原, 只保护会丢的长注释与末尾注释。

const PLACEHOLDER = '__LUA_FMT_CMT_';

// text[p] 是否为长括号开 ([=*[), 是则返回 { eq, openEnd }, 否则 null
function longBracketOpen(text, p) {
    if (text[p] !== '[') return null;
    let j = p + 1;
    while (text[j] === '=') j++;
    if (text[j] === '[') return { eq: j - p - 1, openEnd: j + 1 };
    return null;
}

// text[p] 是否为与 eq 匹配的长括号闭 (]=*]), 是则返回结束下标, 否则 0
function longBracketCloseAt(text, p, eq) {
    let j = p + 1;
    let k = 0;
    while (k < eq && text[j] === '=') {
        j++;
        k++;
    }
    if (k === eq && text[j] === ']') return j + 1;
    return 0;
}

// 找出所有真实注释区间 (跳过字符串/长字符串内的 --), 返回 {start, end, text, isLong}
function scanComments(text) {
    const comments = [];
    const n = text.length;
    let i = 0;
    while (i < n) {
        const c = text[i];
        if (c === '-' && text[i + 1] === '-') {
            const start = i;
            const lb = longBracketOpen(text, i + 2);
            if (lb) {
                let j = lb.openEnd;
                let close = 0;
                while (j < n) {
                    if (text[j] === ']') {
                        close = longBracketCloseAt(text, j, lb.eq);
                        if (close) break;
                    }
                    j++;
                }
                i = close || n;
                comments.push({ start, end: i, text: text.slice(start, i), isLong: true });
            } else {
                while (i < n && text[i] !== '\n') i++;
                comments.push({ start, end: i, text: text.slice(start, i), isLong: false });
            }
        } else if (c === "'" || c === '"' || c === '`') {
            const q = c;
            i++;
            while (i < n) {
                if (text[i] === '\\') {
                    i += 2;
                    continue;
                }
                i++;
                if (text[i - 1] === q) break;
            }
        } else if (c === '[') {
            const lb = longBracketOpen(text, i);
            if (lb) {
                let j = lb.openEnd;
                let close = 0;
                while (j < n) {
                    if (text[j] === ']') {
                        close = longBracketCloseAt(text, j, lb.eq);
                        if (close) break;
                    }
                    j++;
                }
                i = close || n;
            } else {
                i++;
            }
        } else {
            i++;
        }
    }
    return comments;
}

function maskComments(text) {
    // 只保护 luamin 会丢的注释: 长注释 (词法 bug) + 末尾注释 (Eof 空白不输出)。
    // 行尾/独立行注释 luamin 原生保留, 不替换 (替换成占位符反而会破坏语法)。
    const comments = scanComments(text).filter((c) => c.isLong || !/\S/.test(text.slice(c.end)));
    let masked = text;
    for (let k = comments.length - 1; k >= 0; k--) {
        const { start, end } = comments[k];
        const ph = PLACEHOLDER + k + '__';
        // 占位符用函数调用形式 (luamin 不接受裸标识符作语句), 还原时连同括号移除
        const pad = start > 0 && !/\s/.test(text[start - 1]) ? ' ' : '';
        masked = masked.slice(0, start) + pad + ph + '()' + masked.slice(end);
    }
    return { masked, comments };
}

function restoreComments(masked, comments) {
    // 单遍正则替换: 占位符按序号找对应注释, 替换结果不会被重扫, 天然免疫
    // 注释文本里恰好含占位符字面量导致的碰撞。
    return masked.replace(/__LUA_FMT_CMT_(\d+)__\(\)/g, (m, idx, offset, str) => {
        const c = comments[Number(idx)];
        if (!c) return m;
        let repl = c.text;
        // 行注释到行尾才结束: 若还原后同行后面还跟着代码, 必须补换行, 否则会被注释掉
        if (!c.isLong) {
            const after = str[offset + m.length] || '';
            if (after !== '' && after !== '\n') repl += '\n';
        }
        return repl;
    });
}

/**
 * 格式化 Lua 源码 (依赖 vendor 全局 luaBeautify)。
 * @param {string} text 源码
 * @returns {string} 格式化后的源码; luaBeautify 缺失或抛错时原样返回
 */
export function formatLuaCode(text) {
    const be = (typeof window !== 'undefined' ? window : globalThis).luaBeautify;
    if (typeof be?.Beautify !== 'function') return text;
    try {
        const { masked, comments } = maskComments(text);
        let out = be.Beautify(masked, { RenameVariables: false, SolveMath: false, Indentation: '    ' });
        out = restoreComments(out, comments);
        out = out.replace(/^--\[\[\s*\n[\s\S]*?luamin\.js[\s\S]*?--\]\]\s*\n/, '');
        out = out.replace(/\bimport\s*"/g, 'import "').replace(/\brequire\s*"/g, 'require "');
        return out;
    } catch (e) {
        return text;
    }
}
