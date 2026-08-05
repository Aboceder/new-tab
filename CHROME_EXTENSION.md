# Chrome新标签页扩展

这个项目已配置为Chrome新标签页扩展。

## 构建步骤

1. 首先安装依赖（如果还没安装）：
   ```bash
   pnpm install
   ```

2. 构建扩展：
   ```bash
   pnpm build
   ```
   
   这将会：
   - 编译TypeScript代码
   - 构建React应用
   - 将manifest.json复制到dist目录（由 vite 插件自动完成）

3. 构建完成后，`dist`目录将包含所有扩展所需的文件。

## 安装到Chrome

1. 打开Chrome浏览器，访问 `chrome://extensions/`

2. 开启右上角的"开发者模式"

3. 点击"加载已解压的扩展程序"

4. 选择项目的 `dist` 目录

5. 扩展安装成功后，打开新标签页即可看到你的React应用

## 开发模式

在开发时，你可以：

1. 运行开发服务器：
   ```bash
   pnpm dev
   ```

2. 在 http://localhost:5173 预览你的应用

3. 修改代码后，重新运行 `pnpm build` 并在Chrome扩展页面点击刷新按钮。
   注意：如果修改了 manifest.json（如新增权限），必须重新构建并在 chrome://extensions 点击扩展的刷新按钮才会生效，仅刷新页面不够。

## 注意事项

- 确保添加了所需的图标文件（icon-16.png, icon-48.png, icon-128.png）
- 如果你的应用需要访问Chrome API或其他权限，需要在manifest.json中添加相应的权限
- 构建后的代码会进行优化和压缩，适合作为扩展发布

## 发布扩展

如果要发布到Chrome Web Store：

1. 将`dist`目录压缩成zip文件
2. 访问 [Chrome Web Store 开发者控制台](https://chrome.google.com/webstore/developer/dashboard)
3. 上传zip文件并填写相关信息
