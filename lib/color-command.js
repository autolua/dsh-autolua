// 由取色点生成 AutoLua 找色/比色命令字符串
// Color picker UI 与 DSH agent 工具共用，避免两边生成格式不一致。
export function buildColorCommand(cmd, points, sim) {
    if (!Array.isArray(points) || !points.length) return '';
    const fmt = (p) => p.rgb;
    if (cmd === 'CmpColorEx') {
        return 'CmpColorEx("' + points.map((p) => p.x + '|' + p.y + '|' + fmt(p)).join(',') + '", ' + sim + ')';
    }
    if (cmd === 'CmpColor') {
        return 'CmpColor(' + points[0].x + ', ' + points[0].y + ', "' + fmt(points[0]) + '", ' + sim + ')';
    }
    if (cmd === 'FindMultiColor') {
        const m = points[0];
        return (
            'FindMultiColor(0,0,0,0,"' +
            fmt(m) +
            '","' +
            points
                .slice(1)
                .map((p) => (p.x - m.x).toFixed(0) + '|' + (p.y - m.y).toFixed(0) + '|' + fmt(p))
                .join(',') +
            '",0,' +
            sim +
            ')'
        );
    }
    return 'FindColor(0,0,0,0,"' + fmt(points[0]) + '",0,' + sim + ')';
}
