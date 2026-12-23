# 选择性同步上游 `backup` (`99029d7..fb8df0f`) 推荐增量与 PR #65 改进回搬

## Goal

在**不破坏当前 Bootstrap 样式底座**（全仓 90/124 个 `.tsx` 依赖 Bootstrap，含 12-18 刚合入的 `custom-charts` 34 个文件）且遵守 LCDX `mai2-only` 部署边界的前提下，把上游 `RinNET-OpenSource/RinNET_frontend` 自上次同步基线 `99029d7`（2026-09-29）至 `fb8df0f`（2026-12-13）期间**真正对本服有收益、低风险的推荐改动**按意图移植到 `master`，并回搬提给上游的 PR #65（`fe78b43`）里打磨出的 5 处 KOP 榜单体验与边界改进。

> 交付边界：边修改边本地提交，**不执行 `git push`**，完成后执行全量静态与浏览器回归审计。

## Background

- 上次上游同步：`2026-10-09`（归档任务 `10-09-backup-increment-sync`，基线停在 `99029d7`）。
- 镜像分支：`backup` 与 `origin/backup` 已快进对齐到上游 `main` 最新 `fb8df0f`（11 个新增提交）。
- 增量结构：
  - 3 个提交为本仓作者回馈上游（`593510f` #63、`c9239dd` #64、`fe78b43` #65）。前两个已在 `master` 等效落地；#65 的主体来自本仓，但在提 PR 时额外打磨了加载态防闪烁、异步卸载守卫、`current` 兜底入列表、`isOpen` 标签、`unwrap()` 裸对象兼容等细节。
  - 8 个提交为上游服主 `HoshimiRIN` 提交：4 个 Ongeki 活动相关（本服冻结）、1 个上游测试服 CI（不适用）、1 个社区贡献者补充（`575b11a`）、1 个 Blue Archive 主题（`5b9cd54`，内含 4 处全主题通用改进）、1 个移除 Bootstrap 的全仓 UI 重构（`fb8df0f`，内含 2 处 `mai2` 歌曲详情抽屉对齐修复）。

## Requirements

1. **逐提交分类留档**：11 个上游提交全部明确标记 `PORT` / `EXTRACT` / `BACKPORT` / `SKIP` / `DEFER` 及依据（见 `design.md`）。
2. **保留 Bootstrap 与 LCDX 定制**：
   - 不移除 `bootstrap` / `react-bootstrap-icons`，不重命名 `BModal`。
   - `AppShell.tsx` 保留 LCDX 的 `NET` + `laochan.svg` 品牌、`useBotPermission()` 菜单门控、`customCharts:` 词条前缀兼容以及 `UserPopover` 的 `aria-label={user.name}`。
   - `Maimai2SongDetail.tsx` 完整保留 12-18 合入的 `custom-charts` 逻辑（`customMusicStore`、`resolveMai2Jacket`、`handleMai2JacketError`、`CustomChartDetailButton`）。
   - `Maimai2KopRankingPage.tsx` 保留 LCDX 接口契约（`lcdx/kop/{tournaments,current,rank}`，`openTime`/`closeTime`/`currentUserName`/`rankDate`）与 `.ranking` 旧版表格 DOM/CSS 几何契约（`content-pages.spec.ts` 守卫），同时吸收 PR #65 的 5 项体验与边界修复。
3. **i18n 合规**：
   - 新增词条同步写入 `src/i18n/zh.json` 与 `src/i18n/en.json`（按 `0c4c65d` 约定不触碰无运行时引用的 `public/assets/i18n/` 死副本），zh/en 键集合严格一致。
   - 错误提示一律走 `translate('Common.OperationFailed')`，绝不透传 `String(error)`。
4. **原子提交与不推送**：按模块分步提交到 `master`，不执行 `git push`。

## Acceptance Criteria

- [x] AC1 `ContributorsPage.tsx` 包含 `XaviorShen` 社区贡献者条目（页脚保持无入口）。
- [x] AC2 `AppShell.tsx` 侧栏项改为 `<Link>`（具备真实 `href`）、移动 `<SheetContent>` 补 `aria-describedby={undefined}`；`BModal.tsx` 与 `ConfirmDialog.tsx` 消除 Radix 无障碍告警且 `BModal` 关闭按钮 `aria-label` 本地化；`theme.ts` 系统主题未变时不重复 `publish`。
- [x] AC3 `Maimai2SongDetail` 曲绘在 `legacy` / `liquefy` / `animal-island` 三套主题下水平居中（实测误差 0~0.02px ≤ 1px），关闭按钮移出滚动容器 `.offcanvas-body` 且滚动 180px 后位置偏移为 0px。
- [x] AC4 `Maimai2KopRankingPage` 具备 `loadingInitial` / `loadingRanking` 防闪烁、卸载取消守卫、`current` 缺省补入列表、`isOpen` 进行中标注、`unwrap()` 裸对象兼容及移动端奖牌缩放，既有 KOP 表格几何回归与新增切换/兜底回归全通过。
- [x] AC5 `npm run lint` 0 error（6 warning，较基线 7 减少 1 条），`npm run build` 通过，`src/i18n/{zh,en}.json` 键集合完全一致（1381 / 1381），定向离线回归套件（43 passed）、多主题探针及 9 张本地实跑视觉截图全部通过核验，且 `master` 未推送到远端。

## Out of Scope

- `5b9cd54` 的 Blue Archive 主题本体与 1.09 MB 素材/点击特效（待后续按需单独决定品牌字标适配后引入）。
- `fb8df0f` 的移除 Bootstrap / `react-bootstrap-icons` 全仓重构与 Chuni/Ongeki 详情抽屉统一。
- `a72dc18` / `a093bcb` / `3961467` / `6e783c5` 的 Ongeki 活动页与后台编辑器（本服冻结 Ongeki）。
