## 2026-10-05：网页宠物标签覆盖层

新增 adventure_pet_traits_core.js 与 BalanceParams.petTraits；这是网页养成规则，不是 Lua 公式移植。八种标签通过现有 stats 字段进入原伤害、治疗、命中、生命与超级魔力公式，未改 combat_formulas_core.js。狂暴重置属性后补回对应标签，不重复累加保留字段；旧战斗检查点不启用标签规则。具体收益见[数值表](pet-traits.md)。

# 公式与常量 ↔ Lua 源码对照表

2026-09-25坐骑：paraworld.globalstore.lua 字段序中 `o[3]` 为 count（魔豆，物品984），`o[8]` 为 ebuyprice（奇豆，物品100）。NPCShopProvider.lua 在 exid==0 时按这两项直购。ItemsFilter.lua 代码91为 class 2 / subclass 6 坐骑；subclass 8 是别名。ItemManager.lua 将 stats[180]==1 标为会员物品。变身药丸的 28/46/51 只记录外形，网页不把它们当成战斗属性；可骑乘条目在 mount-catalog.json 里另有 stats，骑乘时按 combat_unit_core.js 的 statIdToEntry 加到英雄。这是网页补充，不是原药丸的战斗公式。移动加速使用 BalanceParams.adventure.mountSpeed，kids 坐骑没有单独移速属性。
2026-09-27商城：永久坐骑一律上架。原价为 0/0 的条目（十二生肖等）使用 BalanceParams.adventure.mountUnpricedDefault（默认 100 魔豆），不是原服售价。限时 SKU 仅按名称 `（N天）` / `(N天)` 或 expire 字段排除，避免“霸天龙”被误杀。NPC 7 天直购仍走原 modou/qidou。

2026-09-23起，新的野生捕获只走抓宠符文。捕获晶球不再出现在商城和战斗按钮里；未使用的晶球换成普通抓宠符文。检查点里已经记录的晶球出手仍按此前网页公式重演：`captureBase + captureWounded × 已损失生命比例`。

2026-09-22抓宠符文：player_server.lua TryCatchPet L1081–1136，kids成功率为`base_weight * (1 - hp / maxHp) + (玩家等级 - 怪物等级) / 80`，再乘1000后与`math.random(0, 1000)`比较。`catch_pet_force_chance_percent`改为`百分比 * 10`。卡面权重为普通2、高级5、顶级20。card_server.lua L2387–2438在命中判定前结算，成功和失败都返回已施放，因此符文都会消耗；L2298目标已死亡则不消耗。arena_server.lua L8882–8904在出牌前拒绝已拥有的宠物。本地只对带宠物身份的野生遭遇启用，不把原版`catch_pet`物品编号猜测成当前宠物图鉴。

2026-09-21追加：card_server.lua L3312–3337普通吸收后记录整次ReflectDamage并扣reflect_amount，L3362–3398反射经过攻击者wards、抗性、攻击者自身穿透、全局光环和攻击者输出/接收权重，绝对攻防不参与；普通吸收后限制MAX_REFLECT_DAMAGE且最多HP-1，不递归。L1881–1890 DOT只消耗反射容量。mob_server.lua L2409反射容量叠加；kids上限4500由card_server.lua L193确定。本地reflectionRulesVersion=1启用，旧遭遇保留吸收近似。

隐身：card_server.lua L2340以卡名area/arena/singleheal豁免目标限制，L6043设置回合并使用stun仇恨/20%溅射；mob_server.lua L3215–3240定义到期，L2312受伤退出仅teen。本轮只为kids冒险新遭遇启用stealthRulesVersion=1，未宣称teen迁移完成。L4465冰系普通群攻2倍仇恨、L4307群体DOT沿同一预计算分支，新threatRulesVersion=5启用。

会员经验：PowerItemManager.lua L84、L1234–1254的kids额外比例0.5–1，数组索引为星级+1；arena_server.lua L6343以ceil(original_exp*(1+exp_scale_acc))结算。本地复用magic-star.json的总百分比exp，新遭遇冻结magicStarExperiencePercent，旧遭遇默认100；不复刻网吧、活动时段与经验药剂叠加。

2026-09-21仇恨版本4：card_server.lua L3738–3765单疗HOT、L4142–4175攻击HOT预计算ceil(heal*0.3)；L5070–5094群疗HOT每人每跳ceil(ceil(heal*0.2)*0.3)。L4090–4136纯DOT护符逐次取整后取abs，L3090–3120单攻DOT保留符号，L4333–4368群攻DOT只追加给受击怪物，不使用本地伤害序列0.83旁目标系数。mob_server.lua L2976–3000从队列尾出队，card_server.lua L1735在怪物UseCard入口推进，目标已选定。player_server.lua L4747防御kids权重3、taunt权重5；mob_server.lua L2927–2948只将即时量乘权重，延迟值未乘，本地版本4照此实现。card_server.lua L3196成功眩晕目标500、L5471移除正面盾/偷盾100与20%溅射、L6448反射盾100、L6666对称盾200；L4792群能量每受益者50，L4940群净化每受益者100；L4460–4474群攻仇恨在最终输出/接收权重前且无溅射。原版死亡清理分支疑似缺少写回，本地保留既有清表规则，作为明确差异。

2026-09-21效果/群疗仇恨：card_server.lua L1304 GetEffectThreat直接读取CombatThreatConfig.xml。L5233/L5273光环全体200；L5316迷你光环目标80/其他ceil(80*0.2)；L5387起移除正面护符及偷护符目标100/其他20，移除负面护符全体100；L6310起Charms与L6492起Wards目标80/其他16；L6395群护符与L6770群盾全体60；L5531吸收全体400。L5124起群疗惩罚前逐人GetDamageThreat累计，带吸收每人加400，L5185最后ceil(total*0.2)。新仇恨版本3启用，旧版无新增钩子。AreaHealWithHOT目前只有即时部分接通，HOT延迟仇恨仍未完成。

2026-09-21成长属性补齐：player_server.lua L2317起151–158绝对攻击、L2486起159–166绝对防御（getResistAbs保持负值）；L2704–2709属性376每点增加0.001暴击倍率；L2856起188为全系闪避百分比。仅套装/图腾使用progressionStatEntry，不扩展普通装备或商城候选。新遭遇progressionRulesVersion=3，版本1/2保留原映射。card_server.lua L1340–1344的TryDoubleAttack在kids和teen均直接返回false，因此256不启用双倍伤害；不是待猜测的暴击属性。

2026-09-21仇恨续接：card_server.lua L6093–6098 SingleTaunt、L6123–6165 AreaTaunt对存活且激活的怪物调用SetHighestThreat；本地两种卡已接入。L1300 GetHealThreat返回ceil(heal*0.3)，L3854–3865单体即时治疗在治疗惩罚前追加到所有存活敌方怪物。该比例通过BalanceParams.singleHealThreatRatio配置，新遭遇threatRulesVersion=2启用，版本0/1不追补。HOT延迟仇恨、群疗及效果权重仍未接通，不以日志回血量近似。

2026-09-21套装成员补齐：paraworld.globalstore.lua L544的itemsetid=t[31]对应globalstore.db.mem每条row[19]模板第31项（Python row[18][30]）。沿用player_server.lua L3260–3270的GSID 1001–8999及已知效果表过滤，得到391件/83套。数据文件componentSource记录原缓存SHA-256；新遭遇progressionRulesVersion=2，版本1保持空套装映射行为。

## 2026-09-21 长期系统首批接入

后续口袋闭环：沿用MagicStar_gifts.xml十项权重和getgiftNum的星级+1周额度，改用本项目createRng与角色seed/周/序号加权抽取。原客户端GetGift存在区间遗漏，本地不照搬，也不调用exid=660兑换后端。普通礼物每次一件属于Web单人改编，记录在magicStarClaims.pocket并走persistReward，不代表服务器防作弊或道具使用玩法已迁移。

- 魔法星：player_server.lua L38–45六项数组；L1798–1806生命倍率在装备计算后应用，不能使用242的3.14倍率。Web会员等级仍沿用已有剩余日历月改编，遭遇冻结等级。
- 套装：player_server.lua L3230–3270读取AllItemSetAttr.xml与itemsetid，L3507以后累计所有已达门槛。本地导出效果表，成员映射尚缺，不能猜成员。
- 图腾：card_server.lua L1090–1173读取DragonTotemStats.xml，按经验降序取职业与exp_gsid匹配首档，不累加历史档。特殊属性和学习入口待补。
- 魔法口袋：30413_MagicPocket.lua getgiftNum为星级+1减本周50317领取数；本地仅完成额度计算与MagicStar_gifts.xml奖池导出，尚无领取。
- 仇恨：mob_server.lua L2920–3008表、嘲讽、延迟队列，L4638–4686最高/最低和卡位并列规则；card_server.lua L2771–2787在吸收前追加直接及溅射仇恨，Cards/CombatThreatConfig.xml的damage ratio=1、splash=0.05通过BalanceParams配置。仅直接伤害接通，治疗/持续伤害/效果/隐身等仍待迁移。

所有路径相对 `paraworld/script/apps/Aries/Combat/ServerObject/`。行号为 2026-09-16 `dev` 分支快照，改动 JS 前请重新核对。JS 列为计划中的函数名（`js/combat_formulas_core.js` 等）。

## 1. 常量

2026-09-21核对：`player_server.lua` L2988 `GetOutputHealBoost`读取182，L3015 `GetInputHealBoost`读取183，单位百分比。`combat_unit_core.js`的`statIdToEntry`分别映射至`outputHealPct`、`inputHealPct`，装备和宝石共用。这里只补属性映射；Lua中的VIP额外治疗奖励仍未迁移。旧冒险进行中战斗以`equipmentStatsVersion`保留此前装备规则。

| 常量 | 值 | 来源 | JS |
|------|----|------|----|
| `MAX_SPELL_PENETRATION` | 70 | `card_server.lua` L69-100 | `params.global.maxSpellPenetration` |
| `critical_strike_damage_ratio` | 1.3 | `card_server.lua` L69-100，`GetCriticalStrikeDamageRatio` L1462 | `params.global.critDamageRatio` |
| `dodge_damage_ratio` | 0.5（kids 在 `InitConstants` L191-200 另有设定） | `card_server.lua` | `params.global.dodgeDamageRatio` |
| 群攻分摊系数 | 0.83（teen 1.0） | `card_server.lua` L69-100 | `params.global.areaSiblingRatio` |
| `maximum_player_pips_count` | kids 7 / teen 14 | `player_server.lua` L58, L173, L186 | `params.global.maxPips` |
| `MAX_ROUNDS_PVP_ARENA` | kids 100 / teen 80 | `player_server.lua` L184, L188 | `params.global.maxRounds` |
| 手牌上限 | 8 | `player_server.lua` L295, L806-823 | `params.global.handSize` |
| 每边单位上限 | 4 | `arena_server.lua` L63-67 | `arena.maxUnitsPerSide` |
| 出牌超时 | 30000 ms | `arena_server.lua` L3259+ 注释 | UI 用，引擎不含 |

## 2. 伤害与治疗（`card_server.lua`）

| Lua | 行号 | 说明 | JS |
|-----|------|------|----|
| `above_min_boost(boost)` | L1454-1460 | `boost+100`，下限 50 | `aboveMinBoost` |
| `damage_expression(base, boost_abs, buffs)` | L1473-1516 | kids：`damage *= aboveMin/100`；`resist *= (100-pen-penRecv)/100`（pen 上限 70）；逐个 buff 乘 `(100+b)/100` 取 ceil；再乘 `damage_percent`、`resist_percent`。teen：负 buff 逐个乘，正 buff 求和后乘一次 | `damageExpression(base, boostAbs, buffs, version)` |
| `heal_expression(base, buffs)` | L1522-1543 | kids 逐个 ceil 乘；teen 浮点乘且最低 1 | `healExpression` |
| `process_heal_penalty(arena, heal)` | L1548+ | `heal * (100 - arena.healPenalty)/100` | `applyHealPenalty` |
| `TryCriticalStrike(caster, target, base, school)` | L1310-1338 | `ret = clamp(crit - resilience + base, 0, 100)`；`random(0,1000) <= ret*10` | `tryCriticalStrike` |
| `TryDoubleAttack` | L1340-1370 | kids / teen 均直接 `return false` | 不实现 |
| `TryCriticalStrike_DOT` | L1372-1394 | 同 crit，用 `_DOT` 属性 | `tryCriticalStrikeDot` |
| `TryDodge(caster, target, base_hit, school)` | L1397-1452 | teen：`hit = base + hitChance - dodge + (casterLv - targetLv) * (targetIsMob ? 5 : 1)`；kids：无等级项；clamp 0..101；加 hit charm；`random(1,10000) <= hit*100` 则命中 | `tryDodge` |
| 命中率评级换算（teen） | L1416-1421 注释 | `rating / (level*50 + 50) + flat%` | `ratingToPercent` |
| accuracy / fizzle | L2514-2560 | `acc = template.accuracy + Σaccuracy charms + caster.accuracyBoost(school)`；`random(0,100) > acc` → fizzle；dispel charm 同 school 时弹出 | `rollAccuracy` |
| 攻击类 buff 组装 | L2645-2737 | `buffs.damage_percent = caster.damageBoost(school)`；`boost_abs += caster.damageBoostAbs(school)`；`ProcessDamageAgainstCharms`（blade / weakness）；`ProcessDamageAgainstWards`（shield / trap，可能改 school）；`resist_percent = target.resist(school)`（负值）；`spell_penetration = caster.pen + card.base_spellpenetration`；`boost_abs += target.resistAbs(school)`；GlobalAura 本系加成入 buffs；然后 dodge ×0.5 / crit ×ratio | `buildAttackContext` → `resolveAttack` |
| `Card.UseCard(key, seq, arena, caster, target, sequence)` | L1676 | 总入口，按 `template.type` 分派 | `useCard` |
| `Card:CreateCardTemplate(datafile)` | L655-724 | 模板字段：`key, spell_name, type, target, pipcost, accuracy, hitchance, spell_school(默认 balance), require_level, can_learn, params{}` | 导出器输出结构 |
| `Card.InitDeckAttackerAITemplates` | L771 | 读取 CSV 权重模板 | 导出器 `ai_decks.json` |
| 仇恨 | L1300-1308, L889-893 | `GetHealThreat = ceil(heal*0.3)`；按系 threat 系数 | PvP 不用，只记录 |

### `template.type` 分支位置（便于逐个移植）

| type 组 | 行号 |
|---------|------|
| `Random` | L1684 |
| `PickPet` | L1728（不实现） |
| Area* 目标收集 | L1740-1748 |
| `Stance` | L1812 |
| 目标合法性（死亡 / Pass / charm / ward 前置条件） | L2298-2366 |
| `SingleAttackWithMultipleDamage` | L2623 |
| `SingleAttack*` 主分支 | L2998-3655 |
| `SingleAttackHP` | L3656 |
| `SingleHeal*` | L3711-3915 |
| `SingleGuardianWithImmolate` | L3916 |
| `DOTAttack` / `DOTAttackWithHOT` | L4041-4204 |
| `AreaAttack*` / `ArenaAttack` | L4205-4733 |
| `AreaPowerPipBoost` | L4734 |
| `SingleCleanse` / `AreaCleanse` | L4839 / L4884 |
| `AreaHeal*` | L4985-5212 |
| `Global`（全局光环） | L5213 |
| `MiniAura` | L5302 |
| `StealCharm` / `Remove*Charm` | L5348+ |

## 3. 单位属性（`player_server.lua`）

| Lua | 行号 | 说明 | JS |
|-----|------|------|----|
| `Player:GetLevel` | L1712 | `petlevel` | `unit.level` |
| `Player:GetUpdatedMaxHP` | L1741-1815 | 见下表；kids 再 `hp += hp*3.14*stat242/100`，teen `hp *= (100+stat242)/100`；kids VIP 加成；最后 `+ stat101` | `maxHpFor(school, level, version)` + `params.perSchool[s].hp` 乘子 |
| `Player:GeneratePip` | L1980-2002 | `random(1,100) <= powerPipChance` → power pip：teen `pips_normal += 2`，kids `pips_power += 1`；否则 `pips_normal += 1`；总数不超上限 | `generatePip` |
| `Player:GetPowerPipChance` | L2108-2166 | kids：`level<10 → 0`，否则 `floor((40-10)*(level-10)/40 + 10)`；teen：`level/2`；+ GlobalAura powerpip + miniaura stat102 + 装备 stat102；arena `force_powerpipchance` 覆盖 | `powerPipChance` |
| 可出牌判定 | L1908-1931 | 本系卡：`pipcost <= normal + power*2`；他系卡：`pipcost <= normal + power` | `canAfford` |
| `Player:CostPips` | L2007+ | 先扣 power 再扣 normal；X 费卡返回实际消耗 | `costPips` |
| `GetDamageBoost / GetResist / GetAccuracyBoost / GetCriticalStrike / GetHitChance / GetDodge / GetSpellPenetration` | 各处，依赖 `GetStatsSum` (L3394+) | 装备 stat id：damage 111-118、resist 119-126（返回负值）、accuracy 103-110、crit 196-203、pen 212-219、hp% 242、hp 101、powerpip 102 | 由 `presets` 直接给百分比，不走 stat id |

### HP 基础曲线（`GetUpdatedMaxHP`）

| 系 | kids（L1748-1764，level 1→50 线性插值） | teen（L1766-1786） |
|----|------|------|
| fire | `ceil((1500-415)*(L-1)/49 + 415)` | `ceil(36*(L-1) + 450)` |
| ice | `ceil((2025-500)*(L-1)/49 + 500)` | `ceil(48*(L-1) + 600)` |
| storm | `ceil((1200-400)*(L-1)/49 + 400)` | `ceil(34*(L-1) + 425)` |
| life | `ceil((1800-460)*(L-1)/49 + 460)` | `ceil(42*(L-1) + 540)` |
| death | `ceil((1650-450)*(L-1)/49 + 450)` | `ceil(40*(L-1) + 500)` |
| 其他 | 同 storm | 同 storm |

`Combat/main.lua` L1306-1405 有客户端同款公式（`Combat.GetUpdateMaxHP`），以服务端为准。

## 4. 怪物 / 机器人（`mob_server.lua`）

| Lua | 行号 | 说明 |
|-----|------|------|
| `Mob:GetMaxHP` | L1694-1702 | 模板 `hp` × 难度系数 |
| 模板属性 | — | `damage_*_percent`、`resist_*_percent`、`accuracy_*_percent`、`power_pip_percent` |
| `Mob.InitAutobotEssential` | L1385+ | 按装备分数读取 `MobStatsByGearScore` / `MobAIDeckByGearScore` / CCS，构造 PvP 机器人 |
| `Mob:GetCardAndTarget_Deck_Attacker` | ~L5000-5080 | 按 CSV 条件列累加权重，排序 / 加权随机选卡与目标 |

## 5. 回合状态机（`arena_server.lua`）

| Lua | 行号 | 说明 | JS |
|-----|------|------|----|
| 流程注释 | L3259-3277 | 等待 5s → `StartCombat` → 循环 `AdvanceOneTurn`(选牌 30s) → `PlayOneTurn` → `FinishOneTurn` → 一侧全灭则 `FinishCombat` | `createArena` / `advanceTurn` |
| PvP 变体 | `StartCombat_v` / `AdvanceOneTurn_v` / `PlayOneTurn_v` / `FinishOneTurn_v` / `FinishCombat_v` | mode `free_pvp` | 只实现 PvP 路径 |
| `IsCombatFinished_v` | L3039-3061 | 近侧全灭或远侧全灭 | `isFinished` |
| 开战门槛 | L3368-3416 | `IsBothSideWithAliveUnit` 且 `IsProperPlayerCount` | 引擎直接开战 |
| 人数限制 | L2397-2407, L2733-2751 | `players_atleast / players_max / players_max_eachside` | `mode → unitsPerSide` |
| 公平竞技覆盖 | L2428-2452 | `max_hp_{school}`、`force_damageboost / force_resist / force_accuracyboost / force_powerpipchance` | `params.fairPlay`（可选） |
| pip 生成时机 | L4555-4558, L4596-4597 | `AdvanceOneTurn` 内对每个存活单位 `GeneratePip` | `advanceTurn` 第一步 |
| 玩家自动出牌 | `OnReponse_PickAICardForPlayer` L9140+ | 超时 / 托管时的启发式 | `SimpleBot` 参考 |
| 排位分 | `CalculateWinningAndLosingRankingPoint` L3608-3864 | 非本期范围 | — |

## 6. 数据文件（本机 `config/Aries/`，gitignored）

| 文件 | 加载处 | 导出为 |
|------|--------|--------|
| `Cards/CardList.xml` / `.teen.xml` | `combat_server.lua` L86-110 → `Card.InitCardDataFromXML` | `cards.json` |
| `Cards/CharmWardList(.teen).xml` | `Card.InitCharmAndWardDataFromFile` | `charms.json` |
| `Cards/CombatThreatConfig(.teen).xml` | `Card.InitThreatConfigFromFile` | （PvP 不用，未导出） |
| `Combat/DeckAttackerAITemplates(.teen|.kids).xml` → `deck_attacker_ai/*.csv` | `Card.InitDeckAttackerAITemplates` L771 | `ai_decks.json` |
| `Combat/MobStatsByGearScore(.teen).xml` | `Mob.InitAutobotEssential` | `stats_by_gear.json` |
| `Combat/MobAIDeckByGearScore(.teen).xml` | `Mob.InitAutobotEssential` | `ai_deck_by_gear.json` |
| `HP/HP_level_mapping.xml` | 仅注释引用 | `hp_table.json` |
| `Others/{kids,teen}_skill_extendcost.txt` | gsid ↔ cardkey 线索（`ex_name`） | `manifest.gsidMap` |

## 7. 已知差异登记

实施中发现 JS 与 Lua 不一致或 Lua 自身 kids / teen 行为差异时在此记录。

| 日期 | 项 | 说明 | 处理 |
|------|----|------|------|
| 2026-09-16 | 失误（fizzle）时序 | Lua `Card.UseCard` 先 roll accuracy，失误则**不扣能量、不进冷却**（L2514+ 早于 CostPips） | `useCard` 已按此顺序：`rollFizzle` → `payCard` → `setCooldown` |
| 2026-09-16 | 单体 charm / ward 目标 | Lua 由客户端选目标、服务器不校验阵营；JS 需自行判定 | `inferTargetKind`：模板 `positive=false`（陷阱 / 虚弱）→ hostile，否则 friendly；与 `deck_attacker_ai/*.csv` 首列一致 |
| 2026-09-16 | DOT 段 `"Np"` | `GetNumericalValueFromSection`(L1246) 对 DOT 段（L4100 / L4342）也生效：X 费卡每段 = N × 实际消耗能量 | `buildDotSequence` / `buildHotSequence` 接收 `realcost` |
| 2026-09-16 | 溅射 DOT（负值段） | L1978-2060：`dmg < 0` 为溅射，以 abs 值打持有者及站位 ±1 的存活队友，`PopDoT` 优先弹出负值段 | `tickDots` 已实现；`Fire_DOTAttackWithSplash_Level6` (`-800,0,0`) 依赖此 |
| 2026-09-16 | `SymmetryWards` | 参数为 `target_wards` + `caster_wards`（非 `wards`） | 分别贴目标与施法者 |
| 2026-09-16 | `Global2` | teen 全场属性光环，经 `GetStatsSum` 影响单位属性 | `arena.aura2`，`schoolStat` / `scalarStat` 读取 |
| 2026-09-16 | 先手统计 | 引擎 `firstSide='random'`；聚合层原按“近端胜率”统计会被平局稀释 | `summarizeResult.firstSide` + `stats.firstMoverWins/decisive`，只在有胜负局统计 |
| 2026-09-16 | teen accuracy | 线上 teen 强制 accuracy=100（用 hit / dodge 代替失误） | `global.forceAccuracy100` 默认 teen=true、kids=false，可在数值面板切换 |
| 2026-09-16 | `perSchool.damage` | Lua 无此项，为模拟器附加乘子 | 在 `getDamageBoost` 按施法者本系换算为百分比加成（1 = 原版） |
| 2026-09-17 | 卡包容量 | Lua 由卡包道具 `stats[167]`（总容量）/ `[170]`（单卡上限）在进入战斗时校验（arena_server.lua L8011-8166），超总容量直接清空卡组；道具表不在本地 | `global.deckCapacity` / `deckEachCapacity`，默认 40 / 6（正常玩家卡包；客户端初始卡包为 CombatCardDeckSubPage.lua L38-40 kids 14/3、CombatCardManager.teen.lua L41-43 teen 18/5，可在面板改回）；超容量改为按顺序裁剪并记录 `deckTrimmed`。`deckPresetCopies`（默认 3）为模拟器项，Lua 无对应 |
| 2026-09-17 | teen 同名共享上限 | L8119：teen 同 `spell_name` 的卡共享单卡上限 | `clampDeck` 按 `spellName` 分组 |
| 2026-09-17 | 弃牌时机 | Lua `DiscardCard` 在选牌阶段即可调用，与是否出牌无关 | `playTurn` 先处理 `pick.discardSeqs` 再判断 pass |
| 2026-09-17 | 双方打空提前结束 | Lua 会一直跳过到 `nRemainingRounds` 归零 | 模拟器在双方存活单位全部打空且无 DOT 时直接判 timeout 平局（结果相同，省时） |

## 8. Kids 开篇 PvE 与冒险（2026-09-17）

| 原文件 / 位置 | 本章实现 |
|---|---|
| `arena_server.lua:4208` StartCombat；4515 AdvanceOneTurn；5100 PlayOneTurn，5248附近三阶段顺序 | `combat_pve_core.js` 的 createPveBattle / advancePveRound / playPveRound：kids玩家先手、双方生成魔力、前置额外回合/普通回合/后置额外回合 |
| `mob_server.lua:1928` GetPowerPipChance | 怪物直接使用模板power_pip_percent，不叠加玩家等级曲线 |
| `mob_server.lua:4474` PickFromCards；4759 bonus_round；4852 genes_attacker | 源闭区间权重抽取；分别记录before/normal/after脚本；脚本后HP阈值基因，再回退可重复AI卡池；不伪装为有限玩家卡包 |
| `card_server.lua:3234` kids PvE伤害分支；1340 TryDoubleAttack | 公共卡牌伤害模块标记targetIsMob，PvE使用非PvP补偿分支；kids/teen双击原函数返回false，未增加额外双击 |
| `config/Aries/Mob/NewIslandMonster/*.xml` 与 `WorldData/NewUserIsland.Arenas_Mobs.xml` | 五侦察兵原生命/等级/抗性/攻击修正/起始魔力/台词/卡池/奖励/场地ID；`1-`不是通配回合，而是前置额外动作 |
| `config/Aries/Quests/quest_list.xml` 63000–63013 | ID、居民、对白、目标和按学系筛选的奖励；原文与浏览器替换文本均保留 |
| 63002–63005、63013 与五位导师 36206–36210 | 网页版把群攻、护盾、集火、治疗与吸血穿插进侦察兵实战。新访客存档带 `openingJourney.fieldMentors=1`，符合条件的单人战斗单独写 `fieldMentorVersion=1`。火星和回春小灵没有独立战利品。借用既有法术只免本次魔力，仍占行动、按正常命中与目标结算。旧战斗按原快照重放，同屏双人不使用借招。 |
| 63002 至 63013 营地连交 | Web 单人追踪新旅程时，同地领取、空位穿戴与接下个任务走原动作并一次保存。真实战绩、强化、喂养和保存卡组仍是前置条件。63007 按访客和灯色找便条。63012 的 `examPlan` 在 63013 开场提示可用陷阱或可挡死亡伤害的护盾，只调整有牌时的发牌顺序。旧战斗不补写快照。 |
| 火鸟岛剧情法阵与营地 63013 | Web 单人新剧情法阵从开战参数快照读取 `islandVitalityCap`，限制野怪天赋给敌人增加的生命百分比。保留原随机天赋、捕捉值、普通野战与旧快照。考核和火鸟岛后段按角色缩短重复镜头，战斗事件、施法次序与奖励不变。 |
| 火鸟岛 62124，二号法阵 | Web 版在人物无可用攻击时展示已抽到的宠物牌，仍按原序号和魔力费用出牌。单人 V2 在两页都没有可用攻击时向 30517 借一招。`Fire_SingleAttack_Level0_45` 留魔，`Ice_GlobalShield` 挡预告中的单体重击，无合适盾目标时改用 `Death_GlobalDamageTrap`，`Fire_SingleAttack_Level6_low_level` 实扣两点魔力。同招通常隔一手，若无其他免费招式则保留小火球。复用原卡效果，占回合，不发卡。`angusHelpVersion` 为 1 的记录仍只借火，无标记的旧战斗保持原样。 |
| 火鸟岛 62102 至 62108 | 原法阵和怪物模板沿用。单人 Web 任务按 `islandScene` 记录额外目标，辅助单位不掉落、不可捕捉。救活火鸟只按 62105 发火焰果，不记该怪的其他击杀。62103 追糖渍可抢攻，查钳印须实际取回糖葫芦，交完 62107 才能用证据代替 62108 的冰糕目标，不发冰糕。 |
| 火鸟岛救援和 62113 | 护盾能保护鸟巢，打断触手能让小啾在下一回合借出 `Storm_SingleAttack_Level3`。首领第一回合合击成功可躲潮水，否则追加既有群攻。使用原卡牌和效果结算，双人战斗移除单人提示与阵型字段。 |
| 63010 魔法的奥义 | 网页版在序章结束且 63001–63005 已交付时，允许向青龙交战报。记录 `fieldReport=1` 并沿用原奖励，同一任务只结算一次。没有借招也可继续。已接取旧任务的角色仍可按原有五位导师进度完成。 |
| 火鸟岛 62110、62112、62113、62115 | Web 旅程中救小啾必须打赢法阵 21。只将这次进度用于已接的 62112 击杀目标 40016，不再给战斗掉落。62110 由先获救的鸟同行，62113 可选同行者，62115 换放哨的鸟。单人新战斗沿用借招校验，按救援方式使用火神之怒、莽林狂舞、吸血幽灵或金灵遁空。招式占用一次行动，临时免魔力，使用原命中与伤害规则。快照不含 `firebirdSupport` 时沿用旧战斗，双人和副本不加招。 |
| 火鸟岛 62120 至 62122 | 完整救回两只鸟后，已接的 62120 沿用救小栗时打败绿色食蚁兽的记录，仅抵目标 40046。未完成救援的角色仍按原任务推进。查脚印与听树梢可互换，向伍迪报告时才记录 `signal`，决定哪只鸟在 62122 的傀儡首领 1 号（40114）战斗支援。与安格斯处的 `scout` 分开保存，不改之前的分工。主线交付仍核对任务和 NPC，支线、掉落和法术公式不变。 |
| 本地生成的 AI 伙伴 | Web 社交伙伴生成时由 `companionLessonDeck` 从本系课程 `content.learn` 中选可学牌，再由预设卡组规则检查卡牌等级。战宠扩展导入的 `Storm_AreaAttackWithStun_Level7` 缺 `requireLevel`，课程列为 35 级，不能进入 15 级伙伴的牌组。保留原卡数值、玩家快照、开场借牌与历史战报。 |
| 火鸟岛 62126 的净化 | Web 剧情分支依据原对白 S0161-L05。新访客在 28 号法阵以火鸟战士首领 40112 为任务目标时，沿用 62105 的控心火种及一次性 45 号护盾。护盾消耗、伤害、持续伤害和命中按既有规则。喊集火并点中火种时，自主伙伴只用可施放的单攻跟进。火种熄灭且首领活着就算救下，只写本任务的 `chiefFreed`。不触发击败信号或其他图鉴任务，原单场战胜结算仍按体力判定。旧法阵存档、同屏和副本不增设目标。 |
| 凤凰之影 62129 | Web 在火鸟岛 40021 原有单体点加入守护考验。预告和命中使用同一目标。先用原怪物牌池的 `Ice_SingleAttack_Level2`，没守住可再试 `Life_SingleAttack_Level2`。这两次脚本行动和导师借招按故事规则免魔力，仍走普通命中、抗性、护盾及伤害结算。可借 `Ice_IceGreatShield` 或 `Life_LifeGreatShield`，自带的适用单次减伤盾也可。只有玩家放置的减伤层在该次攻击中消耗且目标存活，下轮才可借 `Storm_SingleAttack_Level4_gold` 合击。仍需击败影子。旧战报无 `shadow` 标志时沿用旧行动。 |
| 追加喊话 | Web 营地与岛上适用法阵共享 `openingRoundPlans`。战斗控制器把上次施法和下一手选择关联到同一回合编号。玩家可取消或改选，正式出牌时才提交队伍指令。没有另加等待、魔力、赠牌或命中率。 |
| 火鸟传话 | Web 主线 62120 可选另一只鸟捎回信。只在火鸟岛本人追踪时打开指定台词，玩家回复后才记 62121 或 62127 自己的伍迪对话，62121、62122、62126 原有的交付条件仍有效。最后亲自向菲尼克斯道别。 |
| 普通 PvE 战斗演出 | 网页版的 `battle_presentation_core` 把招式名称和起手特效放在一起，保留技能原时长、受击、倒地与结算顺序。单独控制提示语和状态占用的队列时间。未修改战斗倍速选项、战斗逻辑时钟和战斗模拟器。 |
| 多人 PvE 与火鸟岛寻路 | 网页版演出与操作调整。同屏两位玩家的原法术照常播放，跟进动作使用同系短轨迹。火鸟岛 62109 后的单人队伍中，已见过的主角普通攻击可借用同一镜头。首次施法、结束回合的终局施法、借招、反射、强化和语言卡保留原表现。识别记录只在本次角色会话生效。状态提示和浮动数字能与下次出手重叠，事件、随机数、伤害和奖励顺序不变。火鸟岛沿用现有寻路和碰撞，熟路与帮鸟后分别按普通步行距离的 1.48 倍、1.85 倍推进，两者取其一。只对自动行走生效，不改战斗倍速及任务、掉落和语言学习记录。 |
| 同屏双人救援与 63000 | 网页版根据队长的实际进度指向烈火侦察兵、莫尼和寒冰侦察兵。两名角色各自出牌。邀请咕噜噜时使用既有救援动作领取队长的任务奖励，并检查双人队伍里的宠物席。另一位玩家可选择跟随，自己移动即可取消。 |
| 小火鸟同行 | 网页版在火鸟岛按本次到过的目的地和剩余路程安排三段相遇。扣除接近终点的路程，预计可操作时间至少为单选 3.5 秒、两次选择 4.8 秒。熟路顺风和坐骑都计入估算。错过可以下次再试，切角色、离岛或重载即重置。 |
| `config/Aries/Quests/quest_list.xml` 63014、62101–62109 | Web 首岛节奏调整。10–13 级的三段经验为 3000、3300、3600。安装目录时分别将一次性交付 62101、62103、62106 的经验 113 从 1300、1119、919 调至 2500、2200、1800。渡船 500 和其他交付计入对应段落。保留原始数据、等级下限、战斗掉落、仙豆与完成校验。预览和结算使用同一份运行时记录，已领取奖励不补发。 |
| `QuestProvider.lua` TryAccept/CanFinished；`QuestHelp.lua` Table_Add、Table_Add_Item；`QuestServerLogics.lua` Kill_Handler | 除14条教学任务外的未废除任务：击败、掉落检定、交谈和自定义目标写入同一存档。条件0按全部完成。网页战斗没有难度档，按困难（mode 2）计；mode 4以上不计。等级下限高于章节上限时降到上限。不执行对白脚本和变身 |
| `Database/globalstore.db.mem`；`combat_unit_core.js` 原stats映射 | 从已装备道具汇总HP/伤害/抗性/命中/暴击/起始魔力；139/140/141装备附加牌；167/170卡包容量/同卡上限 |
| `config/Aries/Others/globalstore.addonlevel.kids.xml` 的1912所在itemset | 原三档70/140/280仙豆及累计1/2/3%全系攻击，由导出数据驱动 |
| `config/Aries/Others/combatpet_levels.xml`；`CombatPet/CombatPetProvider.lua:439`、749 GetLevelInfo | 10136宠物原经验增量15/62/139/248、零基配置级别和满级显示；口粮17172的stat60提供300经验 |

本章刻意改编：紧凑地图、按任务串联、累计经验阈值、学习时机、固定出奇蛋结果、毕业后镇区尾声、浏览器教程。原PvE服务端的组队、限时、季节暴怒、付费、捕捉/宠物战斗不移植。消耗符文/变身奖励只作为收藏保留。完整逐项说明见 [adventure.md](adventure.md)。

补充效果：`card_server.lua:106` 的 `storm_charging_wards` 从Lua数据字面量导出，3138–3164的 `bCharging` 在PvE逐级替换93–97常驻印记并重置为2回合。模板文案虽称增加风暴受伤，其stats162是绝对抗性；原 `mob_server.lua:2096` 对kids怪物不读取该常驻stats，故本章不会自行增加3%伤害。效果状态、叠层、过期仍完整重现；PvP不启用此新增分支。

## WebP / Keepwork 云存档迭代（2026-09-17）

本轮未修改Lua对应的战斗、任务、奖励、装备、宠物、成长规则。新增 `adventure_media_core` 与 `adventure_cloud_core` 属于浏览器资源/存档协议，无原Lua公式映射。云端仍使用同一 `AdventureSave` 和 `restorePveBattle` 决定重演，时钟/UUID由IO层提供，不影响玩法随机流。SDK接口依据 `keepworkSDK/src/store/PersonalPageStore.{base,data,sync}.ts` 及 `src/core/keepworkSDK.{core,utils,pages}.ts` 核对；尤其避开store远端读失败时回退本地的行为。

### Kids 卡面文字布局（2026-09-17）

`script/kids/3DMapSystemApp/mcml/pe_item.lua` 的 `DrawCardMask` L1856–1902：以151×230卡面为基准，魔力点在(120,5)，描述在(18,142)。`view_adventure.js::spellFace` 与 `.spell-face` 按比例叠加文字，保留原图内印刷标题；去掉额外外框和重复卡名。HTML描述约束在卡面下方文字区以适应移动屏幕，文本仍使用本章效果摘要；未改战斗数值。

### 两个数字的含义

`pe_item.lua` L1873–1894：右上是stats[134]魔力消耗（114显示X），左中是stats[186]冷却回合，缺省0；不是两个不同单位的魔力消耗。`player_server.lua::CostPips` L2008–2095：kids本系超级魔力按2点扣费，异系按1点；卡面数字本身不按持有魔力球动态换算。UI补上左中冷却与悬停/卡包说明，未更改扣费逻辑。

### 2026-09-17：技能演出层

新增45张冒险卡的2D粒子/召唤演出，card key与`combat.json`中原XML `datafile`保持对应，并记录在`spell-effects.json`。使用现有cast/fizzle/damage/heal事件，不移植或修改Lua伤害、命中、魔力、AI公式；生成召唤图集是卡面意象改编，不是原3D演员/动画导出。

### 2026-09-18：装备查看与卸下

角色面板生命与超级魔力率直接复用 combat_formulas_core 的 baseMaxHp / applyHpStats / powerPipChanceByLevel，来源仍为 player_server.lua GetUpdatedMaxHP L1742起与 GetPowerPipChance L2137–2146。属性聚合和装备附加牌继续走 adventure_core::playerSpec，无新公式。新增卸下、对比与 UI 筛选属于浏览器交互补全；卸下卡包按现有 clampDeck 顺序裁剪，和原浏览器穿戴行为一致。

### 2026-09-18：宠物四卡位与成长改编

HP、魔力和卡牌效果继续复用现有Lua移植函数；独立宠物用同系玩家基础HP，不复制MagicHaqi另一套战斗数值。四阶段、学习等级、捕获、共享卡位附卡、饱食、回血、商店价格与50级冒险经验表均为本次网页玩法改编，数值集中在BalanceParams.adventure，不声称1:1移植原战宠规则。新增怪物目标选择使用现有validTargets，主角倒下后仍可攻击存活伙伴。

## 米酒葫芦（2026-09-18）

- 来源（相对 paraworld）：`script/apps/Aries/Desktop/MiJiuHuLu.lua` L326–389（GetObtainAwardState：1/15/30/60/90 分钟、严格大于时限、每日独立领取），L394–428（领取索引及在线时长核对）；`MiJiuHuLu.html` L332–482（五葫芦与可领取/未达到/已领取显示）。
- 对应 `adventure_checkin_core.js`：五档在线时长及每档每日领取，领取不重置其他葫芦的时间；原版 UpdataTime L159 有不足 120 秒直接返回的刷新门槛，网页每秒刷新，不移植该刷新门槛。
- 明确改编：奖励均简化为 100 奇豆，不提供会员奖或抽奖；网页只计可见游玩时间，北京时间零点重置，以本地存档记录。替代上一版“离线五分钟重复领取”设计。未接入服务器防作弊。

### 2026-09-19 卡包装备

- Item_CombatDeck.lua L89–124：卡包使用等级/学系为 stats[168]/[169]，不同于衣物137/138。对应 adventure_item_rules_core::equipmentRequirements，商城与穿戴共用。
- CombatCardDeckSubPage.lua L1163–1171：167总容量、170单卡容量；Database/globalstore.db.mem已导出21种口袋至shop-candidates.json。
- arena_server.lua L8080–8137：儿童版先检查法术拥有资格，再按口袋限制重复张数；网页全卡模式不再把保存的3份许可当成高级卡包最大张数。现有源卡包的学系上限均等于通用上限；不同值的学系额外上限仍未扩展。
- 保留网页未装备14/3兼容行为、顺序裁剪及奇豆商城价格，不将其描述为原服商店价格复刻。

### 2026-09-19 冒险角色自然恢复（网页改编）
角色脱战自然恢复使用 BalanceParams.adventure.heroRegenPerSecond，默认每秒最大生命值的 2%，50 秒可从空血回满。此为用户指定的网页冒险规则，不修改 Lua 战斗治疗公式。宠物保留每分钟 5% 的既有规则。

### 2026-09-24 副本世界暂停自然回血
`39000_BasicArena.lua` `On_AutoHeal` 在非战斗时读取 `world_info.allow_hp_recovery`；`WorldManager.lua` 将该项默认视为真，原世界表没有把实例世界写成 `false`。网页冒险按用户要求：`save.zone` 属于副本时，`tickCare` 不恢复主角和宠物生命（含离线经过的时间），饱食仍按在线规则扣减。离开副本后从当前生命继续岛屿回血，不补回副本内度过的时间。战斗中的治疗与失败/撤退保底生命不变。

### 2026-09-19 装备强化与任务63007

- `script/apps/Aries/Items/item.addonlevel.lua` L130–188：按 GSID 查询当前等级的累计属性、目标等级和对应材料需求；`adventure_upgrade_core.js` 保留此语义，不累加历级属性，不统一套用法杖数值。
- `script/apps/Aries/Combat/ServerObject/player_server.lua` L3434–3474：强化对应111全系攻击、151绝对攻击、159绝对抗性、101生命、196暴击、204韧性，六项进入已穿戴装备属性。
- `script/kids/3DMapSystemItem/ServerObject/PowerAPI_client.lua` L191–199：成功回复 SetItemAddonLevel 后触发79016；本地成功强化任意支持装备后触发。删除旧网页“只要已有强化装备就自动完成”的差异。背包强化不要求先穿戴。
- 本机原 XML 缺失，数据从相邻 HaqiCombatEmulator/data/kids/ruleset.json 的 addons 提取；其 manifest 与本项目已存源 XML SHA-256 均为 c6bf06c76180997bfcd5e18d959ab179089c0f3d43fc483cbfd492e3e20cfb8f。468个GSID按相同配置合为9组。scripts/import_upgrade_snapshot.mjs 强制检查来源哈希，常规 export_adventure.py 仍从原 XML 导出。
- 本次初版的 GSID 共用强化限制已由下方“完整强化窗口与实例”实现替代；原服接口、宝石操作及套装系统仍是独立范围。

### 2026-09-19：普通手牌与宠物卡分离
- player_server.lua `ShuffleFollowPetCards` L773–800：独立牌序和状态，全部宠物卡开战可选；kids 按实例 RNG 随机权重排序。
- `PrepareCard` L804–826、`GetCardsInHand` L829–853：普通卡最多 8 张；宠物卡单独返回，不参与补牌或卡包剩余计数。
- `HasCard` L5253–5267、`UseCard` L5332–5335 / L5379–5390：宠物卡使用 10000 偏移序号，成功消耗指定副本，失误不移入普通卡尾；JS 普通序号从 0 开始，对应宠物序号从 10000 开始。
- MyCards.lua `GetFollowPetCardItems2` L236 起：独立宠物选牌列表。网页用手牌下方按钮切换列表，复用主角魔力、目标、冷却和一回合一次行动规则。
- 用户明确无需兼容旧存档；不保留旧的宠物牌混入 fixedCards 的重演分支。新存档保存 petCards 起始规格，通过独立序号的决定序列重演。

### 2026-09-19 完整强化窗口与实例

- `Avatar_equip_upgrade.kids.html`：750×450桌面窗口、左侧装备/箭头/下一级累计属性/材料/强化按钮、右侧七分类及4×3分页。`Avatar_equip_upgrade.lua` L92–118 保留 GetProps 标签（原版固定防御也显示百分号，计算仍按绝对值）；L149–170 分类和10级以内自动选择1912；一次操作升一级，不增加概率、保护道具或替代材料。
- `Avatar_equipment_subpage.lua` L176–257：已穿戴与背包实例都可选择，满级实例不再列入，排除17233–17248魔法书。`script/kids/3DMapSystemItem/Item_CombatApparel.lua` L619–644：实例保存 serverdata.addlel，强化只改此字段，保留 gem.ins / gem.holecnt。
- `adventure_equipment_instances_core.js` 以本地 GUID 区分同款装备；穿戴 GUID 决定战斗和比较属性。旧 GSID 存档只将既有强化赋给第一件，不复制给所有同款；导入校验、云检查点、调试物品增减同步实例。
- `strengtheningCatalog` 补齐468件原定义（包括商城等级上限外装备），导入脚本核对原数据库及强化XML快照哈希。仅补充定义，不制造高阶装备售价。材料只有17213仙豆及17487祝福魔珠；魔珠说明保留原出处，未伪造尚未实现的原副本掉落。
- 15张原版UI纹理从 assets_manifest.txt 对应原始文件无损转为 WebP；缺失的115件图标整理为4张图集。19张资源均使用已上传且核验SHA-256及CORS的永久Keepwork CDN，保留原清单条目、哈希、裁剪和本地副本。
- 浏览器适配：手机单列，错误/成功为窗口内状态信息，键盘可操作；本地同步操作代替原 PowerAPI 服务回复，不冒充原服联网或服务端持久化。宝石镶嵌、装备继承是其他系统；本次仅保留其已有实例数据。

## 2026-09-20：儿童版宝石镶嵌与剥离

- `30042_SueSue_equipment_extend_panel.lua` L186–258：装备七分类、stat36孔位、26001–26699宝石和26701–26703镶嵌符；L304–347：stat35符加成和五档基础成功率100/80/60/40/25，上限100%。概率集中到BalanceParams.gems。
- `30042_SueSue_equipment_extend_bagpage.html` L46–154、L163–374：满槽只换同类、不允许同级/低级替换、替换需确认、命中限手镯/戒指、穿透限武器、武器和首饰属性限制。与panel.lua的kids类型过滤共同检查。孔数沿用kids stat36，不增加teen打孔系统。
- `30042_SueSue_equipment_extend_panel.html` L203–250：消费前确认，四级及以上要求100%；原奇豆检查是注释代码，本次不扣奇豆。`extend_panel.lua` L395–433：成功推进79017；失败降一级或一级消失。降级目标用原stat38。
- `30042_SueSue_equipment_cutgem_panel.html` L28–41、L89–119、L231–245：99%基础加固定1%（代码覆盖魔法星等级），实际100%；每颗一个17179调羹、检查背包堆叠上限。未引入VIP要求。
- `Item_CombatApparel.lua` L588–616：gem.ins / gem.holecnt附着GUID；保留强化等级。`player_server.lua` L3476–3488：仅已穿戴实例宝石属性加入角色与战斗。
- `scripts/export_adventure_gems.py` 从原Database/globalstore.db.mem导出104项至gems.json，记录原文件SHA-256；maxcopiesinstack索引依据paraworld.globalstore.lua L551。资源层加载，定义不硬编码到规则中。
- 服务端差异：`PowerItemManager.lua` L1696–1733转发EquipGem，仓库没有服务端随机实现。本地按客户端显示概率、seed+持久化gemSerial结算；失败保留装备原宝石并返回stat38低一级宝石，此为明确的本地结算适配，不声称原服服务端1:1。未接入原服背包、支付、宝石合成、新价格或新掉落。现有库存可直接使用；隔离验收页提供材料，不改玩家库存。

## 2026-09-20：原版训练点学习约束

- CombatSkillLearn.lua L173–239：选择本系exID或外系other_exID，本系课程免费，外系按froms消耗训练点；L495–531检查外系点数，L561–613检查战斗等级（-14）、学系（-18）及前置资格。
- Database/extendedcost.db.mem：脚本export_skill_learning.py解码纯数据，校验确定性的单资格奖励，导出105条thisClass/otherClass记录（exID、等级、前置卡牌、学系、费用），源SHA-256保存在chapter.skillLearning。未知条件不放开。
- 对应adventure_learning_core.js，核心保存与界面草稿共用skillLearningStatus。学习费用来自数据，不统一假设所有卡牌1点；没有学习配置的变体不再默认为一级可学。
- 原导师7Mentor.xml与服务端升级发点表缺失。网页发点采用BalanceParams.skillLearning.pointLevels的4/8/12/16/20/25/30/35/40/45/50，均1点；明确属于网页改编。未实现导师顺序菜单、任务课程全量及洗点接口。既有章节本系自动赠卡和旧存档已学资格保留。

## 魔法星 UI 与会员适配（2026-09-21）

`CombatMagicStarPage.lua` 的 SpecialList（0–10级）原值导入 `data/adventure/magic-star.json`，仅用于 UI 属性预览，不改变战斗公式。ExList/NeedInfo 对应 1290/1291/1292/1296/1297 奖励及门槛。用户要求将原版 M 值成长替换为剩余会员日历月数（向上取整，封顶10级），实现于 `adventure_magic_star_core.js`。每周仙豆按 SpecialList.weekly_money 做本地发放，区别于原版 MagicMoneyBox.lua 的后端兑换1658。

2026-09-23 起，Keepwork 会员到期日可自动兑换为魔豆（物品 984）：北京时间日历天数 × 10。这是网页规则，`extendedcost` 与原服魔豆充值都没有这条兑换。第一次从今天算到到期日，并把该到期日记在账号角色列表；之后只计算更晚的到期日，不从今天重算已兑过的天数。

## 休闲渔场（2026-09-22）

- `30388_CatchFish.lua` 渔网表：17113/1569、17346/1645、17347/1605、17348/1606、17349/1646、17465/1852、17466/1853、17467/1854。`absolutely_hit` 为真时不要求网住鱼影。
- 奖励不使用 `GetFish`。该函数的返回值只作为是否调用 `ItemManager.ExtendedCost` 的真值；实际获得物来自 `msg.obtains`。
- `extendedcost.db.mem` 中上述兑换的 `froms` 均为对应网×1，`pres` 为精力 `-19 >= 10`。`|` 分隔的 `otos` 为互斥分支，与 `ItemManager.GetExtendedCostTemplateOtosInMemory` 的拆分一致；本地在分支间等概率抽取，再按每项 `p/1000` 判定。客户端没有另存分支权重。
- 精力上限采用 `Player.GetStamina` 儿童版 `energy == 0` 分支的 100。药剂 17344/21130 回复100，17345/21131 回复200，超出上限不保留。17393/21134 含未识别前提 `-15`，不启用。
- 50366、50367、50368、50378、52202 是排行标记，只累加在角色存档，不进入背包，也不连接全服排行。50401 表示这网没有渔获。
- 海产 `esellprice` 为 0 且 `cansell` 为假，因此不开放卖给渔夫汉特。

## 米酒葫芦兑换数据（2026-09-21）

- `MiJiuHuLu.lua:GetObtainAwardState L326–389`：累计在线严格大于1/15/30/60/90分钟；普通及会员奖励独立标记，普通领取后才显示会员领取。
- `Database/extendedcost.db.mem:1802–1806` 导出至 `data/adventure/checkin.json`：普通仙豆100/120/140/160/180，及捕鱼网、精力值药剂、白色魔力晶石、抽奖铜币、自动战斗药丸。五个角色等级分组奖励完全相同。兑换表道具数量高于 `GetTip2` 的旧提示，以实际配置为准。
- `extendedcost:1801` 与 `MiJiuHuLu.lua:GetVipTip L260–278`：星级1–10额外仙豆150/160/170/180/190/200/220/240/260/300；星级沿用用户指定的会员剩余有效期映射。服务器日标记50321–50342改为角色存档中的claimed/vipClaimed，不作为背包物品。
- 原版幸运抽奖走 `paraworld.users.Lottery`，本地无权重与完整奖池，未伪造；日历签到是独立 `DailyCheckin` 活动，本次仍未接入。上述入口和道具未开放用途在界面明确说明。


## 2026-09-22：副本数据接入

原身份来自config/Aries/Scene/AriesGameWorlds.config.xml，竞技场位置、原四卡位来自WorldData/<name>.Arenas_Mobs.xml，怪物属性/随机牌池/sequence/gene/cardset来自mob_template。导出器复用globalstore.db.mem的GSID→法术键，保留来源哈希及原XML。沿用既有mob_server.lua L4759–5040的序列/基因/牌池实现，不新增伤害公式；怪物先手、未支持目标和技能阻断对应组。

二维坐标投影、近邻避让、路线、持久清怪和重开为Web规则。多怪奖励按各模板experience_pts和joybean_count累计（会员沿用逐怪ceil倍率），不把原宝箱/场景脚本当已实现。新检查点记录原怪物卡位，旧单怪检查点保持原行为；源码归档XML不写入检查点，避免开发/发布投影造成对比不一致。

### 2026-09-27：副本精力（stamina_cost）

- `arena_server.lua` L2076–2077 读取竞技场 `stamina_cost`；结算 L6035–6048：儿童版非 easy（或青年版任意难度）在 `dragon.stamina <= 0` 时标记 `InsufficientStamina` 并跳过物品掉落；有精力则记入 `stamina_costs`，L6784–6785 `PowerItemManager.CostStamina`（gsid -19）。
- 客户端提示 `MsgHandler.lua` InsufficientStamina：「你的精力值不足，无法得到这场战斗的战利品。」入口检查 L7700–7707 仅提示，不阻止开战。
- 上限：`Player.GetStamina` 儿童版非会员 100；魔法星能量>0 时 `100 + 10*mlel`（Web 暂用钓鱼同款上限 100）。
- **不是**「每天 N 次」计数器：可无限再战；无精力则无战利品。普通火岩洞等多数 arena 无 `stamina_cost`，刷怪不扣精力。
- Web：`adventure_stamina_core.js` + `settleEncounter`；与钓鱼共用 `save.stamina`（本地字段）；日历日切换补满。当前奖励面为经验+奇豆，精力不足时一并跳过（比原版「只跳过物品掉落、经验奇豆仍发」更严，因网页暂无副本物品掉落系统）。

- 2026-09-25 钓鱼多轮提竿与重量是 Web 趣味规则，不对应 Lua 公式。参数集中在 BalanceParams.fishing（独立于战斗 adventure 参数，避免影响旧战斗重演）。重量用 seed + 捕获序号 + 鱼种派生独立 RNG；原 ExtendedCost 的分支、奖励 RNG、消耗及概率均保持原样。

- 2026-09-25 用户要求钓鱼失误主要降低重量：新增 fishingPerformance（hits/rounds/mistakes）影响独立重量分布，手动至少命中一次不空手。场景自动捕鱼器的原空手分支有 99% 概率替换为同工具成功分支，总失败率约 0.14%；这是明确的 Web 规则覆盖，不能再声称新场景模式与 Lua 空手概率完全相同。成功分支的鱼种、数量、精力和标记仍走原导出表；旧调用保持原概率。参数集中于 BalanceParams.fishing。

2026-09-25宠物休息饱食：按用户新增的Web养成规则，未上阵收藏宠物每分钟恢复0.5饱食（BalanceParams.adventure.restingHungerPerMinute），不消耗口粮；非原服Lua移植。沿用tickCare的24小时上限、时钟回退保护和战斗暂停，原版战斗数值公式不变。

### 2026-09-25 唯一装备元数据

`script/kids/3DMapSystemApp/API/paraworld.globalstore.lua:545,551` 分别读取 Lua 模板 t[32] 的 maxcount 与 t[38] 的 maxcopiesinstack（Python 索引31/37）。导出遗漏已补齐；拥有上限1不等同于单堆上限1。历史重复唯一装备的最高强化合并、保留穿戴实例与返还多余镶嵌宝石是网页存档修复规则，不宣称原服提供此合成机制。未改动战斗公式。

## 2026-09-26：五系之敌与失败提示

补齐此前只有模板、未执行的dispel_school。对照card_server.lua L2514-2598：先进行命中随机判定，再弹出一个匹配卡牌学系的之敌；自然失误不扣魔力，通过命中则先扣魔力，再因之敌强制失误，不执行技能/冷却。mob_server.lua L3197-3200读取is_immune_to_dispel（true或字符串true），player_server.lua L4507-4510玩家始终不免疫。普通失误仍沿用既有卡牌移到尾部规则。

新冒险检查点dispelRulesVersion=1；旧检查点缺省0保持旧重演结果，不在恢复中途切换规则。PvP使用补齐后的判定。表现层在fizzle事件显示MISS并以被消费的具体名称展示“XX之敌破掉”。

| 2026-09-26 | kids 姿态同队加成 | `player_server.lua` 各 Get* 内 kids 分支：任一同侧单位持有 `storm_kids` → 全队暴击 +20（L2660-2686）且暴击伤害比 +0.2（GetStatsSum stat376 +200，L3621-3641）；`death_kids` → 全队韧性 +20（L2759-2784）、命中 +10（L2816-2840）、受到治疗 +30（L3045-3069）；`life_kids` → 全队穿透 +15（L2945-2969）。此前 JS 未移植 | `getCriticalStrike` / `getResilience` / `getHitChance` / `getSpellPenetration` / `getInputHealBoost` 增加 `arena` 参数并经 `stanceSibling` 判定；新增 `getCriticalStrikeDamageRatioBonus`（替代直接读 `caster.stats.critRatioBonus`），`combat_cards_core.js` 全部调用点同步。守护测试 `tests/stance_sibling.test.mjs` |
| 2026-09-26 | `SingleAttackWithPercent` 上限 | `card_server.lua` L3281-3290：上限按目标类型选 `damage_max_mob` / `damage_max_player`，此前 JS 只读 `damage_max_player` | `singleAttack` 的 `maxDamage` 按 `target.isMob` 选择；守护测试同上 |

## 2026-09-27：概率分析钩子

`tryCriticalStrike`、`tryDodge`、`rollFizzle`、`generatePip`增加可选`rng.probability`钩子，仅供隔离预测。依据分别为card_server.lua L1310-1338、L1397-1452、L2514-2560及player_server.lua L1980-2002。概率保留闭区间边界，例如0%暴击仍有1/1001、80准确率成功81/101。普通RNG无此方法，实战取样次数/顺序不变。未修改原伤害公式。

## 2026-09-27 kids赠礼资格

`ItemManager.lua` GetAllCanGiftItemGUIDs L5460–5492按cangift、包范围、强化和镶嵌筛选；`paraworld.globalstore.lua` L535–554定义t[24]类、t[34]可交易、t[38]堆叠、t[40]可赠送；`GenericTooltip.lua` L505–522定义stats[223]与实例绑定。新增export_gift_rules.py保留DB哈希，仅开放class18、可堆叠、cangift=true、绑定类型0的物品；实例装备/坐骑等未完整核验类型明确禁用。好感度、异性随机偏移和活动加成为网页改编，不宣称原版公式。

2026-09-27儿童版口粮：CombatPetFoodsPage.lua L138、L193列出17172/17185/17211；L272–293明确kids经验300/1200/2400，源数据库globalstore.db.mem stats[60]一致。导出器保留原始记录，自动食槽读取该值；饱食40/70/100和售价30/120/240奇豆是明确的Web改编，集中在BalanceParams.adventure.petFoodRules。无需移植teen分支高级口粮900经验。

## 2026-09-30：副本序章语言奖励（网页覆盖层）

本次语言buff并非原版Lua公式：BalanceParams.dungeonLanguage定义5秒开始窗口、20秒录音上限、每句1%、单项最高3%。当前18个故事各有三句，生命/攻击/防御各一句。createPveBattle创建完成英雄后增加生命上限并保持生命比例，向damagePct.all/resistPct.all各加奖励百分点，沿用原版伤害/抗性公式；怪物、宠物、其他伙伴与PvP均不加。战后按基础生命上限折算，退出副本删除记录。检查点冻结数值，重演核验；不修改combat_formulas_core.js。


## 2026-09-30：每日全局语言加成

更新此前副本序章奖励规则：BalanceParams.dailyLanguage每句1%、单项10%；dungeonLanguage仅保留5秒窗口、录音时限及旧检查点兼容。每日奖励是Web覆盖层，沿用原damagePct.all/resistPct.all/powerPipPct公式，生命保持比例，结算折回基础上限；不改原Lua公式。覆盖冒险PvE及红蘑菇赛场本方英雄，伙伴/对手与公开角色快照不含此加成。


## 2026-10-01：儿童版特殊卡牌效果

本节覆盖旧记录中冰封、替身守护、护盾转换及激怒“未支持”的状态，范围为当前kids导出的4类18张卡，不扩展teen内容。

- 冰封：`card_server.lua L5932–6041`。检查怪物 `is_immune_to_freeze`、自身/同伴防冰封回合；通常设置 `rounds+1` 与9回合防冰封，PvE玩家先手为 `rounds` 与8回合。附加27号全系盾。`player_server.lua L2465–2468`、`mob_server.lua L2081–2085`将抗性增加为 `100-(100-resist)*0.2`；不是直接从最终伤害减80个百分点。`card_server.lua L1915/L2082/L3467/L4621`受攻击或非零DOT段破冰，即使伤害被吸收也解除，防连续冰封不解除。`ValidateFreezeRounds`在行动轮开始递减。红蘑菇按原 `HaqiTown_RedMushroomArena_4v4.Arenas_Mobs.xml` 等配置启用同伴3回合临时保护。
- 守护：`card_server.lua L3916–4040`。自伤消耗死亡系护符和盾、计算绝对攻防及最终权重，忽略人物百分比攻防，无暴击/闪避；普通吸收盾可吸收，不触发反射。目标保留一个布尔守护标志，不叠层。`L6833–6857`在施法处理后检查倒下单位；`player_server.lua L187/L3760–3763`及`mob_server.lua L98/L2379–2383`规定kids复活2000生命，封顶最大生命，清除守护。它与2000/2100/2200/2300的自伤量分别计算。`arena_server.lua L8867–8878`拒绝宠物随从目标。DOT致死后受守护复活，当前被打断行动仍跳过。
- 转换：`card_server.lua L2355–2365`前检普通护盾及四档品质；没有对应盾时不掷命中、不扣魔力、不进冷却。`L6247–6266`的普通盾转换代码被原版注释，实际只依次尝试 `fromward+1000/+2000/+3000/+4000`，首个成功后追加基础 `toward`。因此只有基础盾时会施法/扣费但不转换，本地明确保留并在说明中解释，未擅自修正规则。
- 仇恨：`CombatThreatConfig.xml`的`singlefreeze=200`（抵抗也产生）、`conversepositiveward=200`，目标/其他怪物按既有20%溅射；守护使用`areaward=60`全体仇恨。新增数值、冰封保护/抗性及守护复活量集中在BalanceParams。
- 激怒：`card_server.lua L2442–2511`及`player_server.lua L1142–1149`要求同场存活怪物、允许激怒、等级区间、首领许可和难度条件，只允许一次。`mob_server.lua L1250–1279/L3923–3937/L4750–4755/L5231–5380`切换激怒属性/AI，重置AI轮数和上次血量，保留既有序列编号及kids身上状态。若新AI没有旧编号，对照`L4797/L4883`跳过序列进入后续AI，不能重新随机或崩溃。激怒切换与回满生命发生在命中判定之前，保留原时序；`CanCatchPet L1345+`拒绝已激怒怪物。
- `scripts/export_special_cards.py`解析原kids `EnrageStats.xml`（按组顺序覆盖）和`EnrageAICards.xml`，通过原物品缓存映射卡牌；输出在`data/adventure/combat.json`的`pve.enrage`，保留三个源文件SHA-256、21组属性、31套AI和79张引用卡。只在新版PvE构造时合并激怒牌库，不扩充开篇45张展示牌，重新导出应逐字节一致。

新PvE检查点和社交/红蘑菇战报记录 `specialCardRulesVersion=1`；缺失字段按0保留旧卡型行为，非法版本拒绝。该标志不替代原有数据哈希校验，旧PvP战报仍须匹配原数据集。运行中的冰封、守护、激怒状态通过种子与决定重演，不向云端增加临时战斗状态。复活沿用治疗事件播放，冰封抵抗、无法行动和激怒有中文反馈，状态可由AI观察。

覆盖审计：当前kids无Random、AreaControl、独立Revive卡模板，不从teen补造；Dead/Fizzle/PickPet是系统/客户端流程，CatchPet已有专属符文捕获结算。激怒的原服掉落和服务器奖励不在本次效果处理中新增。

## 2026-10-03：原版战力与怪物装备加成

- `Combat/main.lua GetGearScoreV2 L581–611`：战力=超级魔力率+五系最高 `(100+百分比攻击)*(1+固定攻击/100)` + `100/(1-五系平均百分比防御/100)*(1+五系平均固定防御/100)`，最后向上取整；五系仅fire/ice/storm/life/death。`Player/main.lua L4315–4325`默认使用V2。等级仅通过`Combat/main.lua GetPowerPipChance L1410–1440`提供超级魔力基础值，不另加等级分，不把生命/命中/暴击/卡组或临时光环加入公式。移植入口为`combat_formulas_core.js gearScoreV2`。
- 玩家输入复用`playerSpec`的已穿戴装备、强化、宝石、坐骑、套装、图腾及已验证魔法星加成。固定攻防151–166按`Combat/main.lua GetStats L1490–1515`映射；战斗装备规则升为`equipmentStatsVersion=2`，旧1/未标版仍忽略新增固定装备字段以保留校验和重演。
- 怪物评分用显式`power_pip_percent`，不加玩家等级魔力基础；属性转换和PvE统一使用`combat_power_core.js`，固定攻防沿用`mob_server.lua L1994–2005、L2096–2134`。旧检查点继续按原有怪物属性转换重演，新版接入固定攻防及平衡系属性。
- 野怪虚拟装备预算及距城市类地形85%–130%的目标比例是网页新增玩法，不冒充原版掉落装备或GSID。距离依据原始urban地类采样，不使用城市中心或聚落装饰。将预算转换为实际百分比攻击、防御、超级魔力率及生命加成，所有预算参数在BalanceParams.earth；原版裸属性基线战力200，近城市类地面目标不低于此值，默认目标最高10000。生命仍走原版基础公式，额外生命来自虚拟装备，战力评分本身不计生命。

## 2026-10-05：所有怪物开放符文捕捉

用户要求所有怪物都能捕捉，只区分难易。新战斗记录 `captureRulesVersion=1`：保留 `player_server.lua TryCatchPet L1081–1107` 的基础函数不变，网页覆盖层把基础概率除以 `max(1,目标最大生命/同系同等级kids基础生命)`，激怒目标再除以2，最终限制1%–95%。上下限和激怒倍率来自 `BalanceParams.adventure`。新规则使用种子 RNG.float 与最终概率比较；界面复用同一个函数显示百分比。原版强制概率仍参与基础计算，但不再允许把怪物锁成绝对不可抓。

新规则取消已拥有、同场已捕获、激怒和隐身的捕捉目标禁用，死亡目标仍不可抓。使用现有美术映射确认岛屿及副本怪物均能落到宠物收藏；重复捕捉仍转为已有宠物经验。没有版本号的旧战斗保留Lua整数抽样与原有目标限制，不改其随机数序列。


## 2026-10-06：网页原创60/70/80级岛屿

本次没有修改Lua移植公式。新增岛屿、居民、目录任务与12个怪物变体属于网页原创配置，非原版事实；怪物外观、法术池与AI模板来自既有儿童版岛屿数据。各变体的等级、生命、经验、奇豆由island-packs JSON明确覆盖，战斗仍走原引擎和BalanceParams。默认成长上限随内容包最高推荐等级扩展到80，新增经验门槛沿用既有adventure.xpGrowth累加；保留原50级门槛及Lua角色基础数值规则，未创设60/70/80级原版装备或卡牌。

## 2026-10-12：汉字卡网页附加规则

`hanzi_battle_core.js` 是网页原创规则，没有对应 Lua 来源，不修改原版公式。`combat_cards_core.useCard` 在成功执行原卡效果后触发随身字卡，每场最多3次；火/土各加3个百分点攻击/防御，水恢复3%自身最大生命（向上取整、满血截断）。参数来自 BalanceParams.hanzi，触发不消费随机数，失误/跳过不触发；字卡与参数随玩家战斗快照版本1重演。

## 2026-11-10 旧成长快照兼容修复

普通装备属性映射已支持151–166，但成长规则版本1/2的历史战斗不能因此追加绝对攻防。playerSpec显式保留旧版套装/图腾映射，版本3及新战斗仍走progressionStatEntry；未改变Lua数值公式。旧存档回放测试通过。

## 2026-12-21　火鸟岛多人演出和战况喊话

`battle_party_presentation_core.js` 的 `partyChain` 只作用于网页演出副本。独立施法者按同一回合内非反射的 cast 去重，满三位就可在火鸟岛提前采用全景。旧的 62109 门槛仍适用于人少的回合。主角已见过的普通对敌招式最多 840 ms，其他可跟进的施法最多 400 ms，再次使用或减少动态效果时继续遵循短时限。破盾、蓄力释放、抵挡各最多 160 ms，反击窗口最多 260 ms，保留受击顺序、飘字和完整战斗记录。首次展示、借招、终结回合主角的招式和特殊编舞保留原演出。本地双人、合作存档、演练场和 PvP 不套用这项新判断。

`island_squad_speech_core.js` 用已有的当回合预告、玩家选定的指令、当前演出血量和有效治疗量生成中英日韩短句。选牌与演出阶段分开处理，播到某次命中时不会用回合结束后的血量推断谁仍在场。伙伴回应只影响界面，实际选牌、目标合法性、治疗量与护盾结算仍由原战斗逻辑决定。上述均为 Web 界面行为，未调整 Lua 公式、随机序列、卡牌数据、存档格式或播放倍率。

`open_ring_controller.js` 在队友走向法阵时保留 `late_join` 的邀请语。收到 `ally_join` 时，营地和岛上均由战斗提示报出到场角色，不再为已入座的队员再抽一次请求加入的对白。不会改名额、出手顺序或 Lua 端入场规则。火鸟岛的继续集火与只剩首领分别检查上一回合的指令和画面已经显示的血量。其他伙伴替主角补满时，回应说明恢复量，不认领别人的治疗。
