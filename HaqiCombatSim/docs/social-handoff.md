# 哈奇 2D 社交玩法交接与优化清单

更新于 2026-12-20，已完成小队联盟、共同星岛、周末候船改约、岸边观战和双队重连留位。八端实测每队三人先开船，剩下两人上线报名后，一人切后台、一人断线，返港再集合时两人回来上船，八人通关。

**请在原工作区 `D:\work\HaqiWebTools` 开新会话。** 交接时 `main` 的 HEAD 和本地记录的 `origin/main` 都是 `5b5f064`。这些玩法还在工作区，`server/`、许多 JS、CSS、测试和说明仍未跟踪。只看提交历史、只导出 `git diff` 或重新克隆都会漏文件。先看 `git status --short --branch`，保留现有改动。未提交、未推送、未部署。

## 新会话可以直接用的任务

> 请先读 `HaqiCombatSim/docs/social-handoff.md` 和两级 AGENTS.md，在现有 main 工作区接着验证已经确认登船的队友在出发前断网、切号，或者最后时刻改主意的体验。重点看两队能否分清报名和实际上船人数，及时补位、继续或另约。保留自愿加入、拒绝和退出的选择。用独立客户端从游戏界面试玩，修复后给我中文实机 MP4。不要提交、推送或发布。

## 已做完的玩法

沿用原有 2D 角色扮演、卡牌战斗和岛屿探索，增加双人配合、异步共建、固定小队与跨队联航。主入口是 [Haqi.html](../Haqi.html)。中英文配合口令可以看图操作，开麦和输入自愿。

| 阶段 | 玩家现在能做什么 | 已验证的关键点 |
| --- | --- | --- |
| 初入营地 | 围绕咕噜噜做一个明确任务，选同行、说情或切磋，在寒冰战里分工 | 新建营地侦察兵训练战连续跳过四回合，敌人仍满血。AI 可支援，玩家要主动出招或明确指挥进攻 |
| 两人破阵 | 主攻报目标，守护报弱点，互传线索、换位出牌、击掌再战 | 双方都选对才能破盾，重赛需双方同意。双人破阵与主线战斗进度分开 |
| 固定搭档 | 约明天、共同养星愿花、离线留言、接完半幅星图、下载日历 | 两端错峰登录可完成接力。固定时段有游戏内提醒，日历需自行导入，关闭网页后没有系统推送 |
| 共同家园与访友 | 两人分别采集、挂星图、装扮星岛，按累计共建天数升级。双方同意后接待朋友，访客可点灯、送祝福、加岛友、回请 | 访客不能改家园或读信。岛友、冒险搭档、共同家园的权限各自独立 |
| 庆典与纪念册 | 两位岛主和来宾双向传星、共同点亮、留合影、互赠纪念星、约次日重聚 | 支持 3–10 人，实测过三人、四人。原成员可回看合影，旧合影不授予永久入岛权 |
| 固定小队 | 从合影建 3–4 人队，每天许愿和回应，三人完成点亮一天，每周任选三天拿章。晚到的心愿可次日补信、回谢 | 每账号每日两步各计一次星光，补信不重复加分。周一换图，累计成长保留 |
| 周末远征与星舟 | 12 点累计星光开远征，24、48 点延长合力时间。星鲸湾逆风、极光冰峡顺风、赤霞火山转 90°。每位实到船员带回一种装饰 | 12 件可混搭并署名，重复 2、5 份升级光效。每周精选首过双份，周勋章单独去重。支持约下周 |
| 星港与金鲸海域 | 从「魔法营地 → 小队 → 星港」自愿展示 30 分钟，互登星舟、互赠月贝／海风瓶／萤火灯，结成星港伙伴。两队各 3–4 人传航标、回应、点亮双塔 | 八人局必须等到 8/8。三对四时三人队首位接两份航标。观战者不能代答、点灯或中止已出海的联航 |
| 小队联盟与共同星岛 | 两队从伙伴册分开确认周末约航和结盟，分时修塔、装灯芯、挂星灯，赴约赢共同纪念星 | 每队两名不同账号同意才能结盟。两队各一人能点亮，也实测了两队各四人错峰建设下一座。重启后不保留停靠、报到和船位 |
| 周末候船 | 提前 15 分钟报到，可独自或跨队接力引鲸。还在路上可发五分钟信号。人数不够可提议改约 | 四加二只能等人或改约。对方拒绝后旧约仍有效，接受后只保留两位当事人的新确认。约航登船后掉线让出船位，四加三可开船 |
| 岸边观战与下一局 | 出海后上线也能看进度，分段助威，报名、撤回。船员挥手，结算或返港后发起下一局 | 观战不暴露答案，报名不代上船。实测七人通关后返回星港，由晚到的第八人亲自登船、开船并点亮最后一盏 |
| 双队等候和重连 | 两边各一人报名，切后台或掉线仍留名。营地出现带倒计时的上船提醒。已登船的伙伴最后 15 秒可多等 30 秒 | 新集合先留 45 秒，两队共享一次加时。重连不续时，退队、撤回或超时可放行。六人先出海，返港后补齐八人 |

## 已完成的第一期与后续优化

「未停靠」的队伍现在可以直接约下次、邀请结盟。玩法和数据边界见[小队联盟与共同星岛](partner-mail.md#小队联盟与共同星岛)。下一次优先跟进玩家已经登船、临开船前掉线的恢复体验。

### 小队联盟第一期验收路径

| 顺序 | 建议实现 | 通过条件 |
| --- | --- | --- |
| 1. 从伙伴册再约 | 在「未停靠」和联航结算页提供「约下次」。沿用北京时间周末时段，两队分开显示意向、确认人数和实际到场人数 | 甲队发起后下线，乙队稍后能接受、婉拒或改约。重启后保留有效答复，改期不沿用旧确认，不覆盖各自的队内预约 |
| 2. 自愿结盟 | 从已有星港伙伴发起独立的结盟邀请。首版只连两队，建议每队至少两名不同成员确认。个人仍可选择是否参加活动 | 互赠、赴约或通关都不会自动结盟。同名队伍按 ID 区分。可撤回、拒绝、退出，离队立即失去相应操作权。解盟不删原小队、星舟和已经获得的收藏 |
| 3. 共同星岛 | 先做一座分阶段变化的灯塔。甲队修塔身，乙队装灯芯，下周交换分工。先到的人能独立完成自己的一步，留一句预设短语给对方 | 一边只有一人在线也有事可做。另一队稍后能认出谁完成了哪一步、接着做并点亮。两队缺一不可，重复点击、跨日、重连都不重复发奖 |
| 4. 约好后出海 | 从预约卡直达集合，复用金鲸海域。点亮后的灯塔在港口可见，胜利后留下两队共同纪念并能反邀 | 预约不占座、不自动公开船或代人同意。两队各满三人才可开，七人和八人局都能完成。未结盟的两队仍能照常联航 |

**实机记录**　星雨看到海风小队未停靠，发出周六晚八点的邀约。晨曦次日上线回应。两队确认结盟后分时段修好灯塔。重启后灯塔与预约仍在、船仍未公开。双方主动赴约，八人通关。反邀后南风观战，星雨分别回应两位船员，七人通关。次周海风四人先修塔，萤火四人隔天接手，八人的留言都可以翻看。另测拒绝、改约、过期、同时提交和解盟。

### 后续优化，按玩家遇到的问题排

| 优先级 | 还要解决的问题 | 怎么判断有改善 |
| --- | --- | --- |
| 高 | **前 30 分钟缺少整段验证。** 以首次进场做 0–6 分钟目标引导、6–15 分钟双人配合、15–30 分钟再战或留下接力为试玩路线。无人在线时给可独立完成的准备任务，明确 AI 身份 | 找没看攻略的玩家，记录首次有效操作、第一次主动邀请或回应、第一次共同成功、再战接受和主动离开的位置。不要要求新人当天解锁周末内容 |
| 高 | **错峰和等待。** 已有引鲸、改约、观战报名和重连留位。继续看已登船者临开船掉线和改变主意的体验。把营地多条提醒按紧急程度收拢 | 看收到邀请后实际到场的比例、晚到成员次日收到回应的比例、观战后主动参战人数。检查真机日历导入和手机系统休眠后的恢复 |
| 中 | **收藏很快集齐。** 四人最快三趟集齐基础款。尝试轮换装扮主题、双队航海纪念、共同码头和新的大型海兽分工，再评估扩到三队 | 看满收藏后次周是否再来、是否愿意陪缺席者补跑、是否再次找同一队。已有玩法不要只靠增加材料数量延长 |
| 中 | **语言和付费仍需验证。** 把玩家刚用过的口令放进下次配合。先试船帆配色、港口主题、合影相框等可预览外观，注明概念测试 | 区分看图、实际输入和朗读。分开记录试装、主动收藏、表达购买意愿。先验证兴趣，组队、席位、回应、通关和基础奖励保持免费 |
| 上线前 | **耐久性和隐私。** 覆盖弱网、换设备、跨周、角色切换、多人争抢最后席位、旧库迁移、备份恢复和限频。核验网关负载、移动设备表现及正式账号流程 | 用隔离数据演练故障恢复。确认旧身份不能继续写入，奖励只发一次，公开船只不泄露成员资料和私信。未经授权不接入真实用户或对外发布 |

评估留存时，分开看「次日原搭档再次共同成功」「次周同一小队至少三位原成员再合作」「次周同两队再次联航」。分别以首次成功的搭档、小队、队伍对为分母，只统计已走完观察期的样本。自动化测试角色不进入真人统计。当前没有真人留存提升或付费转化的结论。

## 新会话改代码时从哪里入手

以下相对路径以 `HaqiCombatSim/` 为根。先读[仓库约定](../../AGENTS.md)、[子项目约定](../AGENTS.md)、[架构图](architecture.md)、[社交规则与数据边界](partner-mail.md)。修改界面前读 [GUI 规范](gui-style-guide.md)。开发和复测流程见 [haqi-rsi](../.github/skills/haqi-rsi/SKILL.md) 与 [haqi-player-qa](../.github/skills/haqi-player-qa/SKILL.md)。

| 任务 | 现有代码与可复用部分 |
| --- | --- |
| 伙伴册、回访入口 | [星港视图](../js/views/adventure/view_squad_harbor.js) 的 `bookPage`、[小队入口](../js/views/adventure/view_island_squad.js)、[跨队状态校验](../js/island_harbor_core.js) 的 `harborNotice` |
| 联盟与共同星岛 | [网关](../server/island_alliance.mjs) 校验双方关系、签名和周纪念，[客户端校验](../js/island_alliance_core.js)、[邀约和共建视图](../js/views/adventure/view_harbor_alliance.js)、[灯塔](../js/views/adventure/view_beacon_art.js) |
| 候船与改约 | [网关](../server/island_waiting.mjs) 保存接力进度、五分钟信号和待答复时间，[候船视图](../js/views/adventure/view_harbor_waiting.js) 和[登船视图](../js/views/adventure/view_harbor_raid.js) 按原约与当前船位切换 |
| 岸边与下一局 | [联航](../server/island_fleet.mjs) 用角色、账号和当次小队席位保留报名，出发前的登船名单仍核验当前连接。[客户端](../js/island_harbor_core.js) 只读允许显示的字段，[观战视图](../js/views/adventure/view_harbor_watch.js) 供海上、结算和返港共用。[营地](../js/views/adventure/view_camp_duet.js) 从[串门轮询](../js/social/island_visits.js) 读取剩余秒数 |
| 预约和共建 | [队内预约](../server/island_voyage.mjs) 的 `openSchedule`、[日历](../js/partner_reminder_core.js)、[搭档共建](../server/partner_home.mjs)。复用交互与去重方式，跨队另存双方关系、确认和贡献 |
| 联机与权限 | [客户端同步](../js/social/island_visits.js) → [网关扩展](../server/partner_mailbox.mjs) → [角色与互访](../server/island_visits.mjs) → [小队](../server/island_squad.mjs) → [星港](../server/island_harbor.mjs)／[联航](../server/island_fleet.mjs) |
| 界面和图形 | [双队挑战](../js/views/adventure/view_harbor_raid.js)、[双船场景](../js/views/adventure/view_harbor_sky.js)、[星港样式](../css/squad-harbor.css)。保留手动移灯、减弱动态效果和中英日韩界面 |

服务端以已入队身份和实际连接校验操作。现有 `harbor_bonds` 保存伙伴与共同胜场，伙伴册只展示最近八队。联盟资格与约定应独立查询，不能依赖这八行。停靠、访客、航程是临时状态，重启后清空。长期建设和预约要写入 SQLite，按队伍对、活动和参与者去重。别把客户端点灯时机或双人破阵的本地判定当作可交易奖励的依据。设计参考在本机 `D:\work\learn\redblobgames\docs\多人与同步\群组与队伍.md`。

## 如何复跑和看证据

第一期跨日约航和两局实测约 281 秒，次周四人一批错峰共建约 82 秒。候船和改约实测约 301 秒。本轮七人先出海、第八人上线观战、报名和再战约 211 秒。萤火小队为星雨、小满、小禾、南风，海风小队为晨曦、海盐、云朵、阿澈。使用本机 HaqiGameServerLite `b59fe48`、测试身份、真实 HTTP／WebSocket／SQLite、八个独立 Chromium 会话与模拟北京时间。录制时页面和联机错误均为零。

以下 PowerShell 命令适用于本机现有缓存和 Node.js 24。前两条测试命令是定向回归。八端场景从既有界面存好的伙伴关系、周日返港现场复制隔离库。

```powershell
Set-Location -LiteralPath 'D:\work\HaqiWebTools\HaqiCombatSim'
git status --short --branch
$qa = '.cache/rsi/duet-1219'
$env:HAQI_SERVER_SOURCE = (Resolve-Path "$qa/server").Path
$env:HAQI_PLAYWRIGHT = "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
$env:HAQI_BROWSER_PATH = "$env:LOCALAPPDATA/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe"
node --test --test-concurrency=1 tests/island*.test.mjs tests/partner_mailbox_server.test.mjs
node --test tests/squad_mail_browser.test.mjs
$env:OCT_SHOTS = 'octNext-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
node "$qa/octIslandRun.mjs"
$env:OCT_SHOTS = 'octWeek-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
node "$qa/octWeekRun.mjs"
$env:OCT_SHOTS = 'octWait-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
node "$qa/octWaitRun.mjs"
$env:OCT_SHOTS = 'octWatch-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
node "$qa/octWatchRun.mjs"
```

- **八端脚本**　旧场景仍可用 `octRunTwo.mjs` 复跑。`octBondRun.mjs` 从 `octState/` 的两支小队经界面互赠，`octIslandRun.mjs` 调用 `octIslandSteps.mjs`、`octIslandSail.mjs` 复现约航建塔和两局联航。`octWeekRun.mjs` 与 `octEdgeRun.mjs` 分别验证跨周与过期、解盟。新的样本需更新本机脚本中的来源路径，不要直接写入成功状态。
- **双队重连录像**　本机 `.cache/rsi/2026-12-21/haqi-crew-minute.mp4` 是一分钟精华。`haqi-crew-return.mp4` 从 00:10 看两位迟到者，00:53 看南风返回，01:13 看加时，01:19 看阿澈重新登录。八端同屏版 `haqi-crew-return-eight.mp4` 从 01:06 看返港名单，01:23 看南风切回游戏，01:43 看加时，02:44 看第八盏。
- **双队重连复跑**　本机 `octCrewRun.mjs` 调用 `octCrewSteps.mjs`。`octCrewBefore.log` 里原版阿澈重连后仅剩一人报名。`octCrewFinal.log` 对照 `lateOffline 0 0`、两次 `screen Late`、`life freeze hidden`、`life resume hidden`、`reconnect 7 2` 与 `eightWon`。南风使用独立 Chromium 浏览器并切到另一标签页，禁用本次自动化强制聚焦，核对冻结前后计时器读数相同。阿澈实际关闭游戏页，重开页面登录同一角色。保留原网关且不写入游戏结果。最后 15 秒的加时要按正常速度跑。定向验证用 `node --test --test-name-pattern="观战|报名者从后台" tests/partner_mailbox_server.test.mjs tests/island_visits.test.mjs`。
- **单人迟到录像**　本机 `.cache/rsi/2026-12-21/haqi-spectator.mp4` 从 00:09 看阿澈开船后进场，00:21 看报名，00:58 看返港，01:10 他亲自上船。`haqi-spectator-eight.mp4` 是八路同步录像，右侧大画面为阿澈。开场显示未上线，01:42 看队友等他登船，02:21 看最后一盏。
- **观战复跑**　`octWatchRun.mjs` 保留七个页面与原网关，在七人实际进入传航标阶段、确认阿澈尚无登录记录后，才创建第八页。查看 `octWatchRecord.log` 的 `fleetStart`、`lateOffline 0` 和 `screen Late 7` 顺序。旧版在 `octWatchBefore`，初测在 `octWatchTrial`，修复第三队邀请覆盖报名后的复测在 `octWatchAfter`。用 `node --test --test-name-pattern="观战" tests/partner_mailbox_server.test.mjs` 复查第三队邀请、超时与断线。
- **候船录像**　本机 `.cache/rsi/2026-12-21/haqi-weekend-wait.mp4` 从 00:05 看引鲸，00:42 看四加二协商改约，01:24 看临时下船，01:36 看三人队回应两次。`haqi-weekend-eight.mp4` 是次周六八端同屏，02:21 看阿澈点亮最后一盏。
- **断开再退队**　`haqi-weekend-rejoin.mp4` 从 00:12 看断线，00:18 看重连后退出，余下七人顺利出海。约航登船前后的确认、报到和船位分别保存，勿将一项当作另外两项的授权。
- **候船复测**　`octWaitRun.mjs` 从已经约好周日晚八点的两个小队开始。`--quick` 分支实际关闭第八个页面，常规录制分支主动下船后观战再加入。`octExpiryRun.mjs --quick --norecord` 验证独自接力和原约到期后再收邀请。`octRejoinRun.mjs --quick` 复查重连后直接退出小队。
- **第一期录像**　本机 `.cache/rsi/2026-12-21/haqi-star-isle.mp4` 从 00:21 看两人隔天接力，从 01:31 看次周八人错峰。`haqi-alliance-eight.mp4` 从 01:23 看八端等待最后一盏，01:49 看星雨接两份航标。
- **本机依赖**　`.cache/` 被 Git 忽略，脚本中有本机绝对路径。缓存缺失时先按 [本机启动说明](partner-mail.md#本机启动) 恢复网关，再经真实游戏流程重建测试队伍。纯前端预览无法验证跨队持久化。工作站上次未找到 RSI 监督服务，手动实测未计入全天验收，也未发群。
- **证据索引**　[12 月 19 日开发日志](devlog/devlog_2026-12-19.md) 记录开场到固定小队，[12 月 20 日开发日志](devlog/devlog_2026-12-20.md) 记录信箱到星港，[QA 报告](qa-report.md) 记录验证边界。本机 `.cache/rsi/2026-12-21/` 下的 `haqi-star-harbor.mp4` 第 42–52 秒是八人合力，`haqi-star-harbor-extended.mp4` 从 01:47 起看反邀和三对四。测试库、会话数据和凭据不要提交或外发。
