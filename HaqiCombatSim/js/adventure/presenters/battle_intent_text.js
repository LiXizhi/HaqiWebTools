import {fill, tr} from '../../locale_runtime.js';

const ACTIONS = {强化: '战斗预告 · 强化', 陷阱: '战斗预告 · 陷阱', 护盾: '战斗预告 · 护盾',
    虚弱: '战斗预告 · 虚弱', 攻击: '战斗预告 · 攻击', 恢复: '战斗预告 · 恢复'};
const actionText = action => {
    const message = ACTIONS[action];
    if (!message) return tr(action);
    const translated = tr(message);
    return translated === message ? tr(action) : translated;
};

// Translate authored messages in presentation; scheduled actions and IDs stay in core.
export function battleIntentText(intent) {
    if (!intent) return null;
    const label = intent.labelMessage
        ? fill(intent.labelMessage.source, intent.labelMessage.vars).text
        : intent.labelParts ? intent.labelParts.map(actionText).join(' / ') : tr(intent.label);
    let detail = tr(intent.detail || '');
    if (intent.detailRows) {
        detail = intent.detailRows.map(row => fill(row.next
            ? '{name}：{action}，下一回合{next}' : '{name}：{action}',
        {...row, action: actionText(row.action), next: row.next ? actionText(row.next) : ''}).text)
            .reduce((left, right) => left ? fill('{left}；{right}', {left, right}).text : right, '');
        if (intent.targetName) detail += fill('，当前瞄准{name}', {name: intent.targetName}).text;
        detail += tr('。仇恨、控制、击倒或状态消耗会改变实际结果。');
    }
    return {label, detail, next: intent.nextLabel ? fill('下回合：{action}', {action: actionText(intent.nextLabel)}).text : ''};
}
