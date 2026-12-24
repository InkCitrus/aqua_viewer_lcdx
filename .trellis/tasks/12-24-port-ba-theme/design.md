# Design — Blue Archive 主题移植技术要点

## 1. 上游来源映射

| 上游来源 | 采用内容 | 跳过内容 |
| --- | --- | --- |
| `5b9cd54` (12-11) | `ba.css`（Bootstrap 版）、`bootstrap-adapter.css` 8 行、`globals.css` 1 行、`theme-catalog.ts`、`i18n` `BlueArchive`、`app.tsx` `ThemeRuntime`、`ThemeMenu.tsx` button/aria-current、`AppShell.tsx` `app-navbar-actions`/隐藏 BA 内圈 LoadingBar、`Toasts.tsx` `shell-toast`/`data-tone`、`ConfirmDialog.tsx` `confirm-dialog-action`、`HomePage.tsx` 布局钩子、`Maimai2ProfilePage.css`、`Maimai2ServerMissionsPage.css`、`src/assets/ba/**`（去字标）、`public/assets/ba-notices.txt`（去字标说明）、`README.md` | `rinnet-title*.png`、`LOGO-LICENSE.txt`、`OngekiEventAdmin.*`、`OngekiProfilePage.tsx`、`OngekiRecentItem.tsx`、`recent-item.css`、`DashboardPage.tsx` Ongeki Rating 段、`ThemeMenu` 移入导航栏与显示“蔚蓝档案”文案 |
| `fb8df0f` (12-13) | `ThemeMenu` 留驻页脚 + 显示 `Auto/Light/Dark`；`ba.css` 页脚 `.shell-footer-layout` 与 `.shell-footer-controls .dropdown-toggle` 对齐补丁 | 去 Bootstrap 类名重命名、Chuni/Ongeki 抽屉统一 |
| `a72dc18` (10-16) | `AppShell.tsx` `<AnimalFooter>` 移除 `type="tree"` 属性 | Ongeki 活动页 |

## 2. LCDX 专属适配细节

- `HomePage.tsx`：不引入上游 `turtle.svg` 和多游戏列表，仅给现有 LCDX 结构挂上 `.home-page` / `.home-hero` / `.home-intro` / `.home-action` 类名，并在 `ba.css` 中清理 `.ba-home-logo` / `.ba-navbar-logo` / `.home-connect` 等无用规则，同时确认 `.home-hero` 网格规则与 LCDX `HomePage.tsx` 的两列结构匹配。
- `CardQrPanel.tsx`：扫码区外层加 `data-ba-fx="off"`，防止点击特效叠加在二维码上影响扫码。
- `Maimai2SongDetail.tsx`：BA 主题下抽屉背景、关闭按钮在暗色模式下的反色与对比度（`[data-theme='ba'][data-color-scheme='dark'] .btn-close`）需在实机审计中确认。
- `.oxlintrc.json`：`ignorePatterns` 添加 `"src/assets/ba/vendor/**"`；检查 `src/assets/ba/ba-effects-upstream.js` 是否通过 `oxlint`。
