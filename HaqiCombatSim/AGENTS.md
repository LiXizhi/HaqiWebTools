# AGENTS.md — `web/HaqiCombatSim/`

**《魔法哈奇·初心之旅》的游戏主入口是 [Haqi.html](Haqi.html)。** `HaqiCombatSim` 是沿用的历史项目名。用户要求启动、预览或截图时，默认进入完整的 2D 角色扮演游戏。

- 在本目录运行 `npm run dev`，或构建后运行 `npm run preview`，打开 `/Haqi.html`。
- 用户要看游戏实景时，进入游戏世界后再截图。没有存档时可用本地访客进入魔法营地。
- `HaqiCombatSim.html` 仅用于战斗模拟和数值验证。

服务器操作前先读 [SSH配置入口](docs/ssh-setup.md)，再读独立 HaqiGameServerLite 仓库的 `docs/ssh-setup.md`。每台新电脑先建立并验证统一 `haqi-us1` 别名及独立密钥；优先复用已有配置，不重复索要可用登录方式，不在仓库保存密码或私钥（用户约定，2026-10-24）。

父级规则见 [web/AGENTS.md](../AGENTS.md)。本目录是独立的纯前端 H5 子项目，**不适用** NPL 的 `NPL.load` / `commonlib.gettable` 规则。

## 社交优先与每日 RSI

遵循[哈奇 2D 项目大纲](../AGENTS.md)。先让家人、好友和语伴愿意结伴冒险，再让第二语言在合作时派上用场。默认用中文学英语实测，保持多语言对可扩展和手机 H5 轻量。

「开始迭代今天的内容」或白天收到迭代方向时，直接按 [haqi-rsi](.github/skills/haqi-rsi/SKILL.md) 启动独立监督服务，正常每天累计自主开发、实测和独立验收不少于 90 分钟。确认 Codex 可用额度耗尽时跳过当日剩余工作，保留进度，次日重新检查。仅当 Codex 订阅额度充沛时，按上级规则延长至 3 小时。单个智能体提前结束时接续下一轮，只有监督器核对时长、复测、验收和交付后才能标记完成。每轮改完调用 [haqi-player-qa](.github/skills/haqi-player-qa/SKILL.md)，换视角试玩、录屏、直接修复并复测。达到本轮时长目标、复测和独立验收全部通过后，再从全天素材中选出最精彩的一段实机 MP4 并总结全天成果。只有监督程序向钉钉「玩学研发群」统一发送一次。日常 RSI 按此要求做浏览器实测，另行发布时仍遵循下方发布验收规则。

每日 RSI 的 Git 操作由监督器统一执行。首次开发前快进拉取 `origin/main`，达标并验收通过后自动提交本轮改动、推送并核对远端。子轮只负责开发、测试和交接，其他任务仍遵循上级的提交约定。

每日 RSI 在选题前使用 [haqi-game-design](.github/skills/haqi-game-design/SKILL.md)，从游戏 UI、游戏交互、社交体验、游戏可玩性、沉浸感和语言学习六个方向主动找问题。每天在手机视口检查界面与操作，两者均可独立立项。对照优秀游戏改进，在 `Haqi.html` 录制同任务改前、改后视频，独立验收后把最有说服力的一组剪入当日唯一成片。单独设计或评审也使用该技能。PlayCraft MCP、pixelfx、plinkfx 仅供开发参考与预览。

## 先读什么

1. [docs/plan.md](docs/plan.md) — 阶段任务与当前进度
2. [docs/architecture.md](docs/architecture.md#架构图) — 先读架构图：游戏与实验室分层、批量模拟、本地存档与云同步；调整模块边界或数据流时同步更新此处图示，README 只保留入口链接
3. [docs/lua-mapping.md](docs/lua-mapping.md) — 任何数值公式改动前必须对照的 Lua 源码表
4. [docs/adventure.md](docs/adventure.md) — `Haqi.html` 的内容、存档、资源与已实施范围
5. [docs/player-import.md](docs/player-import.md)、[docs/async-pvp.md](docs/async-pvp.md)、[docs/pets-vip-innovation.md](docs/pets-vip-innovation.md)、[docs/card-i18n.md](docs/card-i18n.md) — 2026-09-18 计划需求（真实用户数据、异步 PVP、帕鲁式宠物/VIP 口粮、卡牌多语言）；实现前先读，不要编造生产接口、VIP 网关、翻译服务或凭据

6. [docs/gui-style-guide.md](docs/gui-style-guide.md) — 新增或修改冒险 GUI 前必读。关闭按钮统一使用 `js/ui/controls.js` 的 `createCloseButton`，不另造文字叉号或窗口专属样式。

## 模块拆分与日常维护（用户约定，2026-11-18）

本轮集中拆分已结束。后续维护、修复或扩展某项功能时，可以顺便拆分和优化该功能涉及的模块，例如合并重复的结算逻辑，或把存档操作移回负责该操作的模块。调整范围以本次功能及其直接调用链为限，并按实际影响运行相应的回归测试。

- 修改涉及共享状态的流程时，先找出负责写入的模块。若多个调用方重复修改同一状态，优先复用该模块的业务方法。现有 `getContext()` 保持兼容，按具体问题逐步收窄写入范围。
- 涉及异步操作或重试时，按玩家能观察到的结果验证职责边界。例如战斗结算负责奖励只发一次，战斗控制器负责返回世界；若返回失败，验收应覆盖再次点击能退出且奖励只到账一次。
- 只有同类状态冲突在多个功能中反复出现，且局部修复难以解决时，再规划跨模块调整。

## 硬规则

1. **源码保持原生 ES Module + Vanilla JS。** 用户于2026-09-18明确要求参考Maisi/MagicHaqi，允许Vite作为开发与发布工具；`npm run build`生成`dist/`，`npm run upload`发布到Keepwork CDN。源码仍支持普通HTTP静态服务，不引入TypeScript或前端框架。详见`docs/deployment.md`。
2. **引擎与 UI 分层。** 所有战斗逻辑放在 `js/*_core.js`，只能依赖其他 `*_core.js`，不得引用 `document`/`window`/`fetch`；这些模块必须能在 Node 里被 `tests/*.test.mjs` 直接 import。`view_*.js` 只渲染 DOM 和绑定事件，通过回调把意图交给 `app.js`。
3. **公式 1:1 移植并标注来源。** `combat_formulas_core.js` 中每个函数头部注释写出 Lua 文件与行号（例如 `card_server.lua damage_expression L1473-1516`），kids / teen 分支用 `version` 参数区分，不得"顺手简化"。发现 Lua 行为与本地实现不一致时，以 Lua 为准并在 `docs/lua-mapping.md` 记录。
4. **可复现。** 所有随机数走 `rng_core.js` 的实例，禁止直接 `Math.random()`；同一 seed + 同一参数必须得到同一结果（有测试守护）。
5. **参数只走 BalanceParams。** 调参器、数值面板、LLM 建议都只改 `combat_params_core.js` 定义的覆盖层，引擎读取 `resolveParams(dataset, params)` 的结果，不得在引擎里散落魔法数字。
6. **运行时数据入库。** `data/kids/`、`data/teen/`、`data/sample/` 是应用实际加载的 JSON，提交到 git。`scripts/export_data.mjs` 可从本机 `paraworld/config/Aries/` 重新导出以刷新快照；不要把卡牌数值复制进源码。
7. **未支持即透明。** 未实现的 `template.type` 必须计入 `unsupported` 统计并在批量报告中展示，不得静默忽略。
8. **开发日志写 `docs/devlog/devlog_YYYY-MM-DD.md`**，不要在 `docs/` 根目录或别处新增日志。
9. 用户可见文案为中文；代码标识符英文；不加 emoji。
10. **内容收录只针对儿童版（kids）。** 卡牌效果说明（`js/card_description_core.js`）、效果文案与 `data/adventure/locale/en.txt` 翻译补录等面向用户的内容工作，只覆盖 `data/kids/`；不移植、不补录、不翻译青年版（teen）内容（2026-09-26 用户约定）。teen 数据与分支保持现状即可，不为内容完整性任务去扩展它。

## 美术、Keepwork SDK 与 CDN（用户约定，2026-09-17）

以下是后续开发和上线必须遵守的约定。WebP/CDN 与可选云端检查点已接入；实际验证范围见 [docs/qa-report.md](docs/qa-report.md)。

### 可复用技能与源码

先定位 `lxzsrc/apps/`（本机 `C:\lxzsrc\apps`），读取该仓库及目标项目的 `AGENTS.md` 和适用技能再执行。下面路径相对于 apps 仓库；其他机器按实际 checkout 位置解析，不把绝对路径写进游戏运行时代码。

AIChat 及其 `school-teacher` 技能的唯一维护源位于 apps 仓库的 `official/apps/tools/AIChat/`。AIChat 已注册技能的 RSI/RRSI 评估使用该仓库的 `.github/skills/ris/SKILL.md` 和目标注册表。哈奇产品日常迭代使用本仓库的 `haqi-rsi`。不要到 `maisi` 或 `maisiDev` 查找、修改或同步 AIChat 的旧副本。

| 用途 | 技能路径 |
|---|---|
| 角色图集、场景、道具生成，WebP 转换、CDN 上传与预览报告 | `.github/skills/art-asset-generator/SKILL.md` |
| Keepwork SDK 的登录、PersonalPageStore 存储、资源上传及现有 CDN 库目录 | `official/apps/tools/AIChat/skills/keepwork-web-dev/SKILL.md` |
| 通过 Keepwork SDK CLI 压缩 WebP、上传用户 CDN、预览实际发布 URL | `.github/skills/keepwork-copilot/SKILL.md` |
| 使用现有七牛配置上传文件到 Keepwork CDN | `.github/skills/upload-deploy-cdn-files/SKILL.md` |

透明美术优先使用当前 Codex／agent harness 已提供的原生透明图像生成工具及技能（例如 `image_gen` 显式设置 `transparent_background: true`），批量任务也遵循此规则；不要在已有原生透明能力时改走 JPEG／白底生成再抠色的旧管线。保留生成结果的 alpha，直接转换 WebP；核验浅色、深色和实际场景底色上的边缘及完整轮廓。图集按完整物件的已核验边界重新打包，不盲切等分格线。仅原生能力不可用或用户明确指定时考虑旧管线；失败回退遵守所用工具／技能的规则并说明，不能静默降级。

SDK 源码可在 `lxzsrc/keepworkSDK/`（本机 `/Users/mac/lxzsrc/keepworkSDK`）核对；重点看 `src/store/PersonalPageStore*.ts`、`src/store/CloudDrive.ts`。技能和源码中的现有接口是依据，不猜接口或 CDN 地址。凭据按工具既有安全流程使用，不写进仓库、客户端代码、存档或日志。遵守所用技能的上传预览、确认和结果核验流程。

### 游戏图片与本地副本

- **网站构建和发布仅包含HTML、JS、CSS和配置JSON（2026-09-18）。** `dist`禁止包含WebP等静态美术或音频，发布时不重复上传；它们在平时资源准备流程中上传。所有入口和域名（包括localhost）默认使用清单既有CDN地址，源码归档副本仅供明确的离线模式使用。`upload`必须通过白名单暂存隔离。

- **每张运行时 WebP 不超过 200,000 字节（200KB）。** 先尝试无损，超限则使用高质量有损编码并按需等比缩小；保留透明通道，同步校正图集裁剪坐标。资源准备与测试必须检查上限。
- **Git 中可以保留本地美术副本，图片使用 WebP 格式。** 后续新增/转换图片按此准备，保留透明通道、图集帧布局和必要清晰度；在浏览器中核验解码、裁剪和动画。
- **线上版本的图片/美术资源必须使用永久 Keepwork CDN URL。** 本地 WebP 副本用于开发、离线运行和资源归档；通过明确的本地/线上资源配置选择，不能把本地路径或临时外链作为线上默认资源地址。
- 资源清单同时记录本地 WebP 路径、实际上传成功的 CDN URL、尺寸/裁剪、来源及哈希。原版 `assets_manifest.txt` 的完整条目保留为来源追溯；原图清单哈希与转换后 WebP 哈希分开记录。
- Canvas 图片加载要验证 CDN 的 CORS；需要 `getImageData` 的图片在设置 `src` 前设置 `crossOrigin`。发布前检查 CDN 图片可读、alpha 正常、图集裁剪无错位，并验证明确的本地运行模式。

### Keepwork SDK 存储

- 需要登录或跨设备存储时，优先使用 **Keepwork SDK**，不另造后端。云端进度使用 `sdk.personalPageStore.withWorkspace('HaqiAdventure')` 的作用域实例，保存和读取版本化 JSON。通用接口为 `createFile` / `readFile`；本游戏使用下述服务器 cache API 写入及成功应答路径（2026-09-30 用户更新）。
- Keepwork 适配器放在浏览器 IO 层，保持 `*_core.js` 纯净。保留当前本地自动存档、JSON 导入/导出和访客体验；登录取消、网络失败不能阻断游戏。
- personal workspace 使用 Cache 接口（2026-09-30 用户更新）：游戏采用单客户端写入假设，登录读取服务器最新状态，后续读取以内存为主；未加载文件首次使用才读，主动刷新/重新登录才重新读取。整文件保存通过作用域 store 的 `savePageData(path, 'content', text, true, true, {directWrite:true})`，此 SDK option 默认关闭，仅本游戏启用；直接等待 pageCache PUT 成功，不做写前 GET 合并或写后 GET 核验，不再在每次保存时检查远端版本。能力标志 `supportsDirectCacheWrite` 缺失时兼容原 `savePageData(...,false,true)` + `syncToGit(path,true)` Cache 链路，待新版 SDK 发布后自动启用减请求路径。失败/超时/身份变化不清除本地待同步状态；保留账号隔离、同客户端写入顺序及本地未同步进度保护。
- 同步记录存档版本与更新时间；加载云端存档仍走现有校验和战斗重演，处理本地/云端冲突后再替换进度，不能悄悄覆盖较新的进度。SDK token、密码和密钥不得进入游戏存档。
- 按需加载 SDK，不为只使用本地存档的启动流程增加必需网络依赖。引入前核对登录和存储接口；实际账号的远端读写仍需按 QA 记录验证。

### 第三方依赖仅限 Keepwork CDN

- **平台发行包限定例外（用户确认，2026-09-27）：** TapTap、TikTok、Discord 等平台专用发行包可接入该平台强制要求的官方 SDK，先核验官方来源和版本并隔离到平台适配层；官网/H5 默认发行包保持下述 Keepwork CDN 规则，不引入无关库。发行、合同和收费仍按 `docs/marketing/operations.md` 的授权范围执行。

- **只允许使用已经托管在 Keepwork CDN 的第三方库。** 所有第三方 JS、CSS、ES module、Worker/WASM 配套依赖均须使用已存在且核验过的 Keepwork CDN 地址；禁止从 unpkg、jsDelivr、cdnjs、esm.sh 等其他 CDN 导入，也不以 npm 打包或本地复制绕过此规则。
- 缺少 Keepwork CDN 版本时，选择已有库或用原生实现；不猜 URL、不引入外部 CDN 兜底。自己编写的项目模块仍可以使用相对路径。
- 以 apps 仓库中 AIChat 的 `keepwork-web-dev` 技能的 CDN 库目录为准，保持已有完整版本号；实际引入前验证地址与配套版本。不要因为库可用就额外引入，继续保持无构建的 ES modules / Vanilla JS 架构。

该技能中已登记的相关地址（按需要选择，不要求全部加载）：

| 库 | Keepwork CDN 地址 |
|---|---|
| Keepwork SDK core | `https://cdn.keepwork.com/sdk/keepworkSDK.core.iife.js` |
| Keepwork SDK 完整包 | `https://cdn.keepwork.com/sdk/keepworkSDK.iife.js` |
| Three.js r164 ES module | `https://cdn.keepwork.com/keepwork/cdn/vendor/three/three.module.js` |
| Three.js 0.128.0 传统脚本 | `https://cdn.keepwork.com/npm/three@0.128.0/build/three.min.js` |
| Tailwind CSS 3.4.16 | `https://cdn.keepwork.com/keepwork/cdn/tailwindcss@3.4.16.js` |

Three.js 两种版本二选一，插件必须匹配所选版本；当前 Canvas 2D 场景无需为遵守本约定改用 Three.js。

## 验证

- **战斗修改必跑快速回归（用户约定，2026-09-30）：** 每次修改战斗引擎、目标选择、卡牌交互、AI、宠物/坐骑、状态图标、倒计时、结算，或影响战斗的共享 UI/CSS 后，运行 `npm run test:battle`。新增战斗用例使用 `battle_*.test.mjs` 或更新脚本的收录规则；修复回归应补充可复现的行为测试。失败不得跳过或称作通过。
- **日常和发布前分层：** 日常先跑上述 Node 脚本，不默认启动浏览器或构建。发布前使用整体产品黑盒技能 `haqi-release-qa`（旧名 `haqi-battle-release-qa` 保留兼容入口），启动时选择简单（10 分钟内）、核心（约 30 分钟）或全部（约 90 分钟）；用户已指定范围则直接采用。档位范围见 [docs/product-release-qa.md](docs/product-release-qa.md)，日常战斗覆盖见 [docs/battle-regression.md](docs/battle-regression.md)。此分层覆盖下面日常浏览器检查的默认时机；简单冒烟不代替完整发布验收。

- 卡牌美术约定（2026-09-18）：新技能主体和专属动作图集以100KB为预算，当前打包器严格限制为100,000字节；卡牌背景仍严格小于24,000字节。其他资源保持原200,000字节上限。使用 `scripts/prepare_skill_art.py` 准备共享格图，并核验 `data/adventure/skill-art.json` 的来源、哈希、格号和CDN。

- `npm test`（`node --test tests/`）：公式回归、确定性、冒烟。
- 验证战斗模拟器时，打开 `HaqiCombatSim.html`，确认对战页能完整打完一场 1v1，批量页 1v1 × 五系 × 200 场能出矩阵。
- 改动引擎后，在 `docs/qa-report.md` 追加一条验证记录。

## 用户存储分层（2026-09-25 用户更新）

- personal workspace入口只存小型当前状态和分文件引用；完整物品收藏、战斗背包和历史记录分开，未变化的文件复用。禁止恢复为每次同步全量收藏/流水。
- 当前血量、宠物饥饿/血量、坐标、计时及未结束战斗只存本机IndexedDB，缺失时生命/饥饿默认满格。领取标记、物品数量、成长和阵容等核心数据仍持久化云端。仅核心变化才置dirty；详情见`docs/user-storage.md`。

## Game Server Lite 实际登录（用户约定，2026-10-23）

- Haqi 用户需要实际连接 `us1.gameserver.keepwork.com` 的 Game Server Lite，不能以 Keepwork 登录成功、健康检查或本地模拟代替游戏服入场。
- 验收应区分账号鉴权、网关分配、WebSocket `welcome` 与正式 Haqi 页面接入，实际测试并记录结果；未完成项不得宣称已登录。当前阻塞与实测见 `docs/qa-report.md` 的 2026-10-23 记录。
- 服务端继续在独立 HaqiGameServerLite 仓库维护；不将服务端代码迁回网页项目，不向未加密连接发送账号凭据。
- 游戏服必须向Keepwork API验证用户token有效，并严格核对返回的username与提交用户名一致；不能只相信客户端登录标记或解码token。当前实现为HTTPS网关核验后签发一次性票据，WSS世界服验票才入场。


## 词语交互统一接入 WordTree（用户约定，2026-10-19）

- 家园物品的语言咒语、对话跟读、词语朗读、打字和其他明确练习词语的交互，都必须关联同一套 WordTree 词条及本地学习记录，不另建互不相通的掌握状态。实现或修改这些交互前先读 [docs/word-tree.md](docs/word-tree.md#重复练习与基本理解用户约定2026-10-19)。
- **默认同一词语累计10次有效练习，即可在本地自动标记为“基本理解”（`basic`）。** 正确完成朗读或输入各计一次，按账号／角色／目标语言／规范词条累计，可跨场景、跨会话；同一句可反复练习，但同一次提交、回调或保存重试只能计一次。不是一句出现10个词就全部视为理解。
- 只计本次明确练习且通过校验的目标词语。展示、进入场景、播放示范、自动填入答案、空输入、错误回答、取消及过期异步结果均不计；普通正文遇见次数与有效练习次数分开。
- 达标只提升尚未基本理解的词；不降低已有更高状态，不伪造用户自评、不同新句答题证据或已验证掌握资格，不直接写云端掌握清单或发放掌握奖励。用户后续手动降级仍生效，不用旧累计次数立即覆盖。
- 计数、去重及自动标记规则放在共享学习核心／适配层，复用现有词库归一化和角色隔离的 IndexedDB。WordTree 未打开时也应记录，打开后或已打开时能反映最新状态；不得为每次练习强制请求模型或云同步。
- 文档区分用户约定与已实现范围；本条是开发要求，不代表现有全部入口已经完成自动计数。接入状态、边界和验收标准以 [WordTree 文档](docs/word-tree.md) 为准。

## 故事创作技能

按坐标复刻真实地点的道路、建筑、水岸和街景WebP，使用 [.github/skills/haqi-recreate-place/SKILL.md](.github/skills/haqi-recreate-place/SKILL.md)。保持真实底图与艺术补全的来源区分，复用既有城市副本身份和存档。

大城市内部地点和明确绑定的地图命名节点副本使用 [.github/skills/haqi-generate-city-dungeons/SKILL.md](.github/skills/haqi-generate-city-dungeons/SKILL.md)。城市大地标管理节点配置，城市总入口与各节点入口共享副本身份及进度，不按距离接管周边全部节点。

阅读、整理、创作或更新主线章节、NPC支线、双语对话与副本剧本时，使用项目技能 [.github/skills/haqi-story/SKILL.md](.github/skills/haqi-story/SKILL.md)。遵循其中的简明语言、稳定编号、作者源定位与章节拆分约定。

现实世界城市的语言、文化素材、NPC图集与任务内容使用 [.github/skills/haqi-populate-city/SKILL.md](.github/skills/haqi-populate-city/SKILL.md)。每城保存为独立的 `data/adventure/earth/cities/<id>.json`，世界索引只保留范围与引用，进入城市后加载；外观生成权重为创作配置，不冒充人口统计。


## 新岛屿与导航地图制作

新增或重绘哈奇岛屿时，先读 [新岛屿制作流程](docs/island-expansion.md#新岛屿制作流程2026-10-13) 与 [地图美术](docs/world-map-art.md)。先确定并生成游戏地图，再用真实布局参考与已核验的风格 WebP 生成每岛独立透明插画；保持完整画布坐标，文字和动态角色由程序叠加。正式清单使用 `detailStyle: illustration`，加载中及失败均不生成基础地形。必须核验道路/地标对齐、WebP预算、CDN和正式渲染入口，独立预览不代表已接入。当前准备及安装脚本的岛屿范围有限，扩展前核对实际参数，不能假定支持任意新ID或单岛安装。

## 汉字象形故事动画（`hanzi/`，用户约定 2026-10-18）

新增或重制 `hanzi/hanzi_*.html` 汉字故事动画前，必读 [hanzi/AGENTS.md](hanzi/AGENTS.md)：
- **先写设计文档**：先在 `hanzi/docs/*.md` 生成详细分镜与象形字源规划文档，再**逐字（one char after another）**实现与验证。
- **品质与时长对齐《森》《光》**：每个字必须用 2D 或 3D 完整讲述 1–3 分钟的象形文字故事（含书法开场、多幕情景交互、甲骨文/金文→小篆→楷书演进与部件拆解、逐笔描红、三组词意、自由余韵）。
- **单文件完全独立**：每个 `hanzi_<拼音>.html` 必须像 `hanzi_guang.html`、`hanzi_sen.html` 一样无外部本地 `.js` 文件依赖，单文件可直接独立打开运行。

## 互动序章（`Haqi.html?prologue`）

修改开场互动电影《失落的光》、双语剧本 `data/prologue/script.json`、插画清单 `data/prologue/art.json` 或序章四系大师／文字卡战斗前，先读 [docs/prologue.md](docs/prologue.md) 与 [docs/story/prologue-lost-light.md](docs/story/prologue-lost-light.md)。



## 游戏服多客户端（用户约定，2026-10-23）
- 游戏服允许任意网页来源/IP连接，包括127.0.0.1任意端口，仍须服务端验证Keepwork token有效且username一致；管理接口不随入场CORS开放。
- 同一Keepwork账号最多同时10个游戏客户端，包括同角色多开；每条连接独立playerId，重连ID可变化，第11条明确拒绝。名额服务端核验并维护，客户端不伪造在线状态或绕过上限。

## 同角色接管（用户更新，2026-10-24）
- 覆盖此前同角色多开约定：Haqi 同一已核验账号、同一角色仅保留最新入场连接，由游戏服踢出旧连接并通知其返回登录页；不同角色仍共享每账号10条连接上限。大厅不参与角色互踢。

## 游戏服验证分层（用户更新，2026-10-24）
- 日常游戏服连接修改和部署不必每次跑8000人负载测试；本次接管部署以功能回归及真实双页面同角色验收为准。容量/广播性能修改或明确要求时再运行负载测试。
