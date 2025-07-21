import * as mm from 'music-metadata';

interface R2Track {
  id: string;
  name: string;
  artist: string[];
  album: string;
  url: string;
  duration?: number;
  size?: number;
  uploadedAt?: string;
  coverUrl?: string;
  lyricsUrl?: string;
  originalSource?: string;
  // R2 歌曲已包含嵌入的元数据，所以不需要 pic_id 和 lyric_id
}

// 从文件名解析歌曲信息
const parseTrackFromFilename = (filename: string): { name: string; artist: string[]; album: string } => {
  // 移除文件扩展名
  const nameWithoutExt = filename.replace(/\.(mp3|flac|m4a|wav)$/i, '');
  
  // 尝试解析 "歌曲名-歌手-专辑" 格式
  const parts = nameWithoutExt.split('-').map(p => p.trim());
  
  if (parts.length >= 3) {
    // 有完整的歌曲名-歌手-专辑
    const name = parts[0];
    const artistStr = parts[1];
    const album = parts.slice(2).join('-'); // 专辑名可能包含'-'
    const artist = artistStr.split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
    return { name, artist, album };
  } else if (parts.length === 2) {
    // 只有歌曲名-歌手
    const name = parts[0];
    const artistStr = parts[1];
    const artist = artistStr.split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
    return { name, artist, album: '未知专辑' };
  } else if (parts.length === 1) {
    // 兼容旧格式 "歌名 - 歌手"
    const spaceParts = nameWithoutExt.split(' - ');
    if (spaceParts.length >= 2) {
      const name = spaceParts[0].trim();
      const artistStr = spaceParts.slice(1).join(' - ').trim();
      const artist = artistStr.split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
      return { name, artist, album: '未知专辑' };
    }
  }
  
  // 如果无法解析，整个文件名作为歌名
  return { name: nameWithoutExt, artist: ['未知歌手'], album: '未知专辑' };
};

// 获取 R2 中的音乐列表
export const fetchR2MusicList = async (): Promise<R2Track[]> => {
  try {
    const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
    const response = await fetch(`${r2ApiUrl}/?type=music`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch R2 music list');
    }
    
    const data = await response.json();
    
    // 使用 customMetadata 填充 Track 信息
    return (data.files || []).map((file: any) => {
      console.log('R2 文件信息:', file);
      console.log('customMetadata:', file.customMetadata);
      
      const customMetadata = file.customMetadata || {};
      
      // 直接使用 customMetadata，因为后端已经将其作为对象返回
      // 如果没有 name 字段，尝试从 originalName 或 file.key 解析
      let name = customMetadata.name;
      let artist = customMetadata.artist;
      let album = customMetadata.album;
      
      if (!name && customMetadata.originalName) {
        const parsed = parseTrackFromFilename(customMetadata.originalName);
        name = parsed.name;
        artist = artist || parsed.artist;
        album = album || parsed.album;
      } else if (!name) {
        const parsed = parseTrackFromFilename(file.key);
        name = parsed.name;
        artist = artist || parsed.artist;
        album = album || parsed.album;
      }

      // 确保 artist 是数组
      let artistArray: string[];
      if (Array.isArray(artist)) {
        artistArray = artist;
      } else if (typeof artist === 'string') {
        // 如果是字符串，尝试分割
        artistArray = artist.split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
      } else {
        artistArray = ['未知歌手'];
      }

      return {
        id: file.key, // 使用文件名作为 ID
        name: name || '未知歌曲',
        artist: artistArray,
        album: album || '未知专辑',
        url: file.url,
        duration: customMetadata.duration,
        size: file.size,
        uploadedAt: file.uploaded,
        coverUrl: customMetadata.coverUrl,
        lyricsUrl: customMetadata.lyricsUrl,
        originalSource: customMetadata.originalSource
      };
    });
  } catch (error) {
    console.error('Error fetching R2 music list:', error);
    throw error;
  }
};

// 解析 LRC 歌词格式
const parseLRC = (lrcText: string): { time: number; text: string }[] => {
  return lrcText.split('\n').map(line => {
    const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/);
    if (!match) return null;
    const time = parseInt(match[1]) * 60 + parseInt(match[2]) + parseInt(match[3].padEnd(3, '0')) / 1000;
    const text = match[4].trim();
    return text ? { time, text } : null;
  }).filter((line): line is { time: number; text: string } => line !== null);
};

// 获取 R2 歌曲的详细信息（包括元数据）
export const fetchR2TrackDetails = async (trackId: string): Promise<{
  url: string;
  pic?: string;
  lyric?: { time: number; text: string }[];
}> => {
  try {
    const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
    
    // 先获取所有音乐文件，找到对应的文件
    const response = await fetch(`${r2ApiUrl}/?type=music`);
    if (!response.ok) {
      throw new Error('Failed to fetch R2 music list');
    }
    
    const data = await response.json();
    const file = data.files?.find((f: any) => f.key === trackId);
    
    if (!file) {
      throw new Error('Track not found');
    }
    
    // 直接使用 customMetadata，因为后端已经将其作为对象返回
    const customMetadata = file.customMetadata || {};
    console.log('获取到的 customMetadata:', customMetadata);
    
    // 如果有 coverUrl 和 lyricsUrl，直接使用
    if (customMetadata.coverUrl || customMetadata.lyricsUrl) {
      let lyrics: { time: number; text: string }[] | undefined;
      
      // 如果有歌词 URL，获取歌词内容
      if (customMetadata.lyricsUrl) {
        try {
          const lyricsResponse = await fetch(customMetadata.lyricsUrl);
          if (lyricsResponse.ok) {
            const lrcText = await lyricsResponse.text();
            lyrics = parseLRC(lrcText);
          }
        } catch (error) {
          console.warn('获取歌词失败:', error);
        }
      }
      
      return {
        url: file.url,
        pic: customMetadata.coverUrl,
        lyric: lyrics,
      };
    }
    
    // 使用 music-metadata 解析音频文件的元数据
    try {
      // 尝试使用 Range 请求只获取文件的前部分（通常元数据在文件开头）
      // 先获取前 1MB 数据试试
      const rangeResponse = await fetch(file.url, {
        headers: {
          'Range': 'bytes=0-1048575' // 1MB
        }
      });
      
      let audioBlob: Blob;
      let metadata: mm.IAudioMetadata;
      
      if (rangeResponse.status === 206) {
        // 服务器支持 Range 请求
        audioBlob = await rangeResponse.blob();
        
        try {
          // 尝试解析部分数据
          metadata = await mm.parseBlob(audioBlob);
        } catch (partialError) {
          // 如果部分解析失败，获取完整文件
          const fullResponse = await fetch(file.url);
          audioBlob = await fullResponse.blob();
          metadata = await mm.parseBlob(audioBlob);
        }
      } else {
        // 服务器不支持 Range 请求，获取完整文件
        const fullResponse = await fetch(file.url);
        audioBlob = await fullResponse.blob();
        metadata = await mm.parseBlob(audioBlob);
      }
      
      let picUrl: string | undefined;
      let lyrics: { time: number; text: string }[] | undefined;
      
      // 提取封面图
      if (metadata.common.picture && metadata.common.picture.length > 0) {
        const picture = metadata.common.picture[0];
        const blob = new Blob([picture.data], { type: picture.format });
        picUrl = URL.createObjectURL(blob);
      }
      
      // 提取歌词
      // 歌词可能在不同的字段中
      let lrcText: string | undefined;
      
      // 尝试从不同的位置获取歌词
      if (metadata.common.lyrics && metadata.common.lyrics.length > 0) {
        const lyricsTag = metadata.common.lyrics[0];
        lrcText = typeof lyricsTag === 'string' ? lyricsTag : lyricsTag.text;
      } 
      
      // 如果 common.lyrics 中没有，尝试从 native 标签中查找
      if (!lrcText && metadata.native) {
        // 查找所有可能包含歌词的标签
        for (const [, format] of Object.entries(metadata.native)) {
          for (const tag of format) {
            if (tag.id && 
                (tag.id.toLowerCase().includes('lyric') || 
                 tag.id.toLowerCase().includes('uslt') ||
                 tag.id === 'USLT' ||
                 tag.id === 'LYRICS' ||
                 tag.id === '©lyr' ||
                 tag.id === 'lyrics' ||
                 tag.id === 'unsynced lyrics' ||
                 tag.id === 'unsynced-lyrics')) {
              const value = tag.value;
              if (typeof value === 'string') {
                lrcText = value;
              } else if (value && typeof value === 'object' && 'text' in value) {
                lrcText = (value as any).text;
              }
              break;
            }
          }
          if (lrcText) break;
        }
      }
      
      // 解析 LRC 歌词
      if (lrcText) {
        lyrics = parseLRC(lrcText);
      }
      
      return {
        url: file.url,
        pic: picUrl,
        lyric: lyrics,
      };
    } catch (metadataError) {
      console.warn('Failed to parse audio metadata:', metadataError);
      // 如果解析失败，仍然返回基本信息
      return {
        url: file.url,
        pic: undefined,
        lyric: undefined,
      };
    }
  } catch (error) {
    console.error('Error fetching R2 track details:', error);
    throw error;
  }
};

// 搜索 R2 中的音乐
export const searchR2Music = async (keyword: string): Promise<R2Track[]> => {
  try {
    // 先获取所有音乐
    const allTracks = await fetchR2MusicList();
    
    // 本地搜索过滤
    const searchTerm = keyword.toLowerCase();
    return allTracks.filter(track => {
      const matchName = track.name.toLowerCase().includes(searchTerm);
      const matchArtist = track.artist.some(a => a.toLowerCase().includes(searchTerm));
      const matchAlbum = track.album.toLowerCase().includes(searchTerm);
      
      return matchName || matchArtist || matchAlbum;
    });
  } catch (error) {
    console.error('Error searching R2 music:', error);
    throw error;
  }
};
