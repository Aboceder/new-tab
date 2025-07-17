# GD Studio 在线音乐平台 API 文档

## 声明与说明

**联系方式**: gdstudio@email.com

基于开源项目 [Meting](https://github.com/metowolf/Meting) & [MKOnlineMusicPlayer](https://github.com/mengkunsoft/MKOnlineMusicPlayer) 开发。

作者: metowolf & mengkun | 修改: GD Studio

### 重要提示

- 🚨 **本平台仅供学习使用，严禁商业用途！**
- 📢 **免责声明**: 本站资源来自网络，仅限本人学习参考，严禁下载、传播或商用，如侵权请与我联系删除。继续使用将视为同意本声明。
- 🔗 **使用要求**: 若使用本站提供的API，请注明出处"GD音乐台(music.gdstudio.xyz)"，尊重作者。
- 💬 **技术支持**: 使用过程如遇问题可B站私信：GD-Studio

### 稳定音乐源

**当前稳定音乐源**（动态更新）：
- `netease` (网易云音乐)
- `kuwo` (酷我音乐)
- `joox` (JOOX)

**更新日期**: 2025-7-11

---

## API 接口文档

### 1. 搜索接口

搜索歌曲、专辑、歌手等音乐资源。

**请求地址**
```
https://music-api.gdstudio.xyz/api.php?types=search&source=[MUSIC_SOURCE]&name=[KEYWORD]&count=[PAGE_LENGTH]&pages=[PAGE_NUM]
```

**请求参数**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `types` | string | 是 | - | 固定值：`search` |
| `source` | string | 否 | `netease` | 音乐源，可选值见下表 |
| `name` | string | 是 | - | 搜索关键字（歌曲名/歌手名/专辑名） |
| `count` | int | 否 | `20` | 每页返回数量 |
| `pages` | int | 否 | `1` | 页码 |

**音乐源可选值**
- `netease` - 网易云音乐（默认）
- `tencent` - QQ音乐
- `kugou` - 酷狗音乐
- `kuwo` - 酷我音乐
- `migu` - 咪咕音乐
- `joox` - JOOX
- `tidal` - Tidal
- `spotify` - Spotify
- `ytmusic` - YouTube Music
- `qobuz` - Qobuz
- `deezer` - Deezer
- `ximalaya` - 喜马拉雅
- `apple` - Apple Music

> ⚠️ 部分音乐源可能失效，建议使用稳定音乐源

**高级用法**
在音乐源后加上 `_album`，如 `netease_album`，可获取专辑中的曲目列表。

**返回数据**
```json
[
  {
    "id": "曲目ID",
    "name": "歌曲名",
    "artist": ["歌手1", "歌手2"],
    "album": "专辑名",
    "pic_id": "专辑图ID",
    "url_id": "URL ID（废弃）",
    "lyric_id": "歌词ID",
    "source": "音乐源"
  }
]
```

---

### 2. 获取歌曲链接

获取歌曲的播放链接。

**请求地址**
```
https://music-api.gdstudio.xyz/api.php?types=url&source=[MUSIC_SOURCE]&id=[TRACK_ID]&br=[BITRATE]
```

**请求参数**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `types` | string | 是 | - | 固定值：`url` |
| `source` | string | 否 | `netease` | 音乐源 |
| `id` | string | 是 | - | 曲目ID（通过搜索接口获取） |
| `br` | string | 否 | `999` | 音质，可选值：`128`/`192`/`320`/`740`/`999` |

**音质说明**
- `128` - 标准音质
- `192` - 较高音质
- `320` - 高音质
- `740` - 无损音质
- `999` - 无损音质（默认）

**返回数据**
```json
{
  "url": "音乐文件链接",
  "br": "实际返回音质",
  "size": "文件大小（KB）"
}
```

---

### 3. 获取专辑图

获取专辑封面图片。

**请求地址**
```
https://music-api.gdstudio.xyz/api.php?types=pic&source=[MUSIC_SOURCE]&id=[PIC_ID]&size=[SIZE]
```

**请求参数**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `types` | string | 是 | - | 固定值：`pic` |
| `source` | string | 否 | `netease` | 音乐源 |
| `id` | string | 是 | - | 专辑图ID（通过搜索接口获取的 `pic_id`） |
| `size` | string | 否 | `300` | 图片尺寸，可选值：`300`/`500` |

**尺寸说明**
- `300` - 小图（默认）
- `500` - 大图

> 注：返回的图片尺寸不一定精确为 300px 或 500px

**返回数据**
```json
{
  "url": "专辑图片链接"
}
```

---

### 4. 获取歌词

获取歌曲歌词（LRC格式）。

**请求地址**
```
https://music-api.gdstudio.xyz/api.php?types=lyric&source=[MUSIC_SOURCE]&id=[LYRIC_ID]
```

**请求参数**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `types` | string | 是 | - | 固定值：`lyric` |
| `source` | string | 否 | `netease` | 音乐源 |
| `id` | string | 是 | - | 歌词ID（通过搜索接口获取的 `lyric_id`，一般与曲目ID相同） |

**返回数据**
```json
{
  "lyric": "LRC格式的原语种歌词",
  "tlyric": "LRC格式的中文翻译歌词（可能为空）"
}
```

---

## 使用示例

### 搜索歌曲
```javascript
// 搜索"邓紫棋"的歌曲
const response = await fetch('https://music-api.gdstudio.xyz/api.php?types=search&source=netease&name=邓紫棋&count=20&pages=1');
const songs = await response.json();
```

### 获取歌曲播放链接
```javascript
// 获取高音质歌曲链接
const response = await fetch('https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=123456&br=320');
const songData = await response.json();
```

### 获取专辑封面
```javascript
// 获取大尺寸专辑图
const response = await fetch('https://music-api.gdstudio.xyz/api.php?types=pic&source=netease&id=789012&size=500');
const picData = await response.json();
```

### 获取歌词
```javascript
// 获取歌词
const response = await fetch('https://music-api.gdstudio.xyz/api.php?types=lyric&source=netease&id=123456');
const lyricData = await response.json();
```

---

## 注意事项

1. **请求频率限制**: 请合理使用 API，避免频繁请求
2. **缓存建议**: 建议对获取的数据进行缓存，减少重复请求
3. **错误处理**: 请做好错误处理，部分音乐源可能不稳定
4. **版权声明**: 使用时请注明数据来源，尊重版权

---

## 更新日志

- **2025-7-11**: 更新稳定音乐源列表
