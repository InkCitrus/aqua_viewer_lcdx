# Design — 上游 `99029d7..fb8df0f` 选择性同步方案

## 1. 11 个上游提交逐项分类

| # | Commit | 日期 | 作者 | 摘要 | 判定 | 依据 |
|---|---|---|---|---|---|---|
| 1 | `593510f` | 10-11 | Xavior | mai2 歌单版本筛选补 4 项 (#63) | **SKIP** | `master` 已包含 `PRiSM+`/`CiRCLE`/`CiRCLE+`/`MAGiCAL`（`d647e4c`） |
| 2 | `a72dc18` | 10-16 | HoshimiRIN | Add Ongeki event viewer pages | **SKIP** | LCDX 为 mai2-only 部署，Ongeki 冻结 |
| 3 | `dbb3310` | 10-16 | HoshimiRIN | Update `deploy-test-server.yml` | **SKIP** | 上游改 `next → main`；本仓已是 `master` 正式自动部署流水线 |
| 4 | `a093bcb` | 10-16 | HoshimiRIN | Ongeki challenge songs, admin tab, `DateTimeField` | **SKIP** | Ongeki 冻结；`DateTimeField.tsx` 当前无消费方，按需再引 |
| 5 | `3961467` | 10-16 | HoshimiRIN | Localize and restructure Ongeki event pages | **SKIP** | Ongeki 冻结 |
| 6 | `6e783c5` | 10-16 | HoshimiRIN | Rework Ongeki event admin editor | **SKIP** | Ongeki 冻结 |
| 7 | `c9239dd` | 10-19 | Xavior | Liquefy toast 居中 + recent 成绩条边距 (#64) | **SKIP** | `master` 的 `liquefy.css` 与 `Maimai2RecentPage.css` 已有同款规则 |
| 8 | `fe78b43` | 11-01 | Xavior | Add Maimai2 KOP ranking page (#65) | **BACKPORT (局部)** | 接口与表格几何保持 LCDX 契约，但回搬 PR #65 打磨的 5 项体验与边界修复 |
| 9 | `575b11a` | 11-01 | HoshimiRIN | Add `XaviorShen` to community contributors | **PORT** | `ContributorsPage.tsx` 与 `575b11a^` 逐字节一致，零冲突 |
| 10 | `5b9cd54` | 12-11 | HoshimiRIN | Add Blue Archive style to RinNET | **EXTRACT (通用部分)** | 暂不引 BA 主题本体（含 RinNET 字标与 1.09 MB 资源），先摘出 4 处全主题受益改进 |
| 11 | `fb8df0f` | 12-13 | HoshimiRIN | Remove Bootstrap and unify song detail drawers | **EXTRACT + DEFER** | 去 Bootstrap 主体暂缓（避免冲击 90 个 TSX 及 12-18 新合入的 `custom-charts`），仅摘出 2 处 `mai2` 歌曲详情抽屉对齐修复 |

---

## 2. 具体改动设计

### 2.1 `575b11a` — 社区贡献者（Commit A）

- 文件：`src/pages/ContributorsPage.tsx`
- 内容：在 `Eternal973` 后追加 `XaviorShen`（GitHub avatar `58615985`），与上游 `575b11a` 逐字节一致。

### 2.2 `5b9cd54` 通用基础改进摘取（Commit B）

1. **`src/lib/theme.ts`**：
   - `onSystemThemeChange()` 先计算 `resolvedColorTheme = resolveColorTheme('auto')`，若与 `snapshot.resolvedColorTheme` 相等则直接 `return`，避免无变化重发通知。
2. **`src/components/shell/AppShell.tsx`**：
   - `SidebarNav`：把游戏菜单项、`Dashboard`、`Announcements` 的 `<a onClick={() => go(...)}>` 全部改为 `<Link to={'/' + ...} onClick={onNavigate}>`，移除不再使用的 `navigate` / `go`。保留 `useBotPermission()` 与 `customCharts:` 动态命名空间翻译。
   - 保留 `UserPopover` 现有的 `aria-label={user.name}` 与精简菜单项。
   - 移动端经典主题 `<SheetContent>` 补 `aria-describedby={undefined}`。
3. **`src/components/shared/BModal.tsx`**：
   - 引入 `DialogTitle`，将 `<h4 className="modal-title">{resolvedTitle}</h4>` 包入 `<DialogTitle asChild unstyled>`（`src/components/ui/dialog.tsx` 已支持 `unstyled`）。
   - `<DialogContent>` 补 `aria-describedby={undefined}`。
   - 关闭按钮 `aria-label` 由硬编码 `"Close"` 改为 `t('Common.Close')`。
4. **`src/components/shell/ConfirmDialog.tsx`**：
   - `<DialogContent>` 补 `aria-describedby={undefined}`。

### 2.3 `fb8df0f` 中 `mai2` 歌曲详情抽屉两处对齐修复（Commit C）

根因核查：
- **经典主题曲绘偏左不居中**：`globals.css` 设了 `img { display: inline-block }`，同时 `Maimai2SongDetail.tsx` 给 `<img class="... music-img ... ms-4 ...">` 加了 `ms-4`（`@layer legacy-bootstrap` 的 `margin-left: 1.5rem !important` 压过未加 `!important` 的 `margin: 0 auto`）。在 `legacy` 主题下 `60%` 宽度的封面图紧贴左侧 `24px`，右侧留空。
- **关闭按钮位于滚动容器内**：`<button class="btn-close">` 原本写在 `.offcanvas-body` 内部并用内联 `position: 'fixed'`，既与滚动区域耦合，又在抽屉滑入/滑出过渡期相对视口固定而非跟随抽屉面板。

修法（保留 Bootstrap 结构与全部 `custom-charts` 扩展）：
- `src/features/mai2/Maimai2SongDetail.tsx`：
  - `<SheetContent>` 改为 `overflow-hidden flex flex-col`，补 `aria-describedby={undefined}`。
  - 将关闭按钮移到 `.offcanvas-body` 外部作为 `<SheetContent>` 直接子节点：`<button type="button" className="btn-close song-detail-close" aria-label={t('Common.Close')} onClick={requestClose} />`（去掉内联 `position: 'fixed'`）。
  - `.offcanvas-body` 设为 `flex: 1 1 auto; min-height: 0; max-height: 100vh; overflow-y: auto`。
  - `.music-img` 去掉冲突的 `ms-4` 类名。
- `src/features/mai2/Maimai2SongDetail.css`：
  - 新增 `.maimai2-song-detail > .song-detail-close { position: absolute; top: 1rem; right: 1rem; z-index: 1000; }`（`liquefy.css:1307` 的 `.song-detail-surface .btn-close` 选择器继续兼容生效）。
  - `.maimai2-song-detail .music-img` 补 `display: block;`，使 `margin: 0 auto` 在 `legacy` 主题下同样水平居中。

### 2.4 PR #65 (`fe78b43`) KOP 排行页 5 处改进回搬（Commit D）

遵守契约：`tests/lcdx-regression/content-pages.spec.ts` 显式断言 `.kop-ranking-page` 的 `.ranking` / `.rank` / `.name` 表格几何及 `yyyy/MM/dd HH:mm:ss` 斜杠时间格式，因此**保留 LCDX 既有表格 DOM 类名、接口路径与日期格式**，仅回搬以下改进：

1. **加载态防闪烁**：拆出 `loadingInitial`（初值 `true`）与 `loadingRanking`（初值 `false`）。首屏加载完前、或切换届次请求未返回前展示 `t('Maimai2.KopPage.Loading')`，不再闪出 `NoRanking` 空卡片或残留上一届旧数据。
2. **异步防竞态与当前届次兜底**：首屏 `useEffect` 增加 `active` 卸载标志；当 `current` 返回有效届次但未出现在 `tournaments` 列表中时，自动前置补入 `[current, ...list]`（顺带修掉仅返回 `current` 时页面标题与举办期间不渲染的问题）。
3. **届次下拉框状态更准确**：选项文案用 `item.shortName || item.name`，进行中后缀由 `item.isEnabled` 改为 `item.isOpen`。
4. **`unwrap()` 裸对象修复**：当后端返回非数组且不含 `data` 键的裸对象时原样返回，不再误判为 `null`。
5. **错误提示本地化与窄屏微调**：榜单请求异常时调用 `notice(translate('Common.OperationFailed'), 'danger')`（不透传英文错误）；`Maimai2KopRankingPage.css` 补充奖牌显式高度、`nowrap` 与 `<576px` 窄屏奖牌尺寸收敛；`src/i18n/{zh,en}.json` 补 `Maimai2.KopPage.Loading`。
6. **补充回归测试**：在 `tests/lcdx-regression/content-pages.spec.ts` 增加 KOP 多届次切换防闪烁 + 裸对象兼容断言，以及 `/contributors` 包含 `XaviorShen` 的断言。
