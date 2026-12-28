import {readFile, readdir, stat} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MOON_FRAME} from '../js/learning/trail_pilot.js';

const DAY = 86_400_000;
const MODES = ['solo', 'family', 'online'];
const EVENTS = new Set(['trail_play', 'trail_finish', 'trail_offer', 'trail_preview', 'trail_want', 'trail_withdraw']);
const id = value => typeof value === 'string' && value.trim().length > 0;
const time = value => Number.isSafeInteger(value) && value >= 0;

// Each input is one voluntary export. A copy made later can extend the
// observation window even when it contains exactly the same event IDs.
export function summarizeTrailPilot(inputs, now = Date.now()) {
    const seen = new Set(), visitors = new Map();
    let duplicates = 0, skipped = 0;
    for (const input of inputs) {
        const rows = Array.isArray(input) ? input : input?.events;
        const end = input?.exportedAt;
        if (!Array.isArray(rows) || (end !== undefined && !time(end))) throw Error('试玩导出格式有误');
        for (const row of rows) {
            if (row?.gameId !== MOON_FRAME.gameId || row.planId !== MOON_FRAME.planId || !EVENTS.has(row.eventName)
                || (row.priceFen !== undefined && row.priceFen !== MOON_FRAME.priceFen)
                || !MODES.includes(row.mode) || !id(row.eventId) || !id(row.visitorId) || !id(row.runId)
                || !time(row.timestamp) || row.timestamp > now || row.timestamp > (end ?? now)) {
                skipped++;
                continue;
            }
            const {visitorId, eventId, timestamp} = row;
            if (!visitors.has(visitorId)) visitors.set(visitorId, {until:0, events:[]});
            const visitor = visitors.get(visitorId);
            visitor.until = Math.max(visitor.until, Math.min(end ?? timestamp, now));
            if (input.truncated === true) visitor.truncated = true;
            if (seen.has(eventId)) duplicates++;
            else {
                seen.add(eventId);
                visitor.events.push(row);
            }
        }
    }

    const result = {
        events:seen.size, duplicates, skipped, truncated:0,
        players:0, runs:0, repeat:0, finishers:0, completed:0,
        offered:0, previewed:0, wanted:0, wantedAfterOffer:0,
        modes:{solo:0, family:0, online:0},
        d1:{returned:0, eligible:0}, d7:{returned:0, eligible:0},
    };
    for (const {events, until, truncated} of visitors.values()) {
        const plays = new Map(), finishes = new Set();
        let offered = false, previewed = false, wanted = false, wantedAfterOffer = false;
        for (const {eventName, runId, timestamp, mode} of events.sort((a,b) => a.timestamp - b.timestamp)) {
            if (eventName === 'trail_play' && !plays.has(runId)) {
                plays.set(runId, timestamp);
                result.modes[mode]++;
            }
            if (eventName === 'trail_finish' && plays.has(runId)) finishes.add(runId);
            if (eventName === 'trail_offer') offered = true;
            if (eventName === 'trail_preview') previewed = true;
            if (eventName === 'trail_want' || eventName === 'trail_withdraw') {
                wanted = eventName === 'trail_want';
                wantedAfterOffer = wanted && offered;
            }
        }
        if (offered) result.offered++;
        if (previewed) result.previewed++;
        if (wanted) result.wanted++;
        if (wantedAfterOffer) result.wantedAfterOffer++;
        if (truncated) result.truncated++;
        if (!plays.size) continue;
        result.players++;
        result.runs += plays.size;
        if (plays.size >= 2) result.repeat++;
        if (finishes.size) result.finishers++;
        result.completed += finishes.size;

        if (truncated) continue;
        const times = [...plays.values()];
        for (const day of [1, 7]) {
            const start = times[0] + day * DAY, end = start + DAY;
            if (until < end) continue;
            const window = result['d'+day];
            window.eligible++;
            if (times.some(t => t >= start && t < end)) window.returned++;
        }
    }
    return result;
}

const fraction = (n, d) => d ? `${n}/${d}（${(100*n/d).toFixed(1)}%）` : '暂无样本';
const retention = ({returned, eligible}) => eligible ? fraction(returned, eligible) : '观察期未满';

export function formatTrailPilot(r) {
    const lines = [
        '星愿寻宝 · 相框意向小测',
        `有效事件 ${r.events} 条，去重 ${r.duplicates} 条，跳过 ${r.skipped} 条`,
    ];
    if (!r.events) return [...lines, '没有符合条件的试玩记录。'].join('\n');
    if (r.truncated) lines.push(`${r.truncated} 个浏览器的记录有截断，已从 D1 和 D7 排除。`);
    return [...lines,
        `实际操作 ${r.players} 个浏览器，完成过 ${r.finishers} 个，至少再玩一局 ${fraction(r.repeat,r.players)}`,
        `实际开局 ${r.runs} 局，完成 ${fraction(r.completed,r.runs)}`,
        `单人 ${r.modes.solo} 局，同屏双人 ${r.modes.family} 局，在线语伴 ${r.modes.online} 局`,
        `看见标价 ${r.offered} 个浏览器，预览 ${r.previewed} 个，当前有意向 ${r.wanted} 个`,
        `看见标价后仍有意向 ${fraction(r.wantedAfterOffer,r.offered)}`,
        `寻宝回玩（完整观察）  D1 ${retention(r.d1)}  D7 ${retention(r.d7)}`,
        '仅统计自愿提供的匿名浏览器记录。双人模式无法核实真人数量，意向不代表实付，回玩仅限寻宝。',
    ].join('\n');
}

async function main(paths) {
    if (!paths.length) throw Error('请运行 node scripts/trail_pilot_report.mjs 文件或目录…');
    const inputs = [];
    for (const [i, path] of paths.entries()) {
        try {
            const files = (await stat(path)).isDirectory()
                ? (await readdir(path, {withFileTypes:true})).filter(f=>f.isFile() && /\.json$/i.test(f.name)).map(f=>join(path,f.name))
                : [path];
            for (const file of files) inputs.push(JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, '')));
        } catch {
            // Paths and parser errors can contain identifiers or export contents.
            throw Error(`第 ${i+1} 个输入无法读取或 JSON 损坏，未生成汇总。`);
        }
    }
    if (!inputs.length) throw Error('没有找到 JSON 文件');
    console.log(formatTrailPilot(summarizeTrailPilot(inputs)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
