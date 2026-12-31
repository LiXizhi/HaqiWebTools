# HaqiCombatSim — 技术架构

## 架构图

[双人邀请试验的同源服务及真机验收步骤](invite-test.md)。浏览器只从当前页面读取六位会合码，受邀者确认后才敲门。服务进程保管当前席位，已确认的次日相约另存于非公开目录。受限邀请服务可显式加载逐项核验过的官方 WebP 快照，给网页标注同站图片通道。缓存按清单地址精确匹配，不接受客户端指定的回源地址。SDK、个人头像与音频沿用各自的加载规则。

[搭档信箱、相约提醒、共同家园与星岛互访的运行方式和数据边界](partner-mail.md)

> 2026-11-18 前端架构模块化续接：控制器 DOM 剥离、`app_bus` 事件总线启用、`commitSave` 统一存档提交、`scene_renderer` 按 pass 拆分、`adventure_app` 业务抽离、动作处理注册表化（由 `tests/architecture_boundaries.test.mjs` 守卫）。

```mermaid
flowchart TB
    Edge["获准的同机 HTTPS 网关"] --> Invite["invite_host · 本机回环端口"]
    Invite --> Preview["构建快照 · Haqi.html 和运行数据"]
    Invite --> Rooms["同源 POST · roam_rooms / tide_rooms"]
    Rooms --> Plans["roam_calendar · 双方同意的约定"]
    Preview --> Entry
    Entry["HTML 入口 (Haqi / HaqiCombatSim / HomeBuildingDemo / HaqiPromo)"] --> App["装配层 (adventure_app / app / promo/promo_app / prologue/prologue_app)"]
    App --> BusSvc["共享总线与服务 (adventure/app_bus · app_services · session_state 切片)"]
    App --> Ctrl["领域控制器与独立域 (adventure/* · membership_controller · home/* · social/* · earth/* · pets/* · learning/* · hanzi/* · photo_head/* · prologue/* · promo/* · audio/*)"]
    Ctrl --> Trail["星愿寻宝 (learning/star_trail)"]
    Ctrl --> Field["adventure/wildlife_controller · 世界内单人寻迹、存照与随行"]
    Field --> Tracks["wildlife_core · 栖息地、日期、运动与手帐择优"]
    Field --> Wake["skywhale_controller · 行走途中出现、偏航、安家与返回原路"]
    Wake --> WakeCore["skywhale_core · 记忆、航线、风环、落点和单次结算"]
    Wake --> WakeView["view_skywhale / view_skywhale_flight · 现场、穿云、卡片"]
    WakeView --> Pod["skywhale_art · 动态云鲸与鲸群"]
    Field --> WakeSave["wildlife_save_core · 历史落点与同岛校验"]
    WakeSave --> WakeCore
    WakeSocial["social/roam · 双方到场才显示"] --> Pod
    WakeSocial --> WakeRoom["roam_core · 邀请、会合、看到的外观与自愿问答"]
    WakeCore --> Song["whalesong_core · 本地动物、地标、远处回应、快门与次日回声"]
    WakeView --> SongView["view_whalesong · 现场、双影与三重唱"]
    SongView --> SongArt["whalesong_art · 两处场景、伴唱与明信片"]
    SongView --> Song
    WakeSave --> Song
    Song --> Revisit["wildlife_core / weather_trails_core · 开花地点、特写、岔路"]
    Wake --> Brook["brook_core · 同岛两岸、承诺、搁浅与恢复"]
    Brook --> Leaves["brook_board_core · 水道、浮叶、亮种及放船校验"]
    WakeView --> Banks["view_brook / view_brook_board · 线索、拨叶、靠岸和入雾"]
    Banks --> Leaves
    Banks --> WaterArt["brook_art · 小舟、倒流瀑布、花岛、彩虹花瀑"]
    WakeSocial --> WaterArt
    WakeSave --> Brook
    Brook --> Moor["lantern_core · 旧船、再出航、场景与流光"]
    Moor --> Flight["starflight_core · 旧友、留景、两程星图与命中"]
    Moor --> Pool["starwake_core · 收星、分岛续步、异景汇合与动物送星"]
    PoolView["view_starwake · 灯位、去处与沉石"] --> Pool
    PoolView --> PoolArt["starwake_art · 星枝鹿、浮莲与鹿背月岛"]
    Pool --> Petal["firefly_core · 余灯、风线、花期与花露"]
    Lamp --> Thread["view_firefly · 拖动、试飞、种花与疾风"]
    Thread --> Petal
    Thread --> GardenArt["firefly_art · 灯蛾、月蝶、花园和花海"]
    WakeSave --> Petal
    WakeSocial --> GardenArt
    Lamp --> PoolView
    WakeSave --> Pool
    WakeSocial --> PoolArt
    FlightView["view_starflight · 试瞄与飞行"] --> Flight
    FlightView --> SkyArt["starflight_art · 风与星景"]
    Moor --> Dive["lantern_dive_core · 气量、潮声、寻宝与护送承诺"]
    Dive --> Ray["ray_core · 小鳐习性、可达性、暗流航线与每步余气"]
    WakeSave --> Moor
    Moor --> Revisit
    Moor --> Lamp["lantern_controller / view_lantern · 路遇与回到原路"]
    Lamp --> Lights["lantern_art · 浅滩和深水"]
    Lamp --> Escort["view_star_ray · 预览、辨洞、滑翔与两岸"]
    Escort --> Ray
    Lights --> RayArt["star_ray_art · 三种星帆鳐与团聚"]
    Lights --> SkyArt
    Escort --> RayArt
    Moor --> WakeRoom
    WakeSocial --> Lights
    Revisit --> Brook
    Revisit --> SongRelay["weather_relay_core · 下一站与承诺一致"]
    Field --> Weather["adventure/weather_trails_controller · 实际步行距离、可选改道和原路返回"]
    Weather --> Roads["weather_trails_core · 选址、里程、异日地标、自然手帐近路"]
    Weather --> RunUI["view_weather_trails / view_weather_run · 天气、操作、风险选择与奇景回看"]
    RunUI --> RunCore["weather_run_core · 时机、滑翔和循光规则"]
    Roads --> RelayRules["weather_relay_core · 按选择预告落点、异地传递与珍藏"]
    RunUI --> Valley["view_weather_relay / view_relay_run · 来物与山谷操作"]
    Valley --> ValleyCore["relay_run_core · 棋盘、体力、摘星与折返"]
    Valley --> RelayRules
    Valley --> RelayArt["relay_art / relay_run_art · 地图徽章、双地标卡、山谷"]
    RunUI --> Clouds["weather_art / weather_scenery / weather_run_art · Canvas 现场、地标和双语纪念卡"]
    Roads --> Tracks
    Weather --> FieldStore
    Field --> FieldView["view_wildlife / wildlife_art / wildlife_landscape · 地面踪迹、抓拍、双语明信片"]
    FieldView --> Captions["wildlife_notes_core · 地点与照料短句"]
    Field --> FieldStore["commitSave · 角色记录分片 wildlife · wildlife_save_core 校验"]
    Ctrl --> Roam["social/roam · 原地图分头探索、邀请和次日赴约"]
    Roam -->|同源请求| RoamRooms["roam_rooms · 双方确认、实时位置与协作"]
    RoamRooms --> RoamCalendar["roam_calendar · 本机约定、藏信与回访进度"]
    RoamRooms --> RoamRules["roam_core / roam_promise_core · 约定与重访"]
    RoamRules --> RoamGifts["roam_gift_core · 来客、各自的踪迹与会合位置"]
    Roam --> RoamArt["roam_art / roam_gift_art · 地图绘本、信物和双心圈"]
    RoamArt -->|共用会合规则| RoamGifts
    Ctrl --> Spring["social/echo_spring · 并肩、轮流与双角色输入、身份与距离核对、营地相约与跨日回访"]
    Spring --> EchoRules["echo_spring_core · 交接、双向线索、暗号同意"]
    EchoRules --> EchoLetter["echo_letter_core · 藏信、追问、回信、换位，仅当次保留"]
    EchoRules --> EchoSide["echo_side_core · 两侧动作、私有遮罩、独立等候、改约与点亮"]
    EchoSide --> EchoDiscovery["echo_discovery_core · 两片线索、对方选路、唤醒与回礼"]
    EchoDiscovery --> EchoDay["echo_day_core · 设备日历、已完成路线、六位访客轮换"]
    EchoSide --> EchoGift["echo_gift_core · 读取约定、交换方向和次数、双人猜测与再约"]
    EchoSide --> EchoPaper["echo_pocket_core · 第二层纸包、两条线索、两侧各寄给对方的小秘密"]
    EchoPaper --> EchoGift
    Spring --> EchoPaper
    Spring --> EchoMemories["echo_memory_core · 取出已完成的经历、核对地点和动作、换人选天气"]
    EchoRules --> EchoMemories
    EchoSide --> EchoMemories
    EchoPaper --> EchoMemories
    Spring --> EchoAnswers["echo_answer_core · 收件座位、信物与心愿、合力解困、重走结局"]
    EchoRules --> EchoAnswers
    EchoSide --> EchoAnswers
    EchoPaper -->|校验回信、结局与脚印| EchoAnswers
    EchoAnswers --> EchoMemories
    EchoAnswers --> EchoDay
    EchoAnswers --> EchoDetails["echo_detail_core · 选细节和理由、猜想、结局后轮流寻迹"]
    EchoDetails --> EchoMemories
    EchoDetails --> EchoClues["echo_clue_core · 两种线索交叉核对来客和来意"]
    EchoDetails --> EchoTeam["echo_team_core · 借力、守护、同意、重逢"]
    EchoAnswers --> EchoCross["echo_cross_core · 两段往事、接星、提议、理由与兑现"]
    EchoRules --> EchoCross
    EchoSide -->|报拍与直接回答| EchoCross
    Spring --> EchoCross
    Spring -->|识别发现和猜想的发言| EchoLeaf
    Spring -->|逐拍演出时长| EchoPace
    Spring --> EchoWords["echo_spring_phrases · 短句、翻译和图标"]
    EchoWords --> EchoGuestWords["echo_guest_phrases · 两条线索、解释初猜、提议、回想与邀约"]
    EchoWords --> EchoLeafWords["echo_leaf_phrases · 问发现、说猜想、追问理由和报篮子"]
    EchoWords --> EchoHeartWords["echo_heart_phrases · 互猜、回应和再约"]
    EchoCross --> EchoMemories
    EchoCross --> EchoPast
    EchoCross --> EchoPace["echo_pace_core · 两路拍数、轮流接星、等待迹象和分工问答"]
    EchoCross --> EchoLeaf["echo_leaf_core · 分配选项、分别藏好、主动分享与再传判断"]
    EchoCross --> EchoGuest["echo_guest_core · 地点和声音、分席推理、共同帮法及回礼校验"]
    EchoLeaf --> EchoGuest
    EchoGuest --> EchoGuestStories["echo_guest_stories_core · 观察的三种含义、当场反馈和回礼"]
    EchoLeaf --> EchoLeafStories["echo_leaf_stories_core · 观察、物品、篮子与小鼠的回应"]
    EchoLeaf -->|取路线末拍| EchoPace
    EchoCross --> EchoHeart["echo_heart_core · 重逢时互猜、改猜与本人揭晓"]
    EchoHeart -->|还原当时的预判| EchoPace
    EchoPace --> EchoWait["echo_wait_core · 迹象、预判、重逢变化与两人动作"]
    EchoAnswers --> EchoPast["echo_keepsake_core · 首次与近期约定、旧事和新发现"]
    EchoDetails --> EchoPast
    EchoTeam --> EchoPast
    EchoPast --> EchoClues
    EchoPast --> EchoWish
    EchoRules --> EchoWish["echo_wish_core · 天气、两人分选先后、追问理由"]
    EchoDetails --> EchoWish
    EchoTeam --> EchoWish
    EchoMemories --> EchoDay
    EchoMemories --> EchoGift
    EchoDay -->|同屏角色隔离| EchoMoments["本机 echo-moments · 四种经历各留最近一次"]
    EchoDay -->|同屏角色隔离| EchoMail["本机 echo-paper · 已拆玩具、定日纸包、回忆礼物、两侧回信、结局、脚印和每位伙伴最多四段约定、十二对往事各一份约定"]
    Spring --> EchoGift
    EchoGift --> EchoDay
    EchoGift -->|按本机角色| EchoTrail["echo-trails · 最近一次未揭晓的赴约礼物、下次分工、每种礼物上次结局"]
    Spring --> EchoDay
    EchoDay -->|同屏角色隔离| EchoShelf["本机 echo-day · 一条双方确认的约定与当时的礼物 / echo-book · 足迹与每位访客的上次礼物"]
    Spring --> EchoPanel["view_echo_spring · 座位、两侧操作区、双指触点、私密交接与短句"]
    Spring -->|营地玩具实时位置| EchoPass["frame_context / echo_spring_art · 倒影、叶船、叶信与星桥"]
    EchoPass --> EchoVisitor["echo_discovery_art · 线索、六种访客、回礼与到期星桥"]
    EchoPanel --> EchoGiftView["echo_gift_view · 分工、问答、改猜和揭晓"]
    EchoPass --> EchoGiftArt["echo_gift_art · 足迹、光点与水滴、花与轮子"]
    EchoPass --> EchoPaperArt["echo_pocket_art · 双扣封套、八种纸玩具、收件人颜色"]
    EchoPanel --> EchoPaperView["echo_pocket_view · 转头遮挡、留言预览、两人猜测和收件"]
    EchoPanel --> EchoMemoryView["echo_memory_view · 选回忆、重提往事、分别提示两边的选择"]
    EchoPass --> EchoMemoryArt["echo_memory_art · 原地标上的四种奇景、天气、旧纸玩具与同行访客"]
    EchoPanel --> EchoAnswerView["echo_answer_view · 写信、读信、两侧分工和再约"]
    EchoAnswerView --> EchoCrossView["echo_cross_view · 两侧提示与十二种相遇"]
    EchoPanel -->|察看与翻理由| EchoCrossView
    EchoPanel --> EchoWords
    EchoPanel -->|选项图标| EchoLeafView
    EchoCrossView --> EchoGuestView["echo_guest_view · 足迹表、两席推想和帮法"]
    EchoCrossView --> EchoLeafView["echo_leaf_view · 分席选项、发言提示和落点说明"]
    EchoLeafView --> EchoLeaf
    EchoLeafView --> EchoLeafStories
    EchoLeafView --> EchoPace
    EchoCrossView --> EchoHeartView["echo_heart_view · 候选理由、猜想和揭晓后的回话"]
    EchoHeartView --> EchoHeart
    EchoHeartView --> EchoWords
    EchoCrossView --> EchoPace
    EchoCrossView -->|还原原话编号| EchoCross
    EchoCrossView --> EchoReason["echo_reason_core · 按当时的提议和理由选择回应"]
    EchoAnswerView --> EchoDetailView["echo_detail_view · 回忆选项、提示、猜想与寻迹分工"]
    EchoPass --> EchoAnswerArt["echo_answer_art · 旧礼物、信物、两人解困与四种结局"]
    EchoPass --> EchoDetailArt["echo_detail_art · 封印、叶丛线索与六位伙伴"]
    EchoDetailArt --> EchoCrossArt["echo_cross_art · 往事、星星落点、两次帮忙和猜心纸片"]
    EchoCrossArt --> EchoPaceArt["echo_pace_art · 路线、逐拍传星和回应图案"]
    EchoLeafArt --> EchoGuestArt["echo_guest_art · 伙伴登场、接物和重逢礼物"]
    EchoCrossArt -->|末拍后展示两岸物品| EchoLeafArt["echo_leaf_art · 小黄鼠、两个篮子与停留或再传"]
    EchoLeafArt --> EchoLeaf
    EchoLeafArt --> EchoLeafStories
    EchoPaceArt --> EchoPace
    EchoDetailArt --> EchoTeamArt["echo_team_art · 借力、成长与来访"]
    EchoTeamArt --> EchoWishArt["echo_wish_art · 当初、现在和两人的先后"]
    EchoWishArt --> EchoPastArt["echo_keepsake_art · 六种新线索和十二件事"]
    EchoWishArt --> EchoPast
    EchoLetter -->|只传当前可见的藏点与尝试| EchoPass
    Spring -->|双方同意后| EchoSign["本机角色或排序角色对 · 光纹、次数、共同完成"]
    EchoPanel -->|单角色可见正文，仅遇见| EchoTree["WordTree"]
    Ctrl --> CampLamp["camp_lantern_core · 读取营地任务、开场战绩与角色留灯记录"]
    CampLamp --> CampView["hud_view_model / view_camp_lantern · 当前目标、场景邀约和纪念品"]
    Loop -->|按当前视野定位| CampView
    CampView -->|玩家点选来客和人数| Trail
    Trail -->|完成访客委托，核对路线与到访次数| CampLamp
    CampLamp -->|camp-lantern 动作，保存灯色和到访次数| Commit
    Plaza --> StormLesson["storm_lesson_core · 风暴训练的单回合协作与战果"]
    StormLesson -->|由实际战报确定灯纹| Commit
    Plaza --> RoundPlan["opening_round_plan_core · 用下一回合可用手牌检查协作选项"]
    RoundPlan --> PlanUI["view_round_plan · 从演出到下次确认出牌沿用同一组可改选、取消的按钮"]
    PlanUI -->|只约定下一回合，出牌时再次核对| Plaza
    Ctrl -->|新访客的单人营地遭遇记录 fieldMentorVersion| FieldMentors["field_mentor_core · 依据敌阵、回合与真实缺血情况选择借招"]
    Ctrl -->|主动追踪已完成的营地任务| Handoff["camp_handoff_core · 同一 NPC 的领奖、穿戴与接续在一次存档内完成"]
    Handoff -->|强化已成功，灯色与访客决定线索| Lamp["view_camp_lamp_search · 照草丛，可关掉再追踪"]
    Handoff -->|装备附卡和自选牌| Exam["camp_deck_coach_core · 记录开场偏好，保留卡组和手牌数量"]
    Exam -->|死亡侦察兵新快照| MentorTurn
    FieldMentors -->|有合适目标才提示| MentorUI["view_field_mentor · 预览、取消或使用自己的牌"]
    MentorUI -->|核对战斗、回合、导师、卡牌与目标| MentorTurn["combat_pve_core · 结算一次正式行动并重放"]
    MentorTurn -->|伤害、实际治疗量与护盾| FieldMentors
    MentorTurn -->|按事件顺序播放| FieldClock["battle_presentation_core · 普通冒险在起手时显示招式名，按原特效时长播完"]
    FieldClock -->|多人 PvE| PartyClock["battle_party_presentation_core · 选出跟进施法，单独记录飘字寿命"]
    PartyClock -->|火鸟岛同一手有至少三位实际施法者| IslandChain["partyChain · 熟悉的攻击与跟进法术共用全景，保留逐个命中和状态变动"]
    IslandChain --> PartyDraw
    PartyClock -->|单人铁壳怪第二手起，玩家主动对敌出牌且我方以伤害获胜| ShellEnd["shell · 保留首手破盾和最后命中，新队友入阵不算施法"]
    ShellEnd -->|两名以上角色真实施法时共用镜头| IslandSequence
    ShellEnd --> PartyDraw
    IslandChain -->|蟹战三人接力或第三人失手，也包括两名施法者打赢的回合| IslandSequence
    PartyClock -->|单人蟹战最后一击，有伤害且我方胜利| CrabEnd["crabFinish · 玩家独自收尾时保留击倒镜头"]
    CrabEnd --> PartyDraw
    MentorTurn -->|仅将真实手牌和有效目标送入比较| CrabHit["crab_finish_core · 只读牌面直伤区间，排除后续灼烧"]
    CrabHit -->|敌人半血以下或直伤上限可覆盖，展示目标、费用和区间| CrabPrompt["view_field_mentor · 占用空闲借招栏，选择其他牌时收起"]
    CrabPrompt -->|battle_controller 重验回合、牌序、费用和目标后正常出牌| MentorTurn
    CrabHit -->|求援已收到有效治疗，主角至少半血，队友安全，直伤下限可收掉无盾独敌| CrabAid["open_ring_ai_core · 保留指名求援、托管限制及 aiPicks 回放"]
    CrabAid --> MentorTurn
    MentorTurn -->|只重新检查伙伴自主单攻| GuardCheck["open_ring_ai_core · 按克制与棱镜顺序试算护盾，绕开完全免伤的目标"]
    GuardCheck -->|只在护盾副本上计算，不改旧指令与双人选择| MentorTurn
    PartyClock -->|新手单人协作训练 V1| ScoutBeat["createJourneyPlayback · 风暴至少两名施法者，生命需三名且玩家用普通攻击指向敌人"]
    ScoutBeat -->|仅改演出副本，保留借招示范、逐个命中与治疗| IslandPointer
    PartyClock -->|营地考核或已交付 62109 的单人火鸟岛| JourneyBeat["createJourneyPlayback · 给演出副本标记首秀、熟招与收尾"]
    JourneyBeat -->|跟进动作复用全景，保留召唤、伤害和回复| PartyDraw
    JourneyBeat -->|后段单人旅程至少两名实际施法者，排除救首领和凤凰之影| IslandSequence["islandSequence · 区别玩家首招、熟招、伙伴补刀和实际终击"]
    IslandSequence -->|cast 携带 pointerFrom| IslandPointer["battle_pointer_core 与 battle_controller · 指针在起手时转向，末尾复位仍单独执行"]
    IslandPointer -->|接力时最多沿用上一拍多走的 32 毫秒，每条事件仍单独绘制| BeatClock["nextPartyBeat · 限制长帧与后台恢复的影响"]
    BeatClock -->|飘字保留 1350 毫秒，伤害依序入账| PartyDraw
    PartyClock --> PartyDraw["renderer/party_effects · 开放法阵和独立战场共用法术轨迹与数值"]
    PartyClock -->|根据同一条命中事件取值| HitLog["presenters/party_hits · 来源、目标、招式与实际治疗"]
    HitLog -->|同目标数字按行排列，避开气泡| PartyDraw
    HitLog -->|蟹战默认列出末手有效治疗和最后一击，仍可展开完整明细| BattleSummary["view_battle_layer · 保持收奖可用"]
    Loop -->|火鸟岛的自动寻路| Chick["firebird_trail_core · 路程、已到过的目标和小鸟的三段请求"]
    Chick -->|只调整当前路径的步行预算| Loop
    Chick -->|完成一组后，下一段无选择的长路可带顺风| TrailView["view_firebird_trail · 随角色投影的拾取物和旅途进度"]
    TrailView -->|一次只接受当前路段的选择| Chick
    Ctrl --> Rescue["firebird_rescue_core · 交还真葫芦后，按每个角色的线索、守卫和救援进度选择目的地"]
    Rescue -->|足迹或回声| Nest["view_firebird_rescue · 辨认脚印、回应鸟叫、拉绳或带路"]
    Nest -->|核对角色、场景和步骤| RescueSave["quest_dialogue_controller · 救援成功即存档，确认继续才寻路"]
    RescueSave --> Rescue
    Rescue -->|小鸟随行| TrailView
    Rescue -->|实际守卫法阵| RescuePlan["firebird_orders_core · 只预览在场 AI 队友手里的可用指令"]
    RescuePlan -->|玩家自主喊话| RescueOrder["open_ring_controller · 与其他战术口令共用 squadIntent"]
    RescueOrder -->|按出牌时的目标与手牌结算| RescueWin["adventure_core · 只有对应遭遇胜利才能解救幼鸟"]
    RescueWin --> Rescue
    Ctrl -->|有对应任务且进入指定法阵| IslandPlan["firebird_encounter_core · 只给新战斗写 islandScene"]
    IslandPlan -->|阵型、破壳、火种、护巢、触手和潮水| MentorTurn
    IslandPlan -->|新护巢和守冰糕战| IslandGuard["islandGuardVersion · 旧战斗沿用原有的玩家举盾规则"]
    MentorTurn -->|首回合玩家施法或伙伴按 aiPicks 施法| IslandGuard
    IslandGuard -->|玩家举盾或伙伴实际保护他人，只触发一次| GuardResult["firebird_encounter_core · 眩晕、一次弱点和护盾战果"]
    GuardResult -->|下一回合按目标语和母语邀约反击| SquadSpeech
    IslandPlan -->|确认领取并返回| BirdStory
    IslandPlan -->|新战斗的参数快照| EnemyHp["combat_pve_core · 只给剧情敌人的生命天赋加成设上限，保留原抽取与捕捉属性"]
    IslandPlan -->|62124 单人新战斗 V2| Angus["puppet_tactics_core · 人物与宠物均无可出攻击时，按预告、魔力与前一手列出可借招式"]
    Angus -->|出招时复核卡号和目标| AngusSpell["field_mentor_core · 小火球、拦重击或设陷、两点魔力掷石。按实际卡牌结算"]
    Angus -->|恢复旧战斗| AngusV1["angusHelpVersion · V1 保留原借火，无标记则不补发"]
    Angus --> FieldMentors
    Angus -->|同屏比较基础效果与费用，确认才出招| PuppetView["adventure/presenters/puppet_tactics · 按实际卡牌与 ward 区分火系和全系"]
    IslandPlan -->|岛上人物手牌的实际火系伤害陷阱| FirstWard["fireTrapInHand · 下一次火伤与队友触发条件"]
    FirstWard -->|单牌预览| MentorUI
    FirstWard -->|同一目标可用两种陷阱| TrapHint["trapExamples · 每名在场队友上一回合对当前目标的最后一次有效伤害，排除反伤与零伤害"]
    TrapHint -->|按实际命中系别标出合力或两种，后续行动仍未知| PuppetView
    PuppetView -->|同屏列出两种陷阱，烈火走原手牌选择，合力走借招确认| MentorUI
    TrapHint -->|没有命中依据时给通用建议| PuppetView
    PuppetView -->|人物选中烈火陷阱且当回合可借合力设陷| TrapSwitch["view_field_mentor · 核对回合、卡牌与目标，按战斗对象暂存预览"]
    TrapSwitch -->|直接改看借招，点击红牌按原手牌序号选回| MentorUI
    PuppetTrigger["tactical_encounter_core · 仅二号 V2 从 effect_used 记下回合、触发者、目标和消耗的陷阱，随战斗重放重建"] -->|施法中、下一手和结算署名| PuppetView
    FieldHand["adventure_hand_core · 无可用人物攻击时展示一张可出的宠物牌或未重复的零费效果"] -->|用原序号选牌、撤回或施放| MentorTurn
    FieldHand --> CanAttack["readyFieldAttack · 检查魔力、控制、冷却与敌方目标"]
    Angus --> CanAttack
    IslandPlan -->|62129 未完成且位于火鸟岛的 40021 单体点| Shadow["phoenix_trial_core · 按种子锁定活着的同伴"]
    Shadow -->|同一施法与目标编号| ShadowTell["battle_view_model · 影子行动预告"]
    Shadow -->|可选在场同伴或还击| FieldMentors
    Shadow -->|不自动换靶| MentorTurn
    MentorTurn -->|玩家护盾实际消耗且同伴存活| ShadowHit["守护回执及仅下一回合开放的并肩引雷"]
    ShadowHit --> FieldMentors
    ShadowTell -->|选牌阶段同一预告| SquadSpeech["island_squad_speech_core · 预告、接令与已显示的结果"]
    IslandChain -->|逐事件推进屏幕血量| SquadSpeech
    SquadSpeech -->|AI 伙伴一手至多一次自动反应，改令替换旧回应| SquadBubble["view_battle_pet_hint · 避开战斗控件，窄屏按空位排版"]
    IslandPlan -->|62126 激活且 40112 未完成| Chief["chief · 首领和带一次性护盾的控心火种"]
    Chief -->|按本轮集火指令和火种目标查合法单攻| ChiefCall["firebird_orders_core · 未喊话时自主伙伴先支援"]
    ChiefCall -->|保留真人操作和已记录的 aiPicks| MentorTurn
    AiLessons["本地生成伙伴 · content.learn 本系已到等级的课程"] -->|companionLessonDeck 再按卡牌本身等级筛选| AiSocial["adventure_social_controller · 生成 AI 伙伴快照"]
    AiSocial -->|与真人快照分开生成| ChiefCall
    Chief -->|事件当时的状态快照| ChiefArt["renderer/control_spark · 两个战场共用的火种和盾框"]
    MentorTurn -->|火种熄灭且首领存活| SavedChief["62126.progress.chiefFreed · 只完成本任务的净化目标"]
    SavedChief --> Gate
    SavedChief --> BirdStory
    PartyClock -->|62109 后按会话记忆识别见过的普通攻击| PartyDraw
    Chick -->|糖渍抢先拦截，钳印须在获胜后确认| Gourd["62103.progress · 选路只记一次，证据不进背包"]
    Gourd -->|62107 交付后允许当面辨伪| BirdStory
    Rescue -->|救援顺序和方法| Birds["firebird_allies_core · 小栗追踪、小啾听声，分别保留拉绳或过河的经历"]
    Birds -->|62112 认章鱼守卫，完成两次救援后 62120 认绿色食蚁兽| Gate["adventure_catalog_quests_core · 只抵对应击杀，不再发战斗掉落"]
    Gate -->|安格斯处选出同行者| Nest
    Gate -->|斯诺曼处查脚印或听树梢，报告前能改选| Nest
    Nest -->|送出报告才记下 signal，决定 62122 的搭档| RescueSave
    Birds -->|谁同行、谁去放哨| BirdStory["firebird_story_core · 火鸟岛当场回应和下一个同地点任务"]
    BirdStory --> RescueSave
    Nest -->|两鸟归巢后可选 62120.progress.courier| Reply["birdCourier · 追踪者以外的鸟捎回信"]
    Reply -->|62121 和 62127 只记本任务伍迪对话| Gate
    Reply -->|62121、62122、62126 的指定交付，需亲自确认| BirdStory
    BirdStory -->|62127 到场道别后停下，尊重手动追踪| Journey
    Birds -->|只在对应法阵写入 firebirdSupport| BirdCast["field_mentor_core · 预览一次合击、校验出牌，重放原快照"]
    BirdCast -->|按 fieldCast 回合、主角和卡牌识别借招，排除反射| BirdTitle["fieldSpellTitle · 战斗记录与画布特写共用小鸟合击名，普通出牌沿用原名"]
    BirdCast -->|火绳借招的 fieldCastTurn 随持续伤害序列传递| BirdTicks["combat_damage_pipeline_core / combat_unit_core · 每次实际灼烧保留施放回合"]
    BirdTicks -->|匹配施法者、卡牌、借招回合和目标| BirdDamage["fieldMentorResult · 分列直击、灼烧次数与总伤害"]
    BirdTicks --> BirdTitle
    BirdTitle --> BirdHits["party_hits · 在命中明细中区分合击与普通牌"]
    Birds -->|途中找火羽或绿叶| Chick
    Nest -->|正文遇见| Exposure["WordTree · 不增加有效输入次数"]
    Ctrl --> DuoGoal["opening_journey_core · 按队长救援进度和同屏阵位选目标"]
    DuoGoal -->|同一个目标| CampView
    DuoGoal --> DuoRoute["local_play_controller · 超过同屏距离时邀请另一位跟随"]
    DuoGoal --> DuoTalk["local_play_panels · 在莫尼身边邀请咕噜噜"]
    DuoTalk -->|先确认入队，再保存队长进度和双人阵位| DuoGoal
    FieldMentors -->|救援与四场侦察任务都已交付| Report["adventure_quests_core · 63010 交战报"]
    Report -->|沿用主线领取与去重| Commit
    Ctrl --> Journey["first_journey_core · 由真实交付进度和可接取条件选择渡口及火鸟岛目标"]
    Journey -->|显示同一个目的地| CampView
    Journey -->|交谈后继续寻路| FollowQuest["quest_dialogue_controller"]
    FollowQuest -->|区分对话路线、主动挑战和普通移动| Loop
    Trail --> TrailLogic["star_trail_core · 双语线索、接力和贴纸"]
    Trail -->|交接、尝试、点亮星或完成| DuetSlot["learning/trail_checkpoint · 本标签页按账号与主角色暂存普通同屏局"]
    DuetSlot -->|路线与已交接的选择| TrailLogic
    DuetEntry["role_title_controller / hud_controller · 角色选择与营地"] -->|仅显示进度与下一位| DuetSlot
    DuetEntry -->|玩家选择继续| Trail
    Trail --> TrailView["learning/view_star_trail · 场景、人物和输入"]
    TrailView --> Letters["learning/view_trail_letters · 选择语言、拼句回信"]
    TrailView --> Frame["learning/view_trail_frame · 合影预览、意向和自愿导出"]
    Trail --> Pilot["learning/trail_pilot · 本机浏览器匿名试价记录，独立于角色存档"]
    Pilot -->|自愿导出 JSON| PilotSummary["scripts/trail_pilot_report · 去重汇总"]
    Pilot -->|指定试玩入口且玩家选择分享| PilotSDK["Keepwork RemoteLog · 匿名产品事件，生产接收待验"]
    TrailLogic --> Lines["star-trail.json · 物品意图、请求、回应词块和动物"]
    TrailLogic --> Dictionary["word_lexicon_core · 统一目标语言和规范词条"]
    Trail --> Tree["language_course / language_tree_store · 角色词树和本地贴纸"]
    Trail --> Flight["learning/star_flight · 同屏两人或抱抱龙助飞"]
    Flight --> FlightCore["star_flight_core · 分轨飞行、换位和重试"]
    Flight --> FlightView["learning/view_star_flight · 按键、多点触摸和飞毯外观"]
    Flight --> Tree
    Trail --> Garden["learning/star_garden · 萤火花园"]
    Garden --> GardenCore["star_garden_core · 跨路线回访、连字与每日访客"]
    Garden --> GardenView["learning/view_star_garden · 点击或拖动连字、输入与开花"]
    Garden <--> Tree
    Garden -->|今日来客| Pond["learning/star_pond · 荷叶指路和回岛"]
    Pond --> PondCore["star_pond_core · 路线、方向、回执和移动判断"]
    Pond --> PondView["learning/view_star_pond · 跳跃和指路"]
    Pond --> Tree
    Pond -->|选择带回岛| Visitor["learning/garden_companion · 同岛临时向导"]
    Loop --> Visitor
    Visitor --> PondCore
    Visitor --> VisitorView["learning/view_garden_companion · 角色旁双语气泡"]
    Visitor -->|可见正文| Tree
    Trail --> Pair["social/star_trail_pair · 自愿加入、邀请和接受"]
    Trail --> Meet["star_meeting_core · 临时会合码与同岛匹配"]
    Trail -->|按需打开| Tide["social/tide_post · 会话、邮册、恢复"]
    Tide --> TideView["views/adventure/view_tide_post + tide_scenery · 航行、商量与拆信"]
    TideView --> TideJournal["view_tide_moments + tide_moment_art · 两岸手记与声景印记"]
    Tide -->|同伴的可见预设英文| Tree
    Tide --> TideWire["social/tide_transport · 同源 POST"]
    TideWire <-->|席位动作和该侧可见的回包| TideHost["scripts/tide_rooms · 临时房间"]
    TideHost -->|推进和校验| TideRules["tide_core · 同一刻、共同决定与分席视图"]
    TideView -->|按本席视图生成短句| TideRules
    TideRules --> TideTales["tide_tales_core · 六岛发现、帮忙与重逢"]
    TideRules --> TideMoments["tide_moment_tales_core · 声音、景象、近况与邀约"]
    TideJournal --> TideMoments
    TideView --> TideMoments
    Meet -->|玩家看过目的地并确认| Trip["social/trail_meeting · 等待入场、换岛、回到语伴名单"]
    Trip -->|换服| Presence
    Trip -->|原有旅行与低等级确认| Ctrl
    Pair --> PairLogic["star_trail_pair_core · 限定短句、轮次、动作和双方续局确认"]
    Pair <-->|同岛公开徽记| Presence["adventure_game_server / adventure_presence_core · 当前连接"]
    Presence --> Beacon["actor_pass · 角色动作与等待语伴标记"]
    Presence --> Near["view_star_nearby · 就近显示一名自愿玩家，预览问候"]
    Near -->|本人点选短句后进入| Stroll
    Pair <-->|转交同一个邀请会话| Stroll["social/star_stroll · 语伴散步、回应与邀请"]
    Stroll --> Phrases["star_stroll_core · 多语短句、接话建议、求助与回话校验"]
    Phrases -->|由地点短句建议路线，双方确认| Pair
    Stroll --> StrollView["learning/view_star_stroll · 移动气泡、语伴和输入"]
    Stroll -->|本人选择去岛上找| Hand["social/stroll_delivery · 核对求助、取件与送达距离"]
    Hand -->|走近且本人点送出| Stroll
    Stroll --> Tree
    Stroll --> Paths
    Trail --> Courier["learning/star_courier · 岛上星光快递"]
    Loop["frame_loop_controller · World 移动"] --> Courier
    Loop --> Stroll
    Courier --> Field["learning/courier_field · 取件位置、寻路和抵达"]
    Hand --> Field
    Hand --> CourierView
    Field --> Sites["star_courier_core · 落点和屏幕投影"]
    Field --> Paths["scene_navigation_controller · 现有角色寻路"]
    Loop -->|散步、送件、前往钓点和钓鱼时暂缓自动入场| Plaza["open_ring_controller · 广场战圈"]
    Plaza -->|新法阵生成时已站在阵内，离阵后再次走入才自动参战| Field
    Plaza -->|避开活动中的战圈| Field
    Plaza -->|按实际牌型判断攻击、治疗、护盾或增强攻击| CastTag["open_ring_ai_core · ambientCastTag"]
    Plaza -->|按动作和语言对选句，切换语言时按 cue 重取同一句| RingDialog
    RingDialog --> RingBank["open-ring-dialogue.json · 四语施法、喝彩和回应"]
    Plaza -->|使用已载入的怪物译名| RingQuest["open_ring_quest_core · 任务邀请"]
    Plaza --> RingPlaza["open_ring_playground_core · 场边喝彩和广场对话"]
    RingQuest --> RingDialog
    RingPlaza --> RingDialog
    Plaza -->|当前法阵的施法、喝彩与帮忙回应、伙伴告别和路人对答| Loop
    Loop -->|经 overlay_pass 传入当前法阵，画外喝彩回应也参与避让| PlazaDraw
    Loop -->|先同步观战与伙伴栏，有对白或观战施法时量取控件| PlazaHud["view_open_ring · 共享界面矩形"]
    PlazaHud -->|按相机比例换算人物、施法牌名和已绘对白，换行后避让| PlazaDraw["renderer/open_ring_pass · 双语气泡"]
    PlazaDraw --> SpeechLayout["view_actor_speech · speechPlacement 共用布局"]
    Beacon -->|观战鼓掌时避开控件，为人物和手势留位| SpeechLayout
    Plaza <-->|观战和临时助战| LiveRing["social/live_ring · 申请、确认、退出"]
    Loop -->|同营地独立邀请，对局中暂停行走和自动进场| Duet["social/camp_duet · 仅两名在线玩家"]
    Duet <-->|同一实例的定向邀请、口令、个人选择、击掌与再战确认| Presence
    Duet --> DuetCore["camp_duet_core · 按局和回合校验双方选择，计算共享生命与连胜"]
    Duet --> Partner["social/camp_partner · 搭档重认、双向确认与失败回滚"]
    Partner <-->|当前连接证明、局内临时公钥和加密时段| Presence
    Partner --> Identity["social/partner_identity · WebCrypto 重认，仅用于社交"]
    Partner --> Flower["camp_partner_core · 北京时间每日首次共赢与约定服"]
    Flower -->|仅本人角色| BondSave["角色本地存档与常规云同步"]
    Loop --> Post["social/partner_post · 按角色和搭档切换信箱"]
    BondSave -->|当前搭档与约定| Post
    Post --> Reminder["partner_reminder_core · 北京时间提醒与可选日历"]
    Post <--> MailClient["social/partner_mail · 浏览器内加解密、重试与轮询"]
    MailClient <-->|adventure_game_server · 认证 HTTP 接口 /api/partner-mail| MailServer["server/partner_mailbox · SQLite 最近七天最多三十条密文"]
    Post --> MailUI["view_partner_mail / view_star_relay · 留言、回信和星图接力"]
    Post --> Garden["social/partner_garden · 家园刷新、旧信补藏和角色隔离"]
    Garden <--> MailClient
    Garden --> Island["view_partner_home / view_partner_garden · 共建、收藏与场景装扮"]
    Loop --> Visits["social/island_visits · 营地名片与互访轮询"]
    Visits <-->|单人用角色身份，共同家园需同时验证席位| MailServer
    MailServer --> Doors["server/island_visits · 临时请帖、双向岛友、每日祝福"]
    Doors -->|只读装扮快照| HomeVisitor["view_island_visits / view_island_festival · 许愿灯与回礼小院"]
    Visits --> HomeVisitor
    Island --> HomeVisitor
    Doors -->|开门状态和真实入场身份| Party["server/island_party · 临时成员、每人私有口令、共同结算"]
    Party -->|按本人投影| Visits
    Visits --> Route["island_party_core · 检查开局条件和两轮传递方向"]
    HomeVisitor --> PartyView["view_island_party · 报名、传星、逐人点亮与续局"]
    Route --> PartyView
    PartyView --> Sky["view_party_sky · 星座、共同家园和庆典礼花"]
    Party -->|胜利时和庆典计数一起写入| Photos["server/island_album · 合影快照、双向赠星、约定和重聚记录"]
    Doors <-->|按合影和两位岛主当前连接确认赴约权限| Photos
    Visits --> AlbumCore["island_album_core · 校验本人这一页和提醒"]
    HomeVisitor --> Book["view_memory_album · 翻页、回赠、应约和报到"]
    AlbumCore --> Book
    Book --> Print["view_memory_photo · 当日角色、家园与纪念章"]
    Print --> Sky
    Doors <-->|同照资格、当前成员、北京日号| SquadStore["server/island_squad · 邀请、每日心愿与回应、周进度与累计奖章"]
    Visits --> SquadCore["island_squad_core · 命令与成员校验、等级和周主题"]
    Book -->|选择合影伙伴| SquadPanel["view_island_squad · 固定小队、双图案接力和共同成长"]
    HomeVisitor --> SquadPanel
    SquadCore --> SquadPanel
    SquadPanel --> SquadSky["view_squad_sky · 星鲸、飞马、帆船和等级装饰"]
    SquadStore -->|昨日未回应的心愿、本人参与的信件| SquadCore
    SquadPanel --> SquadMail["view_squad_mail · 复原昨日心愿、补信、回谢和已读"]
    SquadMail --> SquadLetter["view_squad_letter · 信封、纸飞机与回谢插图"]
    SquadMail --> SquadControls["view_squad_controls · 双图案记忆与重试"]
    SquadPanel --> SquadControls
    SquadStore <-->|成员、累计星光、在线会话、服务器时钟| VoyageStore["server/island_voyage · 预约、实到席位、三关协作与每周勋章"]
    SquadCore --> VoyageCore["island_voyage_core · 北京周末时段、操作与可见线索校验"]
    SquadPanel --> VoyagePanel["view_squad_voyage · 航标、接舵与限时合力"]
    VoyagePanel --> VoyagePort["view_voyage_port · 周末邀约、赴约提醒、登船"]
    VoyagePanel --> VoyageArt["view_voyage_sky · 云港、航灯、风暴、星鲸与日出"]
    VoyagePanel --> VoyageCore
    VoyagePort --> VoyageCore
    VoyagePort --> VoyageCalendar["partner_reminder_core · 仅在用户请求时生成日历"]
    VoyageStore <-->|末关点亮与掉落同一事务| ShipStore["server/island_ship · 队伍藏品、各部位修订、航线与六次航海日志"]
    VoyageCore --> ShipCore["island_ship_core · 星舟投影、装饰计数与光效、航线条件、风向"]
    SquadPanel --> ShipDock["view_squad_ship · 船坞、试装、选择航线、约下周"]
    ShipDock --> ShipCore
    ShipDock --> VoyagePort
    ShipDock --> Gallery["view_ship_collection · 按航线查看藏品及实际船员贡献"]
    VoyagePanel --> Gallery
    ShipDock --> VoyageArt
    VoyageArt --> Parts["view_ship_art · 共用 12 件装饰和装配形状"]
    SquadCore --> HarborCore["island_harbor_core · 可见船只、跨队行动与灯塔判定"]
    HarborCore --> ShipCore
    SquadPanel --> HarborPanel["view_squad_harbor · 停靠、做客、回礼和伙伴册"]
    HarborPanel --> RaidPanel["view_harbor_raid · 双队集合、航标互认、点亮双塔"]
    RaidPanel --> HarborCore
    HarborPanel --> HarborSky["view_harbor_sky · 双船、礼物光桥与金鲸海域"]
    HarborSky --> VoyageArt
    SquadStore --> HarborStore["server/island_harbor · 限时停靠、连接访客、每日互赠与长期伙伴"]
    HarborStore -->|只投影已装部件和光效| ShipStore
    HarborStore <-->|双队共用单局，一次结算| FleetStore["server/island_fleet · 船员、航标、队籍报名、重连和限时集合"]
    HarborCore --> LinkCore["island_alliance_core · 邀约版本、双队计数、共建者署名和提示"]
    HarborPanel --> LinkPanel["view_harbor_alliance · 约航、结盟、接力和报到"]
    LinkPanel --> WaitPanel["view_harbor_waiting · 迟到信号、引鲸接力和改约答复"]
    HarborPanel --> WatchPanel["view_harbor_watch · 观战、双向助威、返港报名与一次加时"]
    WatchPanel --> HarborCore
    WaitPanel --> VoyageCore
    LinkPanel --> VoyageCore
    LinkPanel --> LinkCalendar["partner_reminder_core · 单独的联航日历"]
    HarborSky --> Beacon["view_beacon_art · 本周分工、星灯和历周灯塔"]
    HarborStore <-->|已入队身份与星港伙伴，独立于展示和最近八队| LinkStore["server/island_alliance · 两队提议、签名、当周共建和纪念星"]
    LinkStore -->|复用北京周末时段| VoyageStore
    LinkStore --> WaitStore["server/island_waiting · 灯次、短时信号和待确认时段"]
    WaitStore -->|核对原约的出发状态| FleetStore
    FleetStore -->|同一事务确认赴约和当周纪念| LinkStore
    HomeVisitor -->|同营地再次发起邀请| Duet
    Garden --> IslandCore["partner_home_core · 两席位每日分工与成长里程碑"]
    Island --> IslandCore
    MailServer <-->|与成图投递同事务，解绑清除| IslandStore["server/partner_home · 每日两席位、累计天数、装饰和首次收藏日"]
    Post -->|未读数量、类型和图案，不展示正文| BondView
    Partner -->|不带种子的展示数据| BondView["view_camp_partner / view_partner_bloom · 搭档册、星愿花和赴约"]
    Loop -->|仅展示本人的线索与伙伴已发送的口令| DuetView["view_camp_duet / view_duet_stage · 不写主线、货币或练习记录"]
    Visits -->|回前台核对报名，按服务端剩余秒数提醒| DuetView
    DuetView -->|本人点提醒，跳到星港确认| HomeVisitor
    LiveRing <-->|选牌 4.5 秒未刷新后发出暂离标识，释放席位，旧选择不重发| Presence
    LiveRing -->|有战报且无手牌的施法与收奖画面，暂停刷新后保留 45 秒| Presence
    LiveRing <-->|回岛后才开放再约，独立计时 45 秒，邀请不续期| Presence
    LiveRing -->|原队友双方同意后按本地营地进度复核对手| Plaza
    Plaza -->|复用正式遭遇入口和新战斗检查点| NextEncounter["scene_navigation_controller.interact"]
    NextEncounter -->|新局用独立编号为原助战者短时留座| LiveRing
    LiveRing --> LiveCore["live_ring_core · 字段校验、手牌选项与可见战况"]
    LiveRing -->|行动前读取最新候选| LiveRound["battle_controller.playRound"]
    LiveRound --> PveRound["combat_pve_core · 行动时复核，战报只留实际出牌"]
    LiveRound -->|记录成功后立即同步施法，播放结束时同步胜负| LiveRing
    Plaza -->|按母语和目标语选择问候、散步邀请和共同喝彩| SquadChat["open_ring_companion_core · 随行短句与意图"]
    SquadChat -->|邀请挑战首领时复用任务译名| RingQuest
    Plaza -->|新邀约取消旧回复或出发计时，约钓鱼后寻路| Paths
    Loop -->|到岸后开始钓鱼| Shore["view_adventure_scene_fishing · 抛竿与提竿"]
    Loop -->|钓鱼时为随行伙伴找侧后方空位| PairMotion
    Shore -->|收鱼时按大小和能否再抛选短句，手动全未命中时提示金色箭头| Plaza
    Plaza -->|伙伴邀约和本次可用回答，连续空竿可答应下一竿指方向| Shore
    Shore -->|指方向时按当次咬钩方向取双语短句，核对伙伴与语言| Plaza
    Shore -->|确认仍为同伴并点选，再抛或结束| Plaza
    Shore -->|手动收鱼按本竿金色箭头取双语词，回看和猜题复核伙伴与语言| Plaza
    Shore -->|普通收鱼首题隐藏答案，伙伴指路后先回看实际提示| ShoreReview["view_adventure_fishing_review · 回看与同屏换人猜"]
    ShoreReview -->|复核当前邀请，结束回看后恢复缺网补给| Shore
    Shore -->|可见的预设短句和回看词，只记遇见| Tree
    Shore -->|缺网时查询下一份含网的普通奖励| Pres
    Shore -->|玩家点领取，提交 checkin 和葫芦序号| FishAction["action_reward_controller.performAction"]
    FishAction --> Commit
    Plaza -->|问候、邀跳和并肩鼓掌| PairMotion["adventure_social_controller · adventure_social_motion_core"]
    PairMotion -->|临时站位与动作，保留队长足迹| Loop
    Plaza -->|短句正文遇见，手打完整问候或邀跳时记录一个目标词| Tree
    Plaza -->|随行 AI 伙伴| HomeSession["home/home_session_controller · 小屋合练"]
    HomeSession -->|以当前空地重新寻路| HomeLink["home_link_core · 符文、两人移动与镜头范围"]
    HomeLink -->|换地时仅在本次家园访问内保留局次、轮次和失误数| HomeSession
    HomeLink -->|第三阵双方到位时返回一次战术| HomeSession
    HomeSession -->|显示确认前写入同一伙伴的开场约定和聊天记录| Plaza
    HomeLink -->|按第二语言取符文口令| RingDialog["open_ring_dialogue_core · 口令、释义和识别"]
    Plaza -->|约定、战术应答与施法短评| RingDialog
    LiveRing -->|两端按本机学习语言显示指令和再约| RingDialog
    HomeSession -->|合练口令正文遇见| Tree
    Plaza -->|语音首选完整命中时提交一个目标词| Tree
    Courier --> CourierView["learning/view_star_courier · 取件和交付"]
    Courier --> Tree
    Loop --> Glow["renderer/star_courier_pass · 本地星光尾迹"]
    Ctrl --> Pres["视图模型派生 (adventure/presenters/hud_view_model · battle_view_model)"]
    Pres --> View["纯视图与共享 UI (views/adventure/* · home/view_home_* · learning/view_* · hanzi/view_* · combat/* · ui/*)"]
    Ctrl --> Renderer["画布渲染 (scene_renderer -> frame_context / terrain_pass / actor_pass / overlay_pass / minimap)"]
    Ctrl --> Core["纯规则核心 (*_core.js · adventure_actions_core 注册表 · 无 DOM/网络/存储 · 零循环依赖)"]
    Result["普通 PvE 结算按钮 / 复盘成长建议"] --> Finish["battle_controller.finishBattle"]
    Finish --> Settlement["encounter_settlement：当前角色与战斗、捕获宠物、语言任务"]
    Settlement --> Core
    Finish --> Return["返回世界后展示奖励，再打开选定面板"]
    Panel["试炼塔面板"] --> Claim["dungeon_controller.claimFloorReward"]
    Claim --> Commit["createSaveCommitter (commitSave/commitReward)：副本上修改，本地写入成功后替换角色存档并排队云同步"]
    Pres --> Core
```

- **纯核心层（`*_core.js`）**：只允许导入其他 `*_core.js`，禁止引用 `document`/`fetch`/`localStorage`/`indexedDB`。`combat_unit_core.js` 拆出 `combat_unit_stats_core.js` 与 `combat_unit_deck_core.js`；`combat_cards_core.js` 拆出 `combat_damage_pipeline_core.js` 与 `combat_card_targeting_core.js`；`adventure_core.js` 拆出 `adventure_quests_core.js`、`adventure_save_core.js`、`adventure_deck_core.js` 与 `adventure_actions_core.js`（动作处理注册表），并保留兼容重导出与全仓零循环依赖。
- **应用装配与控制器（`js/adventure/`、`js/home/`、`js/social/`）**：`adventure_app.js` 订阅 `app_bus`（`hud:dirty`、`panel:dirty`、`dialogue:dirty`、`battle:dirty`、`cloud:queued`、`word-goals:refresh`、`audio:stop-word`、`audio:stop-battle-voice`、`rewards:show`）驱动跨控制器通知；存档提交统一经由 `adventure_reward_persistence.js` 的 `createSaveCommitter`（`commitSave`/`commitReward`）；宠物懒加载迁至 `pets/pet_loader.js`，会员/魔豆兑换迁至 `adventure/membership_controller.js`，自动保存资格判断归入 `role_cloud_controller.canAutoSave()`；控制器不再直接调用 `document.createElement`/`innerHTML`。
- **渲染分层（`js/adventure/renderer/`）**：`scene_renderer.js` 编排 `frame_context.js`（每帧相机与视口）、`terrain_pass.js`（地形/地面/路径/传送门）、`actor_pass.js`（角色/怪物/伙伴/社交角色与排序绘制）、`overlay_pass.js`（世界气泡/雾效/天气/暗角/地球地标）与 `minimap.js`。
- **独立功能域目录**：序章（`prologue/`）、宣传片（`promo/`）、音频语音（`audio/`）、战斗模拟工具（`combat/`）、家园（`home/`）、本地双人与社交（`social/`）、地球世界（`earth/`）、宠物系统（`pets/`）、语言学习/词库/对话（`learning/`）、汉字学习与动画（`hanzi/`）、大头贴（`photo_head/`）均已迁出 `js/` 根目录并完成入口、测试、脚本与 Vite/扫描配置同步；`js/` 根目录仍保留若干共享基础适配器（资源/云同步/游戏服/全局渲染辅助等非 `view_*.js` 模块）。
- **Presenter 与纯视图（`js/adventure/presenters/`、`js/views/adventure/`、`js/ui/`）**：全部 `view_*.js` 已从 `js/` 根目录迁至对应领域目录（`js/` 根目录无任何 `view_*.js` 残留），由 `tests/architecture_boundaries.test.mjs` 守卫。

### 世界内的单人野外观察

`wildlife_controller` 将踪迹投影到当前摄像机下的地图，使用可触控的世界坐标按钮。点击后走同一个 `walkTo` 和到达交互，复核角色、地点、日期及距离。战斗、其他面板、钓鱼和同行期间隐藏。与访客同行共用一组静态地图坐标，不读写联机状态和信件。两座岛的 22 处足迹由地点编号绑定，新增地点要保留旧编号。

[风雨岔路](adventure.md#2026-12-28-风雨岔路)使用同一条世界循环、寻路和手帐面板。天气控制器只累计可见世界中连续移动的小段距离，排除传送。选中岔路时记下原先的手帐地点，抵达目标才显示现场。结算页保留原目的地，清空临时天气后仍能回原路。遇险操作不写档，按下收下时再验证本地日期、岛屿、距离、地点和已领状态，经原有提交器保存。存储异常时可以再次尝试收下。

可选的 `wildlife.weather` 存总里程和按地点编号索引的 `records`，每处仅一条最近的天气、日期、深入段数、回访标志、建设等级、动物、花色和绘制种子。旧角色不需要迁移。天数按 UTC+8 计算，不能用较早日期重复领取。照片和天气进度分开计数。领路资格依赖十二种不同花色，不能靠收集奇景代替。每段的操作状态和画面时间只属于当前现场，离开后不写入存档。

访客选择照料后，通过 `commitSave` 原子写入可选字段 `wildlife`。分片、整档、角色重启和云档白名单都使用该字段。每处保留最近的日序、动物、花色、动作、照料和可选同框对象，每种花色留一张最佳照片的重绘信息，另存当前随行花色键。没有图片字节、摄像头、聊天或账号信息。设备日历按 UTC+8 切日，回拨不会覆盖较晚的记录。无此字段的旧档从空手帐开始。详情见[林间来客](adventure.md#2026-12-28-林间来客)。

#### 两地之间的传递

[远方的回响](adventure.md#2026-12-28-远方的回响)复用上述寻路和结算。预告与实际写入都用同一个选址函数。同岛已解锁地点按记忆、距离和冒险时的选择排序，避开自身与已有来物的落点。普通岔路只在该岛仍有四个以上空位时发出新物品，接力时先确定落点再释放原空位。玩家离开、跨日和失手均不扣除已有来物。改变已满级地标的类型时，只有收下才写入。正在操作的地块、步数与撤回只保留在内存。

[守舟听潮](adventure.md#2026-12-29-守舟听潮)复用同岛脚印、自然手帐与同行场景。云鲸在第一次靠岸时交给 `harborDeparture` 一份已校验的水路记录。旧档也能从当前或上一条安全水路恢复。保留在途的那艘，新的云鲸安家不会打断潜水，旧船用尽后可接上当前仍在守岸的新船。只保留在途和当前两处来源，未出航的历史不会逐日堆积。首程浅收可在另一天再走一次。当天结算后再安家也不能重复结算。

`lantern_core` 校验日期、区域、位置、航程和动作前缀。气量、暗流、下一次线索均从种子及动作重放，不写答案。发现地点和邀请坐标固定，照料亮光初次到达的动物后，光沿距离排序的同岛地点正走或反走。新景成功时暂留旧景对本日脚印的效果。若已照料亮光处的动物，当天换景也会保留它答应的下一站。赴约日再次换景时从上一份记录保留那一道光直到当天结束，两道光重叠时以当天景色为准。天生居中或已有延长停留时，同类取景帮助不叠加。同行只传地点、小动物、天气与场景外观，潜水记录、明天的去处与照料选择保留在自己的角色里。

[星帆鳐之约](adventure.md#2026-12-29-星帆鳐之约)沿用同一份潜水动作。预览不写档。确认后，`ride` 放下宝藏，`r0…r2` 选暗流洞，`f0…f2` 逐列换层。洞口仍用原来的种子序列，`ray_core` 独立派生习性与航线，先验算两岸可达，再按进入暗流的余气和动作重放。护送到浅岸也消耗整趟船。岸边分岔以当初靠岸、没去的岸和照料方式为依据。浅岸把光送回旧泊地，深岸送回潜水地。

玩家主动留景时，`keepScene` 将当前场景复制成唯一的 `wildlife.keepsake`，略去流光的出发记录。一处留景可以跨日、跨岛保留，须回到同岛才可同行。更新时核对原来保存的日期，取消不会写档。新场景可选 `sail` 外观，旧格式仍然有效。同行重新筛选外观字段，留景邀请的 `saved` 只用于选择文案，同地同外观只列一次。双方到场后各自绘制，未在线的玩家不会收到通知。

[倒流花溪](adventure.md#2026-12-29-倒流花溪)共用云鲸沿途事件。首站来自已有地标或上一个家，岸边从同岛可会合地点中选。近期一次照料决定小动物、草窝或果皮，照料、地标、旧航程及天气共同影响候选岸与叶片。上次已经停靠的岸权重下降。旧双影和三重唱的远端仍在候选花岸。两条蓝环保证能到上次水路约好的位置，水路只略微偏向尚未去过的岸，避免反复占用同一组地点。

`brook_board_core` 先生成可通的溪流，再放石头，叶片方向由种子重算。放船提交时重算每次转向和亮种，不信任界面传来的胜负。`wildlife.ferry` 只在放船后写入。靠近第一岸、已经进雾、前往第三处分别对应 `near`、`rapid`、`far`。中断后回到已提交的位置，跨日不续未完成的船。常规靠岸、闯雾失败在第一岸安家，成功须走到远处。通过 `settleWhale` 一次写入落脚、历史、`wake.brook` 并清除船程。每次安家写入本次的水路或歌声之一。旧存档不要求有这些字段。

`riverAt` 按地点提供守舟、泉眼或花径。上次安家后的首个探索日若先安家，先前的变化仍通过 `eddy` 或 `echo` 保留到当天结束。泉眼延长取景窗口，花径让动物到画面中央，两者和守舟都能带路。守舟优先把带路的蛋送往最初照料点，受空位与开放条件限制。天气送达沿用原预报和里程校验。与朋友会合沿用原有云鲸邀请，在原外观基础上仅传 `kind / variant / sky / reward`，不传照料位置、转叶过程、次日去向或手帐。

[鲸歌开花](adventure.md#2026-12-28-鲸歌开花)只扩展现有行走与自然手帐。安家时按岛维护 `wildlife.wake.recent`，每处留最后一次，最旧的排在前面。金环优先找未住过或较久未住的地方，在其中挑与当前照料不同的地点。跟鱼连飞两段会提前给末站留位。昨天收下双影或拍成三重唱时先留出首段金环去处，再挑两条蓝环路线。

`wake.song` 在安家时冻结当天两处 `wildVisit` 的种类与花色、当地地标或鲸带的天气、日期和两端位置。回应处跳过本趟飞过的地方，参考此前回应、安家史、动物偏好和地标。只在正确日期、同一头鲸和足够近的位置结算。首次失手不写档。双影已拍、已押注、就地、收下、三重唱、失手都有各自状态。等待和关窗不消耗最后一次，按下时取可见金光并留 160 毫秒余量。减少动态效果时定格在可拍位置。

成功的歌声从下次访问的游戏日起生效。当日安置下一群鲸时，保留上次成功的歌在 `wake.echo`，当天仍可回访。若隔日错过，在新的迁徙前仍能接上。旧存档不要求有这些字段。送蛋预告与结算共用目的地算法，只有带歌声的引路选项会额外避开果盘和旧落点。同行沿用原有房间与会合判断，只传现场绘制和问答用的伴唱信息，不传动物手帐、照片或迁徙史。

[云鲸过境](adventure.md#2026-12-28-云鲸过境)在同一段行走中让玩家选择是否离开原路。沿用 `wildlife` 场景目标、面板和存档提交。云鲸只在可供两人会合的普通栖息地安家，原定行程仍可返回四处隐秘足迹。当天的首次安家提交检查日期、角色、岛屿、距离、路线结构及此前安家日。保存 `wildlife.wake.last`，不修改天气里程、在途来物和收藏。载入老档时允许没有这一字段。旅程选择与飞行只存在于当前会话，失手后关闭结果再开仍回到同一落点。重新载入会舍弃未结算航程。

路线由角色种子、游戏日、上次停靠、当地照料和地标派生。飞鱼能将下一站改到第三处地点，最后靠岸环根据上一环结束时的实际高度出现。回到原来的足迹前暂停天气提示。点「同行」中的看鲸邀请时才传递地点编号、绘制种子、天气、同行规模、旅程结局和可选飞鱼标记。房间校验传入字段，邀请与会合各有三分钟有效期。两人都在同岛且距锚点不超过 100 时各自绘制，访问方不继承发起者的记录。

`wildlife.weather.streams` 以落点编号保存来源、出发日、起始地点、来源地标类型及等级、走法、带星加成和站数。第 99 站后站数封顶，仍能继续送。旧档没有这个字段时按已存的首段或深入记录推断首批来物，旧版没记录的动物带路按深入处理。只在成功收下后写入。仅当今天晚于出发日，才能追踪或领取。原地点若又改建过，旧卡与在途来物仍使用当时的快照。

完成异地事件后的 `records[id].relay` 保存本次来历和摘星结果。`keepsakes` 按来源地标、走法与当地天气分组，至多 27 条，先保留首张，再允许带星图替换普通图。卡片、文本和地名用本地数据重绘。校验覆盖两地编号、同岛、时间先后、等级、来历、分组键和未知字段。

### 世界内的访客同行

```mermaid
flowchart LR
  HUD[找朋友 · 场景中的玩家] --> Pair[view_roam]
  Pair --> Sheet[view_roam_sheet · 输入与返回]
  Pair --> Dialogue[view_roam_chat · view_roam_call · view_roam_note]
  Pair --> Movement[view_roam_navigation · view_roam_pair]
  Dialogue --> Draft[social/roam_draft]
  Pair --> Book[view_roam_promise]
  Book --> GiftCard[view_roam_gift]
  Frame[frame_loop_controller] -->|本地角色位置与活动| Client[social/roam]
  Pair -->|确认、消息、邀请| Client
  Book -->|约定、赴约、拆信与选路| Client
  Client <-->|按角色保存赴约凭据和足迹| Browser[localStorage]
  Client -->|单人寻路| Walk[scene_navigation_controller]
  Client -->|同源 POST| Room[scripts/roam_rooms.mjs]
  Room <-->|查询、续约、恢复或取消| Calendar[scripts/roam_calendar.mjs]
  Calendar <-->|约定、回访状态、凭据摘要| Disk["~/.haqi-local/roam/"]
  Room -->|座位、双端姿态、服务时钟| Game[roam_core]
  Places[roam_places_core] --> Game
  Game --> Visit[roam_promise_core]
  Visit --> Echo[roam_echo_core]
  Echo -->|各自的线索、英语短句和后续相遇| Book
  Visit --> Gift[roam_gift_core]
  Visit --> Words[roam_gift_words_core]
  GiftCard -->|关键词提示、信物与猜想| Gift
  GiftCard --> Words
  Book --> Words
  Game -->|会合判定| Gift
  Pair -->|行动按钮| Gift
  Client -->|地图点击| Gift
  Game -->|按座位裁剪视野| Room
  Room --> Client
  Client --> Pair
  Client -->|远端角色、发光物、站位和回忆绘本| Render[scene_renderer / roam_art]
  Render --> GiftArt[roam_gift_art]
  GiftArt -->|giftMovement| Gift
```

- **实时同行**　[房间服务](../scripts/roam_rooms.mjs)只在本地 Vite 开发或预览进程提供同源 `POST /__roam`，静态包不含服务。六位码用于申请加入，发起人确认后才相互可见，拒绝会换码。每个座位持有独立会话令牌，服务按行动序号去重。6 秒无心跳显示离线，超过 1.6 秒的旧坐标不参与协作，双方都不活跃满 30 分钟后回收房间。位置由客户端上报，适用于可信私网，未接入公网托管、账号关系或移动校验。
- **独立探索**　[地图点位](../js/roam_places_core.js)和[同行规则](../js/roam_core.js)决定相遇。按种子洗牌后，每端只收到自己发现或已接受协作的种类。路边藏信在靠近前仅下发位置。点地图、回应邀请、跟路标和找人都沿用 `walkTo`，服务按同岛距离、活动和服务时间判定协作。房间同步位置、朝向、活动、有限外观和共同事件，两人的角色存档独立。
- **约定与密信**　[约定规则](../js/roam_promise_core.js)按服务端北京时间划日。双方确认后保存次日地点、时段和该处的共同回忆。每人可在约定日前封存或收回一封信。客户端用个人凭据查询 `peek`、赴约 `arrive` 或取消 `forget`。回访房间沿用各自的座位，不发六位码。收件人可先到，服务校验其走到藏信处并主动拆信后才向其返回正文。到过约定点或已拆信即可留下回应。
- **重访与选路**　`returnRoam` 用回访种子重新布置相遇，恢复已选路线、个人发现与完成记录。普通回忆按[原相遇和座位](../js/roam_echo_core.js)给出不同线索。双方都到过约定点后可以一起决定下一站。候选点限同岛、双方尚未发现且未用于约定或藏信的地点。确认前改写回应会让原提议失效，确认后改写不会重选来客。
- **信物与回信**　[写信视图](../js/views/adventure/view_roam_gift.js)在本机根据关键词提示选项，手选和「只写字」优先。收件人拆信后才能看到信物、选择回应方式。[信物规则](../js/roam_gift_core.js)用回访种子、地点、往事和双方已选的信物与回应决定来客。引号内的短名可用作路名，信件正文不参与抽取。[双语故事](../js/roam_gift_words_core.js)覆盖四种信物和三种回应的组合。[交换线索](../js/views/adventure/view_roam_clues.js)从当前房间最近的消息识别对应席位主动分享的双语句子。没有发送就不能补出另一条线索，也不会根据自己一侧的候选推断他人的选择。[同行文案](../js/views/adventure/view_roam_words.js)先翻译固定模板，最后再放回用户起的路名。
- **各自猜来客**　`giftView` 只给每人一条踪迹和两个候选，双方候选的交集是来客。看到现场或完成协作后才展示对方的猜想。猜测可跳过，主动发送的求助会说出来客是谁。[地图绘本](../js/adventure/renderer/roam_art.js)在拆信后显示信物。[现场动画](../js/adventure/renderer/roam_gift_art.js)、点击寻路和服务端判定共用 `giftMovement`。两人分站 A、B 后，点灯去中央，借风去 B，听回声去 A。
- **再次相约**　完成信物路线后再约，`kept` 将该处地点、来客、信物和回应方式带入新约定。下一次信物路线会从来客和两端的候选里排除这位旧伙伴。不继承旧信全文和普通聊天。
- **匿名与退出**　两席显示固定化名「橘子」「薄荷」。服务只转发允许的外观字段，过滤自定义姓名和照片头像。回到标题或切换角色会离开旧会话。自由文字仍可包含个人信息，日历中的信件和回应以明文保存，化名不提供内容保密或身份核验。
- **会合与文字**　[会合卡](../js/views/adventure/view_roam_invite.js)只整理会合码的全角数字和分隔符。赴约、移除约定、重试、创建和加入共用同一个等待状态，避免把新房间排在赴约后面。首次回执丢失时，同一角色、动作和会合码复用原请求标识。[聊天草稿](../js/social/roam_draft.js)在本次同行内存活。只有匹配本次编辑版本的回执，或补同步中较新的本人原文，才能清掉未改动的消息。约定的信件和回应草稿按席位、约定日及对应的提议区分，文字、地点和手选的信物只在内存里保留。告别或切换角色清空输入和显示计时，不翻译玩家原文。
- **圈位和路边信**　同时站往两个圈时，房间在第一阶段按玩家座位下发 `job.circles`，原有 `taken` 与进度仍用于判定。选圈建议由 [同行规则](../js/roam_core.js)从已知圈位计算。双方同圈时默认发现者先等，玩家仍能走到任意一侧。信件位置与序号供双方查看。[问路和提示](../js/roam_note_core.js)只绑定当前信件，按藏点附近的公开地标生成，不访问正文。从远处跟随箭头会先停在信封出现的范围内。信封靠近地标时横向错开，绘制、触摸与[广场文字避让](../js/adventure/renderer/open_ring_pass.js)共用同一偏移。画面只用来提醒和选位置，服务继续按岛屿、距离和活动判断何时送达。
- **浏览器存储**　[客户端](../js/social/roam.js)在 `sessionStorage` 按标签页和角色暂存会话令牌，在 `localStorage` 按角色保存个人赴约凭据和最近 18 条共同足迹。清除网站数据会丢失赴约凭据。
- **本机服务存储**　[本机日历](../scripts/roam_calendar.mjs)默认写入服务主机的 `~/.haqi-local/roam/`，每对一份 JSON，保存双方凭据的 SHA-256 摘要、已确认的约定和回访状态，包括密信、回应、到访、拆信与路线进度。服务端仅在内存中保留实时位置、普通聊天、当次路边藏信和会话令牌。重启后可凭原凭据赴约。取消会删除该约定，续约确认后替换前一份记录。约定保留至约定日后的第二天结束，过期后由服务清理。

### 潮汐邮局的双端房间

星愿寻宝按需加载 [tide_post](../js/social/tide_post.js)。两端通过同源 `POST /__tide` 访问 Vite 开发或预览进程里的[临时房间](../scripts/tide_rooms.mjs)。静态包不附带房间进程。开发服务只适合可信私网。六位房码只用于邀请，访客也能参加。这条线路独立于同岛账号会合，不提供陌生人匹配或跨网关身份校验。使用方式见[双端实测](star-trail.md)。

房主确认和拒绝都核对邀请版本。各席持有独立令牌。非轮询请求携带请求编号，网络异常时用原编号自动重试一次。房间按席位保留最近 256 个操作编号。手写消息丢失回执时，当前界面只在内存中保留最后一份待确认原文及操作编号。恢复连接时只询问本席这个编号是否已经处理。已确认就清除仍匹配的草稿，保留新输入和组合中的候选。查询不会投递消息，另一席拿不到该编号和回执。未确认时玩家选择重试原文会沿用该编号。已确认后再发相同内容会使用新编号。切换角色、离开该界面或关房后没有跨会话的重试保证。航行动作另带航次和阶段，由服务端调用 [stepTide](../js/tide_core.js) 校验并推进，`tideView` 只返回本席可见的内容。客户端用这份视图生成可发的短句，服务端按当前状态重新核对。

| 阶段 | 共同进度与可见范围 |
| --- | --- |
| `hunt` 两岸手记 | 每岸三处各有一件发现、一种声音和一种景象。每种声、景在本岸各出现一次，跨岸只有一对同时吻合。只公开对方位置、发现数量和主动分享的记录。`found` 随发现发出朝阳岸的声或晚霞岸的景，`reason` 补全当前地点，`askAt` 和 `tellAt` 按地点追问与补全。未答地点分别保留，每处只有一个待答请求。完全分享后移除对应请求。手写消息不会改动手记。 |
| `hunt` 一起揭晓 | 每席只能圈选已分享的本岸、对岸记录各一张。锁定时核对两处编号。对方能看到锁定状态，具体选择由本人决定是否发消息说出来。`suggest` 按发言时的两处地名记录公开提议，对岸按本机次序查看。后续改圈不会自动公开，揭晓后清除。两边都锁定才比较双方圈选和两枚印记。未对上时清除两人的选择，保留发现和共有提示。 |
| `plan` 商量帮忙 | 两席从三条近况中各得一条，两条互不相同。发出后同伴才能看到。改选会清除本人的旧理由标记和对方已做的那一步。选同一办法并各自行动才进入寄信。 |
| `post` 寄信、`peek` 拆信 | 每人选一处去过的地点、一句寄语，可附下次邀约。对方只见封信状态。两人都封好后，各自猜或直接拆开。先拆的一方先得到卡片，另一方仍看不见内容。 |
| `book` 续航 | 两人都拆开后，卡片加入本房最近 24 航。都选同一座岛才换岸。`go` 只接受当前有效且目标一致的邀约，撤回后的迟到操作不能发起新邀请。重游从这 24 张中取最近的同岛卡，按上次办法展示重逢，保留同伴分享过的近况和邀约，两岸各自避开上次配对的发现。 |

- **临时席位**　客户端在当前标签页的 `sessionStorage` 按角色暂存令牌和本地会话编号。约每 950 毫秒轮询，失联 12 秒后标为离线。未确认的访客失联一分钟会释放席位并换码。两端都停止联系 20 分钟、同行中任一方结束或服务重启都会关房。重新开房不读取本机邮册来恢复进度。
- **本机邮册**　各端在本人拆信后按角色写入 `localStorage`，保留最近 36 张。新卡在原有配对发现、帮忙方案、各自选的回忆和寄语之外，记录同一刻的声景，以及本人主动发出的近况、最终方案的理由标记和选填的邀约。旧卡缺少这些字段也能翻看。
- **聊天和学习**　服务内存保留本房最近 24 条对话。手写消息不进入邮册、云存档或词树。中英预置来信只把在屏幕上可见的目标语一行计为正文遇见。其他目标语不记。按钮、朗读和打字不会增加有效输入次数。语音示范调用设备的朗读能力。

### 回声泉的共同回忆

两人共用一个本机角色时，控制器在送萤火虫回家、揭晓访客、打开花苞、拆开探秘纸包后，向 `haqi.echo-moments.v1.<角色编号>` 写入相应片段。只记地标、结果和必要的动作、次数或猜测，不存聊天、语音和未封的草稿。

封好时把选中的片段复制进 `haqi.echo-paper.v1.<角色编号>` 的收件位。信桌只接收日期、地点和是否到期。拆开时在同一次写入中清掉该收件位，并将带回忆的礼物、片段与收件座位存进 `keepsakes`。后续访客只从这里带回纸玩具。两项记录都留在同一来源的本地存储中，不随云存档同步。遮挡与日期检查只约束游戏界面。

### 回声泉的回信

[回信规则](../js/echo_answer_core.js)复用同一份 `echo-paper`，与仅本趟有效的叶信分开。`readPaper` 经 `readAnswers` 校验回信、结局和脚印，兼容没有这些字段的记录。按**收回信的座位**索引，0 是一号，1 是二号。每人各留一封待完成的 `answers` 和一份最近完成的 `endings`。信中保存开放日、原礼物、地点、信物、预设句编号和可选的回忆、细节与访客。结局另记心愿。约定保存在 `echo-day`，两者独立。

- **封信**　`canAnswer` 限定谁能回。`basis` 从纸包、回忆礼物或已完成的回信取材。写信前和暂停恢复时先遮住画面，草稿只在内存。信桌由 `answerMail` 提供各座位是否到期、等候、可重走，不下发正文或信物给地图。
- **同行**　`answerPlace` 与 `endingLine` 根据两人的选择确定地标和结局，`aidFor` 根据旧玩具和信物决定解困动作。[分支表](story/drafts/echo-spring-answers.md)与四语短句须同步维护。`stepEchoTouches` 在这段只合并两侧合法的扶稳和解困动作。同意同行和最后揭晓各自单独操作。
- **细节**　[细节与寻迹规则](../js/echo_detail_core.js)只在有效回忆上接受 `pin`。其中 `part` 指向该经历的两个真实细节之一，`why` 指向三种理由之一。缺失或无效时照常读信。继续回信沿用经历，重新选择细节。读信人的猜想、提示和叶丛前的预测只在本趟有效。
- **脚印**　`nextSecret` 结合两人的选择、旧经历和同一角色共用的 `tracks`，计算地点、办法和伙伴。双方轮换揭晓，`stepEchoTouches` 可合并照亮和帮忙。每轮只存至多六个不重复的伙伴编号，下一轮首位避开上轮首尾。详见[我记得那一下](story/drafts/echo-spring-details.md)。
- **保存**　[控制器](../js/social/echo_spring.js)核对存档和本机日期。跨日的草稿需重新写。封信、从新信第一次点「放它自由」、点「掀开叶子」时调用 `afterAnswer`，经 `readPaper` 整理后一次写回。保存失败留在原步骤。放手只清本侧待完成的信并更新本侧结局。掀叶只更新脚印，重走旧结局也能推进。重播、换心愿或退出本身都不改档。

### 回声泉的旧约定

- **保留哪些页**　[旧事规则](../js/echo_keepsake_core.js)保留每位伙伴的最新决定（`projects`），再从 `earlier` 取最多三页，以第一次和最近两次为限。合计六位、最多二十四个小对象。新选择和中间一页相同时先移出旧副本，避免挤掉别页。首次与最新一次恰好相同时仍保留首次的时间身份。只有两个座位都确认相同先后，`afterAnswer` 才写入。看旧页、揭晓、说话、单方同意、取消和再次呼唤均不改变顺序。
- **同一场天气**　`startCase` 选定天气后，`earlierStory` 从该天气原先确定的第一件事取材，优先还没演过的后续，候选中优先这位来客自己的往事。也可以在回信桌重逢后主动续一段。续篇只多记 `echo`（来自哪件事）和 `from`（哪位旧伙伴），用白名单核对伙伴和天气。找不到有效的共同选择就沿用原故事。上个版本已被覆盖的往事无法补回。
- **双方操作**　切页重建地点、分工和呼唤状态。一个人看过的问号不会替另一边揭开。地图从 [echo_team_art](../js/adventure/renderer/echo_team_art.js) 进入 [echo_wish_art](../js/adventure/renderer/echo_wish_art.js) 和 [echo_keepsake_art](../js/adventure/renderer/echo_keepsake_art.js)，图形取同一份选择。角色隔离、重载校验、翻译、试听和静音复用原有入口。保留的记录中没有谁先改选、英语内容或个人理由。

### 回声泉的两段往事

- **配对**　[echo_cross_core](../js/echo_cross_core.js) 读取 `projects` 和 `earlier`，从不同天气中各取一个已完成的原选择。每种选择只取一页。两页可以由同一位伙伴带来。跨天气共十二对，优先新组合，再按最久未重玩的顺序。待兑现的组合暂不参加。相册可另带一段经历或已拆的回忆礼物，不能替代配对条件。
- **两边各藏一张**　`answerCross` 依次经过 `peek → leaf → exchange → trail → listen → care → guess → open → help → won`。[echo_leaf_core](../js/echo_leaf_core.js) 的 `leafDeal` 分配观察者和装篮人，打乱两边的选项。观察者从[四类需要](../js/echo_leaf_stories_core.js)各抽到一个动作，每类三个变体，选一个动作。另一席从六种两两搭配里选一篮。两边能先后选或双指一起选，选完一边就收起那一边。两边都选完才清空 `deal`，用 `cross.leaf` 的 `scout`、`story` 和 `bag` 记下本趟的分工和决定。
- **听动静，找脚印**　[echo_guest_core](../js/echo_guest_core.js) 用同一对往事的种子生成足迹表。观察者和装篮人各选一条线索，前者决定地点，后者决定声音。收好后可口头交换，也可用 `crossReport` 各自公开。表中每行、每列都恰好有小黄鼠、小兔和小鸟各一次。只知道一条线索时，即使知道观察和篮子，仍有三种受助者、三种不同物品和两种落点。表共十二种，重玩可能重复。
- **原来是给它的**　各自选过一次才显示两人的猜想，猜错也可 `crossFollow`。这时 [guestReading](../js/echo_guest_stories_core.js) 用观察编号和表中受助者解释刚才所见，写入 `cross.leaf.want` 并重算落点。说过但猜错的物品可以用过去式提起。两条线索都主动报告后才能在揭晓前点选合并依据。两人分别选帮法，相同才可 `crossCarry`。若改选和确认同时发生，改选优先。
- **路线末拍与最终落点**　来源伙伴、上次先做的事、回忆和本趟种子共同影响第 1 拍的接星者 `starter`。[echo_pace_core](../js/echo_pace_core.js) 的 `approachPair` 对两侧分别等概率抽取奇偶，再从对应的路线中抽取一条。每侧有 11 种走法，拍数为 `distance + delay - boost`。同一趟翻回同一对不会重抽路线。合计 2～10 拍，`lastCatch` 在奇数拍返回起手侧，偶数拍返回另一侧。玩家选的篮子归这一侧，剩下两样归对岸。在交换叶片时先按小黄鼠本身试算，揭晓受助者后重新确定 `arrives = lastCatch(pace, starter) ^ Number(leafPass(leaf))`。篮里有受助者所需的东西就停，缺了才再传一次。这一次不计入 `starCount`。猜中与否和故事开头都取最终的 `arrives`。
- **同屏能看见什么**　固定动作和受助者，六篮中各有三篮会停或再传。选项都在同一块屏幕上，两人要自行挡住操作。选好后，[两边的提示](../js/views/adventure/echo_leaf_view.js)、地图和可用短句都不标出还没分享的内容。提问不会让翻译、图标或回答选项自动带出同伴的选择。`crossThink` 只展开四种物品，`crossOffer-*` 才说出自己的推想。允许猜错、取消或改口，不改 `cross.leaf`。`crossShare` 只分享本席的动作或篮子，双指同按后两边都能复述自己的话。
- **互报线索**　`crossPaths` 首次进入 `trail`。到 `guess` 后，无人确认揭晓时可用 `crossChat` 回到 `exchange`，此时只复述观察、篮子和已知需要。再次按 `crossPaths` 返回 `guess`，保留足迹表、帮法、看过的路和猜想。[echo_side_core](../js/echo_side_core.js) 的 `sideSay` 把点选的短句交给 `crossSpeech`。看过自己一边才能报这一侧的拍数。双方都报过数，才会在回应同伴时提供合计。两人可以猜得不同，也能先不猜。两人确认后进入 `open`。[逐拍传星](../js/adventure/renderer/echo_pace_art.js)与规则共用 `starCount` 和 `starBeatMs`，[小黄鼠和两篮物品](../js/adventure/renderer/echo_leaf_art.js)在路线走完后演出停住或再传，低动态模式直接显示最终落点。
- **商量与兑现**　`help` 时每侧可独立察看迹象，预判留下这一件会有什么变化。选同一件事并各自点头才进入 `won`。改猜或改选清除双方确认，双指同按先处理叫停。重逢走 `return → both`，[echo_wait_core](../js/echo_wait_core.js) 的 `waiting[key][1-first][wait]` 给出变化、一号的 `assist`、二号的 `act` 和共同结局。再玩同一对时，上次等过的一侧换另一种迹象。
- **记住理由**　`help` 中仅当同伴刚问过当前提议对应的 `Why`，才会暂留直接回答。每席保留最近一条 `{pick, kind}`。`pick` 是当时的提议，和最终决定 `first` 分开。改选保留原话，「不留理由」清除本席回答和双方确认。重逢时可翻看另一席留下的理由。`reasonWord` 还原短句编号，按当前语言显示。两人帮完后，[echo_reason_core](../js/echo_reason_core.js) 的 `reasonGift(key,pick,kind)` 在原说话者那侧配上对应的一句回应。没有理由也能完成。
- **猜猜心意**　重逢仍在 `return`，两人都还没确认帮忙时，可以进入 [echo_heart_core](../js/echo_heart_core.js) 的 `heart`。`why` 按原发言者索引，`heart.cards`、`heart.picks`、`seen` 和 `heartKnown` 按猜的人索引。每人只猜对方留下的那句话。两个候选都支持当时的 `pick`，预判须符合当时的分工和已知的 `wait`。同一约定重新打开仍给同一对候选，顺序可变。猜好可改，只有原发言者点「揭晓我的话」，[界面](../js/views/adventure/echo_heart_view.js)才会标出原话和猜想是否一致。直接翻看会置 `seen`，先问 “Remember why?” 会置 `heartKnown`，因为原话已进入对方的可选回答。本次不再猜这句。退出猜心后仍要各做一次约定的动作。
- **存档**　[echo_answer_core](../js/echo_answer_core.js) 的 `afterAnswer` 在双方同意、双方完成重逢动作时更新本机 `echo-paper` 的 `crosses`。每对一条，保留组合、来源伙伴、`arrives`、`first`、兑现状态和可选的回忆副本。`wait` 只记留到下次那件事的变化编号（0 或 1）。可选的 `why` 按座位保存，空位用 `null`。读取时只接受有效提议及 `A`、`B`、`risk`、`chance`，并校验预判的观察者和已保存的变化。没有有效 `wait` 的旧约定仍用两人呼唤兑现。路线、报拍、察看进度、猜想、原话文本和单边确认不入档。兑现无需原页或日期。两人另行确认跨日见面后才写入 `echo-day`。新约定的 `care` 只记录 `story`、`spot`、`sound`、`friend`、`want`、`plan`。重逢前只见包裹，双方兑现后才打开对应的回礼。缺失、越界或物品与观察和来客不符时只略过 `care`，保留原约定。篮子、足迹表、物品猜想、分享状态、个别选票、猜心候选和已读标记只留在当前会面。
- **维护**　[十二对往事](story/drafts/echo-spring-cross.md)、[路线问答](story/drafts/echo-spring-pace-lines.md)、[接星问答](story/drafts/echo-spring-star-lines.md)、[藏发现与篮子](story/drafts/echo-spring-leaf-lines.md)、[足迹与回应](story/drafts/echo-spring-guest.md)、[48 段等待变化](story/drafts/echo-spring-wait.md)、[96 句理由回应](story/drafts/echo-spring-reasons.md)、[猜心问答](story/drafts/echo-spring-heart.md)、[两侧提示](../js/views/adventure/echo_cross_view.js)和[地图演出](../js/adventure/renderer/echo_cross_art.js)共用相同的对象顺序。变动后核对 `tests/echo_cross_*.test.mjs`、`tests/echo_pace_*.test.mjs`、`tests/echo_star_*.test.mjs`、`tests/echo_leaf_*.test.mjs`、`tests/echo_guest_*.test.mjs`、`tests/echo_heart_core.test.mjs` 和 `tests/echo_reason_*.test.mjs`，浏览器专项从全新访客生成往事并重载回访。

### Family Pad 启动（2026-10-20）

```mermaid
flowchart LR
    Pad[Family Pad：host与token] --> Login[既有Keepwork登录：解析对应账号]
    Login --> Roles[读取该账号角色目录]
    Roles --> Title[角色选择页 / 无角色时新建]
    Title -->|用户选择角色| World[进入世界]
```

Family Pad 不再触发自动恢复最近角色，即使旧入口带有 `signin=direct`。其他入口的显式直入参数保持原行为。

### 战斗设计尺寸（2026-10-18）

```mermaid
flowchart LR
    Size[Canvas CSS宽高] --> Viewport[battle_viewport_core：1024×640设计尺寸]
    Viewport --> Scale[等比场景缩放 / 小屏沿用紧凑布局]
    Scale --> Draw[adventure_renderer：法阵、角色、特效、头顶状态共用Canvas变换]
    Draw --> Pixels[DPR仅控制栅格清晰度]
    Scale --> Hits[目标与状态区域转回CSS坐标]
    Draw --> Speech[实际角色头部矩阵转回CSS对白锚点]
```

大屏倍率取宽/1024与高/640的较小值，取消场景倍率不超过1的限制；小屏保留原倍率（高度不足270时缩小）。普通冒险与序章复用同一渲染入口，手牌和HUD保持原DOM布局。

### 角色读取失败与恢复（2026-10-12）

云端目录与资源预加载共用 `MAX_ROLES=20`；角色创建仍区分免费与会员名额。标题页在已登录时展示读取错误、隔离角色和暂停同步状态。

```mermaid
flowchart LR
    Local[账号本机目录与运行状态] --> Validate[资源准备与严格校验]
    Validate --> Playable[可用角色]
    Validate -->|失败| Backup[原始字节备份 / 暂停云端同步]
    Backup -->|手动重新读取| Retry[只读副本准备与校验]
    Retry -->|通过| Merge[仅补回缺失角色 / 保留当前同ID进度]
    Retry -->|失败| Backup
    Cloud[刷新云端角色] --> Preview[云端角色预览]
    Backup --> Preview
    Preview -->|用户选择备份并加载| Restore[保留备份 / 替换本机目录]
    Merge --> Resolved[全部恢复后解除保护 / 原备份继续保留]
    Restore --> Resolved
```

以下按当前源码（2026-10-01）展示主要模块与数据流，省略独立预览工具及部分玩法子模块。图中箭头表示启动、调用或数据传递，不是完整的 import 依赖图；GitHub 可直接渲染 Mermaid 图。

### 1. 游戏与实验室的分层

哈奇岛屿的静态渲染（2026-10-05）：视野物件集合跨帧复用，静态Y顺序与动态角色合并。树木仅将连续且不遮挡玩家的片段合成有界缓存，固定深度区间分组并保护当前视野批次，避免内存满后反复重绘；NPC、怪物、建筑与淡化树冠仍按原深度顺序绘制。地表在独立原生模块Worker中使用同一地形画笔，传回ImageBitmap；不可用或失败时恢复原分帧准备。

```mermaid
flowchart LR
    HanziPlayer[字典 / 文字记忆全屏动画] --> FrameGate[主循环提前返回 / 更新帧时钟]
    FrameGate --> Frozen[暂停场景 / 宠物 / 双人操作 / 战斗绘制]
    HanziPlayer -->|关闭 / 跳过 / 完成| Release[释放播放器 / 下一帧恢复]
    Island[六岛既有JSON与场景] --> ViewSet[带预留边界的视野物件集合]
    ViewSet --> Order[静态Y顺序与移动角色合并]
    Order --> Trees[连续树木片段缓存：最多24MiB]
    Order --> Actors[原角色与遮挡淡化绘制]
    Island --> Tiles[地表调度：视野与前方邻块 / 最多64MiB]
    Island --> Loading[首次进入：Loading / 暂停移动与场景绘制]
    Loading --> Warm[等待场景图集 / 仅准备当前视野地块]
    Earth[现实世界数据与对象准备完成] --> Loading
    Warm --> EarthSurface[现实世界 prepareSurface / 不绘制场景 / 只烘焙当前视野]
    EarthSurface -->|图片与全部可见地块就绪| Resume
    Warm --> Tiles
    Tiles -->|当前视野全部就绪| Resume[关闭Loading / 恢复模拟与绘制]
    Tiles --> Worker[island_terrain_worker：同一地形画笔 / 图集增量传输]
    Worker --> Bitmap[可释放ImageBitmap / 过期应答关闭]
    Tiles --> Fallback[Worker失败：原分帧画笔回退]
    Bitmap --> Canvas[冒险Canvas]
    Fallback --> Canvas
    Trees --> Canvas
    Actors --> Canvas
    Actors --> PetPaths[宠物绕障与自动聚会选址：共享按需路径Worker]
    PetPaths --> OriginalPath[原findPath与聚会算法 / 几何版本及离场检查]
    OriginalPath --> Actors
    OriginalPath --> LocalPath[近距离先做有界局部绕障 / 失败回退道路图]
    LocalPath --> GridRules[共享格点缓存 / 先比较路径代价再碰撞检查]
    Click[营地主角点击] --> Direct[原碰撞直线检查]
    Direct -->|绕障| HeroNav[island_hero_navigation：角色 / 场景 / 请求序号]
    HeroNav --> HeroWorker[island_path_worker：独立主角实例 / 可取消分片]
    HeroNav -->|不可用或失败| HeroFallback[同一 findPathSteps：主线程 2ms 分片]
    HeroWorker --> Valid[新点击 / 手动移动 / 开战 / 离场使旧应答失效]
    HeroFallback --> Valid
    Valid --> Actors
    QuestInputs[任务与装备相关状态：每帧轻量比对] --> MarkerCache[任务标记缓存：状态变化才重新检查]
    MarkerCache --> Actors
    MarkerCache --> Minimap[小地图与交谈邀请复用]
```

2026-10-20 寻路优化：岛屿距离不超过480的非直达目标先在起终点外扩96的区域搜索，最多512节点；仅接受到达原目标且长度不超过直线1.2倍加48的路线，否则沿用道路与全局格网回退。道路队列复用稳定最小堆；岛屿／地球格网缓存单次搜索的节点通行结果，城市和家园同样先排除无法改善代价的邻居。海岸和河段先用扩展包围盒排除远处边，再按原公式精算，采样间距和桥梁规则不变。主角、宠物、社交居民及宣传路线均通过原共享入口受益，未新增线程、存档或第三方依赖。

2026-10-17：粗指针触屏设备从首帧将场景画布 DPR 上限设为 1.25、地形纹理 DPR 上限设为 1；DOM 文字与交互坐标保持原样。桌面地形支持四分之一档密度，不将 1.25/1.5 一律提升为 2。地形密度独立于自动降画质，准备与绘制共用策略，避免缓存重建。后台地形仅复制新增或替换的图集；切岛复用已有图集，移除或替换时关闭旧位图。资源到达仅使实际使用该图集的地块失效，在途结果返回后核对依赖，无关图集不会取消任务。

任务标记缓存由renderer实例持有，`adventure_quest_marker_cache_core.js`每帧比较任务/库存/装备等相关字段的序列化快照，以覆盖原地修改；坐标、血量、计时和通用revision不参与。状态不变时每个NPC（含无标记）只求值一次，全部NPC共享一次按需属性快照；换角色、场景或内容配置引用时失效。缓存仅用于显示，实际接取/交付仍即时校验原规则。

```mermaid
flowchart TB
    subgraph Entry[页面入口]
        Game["Haqi.html"]
        Lab["HaqiCombatSim.html"]
    end
    subgraph Browser[浏览器编排与展示]
        Boot["adventure_boot.js<br/>语言初始化与启动"]
        Adventure["adventure_app.js<br/>冒险流程编排"]
        App["app.js + state.js<br/>实验室控制与状态"]
        GameView["view_adventure*.js<br/>Canvas 2D 场景与 HTML 菜单"]
        AtlasView["view_haqi_atlas / view_adventure_earth<br/>连续群岛地图 / 配对漩涡导航"]
        LabView["view_battle / batch / params / advisor<br/>实验室界面"]
        IO["浏览器 IO 与服务适配<br/>资源、存档、语言、社交、原服导入<br/>会员身份与官方充值商品价格"]
    end
    subgraph Core[纯规则层：可在 Node 中运行]
        AtlasGeometry["haqi_atlas_core.js<br/>相机 / 局部坐标转换 / 细节层级"]
        Rules["adventure*_core.js<br/>探索、任务、装备、宠物、副本"]
        Combat["combat_*_core.js<br/>战斗、公式、目标与 AI"]
        Shared["rng_core.js + combat_params_core.js<br/>种子随机数与 BalanceParams"]
    end
    Data["运行时 JSON<br/>data/adventure + data/kids<br/>实验室另支持 teen / sample"]
    Services["Keepwork CDN / SDK<br/>及已配置的在线服务"]

    Game --> Boot --> Adventure
    Lab --> App
    GameView -->|玩家意图回调| Adventure
    Adventure -->|状态与演出| GameView
    Adventure -->|只读地图模型| AtlasView
    AtlasView -->|选择目的地 / 浏览配对世界| Adventure
    AtlasView --> AtlasGeometry
    IO -->|按需地图清单与透明 WebP| AtlasView
    LabView -->|操作回调| App
    App -->|状态与结果| LabView
    Adventure --> Rules --> Combat
    App --> Combat
    Combat --> Shared
    Adventure --> IO
    IO --> Services
    Data -->|浏览器加载与校验| Adventure
    Data -->|注入 JSON 读取器| App
```

**分层边界：** 视图负责绘制和事件绑定，控制器协调玩法与 IO；核心规则不访问 DOM、网络或浏览器存储。冒险与实验室复用战斗规则，新增玩家内容以 kids 为范围。冒险细节见 [冒险系统](adventure.md)。

会员充值仅在打开充值页时，由 `adventure_membership.js` 调用 `adventure_recharge_pricing.js` 读取官方公开商品目录（只查询价格，不创建订单），合并并缓存查询；手动刷新可重查。金额、天数、续费日期与魔豆预估由纯 `adventure_recharge_core.js` 计算，再交给视图显示；价格失败时不使用猜测单价，账号身份与付款结果仍以现有 SDK 链路确认。

### 地球世界的按需数据流（2026-10-02）

### 城市节点副本（2026-10-03）

街景 1.0 在既有节点契约上增加可选 `streetscape`；详情见 [城市街景](city-streets.md)。所有原始地理资料保留在制作侧，不进入玩家存档。

```mermaid
flowchart LR
    Source[坐标 / OSM / GeoJSON] --> Import[place_import_core：米制转换 / 裁剪 / 来源]
    Import --> Archive[制作快照与缺口报告]
    Import --> City[单城 JSON streetscape]
    Art[透明 WebP / CDN 清单] --> City
    Generated[种子街道生成版本 1 / 2 / 3] --> City
    Living[版本3：华南组合街区 / 固定比例 / 生活设施] --> Generated
    Atlas[分组WebP Atlas / 裁剪帧 / 可替换招牌挂点] --> Painter
    Atlas --> City
    City --> Collision[street_core / navigation_core：碰撞与寻路]
    City --> Painter[view_city_street：分块缓存 / 视野索引 / 遮挡]
    City --> Motion[street_core：行人与车辆]
    HeroManifest[hero-art：20组现代男女老少] --> People[city_people_core：稳定配对 / 年龄混合 / 指定换装]
    People --> Motion
    Motion --> HeroDraw[hero_renderer：主角同款四向步行与转头]
    City --> Existing[既有节点互动 / 战斗 / 进度 / 返回链]
```

```mermaid
flowchart LR
    CityLandmark[世界地图城市大地标] --> CityConfig[按需单城JSON：明确节点绑定]
    CityConfig --> RootEntrance[现实地面城市总入口]
    CityConfig --> NodeEntrance[现实地面命名节点入口]
    RootEntrance --> Overview[城市总览：导航引用]
    Overview --> Node[同一节点副本ID]
    NodeEntrance --> Node
    Unconfigured[未配置的命名城市节点] --> Default[city_generated_core：种子街区 / 玩家队伍等级]
    Default --> Node
    Node --> Rules[纯规则：道具 / 条件 / 事件]
    Node --> View[俯视Canvas布景 / 已有NPC与宠物]
    Rules --> Battle[既有kids战斗与真实结算]
    Node --> Learning[既有可选语言交流]
    Rules --> Records[城市 / 副本动作与胜利：records]
    Node --> Local[返回链 / 坐标 / 未结束战斗：本机]
    Local --> Loader[轻量路由恢复活动副本]
    Loader --> CityConfig
    Loader -->|本机默认城市路由| Default
```

`adventure_city_dungeons_core.js` 管理节点契约、明确归属、道具和故事进度；城市加载器负责按需读取与过期请求检查。未配置城市使用 `adventure_city_generated_core.js` 的确定性街区，沿用试炼生命、儿童版技能与奖励，根据当前玩家及准备队伍的最高等级安排挑战。默认城市的来源、布局种子、挑战等级与队伍人数仅存本机以恢复活动场景。副本保留原有战斗结算接口，城市地图构造独立于线性清怪地图。生成技能只在开发期更新单城作者源与轻量路由，不调用运行时内容生成服务。

### 连续地球场景

2026-10-03：地球玩家导航允许已加载水域，`adventure_earth_boat_core.js` 根据地形和桥面推导临时船状态，`view_earth_boat.js` 叠放四向WebP与人物；不写入坐骑装备或云存档。道路采样在宽水域的已知岸端提供码头元数据，地球服务随局部场景更新并按需登记/释放船图集。普通地图抵达保持陆地校验，本机恢复可保留水上坐标。

```mermaid
flowchart LR
    RoadSample[城际道路完整采样] --> ShortBridge[短河桥面]
    RoadSample --> Dock[宽水域已知岸端码头]
    Terrain[已加载地形] --> Navigation[玩家与队伍水陆导航]
    Navigation --> Mode[按位置推导船状态]
    ShortBridge --> Mode
    Mode --> BoatView[四向船WebP与人物叠放]
    Dock --> BoatView
    LocalRestore[本机位置恢复] --> Navigation
```

```mermaid
flowchart LR
    MapButton[右上角地图按钮] --> Chooser[世界选择器：零 Earth 请求]
    Chooser -->|选择地球| Atlas[轻量索引 / 概览 / 城市目录]
    Atlas --> AtlasLayout[earth_atlas_layout_core：按屏幕疏密筛选 / 名称避让 / 点击命中]
    AtlasLayout --> AtlasView[全球图册：固定屏幕尺寸圆点 / 名称与周边点击 / 轻触抖动容错]
    Atlas -->|可见视野| Cache[EarthCache：合并 / 并发 / 字节预算 / 淘汰]
    AtlasView -->|选择城市| Prepare[加载到达区并校验安全落点]
    Prepare -->|成功后切换| Provider[连续地球提供器：局部物件 / 碰撞 / 寻路]
    Provider -->|步行邻域与前方预取| Cache
    Cache --> CDN[HelloWorld 地形 PNG / 城市 CSV]
    Cache --> StreamWorker[按需流送Worker：Offscreen地形与图集分类 / CSV / 道路与物件候选]
    StreamWorker --> StableCache[有界分类 / 道路拓扑 / 逻辑块缓存：输入版本失效]
    StableCache --> Packets[64行背压分包：重叠物件引用 / 仅新增地形分类]
    Packets --> Staging[暂存场景：增量复用 / 碰撞与静态索引 / 地表失效范围]
    Staging --> FrameCommit[帧边界交换引用：epoch与请求版本校验]
    FrameCommit --> Provider
    SharedBudget[earth_work_scheduler：共享2ms准备预算 / 无Worker同规则可暂停回退] --> Staging
    SharedBudget --> SocialStream
    ImageWorker[image_bounds_worker：岛屿与地球共用 / 按需启动 / 空闲释放] --> ResourceWarm[图集透明边界 / 新名单外观与宠物预热 / 异步解码]
    SharedBudget --> ResourceWarm
    ResourceWarm --> Canvas
    Provider -->|进入作者城市| Region[单城 JSON：居民 / 地标 / 故事 / 文化 / 美术引用]
    Region -->|附近交互| Story[内存故事 / 支线 / 语言学习]
    Region --> Portrait[按需 NPC WebP：进入登记 / 离开释放]
    Provider --> SocialStream[社交候选落点 → 视野与距离筛选：最多6位AI]
    SocialStream --> SocialScene[活动角色 / 随行宠物：同步淡入淡出与卸载]
    SocialScene --> Canvas[相机附近 Canvas 2D 渲染]
    Provider --> Wild[轻量出生点：359种四阶段目录 / 原始urban地类距离 / 玩家等级与装备战力]
    Wild --> WildStream[复用AI流送生命周期：视野附近最多6只 / 按需创建虚拟装备遭遇 / 淡入淡出卸载]
    WildStream --> Canvas
    Wild --> Existing
    Provider --> Canvas
    Provider -->|局部道路、真实地类与小装饰| SurfaceBake[单Worker地表烘焙：小物件与投影 / 磨损公路 / 渐隐路肩]
    SurfaceBake -->|OffscreenCanvas成品ImageBitmap / 分帧Canvas回退| SurfaceCache[有限地表分块缓存：边界变化才重排队列]
    SharedBudget --> SurfaceBake
    SurfaceCache --> Canvas
    Provider --> SceneViewCache[静态视野列表：128单位余量 / 索引失效刷新 / 活动角色Y合并]
    SceneViewCache --> Canvas
    Canvas --> FrameMeter[固定计数器：左下角FPS / 500ms更新 / 暂停重置]
    DeviceSettings[本机画质 / 昼夜 / 模拟天气偏好] --> Atmosphere[environment_core：日照 / 独立种子天气]
    Atmosphere --> AtmosphereView[environment painter：48粒子 / 12暖光 / 水体网格 / 颜色覆盖]
    Provider --> AtmosphereView
    AtmosphereView --> Canvas
    Provider --> Crossings[纯规则：短河段桥梁 / 宽水面截断]
    Provider --> CollisionIndex[纯规则局部碰撞索引：流送对象版本变化时刷新]
    CollisionIndex --> Walking[走路 / 寻路：仅查询附近道路和建筑]
    Crossings --> Canvas
    Crossings --> BridgeCollision[桥面通行：原始水体分类保持不变]
    Story --> Existing[现有团队 / 语言学习 / 战斗]
    Existing --> Records[持久化 records 分片]
    Provider --> Local[位置及未结束战斗：本机 IndexedDB]
```

`adventure_earth_core.js` 保持纯规则；浏览器加载由动态导入的 `adventure_earth.js` 负责。打包器明确排除启动包中的 Earth 内容，逐个保留原相对 JSON 路径。图层共享经纬度变换，不建立全球对象列表或位图；完整单城 JSON 与地理数据独立缓存。详见 [地球世界](earth-world.md)。

### 2. 批量模拟与可复现验证

```mermaid
flowchart LR
    UI["实验室批量面板<br/>数据集、参数、seed、场数"] --> Pool["sim_pool.js<br/>任务分配与结果汇总"]
    Pool -->|初始化数据与参数| Worker["sim_worker.js<br/>ES Module Worker"]
    Pool -->|批次任务| Worker
    Worker --> Batch["sim_batch_core.js<br/>runJob"]
    Pool -.->|无 Worker 时本线程回退| Batch
    Batch --> Engine["战斗核心<br/>公式、AI、种子随机数"]
    Engine --> Stats["批次统计<br/>胜率、回合、unsupported"]
    Stats -->|进度与结果| Pool
    Pool -->|汇总展示| UI
    CLI["Node CLI / tests<br/>直接导入纯规则模块"] --> Batch
    CLI --> Engine
```

相同 seed、数据和参数用于重现模拟结果；BalanceParams 统一提供数值覆盖。Worker 将批量运算移出主线程，未支持卡牌效果必须进入统计，不静默忽略。公式来源见 [Lua 对照表](lua-mapping.md)。

### 3. 本地存档与可选云同步

```mermaid
flowchart TB
    State["内存中的角色状态<br/>adventure_app.js"] --> Roles["adventure_roles.js<br/>账号隔离、自动保存、核心变化判定"]
    Roles --> Split["adventure_storage_core.js<br/>持久数据与临时状态拆分 / 组装"]
    Split --> Local["localStorage<br/>本地角色核心存档与待同步状态"]
    Split --> Runtime["adventure_runtime_store.js → IndexedDB<br/>当前生命、饥饿、坐标、计时、未结束战斗"]
    Settings["game_settings.js<br/>设备级画面与音频设置"] --> SettingsDB["独立 IndexedDB<br/>不触发角色同步"]
    Roles -->|登录后，仅核心变化置 dirty| Cloud["adventure_cloud.js<br/>分片组织与同客户端顺序写入"]
    Cloud --> FileIO["keepwork_file_io.js<br/>SDK 能力检测与 Cache 写入"]
    FileIO --> SDK["按需加载 Keepwork SDK<br/>workspace: HaqiAdventure"]
    SDK --> Parts["1. 写入变化的分文件<br/>物品、战斗背包、记录、宠物等"]
    Parts --> Index["2. 发布 roles/index.json<br/>仅保存当前小型状态与文件引用"]
    Index -->|成功应答后更新内存缓存| Cloud
    SDK -->|登录、主动刷新、首次读取未加载文件| Read["校验与组装<br/>保护本地未同步进度"]
    Read --> Roles
```

**存储边界：** 未变化分片复用已有引用；临时状态及设备设置不上传。云同步采用单客户端写入假设，不是多人实时状态服务器。SDK 支持时直接等待 Cache PUT 成功，否则兼容原 Cache 同步链路；失败、超时或身份变化不清除待同步状态。访客与网络失败时仍保留本地体验，详见 [用户存储](user-storage.md)。

## 2026-09-25 用户存储分层

当前云端入口为v2小型状态/引用清单；完整物品收藏、战斗背包、历史记录按角色分别保存，只更新变化的分文件。血量、饥饿、坐标、在线时长和未结束战斗仅存本机IndexedDB。`adventure_storage_core.js`负责纯数据拆装，`adventure_runtime_store.js`负责本地IO，`adventure_roles.js`按核心变化判断dirty。详见[用户存储结构](user-storage.md)；下文早期全量存档说明以该文为准。

## 原服导入分层（2026-09-21）

`haqi_original.js` 负责认证及选择性只读背包IO（默认全量以兼容独立测试页）；`haqi_import_core.js` 纯转换并校验新存档；`haqi_import.js` 暂存、身份核验与预览流程；`view_haqi_import.js` 渲染确认入口。预览复用现有背包/卡包面板，传入克隆存档且禁用持久化回调。最终确认才由 `adventure_app.js` 调用角色存储创建新角色，沿用账号隔离/并发写入检查，不直接写原服或云端。

## 1. 加载与运行模型

- 纯 ES Module + Vanilla JS，自带 `css/style.css`（不依赖 CDN，离线可用）；用任意静态 http 服务打开 `HaqiCombatSim.html` 即运行，无构建。
- `HaqiCombatSim.html` 只含顶栏 / `#main` / 底栏骨架，`<script type="module" src="js/app.js">`。
- 数据通过 `fetch('./data/{version}/*.json')` 加载，失败回退 `./data/sample/`。因此需要 http(s) 或 Live Preview 环境，`file://` 下 Worker 与 fetch 可能受限。
- 批量模拟运行在 `new Worker('./js/sim_worker.js', { type: 'module' })`，Worker 内只 import `*_core.js`。

## 2. 目录结构

见 [README.md](../README.md) "目录结构"。分层约定：

```
view_*.js  (DOM 事件) → app.js 回调 → state.js mutate → render(currentView)
                                    ↘ sim_pool.js → sim_worker.js → *_core.js
```

- `*_core.js`：纯逻辑，无 DOM / fetch / 全局副作用，Node 可直接测试。
- `view_*.js`：只渲染与绑事件，通过 `callbacks` 把意图交回 `app.js`。
- `state.js`：单一状态源，`subscribe/notify`。
- `data_core.js`（`readJson` 注入，浏览器用 fetch、Node 用 fs）、`llm_advisor.js`、`sim_pool.js`：唯一允许做 IO 的非视图模块。

## 3. 数据模型

### 3.1 数据集（只读，来自导出器）

```js
dataset = {
  version: 'kids' | 'teen',
  manifest: { cardCount, typeHistogram, supportedTypes, unsupportedTypes, unmapped, exportedAt },
  cards: { [key]: { key, spellName, type, target, pipcost, accuracy, hitchance, spellSchool,
                    requireLevel, canLearn, params: { damageMin, damageMax, damageSchool, dots, ... } } },
  charms: { charm: {[id]: {...}}, ward: {...}, miniaura: {...}, globalaura: {...} },
  statsByGear: { [school]: [ { from, to, hp, damageAllAbsolute, resistAllAbsolute, powerPipPercent,
                               outputHealPercent, criticalstrikeAllPercent, ... } ] },
  aiDecks: { [style]: { school, cards: [ { key, target: 'hostile'|'self', baseWeight, conditions: {colName: weight} } ] } },
  aiDecksByGear: { [school]: [ { from, to, style, cards: [ { gsid, key|null, count } ] } ] },
  hpTable: { [level]: hp },
}
```

### 3.2 BalanceParams（可写覆盖层，`combat_params_core.js`）

```js
params = {
  version: 'kids' | 'teen',
  global: { maxPips, maxRounds, handSize, deckCapacity, deckEachCapacity, deckPresetCopies,
            critDamageRatio, dodgeDamageRatio, maxSpellPenetration, areaSiblingRatio, healPenalty },
  //   deckCapacity / deckEachCapacity：卡包总容量 / 单卡上限（Lua 卡包道具 stats[167] / [170]），默认 40 / 6，0 = 不限
  //   deckPresetCopies：未自定义配卡时官方卡组每卡份数（默认 3；模拟器项）
  perSchool: { fire: { hp: 1, damage: 1, heal: 1, accuracy: 0, powerPip: 0, resist: 0, crit: 0 }, ice: {...}, ... },
  //   hp/damage/heal 为乘子；accuracy/powerPip/resist/crit 为加法百分点
  cardOverrides: { [cardKey]: { pipcost?, accuracy?, params?: { damageMin?, damageMax?, ... } } },
  fairPlay: null | { maxHp: {fire: n, ...}, forceDamageBoost, forceResist, forceAccuracyBoost, forcePowerPipChance },
}
```

`resolveParams(dataset, params)` 返回引擎实际读取的 `resolved`（卡牌模板已合并 override，perSchool 已归一）。`diffParams(a, b)` 用于面板高亮与调参器输出。

### 3.3 单位（`combat_unit_core.js`）

```js
unit = {
  id, name, side: 0|1, school, level, isBot,
  maxHp, hp, pipsNormal, pipsPower,
  stats: { damagePct: {school: n}, damageAbs: {school: n}, resistPct: {...}, resistAbs: {...},
           accuracyPct: {...}, crit: {...}, resilience: {...}, hitRating, dodgeRating,
           hitPct, dodgePct, penetration: {...}, penetrationReceive, powerPipPct,
           outputHealPct, inputHealPct },
  charms: [ { id, boostDamage, boostAccuracy, school, positive, dispelSchool, ... } ],
  wards:  [ { id, ... } ],
  absorbs: [ { remaining, school } ],
  dots: [ { school, perRound, rounds, casterId } ], hots: [...],
  miniaura: null | { id, rounds }, stun: 0, stances: [...],
  deckSpec: [ {key, count} ],            // setDeck → clampDeck 按 deckCapacity / deckEachCapacity 裁剪，deckTrimmed 记录裁掉张数
  deckSeq: [ cardKey... ], deckMap: [ 0|1|-1|-2|-3 ],  // 洗牌后的序列与状态：未抽 / 手牌 / 待弃 / 已用 / 失误补入
  cooldowns: { [spellName]: rounds },
  totals: { damageDealt, healDone, damageTaken, casts, fizzles, passes, noCardPasses },
}
```

卡包相关纯函数：`clampDeck(deck, {capacity, eachCapacity, cards, version})`、`deckCounts(unit)`（手牌 / 待弃 / 未抽 / 已用 / 失误 / 剩余 / 总数）、`isDeckExhausted(unit)`、`restoreDiscardedCard`。`playTurn` 对 `pick.discardSeqs` 的处理与是否出牌无关（Lua 允许弃牌 + 跳过）；无手牌时 `pass.reason` 为 `no_cards` / `deck_empty`。`checkFinish` 在双方存活单位全部打空且无 DOT 时提前判 `timeout` 平局（`decksExhausted=true`，纯加速，不改变结果）。

### 3.4 竞技场与事件（`combat_arena_core.js`）

```js
arena = {
  params: resolved, rng, round: 0, state: 'active' | 'finished',
  sides: [ [unit...], [unit...] ], globalAura: null | {...}, healPenalty: 0,
  events: CombatEvent[], stats: { perUnit: {...}, perCard: {...}, unsupported: {...} },
  winner: null | 0 | 1 | 'draw',
}
CombatEvent = { round, type: 'pip'|'pick'|'cast'|'fizzle'|'damage'|'heal'|'charm'|'ward'|'dot'|'hot'|'stun'|'death'|'end',
                casterId?, targetId?, cardKey?, amount?, crit?, dodged?, school?, detail? }
```

`advanceTurn(arena, picks)`：
1. 每个存活单位 `generatePip`；抽牌补到 `handSize`；cooldown / stun 递减。
2. `picks` 为 `{unitId: {cardKey, targetId} | null}`（由 Policy 给出；Human 由 UI 提供）。
3. 按顺序（先 side 0 再 side 1，或按 arena 顺序规则）逐个 `useCard`：合法性 → 扣 pips → accuracy → 分派 type 处理器 → 事件。
4. DOT / HOT 结算与递减，aura / miniaura / charm 时长递减。
5. 死亡判定；`round++`；`isFinished` 判胜负或超 `maxRounds` 判平。

### 3.5 策略（`combat_policy_core.js`）

```js
Policy = { pick(arena, unit, rng) => { cardKey, targetId } | null | Promise<...> }
```

- `DeckAttackerBot(aiDeckStyle)`：对手牌中每张卡查 `aiDecks[style].cards[key]`；权重 = `baseWeight + Σ(命中的条件列权重)`；条件列语义见 [data-export.md](data-export.md)；负权重剔除；加权随机选卡；目标按 `target` 字段（hostile → 敌方按低 HP 加权，self/friendly → 自己或最需要的队友）。
- `SimpleBot`：无 CSV 时的后备：队友 HP < 40% 且有治疗 → 治疗；有 blade 且可出大招 → 大招；否则最高期望伤害卡打最低 HP 敌人；出不起则 Pass。
- `HumanPolicy`：返回 Promise，`view_battle.js` 在玩家点选后 resolve。

## 4. 批量模拟

- `sim_batch_core.js`
  - `buildMatrix({ schools, modes, levels, gearBand, composition })` → `matchup[]`，`composition` ∈ `'mirror-school'`（同系队）| `'mixed'`（随机混编）。
  - `runOne(matchup, resolved, seed)` → `{ winner, rounds, perSide: {damage, heal, fizzles}, cards: {...}, unsupported: {...} }`。
  - `aggregate(results[])` → 胜率、Wilson 95% 区间、平均回合、场均伤害 / 治疗、fizzle 率、卡牌使用频次与贡献伤害、未支持卡出现次数。
- `sim_worker.js`：`onmessage({ dataset, params, matchups, gamesPer, seed })`；每 50 场 `postMessage({type:'progress', done, total})`；结束 `postMessage({type:'done', results})`。
- `sim_pool.js`：按 `hardwareConcurrency` 建 Worker；按 matchup 分片；合并结果；支持取消。

## 5. 调参器（`sim_tuner_core.js`）

- 输入：矩阵配置、当前 params、可调维度（默认 `perSchool.*.{hp, damage}`）、步长、迭代上限、每次评估场次、seed。
- 目标：`loss = Σ_matchups (winrate − 0.5)²`（可加权：1v1 权重高）。
- 算法：坐标下降；每个维度尝试 ±step，取 loss 最小；无改善则 step 减半；到达迭代上限或 step < 最小步长停止。
- 输出：`{ params, history: [{iter, loss, change}], before: matrix, after: matrix }`。
- 运行在 Worker 池上（每次评估是一次批量任务），UI 显示进度并可中止。

## 6. LLM 建议（`llm_advisor.js`）

- `buildPrompt({ aggregate, params, manifest, version })`：中文系统提示（角色：数值策划），附矩阵、平均回合、每系前 5 张高频卡及数值、当前 perSchool 系数、未支持卡占比；要求输出：诊断、建议、可选 ```json 参数块（BalanceParams 子集）。
- `requestAdvice({ endpoint, apiKey, model, prompt })`：`POST {endpoint}/chat/completions`，OpenAI 兼容；凭据仅存 `localStorage`。
- `extractParamsBlock(markdown)`：解析 ```json 块 → 可应用的 params 片段。

## 7. 页面路由（`app.js`）

| 路由 | 视图 | 说明 |
|------|------|------|
| `battle` | `view_battle.js` | 配置阵容 → 对战 → 结束面板 |
| `batch` | `view_batch.js` | 矩阵配置 → 运行 → 热力图 / 表格 / 导出 |
| `params` | `view_params.js` | 参数编辑 / diff / 导入导出 |
| `advisor` | `view_advisor.js` | 调参器 + LLM |

顶栏：数据集下拉（`discoverDatasets` 找到的 kids / teen / sample；切换时 `loadDataset` 并把 params 重置为该 version 默认值，若 localStorage 有同 version 的参数则恢复），数据集状态标签。

## 8. 测试

`npm test` = `node --test tests/*.test.mjs`，零依赖，30 例：

- `tests/formulas.test.mjs`：rng 确定性；`aboveMinBoost` / `damageExpression`（kids 逐项 ceil、teen 正负 buff 分治、穿透上限）/ `healExpression` / 治疗惩罚；crit / dodge / fizzle 阈值与大样本频率；五系 HP 曲线端点与装备 HP%；power pip 概率；`generatePip` 双版本；`canAffordCard` / `costPips` 本系 / 他系；竞技场伤害递增与 absorb。
- `tests/engine.test.mjs`：sample 数据集加载与预设卡组；1v1 跑通；同 seed 结果全等；2v2 / 3v3 / 4v4 完成；Random / Simple 策略；状态机（手牌 / 可出牌 / snapshot）；`perSchool.hp` 生效与 diff；X 费 DOT 与溅射 DOT；`buildJobs` 25 组 + 聚合自洽（A→B + B→A + 平局 = 1、CI 包含点估计）；`matchupMatrix`；`wilson`；调参器在假模型上收敛；LLM 提示词 / 参数块解析 / 启发式补丁。
- `tests/xml_lite.test.mjs`：声明 / 注释 / CDATA / 自闭合 / 实体 / 嵌套 / CRLF。

## 9. 意图 vs 现实

实施完成（2026-09-16）后的对照：

| 计划 | 实际 | 原因 |
|------|------|------|
| Tailwind CDN | 自写 `css/style.css`（约 180 行） | 离线 / 内网可用，避免外链 |
| `fast-xml-parser` devDependency | `scripts/lib/xml_lite.mjs` 零依赖解析器 | 配置 XML 结构简单；`npm install` 都不需要 |
| `config.js`、`i18n.js`、`data_loader.js` | 并入 `state.js` / `combat_presets_core.js` / `data_core.js` | 模块数量已多，避免碎片化 |
| `view_*.js` 通过 `callbacks` 回 `app.js` | `view_*.js` 直接 import `state.js` 的 mutator（`updateParams`、`setSetting`…） | 单页应用无需二级间接层；`view` 仍不含引擎逻辑 |
| `threat.json` | 未导出 | PvP 不使用威胁值 |
| 5 个测试文件 | 3 个测试文件 30 例 | 合并同类用例 |
| `HumanPolicy` 返回 Promise | `HumanPolicy.pick` 返回 `null`，由 `view_battle` 收集人类选择后调用 `playTurn(arena, picks)` | 半回合制下所有行动方同时出牌，同步接口更简单 |
| 单体 charm / ward 目标由 type 决定 | 由模板 `positive` 推断（`inferTargetKind`） | Lua 由客户端选目标、服务器不校验；陷阱 / 虚弱必须贴敌方 |

未支持 type（kids 37 张 5.3%，teen 53 张 4.2%）：`Dead`、`PickPet`、`CatchPet`、`Fizzle`、`SingleFreeze`、`ConversePositiveWard`、`SingleStealth`、`SingleGuardianWithImmolate`、`Enrage`、`SingleTaunt`、`AreaTaunt`、`AreaControl`。均不出现在官方 Aggressive 卡组，预设卡组过滤后批量报告的「未支持」为 0。

性能实测（Node 24 单线程）：teen 1v1 ≈ 5800 场/s，kids 1v1 ≈ 8200 场/s，teen 4v4 ≈ 1250 场/s；浏览器 8 worker teen 1v1 ≈ 14000 场/s。

分层未被打破：`js/*_core.js` 无 DOM / fetch（`node --input-type=module -e "import('./js/x.js')"` 可逐个加载，只有 `app.js`、`sim_worker.js` 依赖 `document` / `self`）。

## 10. 与仓库其他部分的关系

- 只读引用 `script/apps/Aries/Combat/ServerObject/*.lua` 作为规范来源，不修改。
- 只读读取 `config/Aries/`（gitignored）生成数据。
- 已在 `docs/aries/haqi-combat-sim.md`、`docs/CODEMAP.md`、`docs/TOPIC-INDEX.md` 登记。
- 计划中的「线上角色导入」「异步 PVP」「帕鲁式宠物/VIP 口粮」「卡牌多语言」不改变本节模块边界：玩家 IO 与 locale 表只能放在浏览器适配层或数据 JSON，`*_core.js` 仍禁止 `fetch`。对照 [player-import.md](player-import.md)、[async-pvp.md](async-pvp.md)、[pets-vip-innovation.md](pets-vip-innovation.md)、[card-i18n.md](card-i18n.md)。

## 11. Haqi.html 单人冒险（2026-09-17）

新增入口及 `adventure_app.js` 控制器。`view_adventure.js` 只构建DOM并传回事件；`adventure_renderer.js` 绘制Canvas世界/战斗；`adventure_assets.js` 负责HTTP资源与localStorage。规则拆为 `adventure_core.js`（任务/道具/成长/存档结构）、`adventure_world_core.js`（地图/移动/交互）、`adventure_content_core.js`（内容验证）。

`combat_pve_core.js` 复用 `combat_cards_core.js`、`combat_formulas_core.js`、单位和参数解析，不调用PvP半回合推进。PvE完整回合是所有单位生成魔力 → 怪物前置动作 → 玩家 → 怪物普通动作 → 怪物后置动作。怪物使用源脚本/HP基因/可重复技能池；玩家用有限卡包及装备附加牌。仅在公共伤害模块加入 `arena.mode === 'pve'` 分支，PvP行为由原34测试回归覆盖。

存档使用独立键和决定重演；世界装饰随机数与战斗随机数不共享。数据与资源准备为开发命令，所有运行时文件位于本目录，无父目录/兄弟模拟器导入。完整契约见 [adventure.md](adventure.md)。

## 12. WebP / CDN 与可选云存档（2026-09-17）

`adventure_media_core.js` 是纯资源策略：loopback默认local，线上默认CDN，显式查询参数可切换。`adventure_assets.js` 根据 `media.json` 读取WebP并设置CORS；`assets.json`仍为原版来源清单。Pillow开发脚本负责完整解码及无损转换，发布脚本生成内容哈希命名的上传计划、在远端验证后记录URL，不包含上传凭据。运行时不执行资源准备。

`adventure_cloud_core.js` 只处理版本化封装和原存档/战斗重演校验；时钟/UUID从IO层传入。`adventure_cloud.js` 按需加载Keepwork SDK core，使用独立PersonalPageStore workspace写入唯一检查点；验证远端原始JSON，避免SDK缓存/本地回退导致假成功。`view_adventure_cloud.js`只渲染连接、保存、列表、进度比较和确认，控制器负责替换本地进度。

云端恢复前检查账号未变化、本地原文与预览时一致、备份写入成功。任一失败均不覆盖主存档。SDK读写超时不等于请求已取消，失败提示要求刷新检查；不会自动重试覆盖同一文件。2026-09-25 起改为 savePageData(path,content,text,false,true) 暂存，再 syncToGit(path,true)，并通过服务器缓存 API 核验内容。角色目录读取也开启 useCache/useServerCache；保留自动云同步和角色冲突检查。钓鱼镜像仅在纪录变化时写入，完整玩法配置首次进入钓鱼才加载。

## 13. 技能演出

`spell-effects.json`集中定义45张冒险牌的演出类型、五系颜色、时间轴、粒子和召唤角色裁剪；`spell_effects_core.js`验证配置并独立播种视觉数据，`spell_effects.js`绘制Canvas演出。战斗控制器只改变cast事件展示时长，渲染器传入实际caster/target坐标。`HaqiEffects.html`提供无存档副作用的独立预览。详见[技能特效](spell-effects.md)。

## 14. 全卡库特效与共享变体

特效配置升级版本2：701个card引用225个base，变体共用品质光环。`prepare_spell_effects.mjs`显式映射所有导出type，`export_spell_names.py`通过Lua数据解析器导出中文名，`audit_spell_effects.mjs`同时校验全卡库和章节覆盖。工坊额外读取本地kids快照，游戏仍只读取原章节战斗数据；因此不会将未支持的战斗机制自动解锁。群体演出接收目标坐标数组，未修改战斗公式/规则。

## Shared engine subset: AI Work Company

```mermaid
flowchart LR
  Art[Shared head/body catalogue and WebP] --> Renderer[HeroRenderer / adventure_renderer]
  Renderer --> Haqi[Haqi game and avatar picker]
  Renderer --> Sync[AI Work Company subset sync]
  Art --> Sync
  Sync --> Company[Company autonomous policy adapter]
```

Haqi owns the shared renderer, independent textures and neck/sole anchors.
`bodyVariants.geometry` supplies per-variant frames; classic recolors still
inherit base geometry. Optional `footY` grounds unmounted/default poses.
`save.observer` omits the player object; social `sceneLabel` overrides bottom
text. Existing defaults remain unchanged. The company copies exact source and
art bytes, keeping task/account/permission policy in its own adapters.
`data/ai-personas.json` identifies the four unofficial AI personas.

### Shared city scenery and CSP-safe map icons (2026-10-22)

`data/adventure/neural-city-art.json` provides six independent WebP scenery
textures plus `homeItems` consumable by the existing home renderer, building cache
and collision catalogue. The map illustration is separate from navigable terrain.
`applyUiIcon` in `adventure_ui_art.js` applies the existing atlas cell directly to
an element for strict-CSP consumers, without injecting a stylesheet. It does not
change `loadUiArt` or the existing Haqi GUI.

## 历史变更归档

按日期追加的功能演进与早期增量设计记录已迁出至 [历史架构变更记录归档](devlog/devlog_2026-11-19-architecture-history.md)；日常新增开发记录继续写入 docs/devlog/devlog_YYYY-MM-DD.md。
