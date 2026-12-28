import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {createTrailPilot} from '../js/learning/trail_pilot.js';
import {formatTrailPilot, summarizeTrailPilot} from '../scripts/trail_pilot_report.mjs';

const start = Date.UTC(2026, 0, 1), day = 86_400_000, now = start + 30 * day;
function event(eventId, name, offset = 0, props = {}) {
    return {
        gameId:'haqi2d', planId:'moonframe_v1', mode:'solo', visitorId:'private-visitor', runId:'private-run',
        timestamp:start + offset, eventId, eventName:'trail_' + name, ...props,
    };
}

test('合并一台浏览器两次导出，保留重开后在大厅撤回的最后选择', () => {
    let timestamp = start, saved = null, n = 0;
    const session = () => createTrailPilot({
        storage:()=>({getItem:()=>saved, setItem:(_,value)=>{ saved = value; }}),
        now:()=>timestamp++, uuid:()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),
    });
    const first = session();
    first.start('family');
    first.play();
    first.finish();
    first.offer();
    first.preview();
    first.choose(true);
    const earlier = first.export();
    assert.equal(summarizeTrailPilot([earlier],now).wantedAfterOffer,1);
    timestamp += 2*day;
    const next = session();
    next.choose(false);
    const r = summarizeTrailPilot([next.export(),earlier],now);
    assert.equal(r.players,1);
    assert.equal(r.completed,1);
    assert.equal(r.offered,1);
    assert.equal(r.previewed,1);
    assert.equal(r.wanted,0);
    assert.deepEqual(r.d1,{eligible:1,returned:0});
});

test('去重事件和每个浏览器的局数，按最后一次选择统计净意向', () => {
    const first = [
        event('a','play'), event('b','finish',1), event('c','offer',2), event('d','preview',3),
        event('e','want',4), event('f','play',5,{runId:'next',mode:'family'}),
    ];
    const other = {visitorId:'other',mode:'online'};
    const second = [
        event('g','play',6,other), event('h','finish',7,other), event('i','finish',8,other),
        event('j','offer',9,other), event('k','preview',10,other), event('l','want',11,other),
    ];
    const data = [
        [event('m','withdraw',12),event('n','play',13)], first, {events:[...first,...second]},
    ];
    const r = summarizeTrailPilot(data,now);
    assert.equal(r.events,14);
    assert.equal(r.duplicates,6);
    assert.equal(r.players,2);
    assert.equal(r.runs,3);
    assert.equal(r.repeat,1);
    assert.equal(r.finishers,2);
    assert.equal(r.completed,2);
    assert.deepEqual(r.modes,{solo:1,family:1,online:1});
    assert.equal(r.offered,2);
    assert.equal(r.previewed,2);
    assert.equal(r.wanted,1);
    assert.equal(r.wantedAfterOffer,1);
    assert.match(formatTrailPilot(r),/1\/2（50\.0%）/);
    assert.equal(summarizeTrailPilot([...data,[event('o','want',14)]],now).wanted,2);
});

test('按每个浏览器的实际观察截止时间计算 D1 和 D7，排除截断和未成熟样本', () => {
    const plays = [
        event('a','play'),event('b','play',day,{runId:'two'}),event('c','play',7*day,{runId:'three'}),
    ];
    const partial = {events:plays,exportedAt:start+8*day-1};
    const r = summarizeTrailPilot([partial],now);
    assert.deepEqual(r.d1,{eligible:1,returned:1});
    assert.deepEqual(r.d7,{eligible:0,returned:0});
    assert.match(formatTrailPilot(r),/D7 观察期未满/);
    const ended = {visitorId:'ended'};
    const all = summarizeTrailPilot([
        partial, {events:plays,exportedAt:start+8*day},
        [
            event('d','play',0,ended),event('e','play',2*day,{...ended,runId:'end2'}),
            event('f','play',8*day,{...ended,runId:'end8'}),event('g','preview',day,ended),
        ],
        {events:[event('h','play',0,{visitorId:'short'})],exportedAt:start+2*day-1},
        {events:[event('i','play',0,{visitorId:'missing'})],exportedAt:now,truncated:true},
        {events:[event('j','play',0,{visitorId:'no-return'})],exportedAt:start+2*day},
    ],now);
    assert.deepEqual(all.d1,{eligible:3,returned:1});
    assert.deepEqual(all.d7,{eligible:2,returned:1});
    assert.match(formatTrailPilot(all),/1 个浏览器的记录有截断/);
    assert.equal(summarizeTrailPilot([plays],start+day).d1.eligible,0);
});

test('无效事件、别的项目和非本期商品不入样本，缺少数据不标为零转化', () => {
    const bad = [
        null, event('a','buy'), event('b','want',0,{gameId:'other'}), event('c','want',0,{planId:'other'}),
        event('d','play',0,{mode:'unknown'}),event('e','play',31*day),event('f','play',0,{timestamp:'0'}),
        event('g','play',0,{runId:''}),event('h','play',0,{visitorId:null}),event('','play'),
        event('i','offer',0,{priceFen:999}),
    ];
    const r = summarizeTrailPilot([bad],now);
    assert.equal(r.events,0);
    assert.equal(r.skipped,bad.length);
    assert.match(formatTrailPilot(r),/没有符合条件/);
    assert.throws(()=>summarizeTrailPilot([{events:{}}]),/格式/);
    assert.throws(()=>summarizeTrailPilot([{events:[],exportedAt:'today'}]),/格式/);
    const raw = summarizeTrailPilot([[event('d','want')]],now);
    assert.equal(raw.players,0);
    assert.equal(raw.offered,0);
    assert.equal(raw.wanted,1);
    assert.match(formatTrailPilot(raw),/仍有意向 暂无样本/);
});

test('CLI 合并文件与目录，失败时不输出部分统计、文件名、原始内容或标识', async t => {
    const dir = await mkdtemp(join(tmpdir(),'haqi-pilot-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const file = join(dir,'private-device.json');
    const script = fileURLToPath(new URL('../scripts/trail_pilot_report.mjs',import.meta.url));
    const run = () => spawnSync(process.execPath,[script,file,dir],{encoding:'utf8'});
    await writeFile(file, '\uFEFF'+JSON.stringify({events:[event('private-event','play')]}));
    await writeFile(join(dir,'not-a-report.txt'),'private');
    const ok = run();
    assert.equal(ok.status,0);
    assert.match(ok.stdout,/有效事件 1 条，去重 1 条/);
    assert.doesNotMatch(ok.stdout,/private/);
    await writeFile(join(dir,'private-invalid.json'),'private-invalid');
    const bad = run();
    assert.equal(bad.status,1);
    assert.equal(bad.stdout,'');
    assert.match(bad.stderr,/损坏/);
    assert.doesNotMatch(bad.stderr,/private/);
});
