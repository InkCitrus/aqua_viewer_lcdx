# Implementation & Audit Report — `12-24-port-ba-theme`

## 1. 本地提交序列（均未推送，`origin/master` 仍为 `812b481`）

| 顺序 | Commit | 说明 |
| --- | --- | --- |
| 1 | `a1224b7` | `chore(task): 新增 12-24 Blue Archive 主题移植任务` |
| 2 | `d9e932e` | `feat(theme): 引入 Blue Archive 纹理素材与 ba-click-fx 特效引擎（去除 RinNET 字标）` |
| 3 | `979eedf` | `feat(theme): 接入 ba.css、主题目录注册与双语词条（含 fb8df0f 页脚对齐修复）` |
| 4 | `3c9580e` | `feat(theme): 适配外壳、首页、二维码防遮挡与 mai2 页面样式至 BA 主题（含 AnimalFooter 清理）` |
| 5 | `6db1e8b` | `fix(theme): 补齐 BA 首页 hero 下间距并扩展 BA 离线回归用例` |

## 2. 自动化门禁与实测结果

- **Lint (`npm run lint` / `oxlint src tests`)**：**0 errors, 6 warnings**（214 files；`src/assets/ba/vendor/**` 已加入忽略规则，`ba-effects-upstream.js` 直接通过）。
- **Build (`tsc -b && vite build`)**：**Exit 0**（4818 modules）。
  - `ba-click-fx` 成功拆为独立懒加载 chunk：`dist/assets/fx-CRMaEcb1.js`（604.55 kB / 248.72 kB gzip）。
  - 默认主 JS 仅从 `1,639.56 kB` 增至 `1,643.21 kB`（**+1.54 kB gzip**），主 CSS 增至 `736.41 kB`（**+10.26 kB gzip**）。
- **i18n 对偶**：`src/i18n/{zh,en}.json` 叶子键均为 **1382**，`onlyZh = []`、`onlyEn = []`。
- **离线回归端口说明**：默认端口 `5187` 当前被宿主 `language_server`（PID `30964`）占用，未终止系统进程，故未能在该端口重跑 `playwright.lcdx.config.ts`；已通过独立端口 `5190` 实跑覆盖全场景的 Playwright 探针。待端口空闲后可直接执行 `npx playwright test -c playwright.lcdx.config.ts themes.spec.ts content-pages.spec.ts` 补跑。

## 3. BA 多页面实机探针与 14 张截图审计

- **主题菜单**：包含全部 4 套主题（`经典` / `液态玻璃` / `动物朋友` / `蔚蓝档案`）与 3 种配色（`自动` / `浅色` / `深色`）；`ThemeMenu` 留驻页脚并正常显示 `浅色`。
- **特效生命周期**：切入 `ba` 后 `.ba-fx-host` 正常挂载（`inBaMounted: true`），切至 `animal-island` 后彻底卸载（`afterLeaveBa: false`）；公告弹窗实拍捕获到点击波纹与三角粒子。
- **审计发现并修复的缺陷**：
  - `HomePage` 在 BA 主题下因 `ba.css` 隐藏了 `.home-hero + hr` 且将 `.home-hero` 设为 `margin: 0`，导致「maimai DX 服务」标题轻微贴进 hero 底边。已添加 `[data-theme='ba'] .home-hero + hr + .row { margin-top: 2.5rem; }`，复拍确认桌面浅/深色与 390px 移动端间距均舒适清晰。
- **关键页面实测数据**：
  - `DashboardPage` 标题距导航栏净空 `16px`，`NoData` 状态提示条「重试」按钮对比度：**12.45**（亮）/ **11.36**（暗）。
  - `Maimai2SongDetail`：`jacketCenterOffset = 0.02px`，右上角关闭按钮固定在 `(16px, 16px)`（亮/暗双模式）。
  - `PlayerQrPage`：二维码容器带 `data-ba-fx="off"`，计算背景色 `rgb(255, 255, 255)`，暗色模式下保持白底黑码清晰可扫。
  - `Maimai2KopRankingPage`、`Maimai2CabmodePage`、`CustomChartListPage` 与 `BModal` 弹窗在 BA 亮/暗双模式下排版与对比度均清晰无异常。
