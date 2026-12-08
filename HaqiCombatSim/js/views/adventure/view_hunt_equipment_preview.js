import {previewNewEquipment,signedAttribute} from '../../adventure_equipment_core.js';
import {findEquipmentInstance} from '../../adventure_equipment_instances_core.js';
import {fill,tr} from '../../locale_runtime.js';

// Read-only comparison: exchange itself neither equips a hat nor transfers upgrades.
export function renderHuntEquipmentPreview(save,content,itemId,{el,starLevel}){
 const preview=previewNewEquipment(save,content,itemId,starLevel);
 const root=el('details','hunt-equipment-preview',el('summary','',tr('兑换前 · 查看新件穿戴对比')));
 if(preview.reason){root.append(el('p','muted',tr(preview.reason)));return root;}
 const previous=content.items[save.equipment[content.items[itemId].slot]];
 const level=previous?findEquipmentInstance(save,content,previous.id)?.serverdata.addlel||0:0;
 root.append(el('p','muted',previous?fill('以新件 +0 替换当前「{item}」+{level}：',{item:previous.name,level}).text:tr('新件 +0 穿戴后的变化：')));
 const changes=preview.rows.filter(row=>row.delta);
 const list=el('dl','hunt-equipment-changes');
 for(const row of changes){
  const unit=tr(row.unit),term=el('dt','',tr(row.label)),value=el('dd','',el('span','',`${row.before}${unit} → ${row.value}${unit}`),el('strong',row.delta>0?'equipment-gain':'equipment-loss',`${signedAttribute(row.delta)}${unit}`));
  list.append(el('div','',term,value));
 }
 if(changes.length)root.append(list);
 else root.append(el('p','',tr('数值属性不变，附加卡仍随装备替换。')));
 root.append(el('p','muted',tr('附加卡见上方介绍。兑换只获得新件，不会自动穿戴；强化和宝石不会自动转移。')));
 if(preview.trimmed)root.append(el('p','equipment-warning',fill('换装后卡包需移出 {count} 张配卡，卡牌仍保留。',{count:preview.trimmed}).text));
 return root;
}
