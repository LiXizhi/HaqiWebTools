// Pure base-equipment presentation, shared by inventory and guaranteed reward previews.
import {statIdToEntry} from './combat_unit_stats_core.js';
const SCHOOL_NAMES={fire:'烈火',ice:'寒冰',storm:'风暴',life:'生命',death:'死亡'};
export const STAT_NAMES = {hpFlat:'生命',hpPct:'生命加成',powerPipPct:'超级魔力率',damagePct:'攻击',resistPct:'防御',accuracyPct:'命中',critPct:'暴击',resiliencePct:'韧性',penetration:'穿透',startupNormal:'起始普通魔力',startupPower:'起始超级魔力',damageAbs:'固定攻击',resistAbs:'固定防御',hitPct:'命中率',dodgePct:'闪避率',penetrationReceive:'受穿透',outputHealPct:'治疗加成',inputHealPct:'受治疗加成',critRatioBonus:'暴击伤害加成'};
export const percent = stat => stat.endsWith('Pct');
export const SCHOOL_STATS=new Set(['damagePct','resistPct','accuracyPct','critPct','resiliencePct','penetration']);
export function equipmentBaseAttributes(item) {
    const rows=[];
    for(const [id,value] of Object.entries(item.stats||{})) {
        const entry=statIdToEntry(id);
        if(entry){
            const schoolStat=SCHOOL_STATS.has(entry.stat);
            const schoolLabel=schoolStat?(entry.school==='all'?'全系':SCHOOL_NAMES[entry.school]||entry.school):'';
            const name=entry.stat==='hpFlat'?'生命值':STAT_NAMES[entry.stat];
            rows.push({label:`${schoolLabel}${name}`,name,schoolLabel,value:Number(value),unit:percent(entry.stat)?'%':''});
        }
        else if(Number(id)===167||Number(id)===170)rows.push({label:Number(id)===167?'卡包容量':'同卡上限',value:Number(value),unit:'张'});
    }
    return rows;
}
