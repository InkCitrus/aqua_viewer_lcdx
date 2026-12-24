# 移植上游 Blue Archive（蔚蓝档案）主题与动物朋友页脚微调

## Goal

补齐上游 `RinNET_frontend`（`fb8df0f`）已上线而 `master` 尚未引入的 **`ba`（蔚蓝档案 / Blue Archive）主题**，并顺手同步 `animal-island` 页脚的 1 行属性清理（`a72dc18`），使 LCDX 自服完整具备 `legacy` / `liquefy` / `animal-island` / `ba` 四套主题。

> 交付边界：保留 Bootstrap 底座，保留 LCDX `NET` + `/assets/laochan.svg` 品牌（不引入 RinNET 字标），跳过冻结的 Ongeki/Chuni 改动；边修改边本地提交，**不执行 `git push`**。

## Requirements

1. **基底与修复**：以 `5b9cd54` 的 Bootstrap 兼容版 `ba.css` 为基底，直接叠入 `fb8df0f` 的页脚对齐修复（`align-items: center`、`min-height: 44px; white-space: nowrap`）与 `ThemeMenu` 留驻页脚行为。
2. **品牌适配**：不引入 `rinnet-title.png`、`rinnet-title-dark.png` 与 `LOGO-LICENSE.txt`；`AppShell.tsx` 导航栏与 `HomePage.tsx` 首屏保留 `NET` + `/assets/laochan.svg` 与粤 ICP 备页脚。
3. **点击特效与门禁**：引入 `ba-click-fx` v1.3.9（MIT 许可）经 `ba-effects-upstream.js` 动态懒加载（仅 `ba` 主题激活，尊重 `prefers-reduced-motion`），`.oxlintrc.json` 忽略第三方 `src/assets/ba/vendor/**`，确保 `npm run lint` 0 error、`npm run build` 通过。
4. **词条合规**：`src/i18n/zh.json` 与 `src/i18n/en.json` 同步新增 `App.Footer.BlueArchive`，严格保持双语键集合一致。
5. **冻结边界**：跳过 `OngekiEventAdmin`、`OngekiProfilePage`、`OngekiRecentItem`、`recent-item.css` 及 `DashboardPage` 中的 Ongeki Rating 变更。
6. **回归与视觉审计**：`themes.spec.ts` 与 `content-pages.spec.ts` 纳入 `'ba'`；在本地生产预览服务下实测并截图验收 BA 亮/暗双模式下的首页、仪表板、歌曲详情、KOP、机台控制、自制谱、二维码页与弹窗/提示。

## Acceptance Criteria

- [x] AC1 `THEME_FAMILIES` 包含 `ba`，页脚主题菜单可自由在 `legacy` / `liquefy` / `animal-island` / `ba` 与 `auto` / `light` / `dark` 间切换。
- [x] AC2 非 BA 主题主包与运行时不受 `ba-click-fx` 影响（独立懒加载 chunk `fx-CRMaEcb1.js`，主包仅增 1.54 kB gzip）；切入 BA 主题自动加载特效（`inBaMounted: true`），切出自动卸载 DOM 与监听（`afterLeaveBa: false`）。
- [x] AC3 全站不出现 RinNET 字标图片；首页与导航栏在 BA 主题下保持 LCDX `NET` + `laochan.svg` 品牌。
- [x] AC4 `PlayerQrPage` / `CardQrPanel` 二维码在 BA 亮/暗下保持白底黑码（`rgb(255, 255, 255)`）且加注 `data-ba-fx="off"` 防止点击特效覆盖扫码区。
- [x] AC5 `npm run lint` 0 error（6 warnings），`npm run build` 通过，`src/i18n/{zh,en}.json` 键集合完全一致（1382 === 1382），独立端口 `5190` 实跑全站 14 张截图与对比度审计通过，且未 `push`。（注：默认回归端口 `5187` 当前被宿主 `language_server` 占用，未擅自终止进程。）
