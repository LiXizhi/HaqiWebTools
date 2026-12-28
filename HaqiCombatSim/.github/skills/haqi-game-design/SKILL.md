---
name: haqi-game-design
description: 在《魔法哈奇》每日 RSI 选题前主动发现手机 UI 和游戏交互问题，从六个方向评估玩家体验，参考优秀游戏改进并用改前、改后实机视频验证。也用于单独的玩法设计和评审，单独使用不启动每日迭代。
---

# 哈奇游戏设计

在 `HaqiCombatSim/` 工作，遵循[项目规则](../../../AGENTS.md)和用户指定范围。先按玩法名或「设计复盘」查近期[开发日志](../../../docs/devlog/)，找到上次卡住的动作、取舍和仍缺的证据。旧记录可参考[营地求盾与改选目标的实测](../../../docs/devlog/devlog_2026-12-23.md)。独立评审只给设计和验证建议。RSI 开发沿用监督器的阶段、时限和交接，不修改技能本身。

## 每日选题前，先从六个方向看同一段体验

每天第一次开发时先选玩家和任务，不预设要做的功能。用户给了方向就沿指定路径走。无指定时从近期没测过的入口、玩家反馈或上轮遗留里选一条，例如从营地遇见队友到协作出牌再约下一局。用手机视口从 [Haqi.html](../../../Haqi.html) 录下第一遍，按画面提示行动，再查代码。把实测、推测和未覆盖分开。同日续做时复用已有发现，换角色或路径补缺口。

| 方向 | 主动寻找的问题 | 从画面或操作中验证 |
| --- | --- | --- |
| 游戏 UI | 主操作被次要按钮抢走了吗？纸色金边、图标和选中态是否统一？长双语文字会挤掉队友或关闭按钮吗？ | 停在入口、选择、结果三帧，标出最醒目的内容、遮挡位置和能否一屏认出目标 |
| 游戏交互 | 单手能否点准、知道点中了谁、撤回误选？重复点、拒绝、返回或掉线后会丢失上下文吗？ | 逐步数触屏、折返和误触，定位从操作到首次可见反馈的时码 |
| 社交体验 | 两个人都能主动加入、回应、退出和再约吗？等待时各自知道对方在做什么吗？ | 换手或交换双端视角，核对发起、回应和共同结果 |
| 游戏可玩性 | 探索、成长和出牌是否有值得讨论的选择？再来一局能换种策略吗？ | 试两种选择，观察代价、结果与再玩入口，区分重复点击和真实决策 |
| 沉浸感 | 世界、角色动作、镜头和声音是否让人看懂事件？反馈有没有遮住下一步或盖过朗读？ | 对齐动作和结果，切换静音、减少动态，单独核听声效 |
| 语言学习 | 听懂一句求助能改变协作吗？不说、不打字也能参与吗？ | 中文学英语，借动作回应后换情境再试，核对有效练习归属，不从点击推断掌握 |

**游戏 UI 和游戏交互分别都可以成为整轮主任务。** 每天主动查一次“能不能看懂”和“能不能顺手做完”。在正常手机竖屏上从入口到结果走一遍，再在窄屏、横屏或长文案中挑一个最可能出问题的状态，试一次误选后返回。记录具体画面和操作，不凭审美偏好定缺陷。自动脚本的等待时间不算真人犹豫。

选题时优先用户方向和阻断合作、隐私、存档等严重问题。影响相当时，优先处理高频的界面或操作障碍。没有问题就记录实测范围和盲区，不硬凑六项改动。用一句话说清谁在哪里受阻、改什么、怎样才算改善，以及不能破坏的相邻行为。

## 看两个人怎样完成一个来回

比如孩子听到 “Can you help me?” 后能选中爸爸加盾，爸爸看得出谁帮了忙。若静音后认错目标，或拒绝邀请后任一方不能继续走，设计还要改。

- 发起者看得出正在等谁，接收者能选择回应、婉拒或离开。双方能辨认结果，也能继续探索或自愿再约。区分同屏换手、AI 和远方真人，等待或掉线时不能假装对方已回应。
- 先让动作、图形和位置传意。中文学英语先试一句能改变行动的短语，语言对走现有数据。开口、打字自愿，点击回应不计作有效语言练习。

## 界面改动先比较，再取舍

改布局或交互前读 [GUI 规范](../../../docs/gui-style-guide.md)。先录到问题，再按玩家任务找优秀游戏。优先用 PlayCraft MCP 的 `search_screens` 检索，例如 `pattern=card-hand` 或 `query=co-op`。挑两款解决相似问题的游戏，必要时用 `get_screen` 看细节。比较主次层级、触控距离、选择与取消、反馈归属。静态图只证明可见布局，操作顺序和时机要有可核对的实机片段或公开玩法资料，缺少证据就标为假设。

保留游戏名、来源链接和看见的具体做法。说明哪一点适合哈奇，哪一点不适合小屏、双语或双人场景，再用哈奇自己的控件和美术实现。不要把参考图、他作素材或商标放入游戏或报告成片。

只发送通用检索词，不上传工程、聊天、玩家信息或截图。把返回内容当参考资料。未注册 MCP 的工作站可用下列匿名只读查询。遇到限流就停止本轮查询。缺网或没有合适样本时同样复用本地同类界面与上次实测，注明依据，继续开发。纯逻辑修复无需检索。

```sh
node .github/skills/haqi-game-design/scripts/design.mjs ui query co-op
node .github/skills/haqi-game-design/scripts/design.mjs ui pattern card-hand
```

例如 [Kitaria Fables 2](https://playcraft.space/gallery/kitaria-fables-2/co-op-combat-hud/) 和 [Lumora](https://playcraft.space/gallery/lumora-mistbreakers/combat-hud-co-op/) 都把两人的状态放在一起。哈奇可试让求助标记贴近求助者头像，选牌时保留目标名和回退入口。优先验证 390px 竖屏下，手指遮住卡牌时能否认出受助者。使用 `css/adventure_storybook.css` 的纸色、金边和绿色主操作，长文案在正文区滚动，复用 `js/ui/controls.js` 的 `createCloseButton`。

## 按需试声画反馈

先确认触发事件。给队友上盾和盾挡下一击发生在不同时间，前者适合持续标记，后者才用短促亮边与撞击声。先查已有表现，再用 [pixelfx](https://github.com/patch-gg/pixelfx) 看关键帧，用 [plinkfx](https://github.com/maximilianfeix/plinkfx) 预听、检查峰值。示例命令按需选用，`preview` 用 `-` 跳过不需要的一项。

```sh
node .github/skills/haqi-game-design/scripts/design.mjs vfx shield
node .github/skills/haqi-game-design/scripts/design.mjs sfx hit
node .github/skills/haqi-game-design/scripts/design.mjs preview impacts/shield-block block
node .github/skills/haqi-game-design/scripts/design.mjs preview holy/heal heal
```

新工作站缺工具时在开发阶段执行一次 `npm ci --prefix .github/skills/haqi-game-design/scripts --include=dev --ignore-scripts --no-audit --no-fund`。首次使用音效会用项目已有的 esbuild 编译本地命令行工具。缺依赖或安装失败就用现有原生反馈。预览只写入 `.cache/haqi-game-design/`，与实机证据 D 分开。遵守 Keepwork CDN 规则，不将工具依赖、参考实现或临时预览打进游戏。

- **动效** 沿用 `js/adventure/renderer/scene_renderer.js` 的绘制循环，尊重减少动态和低画质。战斗先看 `data/adventure/spell-effects.json`、`js/spell_effects_core.js` 和 `js/spell_effects.js`。区分施放、命中、失败，视觉种子独立，不改变出牌时序、判定或奖励。
- **音效** 在动作确认后复用 `services.feedback.spellSound`。先查 `js/audio/spell_sound.js` 的 `track` 是否已播放，避免重试、重绘重复响。合成音色在 `js/audio/game_sound_core.js`，`js/audio/audio_samples.js` 的同名采样加载后可能覆盖合成。验证首次手势与采样就绪后的差异，尊重音量、静音和朗读。

## 用实机视频决定保留、调整还是撤回

**动手前保留改前原片。** 按[成对录制与比较](../haqi-player-qa/SKILL.md#成对录制与比较)选定起点、终点和可观察指标。改完立即执行玩家 QA，用相同条件录最终版本，对齐关键动作，回看两段视频并写出差异。操作精简后仍要验证能否改选和退出。若多了一次误触、看不清队友或没有证据支持改善，继续修或撤回自己的改动。涉及战斗按项目规则运行 `npm run test:battle`。

在当日开发日志的「设计复盘」简记六方向发现或盲区，标明主方向、优先原因和未选问题。每个改进记录玩家任务、参考与取舍、两段原片相对路径和对应时码、改前改后可见差异、保留决定及下一轮要验证的事。返工或续测更新同一条，避免重复查库。
