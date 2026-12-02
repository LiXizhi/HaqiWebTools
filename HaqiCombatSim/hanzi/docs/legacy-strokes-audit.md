# 存量汉字页笔画数据核查报告（B6）

> 生成脚本：`node scripts/audit_legacy_strokes.mjs`（共扫描 40 页）
> 结论：**25 页**已直接使用 Make Me a Hanzi 规范轮廓与中线，**13 页**当前使用手绘/艺术笔画数据（其中全部 13 字均已在 `hanzi/data/characters.json` 备好规范数据，待确认旧页处理边界后按需替换）。

## 一、待核实 / 手绘笔画页面清单

| 页面 | 汉字 | 状态 | 含 `medians` | 含 MMAH 轮廓 | 规范笔数 | 规范数据就绪 |
|---|---|---|---|---|---|---|
| `hanzi_guang.html` | 光 | hand-drawn | 否 | 否 | 6 | 已就绪 |
| `hanzi_guo.html` | 国 | hand-drawn | 否 | 否 | 8 | 已就绪 |
| `hanzi_huo.html` | 火 | hand-drawn | 否 | 否 | 4 | 已就绪 |
| `hanzi_men.html` | 门 | hand-drawn | 否 | 是 | 3 | 已就绪 |
| `hanzi_mu.html` | 木 | hand-drawn | 否 | 否 | 4 | 已就绪 |
| `hanzi_ri.html` | 日 | hand-drawn | 否 | 否 | 4 | 已就绪 |
| `hanzi_sen.html` | 森 | hand-drawn | 否 | 否 | 12 | 已就绪 |
| `hanzi_shan.html` | 山 | hand-drawn | 否 | 否 | 3 | 已就绪 |
| `hanzi_shi.html` | 石 | hand-drawn | 否 | 否 | 5 | 已就绪 |
| `hanzi_shui.html` | 水 | hand-drawn | 否 | 否 | 4 | 已就绪 |
| `hanzi_tu.html` | 土 | hand-drawn | 否 | 是 | 3 | 已就绪 |
| `hanzi_xiu.html` | 休 | hand-drawn | 否 | 否 | 6 | 已就绪 |
| `hanzi_yue.html` | 月 | hand-drawn | 否 | 否 | 4 | 已就绪 |

## 二、全部页面扫描总表

| 页面 | 汉字 | 状态 | MMAH 署名 | 规范笔数 |
|---|---|---|---|---|
| `hanzi_chuan.html` | 传 | mmah-verified | 有 | 6 |
| `hanzi_da.html` | 大 | mmah-verified | 无 | 3 |
| `hanzi_er.html` | 耳 | mmah-verified | 无 | 6 |
| `hanzi_guang.html` | 光 | hand-drawn | 无 | 6 |
| `hanzi_guo.html` | 国 | hand-drawn | 无 | 8 |
| `hanzi_huo.html` | 火 | hand-drawn | 无 | 4 |
| `hanzi_jing.html` | 径 | mmah-verified | 有 | 8 |
| `hanzi_kou.html` | 口 | mmah-verified | 无 | 3 |
| `hanzi_li.html` | 李 | mmah-verified | 有 | 7 |
| `hanzi_men.html` | 门 | hand-drawn | 有 | 3 |
| `hanzi_ming.html` | 明 | medians-only | 有 | 8 |
| `hanzi_mu.html` | 木 | hand-drawn | 无 | 4 |
| `hanzi_mu_eye.html` | 目 | mmah-verified | 无 | 5 |
| `hanzi_quan.html` | 泉 | mmah-verified | 有 | 9 |
| `hanzi_ren.html` | 人 | mmah-verified | 无 | 2 |
| `hanzi_ri.html` | 日 | hand-drawn | 有 | 4 |
| `hanzi_sen.html` | 森 | hand-drawn | 有 | 12 |
| `hanzi_shan.html` | 山 | hand-drawn | 有 | 3 |
| `hanzi_shang.html` | 上 | mmah-verified | 无 | 3 |
| `hanzi_shi.html` | 石 | hand-drawn | 有 | 5 |
| `hanzi_shou.html` | 手 | mmah-verified | 无 | 4 |
| `hanzi_shui.html` | 水 | hand-drawn | 无 | 4 |
| `hanzi_sun.html` | 孙 | mmah-verified | 有 | 6 |
| `hanzi_tian_field.html` | 田 | mmah-verified | 无 | 5 |
| `hanzi_tian_sky.html` | 天 | mmah-verified | 无 | 4 |
| `hanzi_tu.html` | 土 | hand-drawn | 无 | 3 |
| `hanzi_wu.html` | 武 | mmah-verified | 有 | 8 |
| `hanzi_wu_dance.html` | 舞 | mmah-verified | 无 | 14 |
| `hanzi_xi.html` | 西 | mmah-verified | 有 | 6 |
| `hanzi_xia.html` | 下 | mmah-verified | 无 | 3 |
| `hanzi_xiao.html` | 小 | mmah-verified | 无 | 3 |
| `hanzi_xin.html` | 心 | mmah-verified | 无 | 4 |
| `hanzi_xiu.html` | 休 | hand-drawn | 无 | 6 |
| `hanzi_you.html` | 游 | mmah-verified | 有 | 12 |
| `hanzi_yu.html` | 雨 | medians-only | 有 | 8 |
| `hanzi_yue.html` | 月 | hand-drawn | 有 | 4 |
| `hanzi_yun.html` | 云 | mmah-verified | 无 | 4 |
| `hanzi_zhi.html` | 知 | mmah-verified | 有 | 8 |
| `hanzi_zhi_peak.html` | 峙 | mmah-verified | 有 | 9 |
| `hanzi_zhong.html` | 中 | mmah-verified | 无 | 4 |
