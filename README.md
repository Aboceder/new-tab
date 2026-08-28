# 起始页 · Chrome 新标签页扩展

一个替换 Chrome 新标签页的个人书签启动器，基于 React + TypeScript + shadcn/ui 构建。

## 功能

### 书签管理
- 读取 Chrome 书签，按文件夹分组展示，图标磁贴式网格布局
- 全部视图按收藏时间倒序排列
- 拖拽书签到文件夹标签即可移动分组
- 右键菜单：喜欢 / 编辑 / 删除
- 红心收藏夹：常用书签一屏直达

### 搜索
- 搜索框实时匹配本地书签标题和 URL，结果显示所在文件夹路径
- `/` 或 `Cmd/Ctrl+K` 聚焦搜索框，上下键选择结果、回车打开
- 输入网址（如 `github.com`）回车直接打开，无需经过搜索引擎
- 无匹配时回车跳转 Google / 百度搜索

### 图标
- 扩展环境直接使用 Chrome 内置 favicon 库（与书签管理器同源），零网络请求
- 浏览器开发环境回退到 Cloudflare Worker 图标服务

### 外观
- 浅色 / 深色 / 跟随系统三种模式
- 主题色自定义（预设色板 + 取色器）

## 技术栈

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4 + shadcn/ui (Radix UI)
- Lucide 图标
- Chrome Extensions Manifest V3

## 开发

```bash
pnpm install
pnpm dev        # 浏览器预览（http://localhost:5173）
pnpm build      # 构建扩展，产物在 dist/（含 manifest.json）
pnpm lint       # ESLint
```

## 安装到 Chrome

1. 运行 `pnpm build`
2. 打开 `chrome://extensions/`，开启右上角"开发者模式"
3. 点击"加载已解压的扩展程序"，选择项目的 `dist` 目录
4. 打开新标签页即可使用

> 注意：修改 `manifest.json`（如权限变更）后，必须重新构建并在
> `chrome://extensions` 点击扩展的刷新按钮才会生效，仅刷新页面不够。

## 权限说明

| 权限 | 用途 |
|---|---|
| `bookmarks` | 读取、编辑、移动、删除书签 |
| `favicon` | 通过 Chrome 内置 `_favicon` API 显示网站图标 |
| `host_permissions` | 图标服务回退等网络访问 |

## 许可证

MIT
