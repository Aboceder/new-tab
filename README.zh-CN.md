# 起始页 · Chrome 新标签页扩展

[English](./README.md) | 简体中文

一个替换 Chrome 新标签页的个人书签启动器，基于 React + TypeScript + shadcn/ui 构建。把新标签页变成书签工作台：按文件夹分组的磁贴网格、键盘优先的即时搜索、可自定义的外观主题。

## 功能

### 书签管理

- 读取 Chrome 书签，按文件夹分组展示为图标磁贴网格。
- 「全部」视图按收藏时间倒序排列。
- 拖拽书签到文件夹标签即可移动分组。
- 右键菜单：喜欢 / 编辑 / 删除。
- 收藏夹：常用书签一屏直达。
- 选中的文件夹标签记在 `sessionStorage`：从书签返回时恢复原视图，新开标签页默认展示收藏夹。

### 搜索

- 搜索框实时匹配本地书签标题和 URL，结果显示所在文件夹路径。
- `/` 或 `Cmd/Ctrl + K` 聚焦搜索框，上下键选择结果，回车打开选中的书签。
- 输入网址（如 `github.com`）回车直接打开，无需经过搜索引擎。
- 无匹配时回车跳转 Google / 百度搜索；搜索框内可切换引擎并记住选择。

### 图标

- 扩展环境直接使用 Chrome 内置 `_favicon` 图标库（与书签管理器同源），零网络请求。
- 浏览器开发环境回退到 Cloudflare Worker 图标服务。
- 无图标站点按域名首字母生成兜底图标。

### 外观

- 浅色 / 深色 / 跟随系统三种模式。
- 主题色自定义：预设色板 + 取色器。

### 设置页

- 右下角入口进入设置页，包含外观模式与主题色配置。

## 技术栈

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4 + shadcn/ui (Radix UI)
- Lucide 图标
- Chrome Extensions Manifest V3

## 开发

需要 Node.js 与 pnpm。

```bash
pnpm install
pnpm dev        # 浏览器预览（http://localhost:5173）
pnpm build      # 构建扩展，产物在 dist/（含 manifest.json）
pnpm lint       # ESLint
pnpm preview    # 预览生产构建
```

`pnpm build` 会编译 TypeScript、构建 React 应用，并自动把 `manifest.json` 复制到 `dist/`。

## 安装到 Chrome

1. 运行 `pnpm build`
2. 打开 `chrome://extensions/`，开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」，选择项目的 `dist` 目录
4. 打开新标签页即可使用

> 注意：修改 `manifest.json`（如权限变更）后，必须重新构建并在 `chrome://extensions` 点击扩展的刷新按钮才会生效，仅刷新页面不够。

### 构建产物与注意事项

- `pnpm build` 会执行 `tsc -b` 与 `vite build`，并由 Vite 插件把 `manifest.json` 复制到 `dist/`，因此 `dist/` 是完整的可加载扩展目录。
- `manifest.json` 引用的图标文件需保留在 `public/` 下，构建时会一并复制到 `dist/`。
- 如需使用更多 Chrome API 或能力，需在 `manifest.json` 中添加对应权限。
- 生产构建会压缩代码，可直接用于发布。

### 发布到 Chrome Web Store

1. 将 `dist/` 目录的内容压缩为 zip 文件。
2. 打开 [Chrome Web Store 开发者控制台](https://chrome.google.com/webstore/developer/dashboard)。
3. 上传 zip 并填写相关信息。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `bookmarks` | 读取、编辑、移动、删除书签 |
| `favicon` | 通过 Chrome 内置 `_favicon` API 显示网站图标 |
| `host_permissions` | 图标服务回退等网络访问 |

## 快捷键

| 快捷键 | 作用 |
| --- | --- |
| `/` | 聚焦搜索框（不在输入框内时） |
| `Cmd/Ctrl + K` | 聚焦搜索框 |
| `↑` / `↓` | 在搜索结果间移动 |
| `Enter` | 打开选中的书签，或打开输入的网址 / 发起搜索 |
| `Esc` | 清空搜索 |

## 项目结构

```
manifest.json            扩展清单（MV3，覆盖 newtab）
index.html               入口 HTML
vite.config.ts           Vite 配置（把 manifest.json 复制到 dist/）
src/
  main.tsx               React 入口
  App.tsx                页面切换（书签页 / 设置页，基于 hash）
  pages/
    BookmarksPage.tsx    书签页状态与数据编排
    SettingsPage.tsx     外观与主题设置
  components/
    bookmarks/           搜索栏、文件夹标签、书签网格、空状态
    settings/            设置页折叠卡片
    ui/                  shadcn/ui 基础组件
    ...                  布局、书签磁贴、编辑对话框、图标等
  hooks/                 收藏状态等自定义 hooks
  services/              书签、收藏、图标服务（含开发模拟数据）
  lib/                   主题、搜索、存储 key、toast、工具函数
  types/                 Chrome 书签与 API 类型定义
public/                  复制到 dist/ 的静态资源
```

## 许可证

[MIT](./LICENSE)
