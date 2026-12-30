import {tr,fill} from '../../locale_runtime.js';
import {threadLabel} from '../../roam_gift_core.js';

export const charmName = word => tr(word==='点灯'?'点灯引路':word);
export const threadName = t => threadLabel(t).split(' · ').map(charmName).join(' · ');

// A route may have a name quoted from a letter. It is the visitor's text,
// even when it happens to spell a dictionary key or contains a separator.
export function walkHelp(value) {
    if (!value) return '';
    const name = /^为什么想到叫它「(.+)」？$/.exec(value);
    if (name) return tr('为什么想到叫它「{name}」？').replace('{name}', () => name[1]);
    const opened = /^(昨天|那天)留在(.+)的信$/.exec(value);
    if (opened) return fill('{day}留在{place}的信', {day:opened[1],place:opened[2]}).text;
    return value.split(' · ').map(tr).join(' · ');
}
