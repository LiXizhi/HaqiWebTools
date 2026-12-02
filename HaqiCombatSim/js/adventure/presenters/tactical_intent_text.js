import {fill, tr} from '../../locale_runtime.js';

export const intentMessage = (source, vars) => fill(source, vars).text;

export function tacticalActionText(action) {
    const key = '巡夜预告 · ' + action;
    const text = tr(key);
    return text === key ? tr(action) : text;
}

// These patterns describe authored display strings, never combat decisions or values.
const VALUES = [
    [/^卡牌基础命中率(.+)%$/, '卡牌基础命中率{value}%'],
    [/^即时：目标当前生命的(.+)%$/, '即时：目标当前生命的{value}%'],
    [/^即时伤害(.+)$/, '即时伤害{value}'],
    [/^持续(\d+)次：(.+)$/, '持续{count}次：{value}'],
    [/^即时治疗(.+)$/, '即时治疗{value}'],
    [/^持续治疗(\d+)次：(.+)$/, '持续治疗{count}次：{value}'],
    [/^下次匹配受伤(.+)%$/, '下次匹配受伤{value}%'],
    [/^下次匹配攻击(.+)%$/, '下次匹配攻击{value}%'],
    [/^蓄力同时获得护盾：下次受伤(.+)%$/, '蓄力同时获得护盾：下次受伤{value}%'],
    [/^重击实际消耗护盾或虚弱后，锁定目标获得反击强化：下次本系攻击\+(.+)%（含持续伤害）$/,
        '重击实际消耗护盾或虚弱后，锁定目标获得反击强化：下次本系攻击+{value}%（含持续伤害）']
];

export function tacticalDetailText(source = '') {
    const prefix = '基础值 · ';
    const base = source.startsWith(prefix);
    const text = (base ? source.slice(prefix.length) : source).split('；').map(part => {
        for (const [pattern, message] of VALUES) {
            const match = part.match(pattern);
            if (match) return intentMessage(message, match.length === 3
                ? {count: match[1], value: match[2]} : {value: match[1]});
        }
        return tr(part);
    }).join(tr('；'));
    return base ? intentMessage('基础值 · {values}', {values: text}) : text;
}
