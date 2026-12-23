// Account-owned role catalog; clocks, identifiers and persistence are supplied by IO.
import { checkedProgress } from './adventure_cloud_core.js';
import { validateMagicBeanExchange } from './adventure_magic_bean_exchange_core.js';
import { readStamina } from './adventure_stamina_core.js';
import {validateDailyBuff} from './language_daily_buff_core.js';

export const MAX_ROLES_FREE = 5;
export const MAX_ROLES_VIP = 20;
/** Absolute catalog capacity used when loading or recovering roles. */
export const MAX_ROLES = MAX_ROLES_VIP;
export const roleIdValid = id => typeof id === 'string' && /^[a-f0-9-]{16,64}$/.test(id);
export function roleLimit(isVip) { return isVip === true ? MAX_ROLES_VIP : MAX_ROLES_FREE; }
export function roleLimitReachedMessage(isVip) {
    return isVip === true ? '最多可创建20个主角，当前名额已满。' : '最多可创建5个主角，当前名额已满。开通会员可创建20个。';
}
export function emptyRoles() { return { schemaVersion: 1, activeId: null, roles: [] }; }
export function checkedRoleProgress(raw,content,dataset){
    const result=checkedProgress(raw,content,dataset),daily=raw.dailyLanguageBuff;
    // checkedProgress filters out device-only fields. Keep the matching
    // runtime's shared fishing/dungeon balance through both catalog and role
    // validation. The day check still belongs to ensureDailyStamina.
    if (Number.isInteger(raw.stamina)) {
        result.save.stamina = readStamina(raw, content);
        if (typeof raw.staminaRefillDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.staminaRefillDay)) {
            result.save.staminaRefillDay = raw.staminaRefillDay;
        }
    }
    if(daily){
        validateDailyBuff(daily.counts);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(daily.day)||!Array.isArray(daily.events)||daily.events.length>40||daily.events.some(id=>typeof id!=='string'||id.length>512))throw Error('每日语言奖励记录无效');
        result.save.dailyLanguageBuff=structuredClone(daily);
    }
    return result;
}
export function validateRoles(value, content, dataset) {
    if (!value || value.schemaVersion !== 1 || !Array.isArray(value.roles) || value.roles.length > MAX_ROLES) throw Error('角色列表版本或数量无效');
    const ids = new Set();
    const roles = value.roles.map(row => {
        if (!roleIdValid(row.id) || ids.has(row.id) || !Number.isFinite(row.lastPlayedAt) || row.lastPlayedAt < 0) throw Error('角色记录无效');
        ids.add(row.id);
        const save=checkedRoleProgress(row.save, content, dataset).save;
        // checkedProgress intentionally excludes device-only awards from cloud data.
        // Local hydration must preserve them before the next runtime write.
        return { id: row.id, lastPlayedAt: row.lastPlayedAt, save };
    });
    if (value.activeId !== null && !ids.has(value.activeId)) throw Error('最近使用的角色不存在');
    const magicBeanExchange = validateMagicBeanExchange(value.magicBeanExchange);
    return { schemaVersion: 1, activeId: value.activeId, roles, ...(magicBeanExchange ? { magicBeanExchange } : {}) };
}
export function grantMagicBeans(catalog, roleId, nextSave, exchangedUntil) {
    const magicBeanExchange = validateMagicBeanExchange({ exchangedUntil });
    const previous = validateMagicBeanExchange(catalog.magicBeanExchange);
    if (!catalog.roles.some(row => row.id === roleId)) throw Error('角色不存在');
    if (previous && magicBeanExchange.exchangedUntil <= previous.exchangedUntil) throw Error('兑换日期不能早于上次记录');
    return {
        ...catalog,
        magicBeanExchange,
        roles: catalog.roles.map(row => row.id === roleId ? { ...row, save: nextSave } : row),
    };
}
export function addRole(catalog, id, save, now, { isVip = false } = {}) {
    if (catalog.roles.length >= roleLimit(isVip)) throw Error(roleLimitReachedMessage(isVip));
    if (!roleIdValid(id) || catalog.roles.some(row => row.id === id)) throw Error('角色编号无效或重复');
    return { ...catalog, activeId: id, roles: [...catalog.roles, { id, save, lastPlayedAt: now }] };
}
export function selectRole(catalog, id, now) {
    if (!catalog.roles.some(row => row.id === id)) throw Error('角色不存在');
    return { ...catalog, activeId: id, roles: catalog.roles.map(row => row.id === id ? { ...row, lastPlayedAt: now } : row) };
}
// 默认停在标题页。Family Pad 只自动登录，旧入口的 signin=direct 也不能跳过选角。
export function directSignInRequested(search) {
    const query = new URLSearchParams(String(search || ''));
    return query.get('host') !== 'family-pad' && query.get('signin') === 'direct';
}
export function familyPadSignInRequested(search) {
    const query = new URLSearchParams(String(search || ''));
    return query.get('host') === 'family-pad' && !!query.get('token')?.trim();
}
export function startupRoleId(catalog, { direct = false, blocked = false } = {}) {
    if (!direct || blocked || !catalog?.roles?.length) return null;
    if (catalog.activeId && catalog.roles.some(row => row.id === catalog.activeId)) return catalog.activeId;
    return catalog.roles.length === 1 ? catalog.roles[0].id : null;
}
