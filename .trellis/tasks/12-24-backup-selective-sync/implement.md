# Implementation & Audit Report — `12-24-backup-selective-sync`

## 1. 本地提交序列（均未推送，`origin/master` 仍为 `812b481`）

| 顺序 | Commit | 说明 |
|---|---|---|
| 1 | `d0c2b9c` | `chore(task): 新增 12-24 上游推荐增量选择性同步任务` |
| 2 | `b109f40` | `feat(contributors): 同步上游社区贡献者名单（XaviorShen, 575b11a）`（保持页脚无入口） |
| 3 | `59376ca` | `fix(shell,modal,theme): 同步上游侧栏 Link 语义、弹窗无障碍与系统主题去重` |
| 4 | `839a3aa` | `fix(mai2): 修复歌曲详情抽屉曲绘居中与关闭按钮滚动对齐` |
| 5 | `8155c84` | `fix(kop): 回搬上游 PR #65 的加载防闪烁、届次兜底与移动端排版改进` |

---

## 2. 自动化门禁与静态审计结果

1. **Lint (`npm run lint` / `oxlint src tests`)**：
   - 结果：**0 errors, 6 warnings**（212 files, 157ms）。
   - 说明：将 `Maimai2KopRankingPage.tsx` 的届次状态推导抽为模块纯辅助函数 `resolveStatusKey()` 后，顺手消除了原本存量的 1 条 `react(purity)` 告警（基线由 7 warnings 降至 6 warnings）。
2. **Typecheck & Production Build (`npm run build` = `tsc -b && vite build`)**：
   - 结果：**Exit 0**（4786 modules transformed, built in 869ms，PWA `sw.js` 生成正常）。
3. **i18n 资源与硬编码审计**：
   - `src/i18n/zh.json` 与 `src/i18n/en.json` 叶子键数均为 **1381**，`onlyZh = []`、`onlyEn = []`、`varDrift = []`。
   - `scripts/audit-i18n.mjs` 排除已记录的 `public/assets/i18n/` 死副本漂移与 `customCharts:` 独立命名空间后，默认命名空间真实错误数为 **0**。
   - 触及的 7 个 TS/TSX 文件扫描 `notice(String(...))` 命中 **0 处**；非注释中文硬编码仅 `ContributorsPage.tsx` 既有开发者署名 `'天梯Tyuikl'`，**新增 UI 硬编码为 0**。
4. **离线浏览器回归套件 (`playwright.lcdx.config.ts`)**：
   - 运行 `content-pages.spec.ts`、`guards.spec.ts`、`shell-alignment.spec.ts`、`themes.spec.ts`：**43 passed (28.9s)**。
   - 包含既有 6 组（3 主题 × 1280/390）KOP 表格几何回归、Liquefy 4 断点壳层对齐回归、6 组机台移动端主题回归，以及新增的「KOP 裸对象解包 + `current` 缺省前置 + `isOpen` 标签 + 切换届次防空卡片闪烁」与「`/contributors` 包含 `XaviorShen`」两条回归。

---

## 3. 本地实跑探针与 9 张视觉截图审计

启动本地 Vite 生产模式预览服务，驱动 Chrome 实测 DOM 几何并采集 9 张高分截图逐张核验：

- **侧边栏 `<Link>` 语义**：渲染 17 个 `.shell-sidebar-nav a.link-btn`，`missingHref = []`（全部具备 `/dashboard`、`/announcements`、`/mai2/*` 真实 `href`，激活态与点击收起移动抽屉行为保持一致）。
- **`BModal` 与 `ConfirmDialog` 无障碍**：依次在 `legacy` / `liquefy` / `animal-island` 下打开公告弹窗，控制台 Radix `Missing Description` / `DialogTitle` 告警 **0 条**；关闭按钮 `aria-label` 在中文环境下正确输出 `"关闭"`。
- **`Maimai2SongDetail` 六组合几何与视觉实测**：

  | 主题 | 明暗 | `closeOutsideBody` | `jacketCenterOffset` | 滚动 180px 后关闭按钮位移 | 视觉截图核验 |
  |---|---|---|---|---|---|
  | `legacy` | `light` / `dark` | `true` | `0.02px` | `0px` | 曲绘在 400px 抽屉内严格居中（修复前受 `ms-4` + `inline-block` 影响左偏），滚动至底部表格时右上角 `×` 固定在 `(16px, 16px)` 不漂移 |
  | `liquefy` | `light` / `dark` | `true` | `0px` | `0px` | 悬浮毛玻璃圆角抽屉内曲绘严格居中，右上角 `×` 贴合抽屉内缘 `(17px, 17px)` |
  | `animal-island` | `light` / `dark` | `true` | `0.02px` | `0px` | 暖色抽屉内曲绘严格居中，右上角 `×` 位于 `(18px, 18px)`，字色与边框对比清晰 |

- **`Maimai2KopRankingPage` 桌面/切换态/移动端视觉实测**：
  - 桌面端（1280px）：当 `tournaments` 仅含旧届次而 `current` 返回裸对象 `KOP 8th` 时，自动前置补齐并默认选中 `KOP 8th`，下拉框仅对 `isOpen: true` 的届次标注 `(进行中)`。
  - 切换加载态：切换至 `KOP 7th` 请求未返回期间，标题与 `已结束` 徽章即时切换，旧榜单清空并显示轻量 `加载中...`，无“没有正在进行的排名”空卡片闪烁。
  - 移动端（390px）：无横向溢出，前三名奖牌按 `1.6em` 收敛，四列对齐紧凑可读；页脚保持 `Forked & Powered on ©2026 RinNET` 无贡献者入口。
