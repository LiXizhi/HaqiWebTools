import {partnerDay} from './camp_partner_core.js';

const MINUTE=60000;
const slots={noon:12*60+30,evening:19*60+30};

// The same Beijing date / slot as the battle invitation. Never turn an
// indefinite appointment into a particular local device time.
export function partnerReminder(r,now) {
    if (!r) return null;
    const day=partnerDay(now),delta=r.meetDay-day;
    const minute=slots[r.slot];
    const time=Number.isInteger(minute)?(r.meetDay*1440+minute-480)*MINUTE:null;
    if (r.lastDay===day && r.lastDay>=r.meetDay) return {phase:'met',time:null};
    if (delta<0) return {phase:'missed',time:null};
    if (delta>0) return {phase:'tomorrow',time};
    if (time===null) return {phase:'today',time:null};
    const diff=time-now;
    if (diff>15*MINUTE) return {phase:'later',time};
    if (diff>0) return {phase:'soon',minutes:Math.ceil(diff/MINUTE),time};
    return {phase:diff>=-15*MINUTE?'now':'late',time:null};
}

const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';

// Voluntary download only. No participant names, addresses or account data.
export function partnerCalendar(appointment,now) {
    const time=partnerReminder(appointment,now)?.time;
    return campCalendar(time,now,'partner','搭档赴约','搭档相约');
}

export function voyageCalendar(time,now) {
    return campCalendar(time,now,'voyage','星鲸归航','周末远征');
}

export function fleetCalendar(time,now) {
    return campCalendar(time,now,'fleet','金鲸海域','双队联航');
}

function campCalendar(time,now,kind,title,label) {
    if (!Number.isSafeInteger(time) || time<=now) return null;
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Haqi//Partner//ZH','CALSCALE:GREGORIAN',
        'BEGIN:VEVENT','UID:haqi-'+kind+'-'+time+'@haqi.invalid','DTSTAMP:'+stamp(now),
        'DTSTART:'+stamp(time),'DTEND:'+stamp(time+15*MINUTE),
        'SUMMARY:魔法哈奇 · '+title,'LOCATION:魔法营地','CLASS:PRIVATE',
        'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:'+label+'还有 15 分钟',
        'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
