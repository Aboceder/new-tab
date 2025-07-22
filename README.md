# 🎵 React Music Player

一个基于 React + TypeScript + Shadcn/ui 构建的现代化音乐播放器，支持多音乐源搜索、在线播放、歌词同步显示以及音乐下载等功能。

![React](https://img.shields.io/badge/React-18.3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)
![Vite](https://img.shields.io/badge/Vite-6.0-purple)
![Shadcn/ui](https://img.shields.io/badge/Shadcn/ui-Latest-black)

## ✨ 功能特性

### 🎶 音乐播放
- 支持在线搜索和播放音乐
- 完整的播放控制（播放/暂停、上一首/下一首）
- 进度条拖拽定位
- 音量调节
- 三种播放模式：列表循环、单曲循环、随机播放

### 🔍 多音乐源支持
- 网易云音乐
- QQ音乐
- 酷狗音乐
- 酷我音乐
- 咪咕音乐
- JOOX

### 📝 歌词功能
- 实时歌词同步显示
- 歌词高亮跟随
- 点击歌词跳转播放进度
- 优雅的歌词滚动动画

### 💾 下载功能
- **歌曲下载**：直接下载音频文件
- **歌词下载**：下载 LRC 格式歌词文件
- **封面下载**：下载高清专辑封面图
- **嵌入下载**：下载包含完整元数据（歌词、封面、艺术家信息等）的音频文件

### 🎨 界面设计
- 现代化的响应式设计
- 深色/浅色主题支持
- 流畅的动画效果
- 专辑封面旋转动画
- 播放状态可视化

### 🎯 其他功能
- 收藏歌曲功能
- 音质选择（128k/192k/320k/无损）
- 搜索历史
- 键盘快捷键支持

## 🛠️ 技术栈

- **框架**: React 18.3 + TypeScript 5.6
- **构建工具**: Vite 6.0
- **UI 组件库**: Shadcn/ui + Radix UI
- **样式**: Tailwind CSS
- **状态管理**: React Hooks
- **音频处理**: HTML5 Audio API
- **HTTP 请求**: Fetch API
- **图标**: Lucide React

## 📦 安装使用

### 前置要求
- Node.js >= 18.0.0
- pnpm >= 8.0.0

### 安装步骤

1. 克隆项目
```bash
git clone <repository-url>
cd react-shadcn
```

2. 安装依赖
```bash
pnpm install
```

3. 启动开发服务器
```bash
pnpm dev
```

4. 构建生产版本
```bash
pnpm build
```

## 🔧 配置说明

### 音乐 API 配置
项目依赖后端音乐 API 服务，需要在 `src/services/musicApi.ts` 中配置 API 地址：

```typescript
const API_BASE_URL = 'YOUR_API_URL';
```

### 元数据嵌入服务
嵌入下载功能需要配置元数据处理服务，默认地址为：
```typescript
const METADATA_API = 'http://localhost:8000/api/embed-metadata';
```

## 📱 使用指南

### 搜索音乐
1. 在搜索框输入歌曲名、艺术家或专辑名
2. 选择音乐源（默认网易云音乐）
3. 按回车或点击搜索按钮

### 播放控制
- **空格键**: 播放/暂停
- **左箭头**: 上一首
- **右箭头**: 下一首
- **上/下箭头**: 音量调节

### 下载音乐
1. 鼠标悬停在歌曲上显示操作按钮
2. 点击下载按钮显示下载选项
3. 选择下载类型：
   - 🎵 下载歌曲：仅下载音频文件
   - 📝 下载歌词：下载 LRC 歌词文件
   - 🖼️ 下载封面：下载专辑封面图
   - 📦 嵌入下载：下载包含完整信息的音频文件

## 🚀 性能优化

- 使用 React.memo 和 useMemo 优化渲染性能
- 虚拟滚动处理大量搜索结果
- 图片懒加载
- 音频预加载策略
- 防抖搜索请求

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

### 开发规范
- 使用 TypeScript 严格模式
- 遵循 ESLint 规则
- 提交前运行 `pnpm lint`
- 保持代码风格一致

## 📄 许可证

MIT License

## 🙏 致谢

- [Shadcn/ui](https://ui.shadcn.com/) - 优秀的 React 组件库
- [Radix UI](https://www.radix-ui.com/) - 无样式的 UI 组件
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [Lucide](https://lucide.dev/) - 精美的图标库

---

<p align="center">
  Made with ❤️ by bopomofo
</p>

