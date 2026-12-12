# 汉字 H5 与父页面协议 v1（`haqi-hanzi`）

汉字互动故事（`hanzi/hanzi_*.html`）设计为可独立运行的单文件 H5 页面：
- **独立打开或嵌入外网其他产品**：当 `window.parent === window` 或父页面未实现本协议时，页面保持完整中文体验，不报错、不阻塞、不依赖外部运行时。
- **嵌入魔法哈奇（字源岛任务与汉字字典）**。页面通过 `window.parent.postMessage` 与[宿主桥接模块](../js/hanzi/hanzi_animation_bridge.js)通信，实现多语言字幕、界面翻译、书写与完播任务结算。

## 1. 握手与安全校验

所有消息固定包含 `channel: 'haqi-hanzi'`、`version: 1`：

1. **子页面就绪（Child -> Parent）**
   ```json
   { "channel": "haqi-hanzi", "version": 1, "type": "ready" }
   ```
2. **父页面初始化（Parent -> Child）**
   ```json
   {
     "channel": "haqi-hanzi",
     "version": 1,
     "type": "init",
     "entryId": "hanzi-men",
     "sessionId": "hanzi-anim-1",
     "locale": "en",
     "subtitleLocale": "en"
   }
   ```
   - `locale`：宿主当前界面语言（`displayLanguage`，用于常用 UI 单语翻译）。
   - `subtitleLocale`：字幕辅助语言（用于字幕双语显示；若界面为中文但在字典/文字记忆中选择了外语学习，则 `locale` 为 `'zh-CN'`、`subtitleLocale` 为所选外语如 `'en'`）。
   - 父页面仅接收当前 `iframe.contentWindow` 且匹配预期 `origin` 的消息；子页面仅接收 `event.source === window.parent` 的消息（若存在 `document.referrer` 则同时校验 `event.origin`）。后续消息均携带同一 `entryId` 与 `sessionId`。

## 2. 多语言翻译（仅字幕双语同显，常用 UI 单语翻译）

1. **翻译请求（Child -> Parent）**
   ```json
   {
     "channel": "haqi-hanzi",
     "version": 1,
     "type": "translate",
     "entryId": "hanzi-men",
     "sessionId": "hanzi-anim-1",
     "requestId": "1",
     "texts": ["先有一扇门板。一扇，叫做户。", "开始", "重播"]
   }
   ```
2. **翻译响应（Parent -> Child）**
   ```json
   {
     "channel": "haqi-hanzi",
     "version": 1,
     "type": "translations",
     "entryId": "hanzi-men",
     "sessionId": "hanzi-anim-1",
     "requestId": "1",
     "locale": "en",
     "subtitleLocale": "en",
     "translations": {
       "先有一扇门板。一扇，叫做户。": "First comes a single door panel. One panel is called Hu."
     },
     "uiTranslations": {
       "开始": "Start",
       "重播": "Replay"
     }
   }
   ```
   - 父页面通过游戏本地多语言词典（`data/adventure/locale/en.txt`、`ja.txt`、`ko.txt`）查询译文，不调用外部模型，也不把缺失译文伪装成已翻译。
   - **字幕双语同显**：只有故事字幕（`#capText` / `h2#caption`）同时显示两种语言——主行保持中文原文，收到不同于中文的 `translations[zh]` 后在下方插入 `<span class="haqi-sub-trans">译文</span>`。
   - **常用 UI 单语显示**：按钮（`#start`、`#replay`、`#mute`、`#action`、`#demo`）、章节标题（`#capTitle` / `#chapter`）、进度栏（`#progress li`）、交互提示（`#hint`）与片头标签等根据 `locale`（`displayLanguage`）使用 `uiTranslations[zh]` 直接单语替换；当 `locale` 为中文或未收到译文时保持中文。

## 3. 完成书写（`written`）与故事完成（`completed`）通知

1. **完成书写（Child -> Parent）**
   ```json
   {
     "channel": "haqi-hanzi",
     "version": 1,
     "type": "written",
     "mode": "manual",
     "entryId": "hanzi-men",
     "sessionId": "hanzi-anim-1"
   }
   ```
   - V2 全字写完后调用 `window.haqiHanziWritten(mode)`。独立书写为 `manual`，看过单笔示范并自己写完为 `assisted`，用完整示范代写了任意一笔为 `demo`。仅看单笔示范不会推进笔顺。旧故事可以省略 `mode`，原有完成语义保留。
   - 宿主收到 `onWritten({ mode })`。字典和词卡练习忽略 `demo`。同一会话先看完整示范，再点「重新练习」写完，仍可收到一次手写回调。重复的示范和手写消息分别去重。只需要观看故事的宿主可单独决定如何使用这两个事件。

2. **故事尾声完成（Child -> Parent）**
   ```json
   {
     "channel": "haqi-hanzi",
     "version": 1,
     "type": "completed",
     "entryId": "hanzi-men",
     "sessionId": "hanzi-anim-1"
   }
   ```
   - V2 只有在本轮经过写字且到达尾声后，才调用 `window.haqiHanziComplete()`。直接描红只发 `written`。快速复习、仅看字形或跳到写字之后不发完成消息。自动播放会发 `written`（`mode: 'demo'`）和 `completed`。完播本身不能作为独立手写的依据。
   - 重播、切换模式、重新练习和跳幕会重置子页本轮事件。重新握手只重发本轮已有事件。旧页直接调用 `haqiHanziComplete()` 时，协议保留先补发无模式 `written` 的兼容行为。
   - 严禁在片头循环（`introPlay`）、加载、翻译或跳过时调用 `haqiHanziWritten()` 或 `haqiHanziComplete()`。

3. **退出动画（Child -> Parent）**

   V2 内嵌页获得焦点后按 Esc，会通过同一会话发送 `type: 'dismiss'`。展开声音菜单时优先收起菜单。字典与词卡的 `onDismiss` 关闭播放器并返回练习页，退出本身不产生任何完成事件。

## 4. 本地映射与兼容性

- 仓库内 `hanzi/` 目录下的 8 个正式汉字动画（`门`、`休`、`森`、`光`、`国`、`雨`、`明`、`武`）均已完整接入本协议，并在 [`js/adventure_dictionary.js`](../js/adventure_dictionary.js) 的 `localAnimations` 中映射到本地 `hanzi/hanzi_<拼音>.html`。

- 2026-10-18新增23个单文件故事，补齐当前字源岛30字。新增URL集中于 `js/hanzi_story_animations.js`，由现有 `localAnimations` 合并；`wu` 词条现在正确指向 `hanzi_wu_dance.html`（舞），原 `hanzi_wu.html`（武）作为额外独立故事保留。规范笔画、离线运行、协议内联及作者源说明见[汉字独立动画](hanzi-stories.md)。

- 2026-10-24 「手」`hanzi/hanzi_shou.html` 按同一 `haqi-hanzi` v1 接入。四笔描红全部完成后才发送 `written`，只在余韵 `sFinale` 发送 `completed`。片头 `introPlay` 不发这两个事件。本地与 CDN 地址见 `js/hanzi_story_animations.js` 与 `js/adventure_dictionary.js`。

- 2026-10-24 「目」`hanzi/hanzi_mu_eye.html`（画龙点睛）按同一 `haqi-hanzi` v1 接入。五笔描红全部完成后才发送 `written`，只在余韵 `sFinale` 发送 `completed`。片头 `introPlay` 不发这两个事件。本地与 CDN 地址见 `js/hanzi_story_animations.js` 与 `js/adventure_dictionary.js`。

- 2026-10-24 「西」`hanzi/hanzi_xi.html`（小雀回家）按同一 `haqi-hanzi` v1 接入。六笔描红全部完成后才发送 `written`，只在余韵 `sFinale` 发送 `completed`。片头 `introPlay` 不发这两个事件。「西」不在字源岛30字字典里，页面不挂到任何词条，只登记在 `hanzi/hanzi_index.html` 与 `js/hanzi_story_animations.js`（本地与 CDN 地址）。

- 2026-10-24 「耳」`hanzi/hanzi_er.html`（听风送来的信）按同一 `haqi-hanzi` v1 接入。六笔描红全部完成后才发送 `written`，只在余韵 `sFinale` 发送 `completed`。片头 `introPlay` 不发这两个事件。本地与 CDN 地址见 `js/hanzi_story_animations.js` 与 `js/adventure_dictionary.js`。

- 2026-10-24 「心」`hanzi/hanzi_xin.html`（把愿望送给你）按同一 `haqi-hanzi` v1 接入。四笔描红全部完成后才发送 `written`，只在余韵 `sFinale` 发送 `completed`。片头 `introPlay` 不发这两个事件。本地与 CDN 地址见 `js/hanzi_story_animations.js` 与 `js/adventure_dictionary.js`。
