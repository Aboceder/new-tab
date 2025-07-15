# Chrome扩展图标说明

你需要创建以下尺寸的PNG图标文件，并放在项目根目录：

- icon-16.png (16x16像素)
- icon-48.png (48x48像素)
- icon-128.png (128x128像素)

这些图标将显示在Chrome扩展管理页面和浏览器工具栏中。

如果暂时没有图标，可以使用在线工具生成临时图标：
- https://favicon.io/
- https://www.canva.com/

或者使用以下命令生成简单的占位图标（需要安装ImageMagick）：
```bash
# 安装ImageMagick (如果还没安装)
brew install imagemagick

# 生成不同尺寸的图标
convert -size 16x16 xc:blue icon-16.png
convert -size 48x48 xc:blue icon-48.png
convert -size 128x128 xc:blue icon-128.png
```
