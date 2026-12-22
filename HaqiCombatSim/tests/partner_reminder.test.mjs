import test from 'node:test';
import assert from 'node:assert/strict';
import {partnerDay} from '../js/camp_partner_core.js';
import {partnerReminder,partnerCalendar,fleetCalendar,voyageCalendar} from '../js/partner_reminder_core.js';

const at=Date.parse('2026-12-20T19:30:00+08:00'),minute=60000;
const day=partnerDay(at),pair={meetDay:day,lastDay:day-1,slot:'evening',name:'星雨',instanceId:8};

test('同一时段的跨队约航与队内远征日历分别提醒',()=>{
    const start=at+30*minute;
    const ics=fleetCalendar(start,at);
    assert.match(ics,/DTSTART:20261220T120000Z/);
    assert.match(ics,/金鲸海域/);
    assert.notEqual(ics.match(/UID:.+/)[0],voyageCalendar(start,at).match(/UID:.+/)[0]);
    assert.equal(fleetCalendar(at,at),null);
});

test('按北京时间跨日切换，提前 15 分钟到点提醒，迟到仍可留言',()=>{
    const check=(offset,phase)=>assert.equal(partnerReminder(pair,at+offset).phase,phase);
    assert.equal(partnerReminder(null,at),null);
    check(-1170*minute-1,'tomorrow');
    check(-1170*minute,'later');
    check(-15*minute-1,'later');
    assert.deepEqual(partnerReminder(pair,at-15*minute),{phase:'soon',minutes:15,time:at});
    assert.equal(partnerReminder(pair,at-1).minutes,1);
    check(0,'now');
    check(15*minute,'now');
    check(15*minute+1,'late');
    check(270*minute,'missed');
    const grown={...pair,lastDay:day};
    assert.equal(partnerReminder(grown,at).phase,'met');
    assert.equal(partnerReminder(grown,at+86400000).phase,'missed');
});

test('日历使用 UTC 约定时刻和相对提醒，无姓名、账号或私人留言',()=>{
    for (const [slot,stamp] of [['evening','1130'],['noon','0430']]) {
        const text=partnerCalendar({...pair,slot},at-86400000);
        assert.ok(text.includes('DTSTART:20261220T'+stamp+'00Z\r\n'));
        assert.ok(text.includes('BEGIN:VALARM\r\nTRIGGER:-PT15M\r\nACTION:DISPLAY'));
        assert.ok(text.endsWith('END:VCALENDAR\r\n'));
        assert.doesNotMatch(text,/星雨|ATTENDEE|ORGANIZER/);
    }
    assert.equal(partnerReminder({...pair,slot:'any'},at).phase,'today');
    assert.equal(partnerCalendar({...pair,slot:'any'},at-86400000),null);
    assert.equal(partnerCalendar(pair,at),null);
    assert.equal(partnerCalendar(pair,at+5000),null);
    assert.equal(partnerCalendar({...pair,lastDay:day},at-minute),null);
});
