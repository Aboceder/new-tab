import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { fetchMusicApi } from '@/services/musicApi';
import { fetchR2MusicList, searchR2Music, fetchR2TrackDetails } from '@/services/r2MusicService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Search, 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  UploadCloud,
  Heart,
  ListMusic,
  Music,
  Shuffle,
  Repeat,
  Repeat1,
  MoreHorizontal,
  Download,
  FileAudio,
  FileText,
  Image,
  FileCode,
  Trash2,
  Settings
} from 'lucide-react';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

// --- Type Definitions ---
interface Track {
  id: string;
  name: string;
  artist: string[];
  album: string;
  pic_id: string;
  lyric_id: string;
  source: string;
  duration?: number;
}


// 音乐源配置
const MUSIC_SOURCES = [
  { value: 'r2', label: 'Cloudflare R2' },
  { value: 'netease', label: '网易云音乐' },
  { value: 'kuwo', label: '酷我音乐' },
  { value: 'joox', label: 'JOOX' },
  { value: 'tencent', label: 'QQ音乐' },
  { value: 'kugou', label: '酷狗音乐' },
  { value: 'migu', label: '咪咕音乐' },
];

// 音质配置
const BITRATE_OPTIONS = [
  { value: '128', label: '标准音质' },
  { value: '192', label: '较高音质' },
  { value: '320', label: '高音质' },
  { value: '999', label: '无损音质' },
];

const MusicPlayerPage: React.FC = () => {
  // --- State Management ---
  const [searchTerm, setSearchTerm] = useState('');
  const [source, setSource] = useState('r2');
  const [bitrate, setBitrate] = useState(() => {
    // 从 localStorage 读取保存的音质设置，如果没有则默认为 999k
    return localStorage.getItem('music-player-bitrate') || '999';
  });
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [playlist, setPlaylist] = useState<Track[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);
  const [currentTrackDetails, setCurrentTrackDetails] = useState<{ pic?: string; url?: string; lyric?: { time: number; text: string }[]; br?: string }>({});
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);

  // Play mode state - loop (list loop), single (repeat one), shuffle (random)
  const [playMode, setPlayMode] = useState<'loop' | 'single' | 'shuffle'>('loop');
  const [likedTracks, setLikedTracks] = useState<Set<string>>(new Set());

  const audioRef = useRef<HTMLAudioElement>(null);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

  // --- Lyrics Logic ---
  const parseLRC = useCallback((lrcText: string) => {
    return lrcText.split('\n').map(line => {
      const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/);
      if (!match) return null;
      const time = parseInt(match[1]) * 60 + parseInt(match[2]) + parseInt(match[3].padEnd(3, '0')) / 1000;
      const text = match[4].trim();
      return text ? { time, text } : null;
    }).filter((line): line is { time: number; text: string } => line !== null);
  }, []);

  // --- API Calls ---
  const handleSearch = useCallback(async () => {
    setIsLoading(true);
    setSearchResults([]);
    
    try {
      if (source === 'r2') {
        // 对于 R2，如果没有搜索词则显示全部，否则搜索
        const data = searchTerm.trim() 
          ? await searchR2Music(searchTerm)
          : await fetchR2MusicList();
        
        // 转换为统一的 Track 格式
        const tracks = data.map(r2Track => ({
          id: r2Track.id,
          name: r2Track.name,
          artist: r2Track.artist,
          album: r2Track.album,
          pic_id: '',  // R2 歌曲不需要这些 ID
          lyric_id: '',
          source: 'r2',
          url: r2Track.url,  // R2 直接提供 URL
        }));
        
        setSearchResults(tracks);
      } else {
        // 其他音乐源需要搜索词
        if (!searchTerm.trim()) {
          setIsLoading(false);
          return;
        }
        
        const data = await fetchMusicApi({ types: 'search', source, name: searchTerm ,count:'50'});
        if (data && Array.isArray(data)) {
          setSearchResults(data);
        } else {
          toast.error(`未找到 "${searchTerm}" 的搜索结果`);
        }
      }
    } catch (error) {
      toast.error('搜索失败: ' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, source]);

  // 当音乐源改变时触发搜索
  useEffect(() => {
    handleSearch();
  }, [source]); // 添加 source 作为依赖
  
  // 组件挂载时的初始搜索由上面的 effect 处理

  const playTrack = useCallback(async (index: number, tracks?: Track[]) => {
    const trackList = tracks || playlist;
    if (index < 0 || index >= trackList.length) return;
    
    const track = trackList[index];
    setCurrentTrackIndex(index);
    setIsPlaying(false);
    setProgress(0);
    setDuration(0);
    setCurrentTrackDetails({});

    let songData, picData, lyricData;
    let parsedLyrics: { time: number; text: string }[] = [];
    
    if (track.source === 'r2') {
      // R2 歌曲处理 - 立即设置播放URL
      songData = { url: (track as any).url || '' };
      
      // 异步加载元数据（封面和歌词），不阻塞播放
      fetchR2TrackDetails(track.id).then(r2Details => {
        setCurrentTrackDetails(prev => ({
          ...prev,
          pic: r2Details.pic,
          lyric: r2Details.lyric || [],
        }));
      }).catch(error => {
        console.error('Failed to load R2 track metadata:', error);
      });
    } else {
      // 其他音乐源
      [songData, picData, lyricData] = await Promise.all([
        fetchMusicApi({ types: 'url', id: track.id, source: track.source, br: bitrate }),
        fetchMusicApi({ types: 'pic', id: track.pic_id, source: track.source }),
        fetchMusicApi({ types: 'lyric', id: track.lyric_id, source: track.source })
      ]);
      parsedLyrics = lyricData?.lyric ? parseLRC(lyricData.lyric) : [];
    }

    setCurrentTrackDetails({
      url: songData?.url,
      pic: picData?.url,
      lyric: parsedLyrics,
      br: songData?.br,
    });

    if (audioRef.current && songData?.url) {
      audioRef.current.src = songData.url;
      audioRef.current.play().catch(e => console.error("Playback error:", e));
    } else {
      toast.error("无法获取该歌曲的播放链接");
    }
  }, [playlist, parseLRC, bitrate]);

  // --- Player Logic ---
  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Playback error:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying]);
  
  useEffect(() => {
    if(audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const handlePlayPause = () => setIsPlaying(!isPlaying);
  
  const handleNext = () => {
    if (playMode === 'shuffle') {
      const nextIndex = Math.floor(Math.random() * playlist.length);
      playTrack(nextIndex);
    } else {
      const nextIndex = (currentTrackIndex + 1) % playlist.length;
      playTrack(nextIndex);
    }
  };
  
  const handlePrev = () => {
    if (playMode === 'shuffle') {
      const prevIndex = Math.floor(Math.random() * playlist.length);
      playTrack(prevIndex);
    } else {
      const prevIndex = (currentTrackIndex - 1 + playlist.length) % playlist.length;
      playTrack(prevIndex);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setProgress(audioRef.current.currentTime);
      if(duration === 0 && audioRef.current.duration > 0) {
        setDuration(audioRef.current.duration);
      }
    }
  };
  
  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setProgress(value[0]);
    }
  };

  // Handle play mode cycling
  const handlePlayModeToggle = () => {
    const modes: ('shuffle' | 'single' | 'loop')[] = ['shuffle', 'single', 'loop'];
    const currentIndex = modes.indexOf(playMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setPlayMode(nextMode);
    // Show toast notification for play mode change
    const modeNames = {
      'shuffle': '随机播放',
      'single': '单曲循环',
      'loop': '循环播放'
    };
    toast.info(`切换到${modeNames[nextMode]}模式`);
  };

  // Handle track like/unlike
  const toggleLike = (trackId: string) => {
    setLikedTracks(prev => {
      const newLikes = new Set(prev);
      if (newLikes.has(trackId)) {
        newLikes.delete(trackId);
        toast.success('已取消收藏');
      } else {
        newLikes.add(trackId);
        toast.success('已添加到收藏');
      }
      return newLikes;
    });
  };

  // 下载歌曲（不嵌入元数据）
  const handleDownloadSong = async (track: Track) => {
    try {
      if (track.source === 'r2') {
        // R2 歌曲直接使用 URL 下载
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = (track as any).url || '';
        a.download = `${track.name} - ${track.artist.join(',')}.mp3`;
        
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
          document.body.removeChild(a);
        }, 100);
        
        toast.success('开始下载歌曲');
      } else {
        toast.info('正在获取歌曲链接...');
        
        const songData = await fetchMusicApi({ 
          types: 'url', 
          id: track.id, 
          source: track.source, 
          br: bitrate 
        });
        
        if (!songData?.url) {
          toast.error('无法获取下载链接');
          return;
        }
        
        // 直接下载音频文件
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = songData.url;
        a.download = `${track.name} - ${track.artist.join(',')}.mp3`;
        
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
          document.body.removeChild(a);
        }, 100);
        
        toast.success('开始下载歌曲');
      }
    } catch (error) {
      console.error('Download error:', error);
      toast.error('下载失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 下载歌词
  const handleDownloadLyrics = async (track: Track) => {
    try {
      toast.info('正在获取歌词...');
      
      const lyricData = await fetchMusicApi({ 
        types: 'lyric', 
        id: track.lyric_id, 
        source: track.source 
      });
      
      if (!lyricData?.lyric) {
        toast.error('无法获取歌词');
        return;
      }
      
      // 创建歌词文件
      const blob = new Blob([lyricData.lyric], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${track.name} - ${track.artist.join(',')}.lrc`;
      
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }, 100);
      
      toast.success('歌词下载完成');
    } catch (error) {
      console.error('Download lyrics error:', error);
      toast.error('歌词下载失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 下载封面图
  const handleDownloadCover = async (track: Track) => {
    try {
      toast.info('正在获取封面图...');
      
      const picData = await fetchMusicApi({ 
        types: 'pic', 
        id: track.pic_id, 
        source: track.source,
        size: '500'
      });
      
      if (!picData?.url) {
        toast.error('无法获取封面图');
        return;
      }
      
      const response = await fetch(picData.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${track.name} - ${track.artist.join(',')}.jpg`;
      
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }, 100);
      
      toast.success('封面图下载完成');
    } catch (error) {
      console.error('Download cover error:', error);
      toast.error('封面图下载失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 上传嵌入元数据的歌曲到R2 - 注释掉旧的嵌入元数据逻辑
  // const handleUploadWithMetadataOld = async (track: Track) => {
  //   try {
  //     toast.info('正在处理音频文件...');
      
  //     // 并行获取所有需要的数据
  //     const [songData, picData, lyricData] = await Promise.all([
  //       fetchMusicApi({ 
  //         types: 'url', 
  //         id: track.id, 
  //         source: track.source, 
  //         br: bitrate 
  //       }),
  //       fetchMusicApi({ 
  //         types: 'pic', 
  //         id: track.pic_id, 
  //         source: track.source,
  //         size: '500'
  //       }),
  //       fetchMusicApi({ 
  //         types: 'lyric', 
  //         id: track.lyric_id, 
  //         source: track.source 
  //       })
  //     ]);
      
  //     if (!songData?.url) {
  //       toast.error('无法获取歌曲链接');
  //       return;
  //     }
      
  //     // 下载音频文件
  //     const audioResponse = await fetch(songData.url);
  //     if (!audioResponse.ok) {
  //       throw new Error('音频文件下载失败');
  //     }
  //     const audioBlob = await audioResponse.blob();
      
  //     // 检查是否有封面图片
  //     let coverBlob: Blob | null = null;
  //     if (picData?.url) {
  //       try {
  //         const coverResponse = await fetch(picData.url);
  //         if (coverResponse.ok) {
  //           coverBlob = await coverResponse.blob();
  //         }
  //       } catch (error) {
  //         console.warn('封面图片下载失败:', error);
  //       }
  //     }
      
  //     // 准备表单数据
  //     const formData = new FormData();
      
  //     // 判断文件格式
  //     const isFlac = songData.url.toLowerCase().includes('.flac') || 
  //                    (songData.br && parseInt(songData.br) > 320);
  //     const fileExtension = isFlac ? 'flac' : 'mp3';
  //     const audioFile = new File([audioBlob], `audio.${fileExtension}`, {
  //       type: isFlac ? 'audio/flac' : 'audio/mpeg'
  //     });
      
  //     formData.append('audio_file', audioFile);
      
  //     // 添加元数据
  //     formData.append('title', track.name);
  //     formData.append('artist', track.artist.join(', '));
  //     formData.append('album', track.album);
      
  //     // 添加歌词（如果有）
  //     if (lyricData?.lyric) {
  //       formData.append('lyrics', lyricData.lyric);
  //     }
      
  //     // 添加封面（如果有）
  //     if (coverBlob) {
  //       const coverFile = new File([coverBlob], 'cover.jpg', { type: 'image/jpeg' });
  //       formData.append('cover_image', coverFile);
  //     }
      
  //     toast.info('正在嵌入元数据...');
      
  //     // 调用元数据处理API
  //     const metadataResponse = await fetch('http://localhost:8000/api/embed-metadata', {
  //       method: 'POST',
  //       body: formData
  //     });
      
  //     if (!metadataResponse.ok) {
  //       throw new Error('元数据处理失败');
  //     }
      
  //     // 获取处理后的文件
  //     const finalBlob = await metadataResponse.blob();
      
  //     // 准备上传到R2
  //     // 设置文件名格式：歌曲名-歌手-专辑.文件后缀
  //     const fileName = track.album && track.album !== '未知专辑' 
  //       ? `${track.name}-${track.artist.join(',')}-${track.album}.${fileExtension}`
  //       : `${track.name}-${track.artist.join(',')}.${fileExtension}`;
      
  //     const uploadFile = new File([finalBlob], fileName, {
  //       type: isFlac ? 'audio/flac' : 'audio/mpeg'
  //     });
      
  //     const uploadFormData = new FormData();
  //     uploadFormData.append('file', uploadFile);
      
  //     toast.info('正在上传到云端...');
      
  //     // 上传到R2
  //     const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
  //     const uploadResponse = await fetch(`${r2ApiUrl}/upload`, {
  //       method: 'POST',
  //       body: uploadFormData,
  //     });
      
  //     const uploadResult = await uploadResponse.json();
  //     if (uploadResponse.ok && uploadResult.success) {
  //       toast.success(`已成功上传到云端: ${fileName}`);
        
  //       // 可以在这里触发音乐列表刷新
  //       // 如果需要的话，可以通过 emit 事件或调用全局状态管理
        
  //     } else {
  //       throw new Error(uploadResult.message || '上传失败');
  //     }
      
  //   } catch (error) {
  //     console.error('Upload error:', error);
  //     toast.error('上传失败: ' + (error instanceof Error ? error.message : '未知错误'));
  //   }
  // };

  // 新的上传逻辑：先上传封面和歌词，然后将元数据存储在 customMetadata 中
  const handleUploadWithMetadata = async (track: Track) => {
    // 创建一个持久化的 loading toast
    const loadingToast = toast.loading(`${track.name} 上传中...`);
    
    try {
      // 并行获取所有需要的数据
      const [songData, picData, lyricData] = await Promise.all([
        fetchMusicApi({ 
          types: 'url', 
          id: track.id, 
          source: track.source, 
          br: bitrate 
        }),
        fetchMusicApi({ 
          types: 'pic', 
          id: track.pic_id, 
          source: track.source,
          size: '500'
        }),
        fetchMusicApi({ 
          types: 'lyric', 
          id: track.lyric_id, 
          source: track.source 
        })
      ]);
      
      if (!songData?.url) {
        toast.error('无法获取歌曲链接', { id: loadingToast });
        return;
      }
      
      const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
      let coverUrl: string | undefined;
      let lyricsUrl: string | undefined;
      
      // 1. 上传封面图
      if (picData?.url) {
        try {
          const coverResponse = await fetch(picData.url);
          if (coverResponse.ok) {
            const coverBlob = await coverResponse.blob();
            const coverFileName = `covers/${track.id}_${Date.now()}.jpg`;
            const coverFile = new File([coverBlob], coverFileName, { type: 'image/jpeg' });
            
            const coverFormData = new FormData();
            coverFormData.append('file', coverFile);
            
            const uploadCoverResponse = await fetch(`${r2ApiUrl}/upload`, {
              method: 'POST',
              body: coverFormData,
            });
            
            const coverResult = await uploadCoverResponse.json();
            if (uploadCoverResponse.ok && coverResult.success) {
              coverUrl = coverResult.url;
            }
          }
        } catch (error) {
          console.warn('封面图片上传失败:', error);
        }
      }
      
      // 2. 上传歌词文件
      if (lyricData?.lyric) {
        try {
          const lyricsBlob = new Blob([lyricData.lyric], { type: 'text/plain' });
          const lyricsFileName = `lyrics/${track.id}_${Date.now()}.lrc`;
          const lyricsFile = new File([lyricsBlob], lyricsFileName, { type: 'text/plain' });
          
          const lyricsFormData = new FormData();
          lyricsFormData.append('file', lyricsFile);
          
          const uploadLyricsResponse = await fetch(`${r2ApiUrl}/upload`, {
            method: 'POST',
            body: lyricsFormData,
          });
          
          const lyricsResult = await uploadLyricsResponse.json();
          if (uploadLyricsResponse.ok && lyricsResult.success) {
            lyricsUrl = lyricsResult.url;
          }
        } catch (error) {
          console.warn('歌词上传失败:', error);
        }
      }
      
      // 3. 下载音频文件
      // 通过代理服务器下载，避免CORS问题
      const proxyUrl = `${r2ApiUrl}/proxy?url=${encodeURIComponent(songData.url)}`;
      const audioResponse = await fetch(proxyUrl);
      if (!audioResponse.ok) {
        throw new Error('音频文件下载失败');
      }
      const audioBlob = await audioResponse.blob();
      
      // 判断文件格式
      const isFlac = songData.url.toLowerCase().includes('.flac') || 
                     (songData.br && parseInt(songData.br) > 320);
      const fileExtension = isFlac ? 'flac' : 'mp3';
      
      // 设置文件名格式：歌曲名-歌手-专辑.文件后缀
      const fileName = track.album && track.album !== '未知专辑' 
        ? `${track.name}-${track.artist.join(',')}-${track.album}.${fileExtension}`
        : `${track.name}-${track.artist.join(',')}.${fileExtension}`;
      
      const audioFile = new File([audioBlob], fileName, {
        type: isFlac ? 'audio/flac' : 'audio/mpeg'
      });
      
      // 4. 准备元数据对象，包含原始文件名
      const metadata = {
        originalName: fileName,  // 原始文件名
        name: track.name,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        coverUrl: coverUrl,
        lyricsUrl: lyricsUrl,
        originalSource: track.source,
        uploadedAt: new Date().toISOString()
      };
      
      console.log('准备上传的元数据:', metadata);
      
      // 5. 上传音频文件，将元数据作为 JSON 存储在 originalName 中
      const uploadFormData = new FormData();
      uploadFormData.append('file', audioFile);
      
      // 尝试不同的方式传递元数据
      const metadataJson = JSON.stringify(metadata);
      console.log('元数据 JSON 字符串:', metadataJson);
      
      // 方式1: 作为 originalName 传递
      uploadFormData.append('originalName', metadataJson);
      
      // 方式2: 作为单独的 metadata 字段传递
      uploadFormData.append('metadata', metadataJson);
      
      // 方式3: 将每个元数据字段单独传递
      Object.entries(metadata).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          uploadFormData.append(`customMetadata[${key}]`, 
            typeof value === 'object' ? JSON.stringify(value) : String(value)
          );
        }
      });
      
      // 打印 FormData 内容以调试
      console.log('FormData 内容:');
      for (let [key, value] of uploadFormData.entries()) {
        console.log(`  ${key}:`, value);
      }
      
      const uploadResponse = await fetch(`${r2ApiUrl}/upload`, {
        method: 'POST',
        body: uploadFormData,
      });
      
      const uploadResult = await uploadResponse.json();
      if (uploadResponse.ok && uploadResult.success) {
        // 成功时关闭 loading toast 并显示成功消息
        toast.success(`已成功上传到云端: ${fileName}`, { id: loadingToast });
        
        // 刷新 R2 音乐列表
        if (source === 'r2') {
          handleSearch();
        }
      } else {
        throw new Error(uploadResult.message || '上传失败');
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      // 错误时关闭 loading toast 并显示错误消息
      toast.error('上传失败: ' + (error instanceof Error ? error.message : '未知错误'), { id: loadingToast });
    }
  };

  // 更新歌词文件
  const handleUpdateLyrics = async (track: Track, file: File) => {
    if (track.source !== 'r2') {
      toast.error('只能更新 R2 中的歌曲');
      return;
    }
    
    try {
      toast.info('正在获取歌曲信息...');
      
      // 获取当前歌曲的元数据
      const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
      const response = await fetch(`${r2ApiUrl}/?type=music`);
      const data = await response.json();
      const currentFile = data.files?.find((f: any) => f.key === track.id);
      
      if (!currentFile) {
        throw new Error('找不到歌曲文件');
      }
      
      const customMetadata = currentFile.customMetadata || {};
      
      // 如果存在旧的歌词文件，先删除
      if (customMetadata.lyricsUrl) {
        const oldLyricsKey = customMetadata.lyricsUrl.split('/').pop();
        if (oldLyricsKey) {
          try {
            await fetch(`${r2ApiUrl}/${oldLyricsKey}`, { method: 'DELETE' });
          } catch (error) {
            console.warn('删除旧歌词文件失败:', error);
          }
        }
      }
      
      // 上传新的歌词文件，使用相同的文件名以覆盖
      const lyricsFileName = customMetadata.lyricsUrl 
        ? customMetadata.lyricsUrl.split('/').pop() 
        : `lyrics/${track.id}_${Date.now()}.lrc`;
      
      const lyricsFile = new File([file], lyricsFileName, { type: 'text/plain' });
      const formData = new FormData();
      formData.append('file', lyricsFile);
      
      toast.info('正在上传新歌词...');
      const uploadResponse = await fetch(`${r2ApiUrl}/upload`, {
        method: 'POST',
        body: formData,
      });
      
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok || !uploadResult.success) {
        throw new Error(uploadResult.message || '上传失败');
      }
      
      // 更新音频文件的元数据
      const updatedMetadata = {
        lyricsUrl: uploadResult.url
      };
      
      // 调用 PATCH API 更新音频文件的元数据
      const updateResponse = await fetch(`${r2ApiUrl}/${track.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedMetadata),
      });
      
      const updateResult = await updateResponse.json();
      if (!updateResponse.ok || !updateResult.success) {
        throw new Error(updateResult.message || '更新元数据失败');
      }
      
      toast.success('歌词更新成功！');
      
      // 如果当前正在播放这首歌，刷新歌词
      if (currentTrack && currentTrack.id === track.id) {
        fetchR2TrackDetails(track.id).then(r2Details => {
          setCurrentTrackDetails(prev => ({
            ...prev,
            lyric: r2Details.lyric || [],
          }));
        });
      }
      
      // 刷新列表
      handleSearch();
    } catch (error) {
      console.error('Update lyrics error:', error);
      toast.error('更新歌词失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };
  
  // 更新封面图片
  const handleUpdateCover = async (track: Track, file: File) => {
    if (track.source !== 'r2') {
      toast.error('只能更新 R2 中的歌曲');
      return;
    }
    
    try {
      toast.info('正在获取歌曲信息...');
      
      // 获取当前歌曲的元数据
      const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
      const response = await fetch(`${r2ApiUrl}/?type=music`);
      const data = await response.json();
      const currentFile = data.files?.find((f: any) => f.key === track.id);
      
      if (!currentFile) {
        throw new Error('找不到歌曲文件');
      }
      
      const customMetadata = currentFile.customMetadata || {};
      
      // 如果存在旧的封面文件，先删除
      if (customMetadata.coverUrl) {
        const oldCoverKey = customMetadata.coverUrl.split('/').pop();
        if (oldCoverKey) {
          try {
            await fetch(`${r2ApiUrl}/${oldCoverKey}`, { method: 'DELETE' });
          } catch (error) {
            console.warn('删除旧封面文件失败:', error);
          }
        }
      }
      
      // 上传新的封面文件，使用相同的文件名以覆盖
      const coverFileName = customMetadata.coverUrl 
        ? customMetadata.coverUrl.split('/').pop() 
        : `covers/${track.id}_${Date.now()}.jpg`;
      
      const coverFile = new File([file], coverFileName, { type: file.type || 'image/jpeg' });
      const formData = new FormData();
      formData.append('file', coverFile);
      
      toast.info('正在上传新封面...');
      const uploadResponse = await fetch(`${r2ApiUrl}/upload`, {
        method: 'POST',
        body: formData,
      });
      
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok || !uploadResult.success) {
        throw new Error(uploadResult.message || '上传失败');
      }
      
      // 更新音频文件的元数据
      const updatedMetadata = {
        coverUrl: uploadResult.url
      };
      
      // 调用 PATCH API 更新音频文件的元数据
      const updateResponse = await fetch(`${r2ApiUrl}/${track.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedMetadata),
      });
      
      const updateResult = await updateResponse.json();
      if (!updateResponse.ok || !updateResult.success) {
        throw new Error(updateResult.message || '更新元数据失败');
      }
      
      toast.success('封面更新成功！');
      
      // 如果当前正在播放这首歌，刷新封面
      if (currentTrack && currentTrack.id === track.id) {
        fetchR2TrackDetails(track.id).then(r2Details => {
          setCurrentTrackDetails(prev => ({
            ...prev,
            pic: r2Details.pic,
          }));
        });
      }
      
      // 刷新列表
      handleSearch();
    } catch (error) {
      console.error('Update cover error:', error);
      toast.error('更新封面失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 删除 R2 中的歌曲
  const handleDeleteSong = async (track: Track) => {
    if (track.source !== 'r2') {
      toast.error('只能删除 R2 中的歌曲');
      return;
    }
    
    // 确认对话框
    if (!window.confirm(`确定要删除歌曲「${track.name}」吗？\n这将同时删除相关的封面和歌词文件。`)) {
      return;
    }
    
    try {
      const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
      const response = await fetch(`${r2ApiUrl}/${track.id}`, {
        method: 'DELETE',
      });
      
      const result = await response.json();
      if (response.ok && result.success) {
        toast.success('歌曲及相关文件已删除');
        
        // 如果当前正在播放被删除的歌曲，停止播放
        if (currentTrack && currentTrack.id === track.id) {
          setIsPlaying(false);
          setCurrentTrackIndex(-1);
          setCurrentTrackDetails({});
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = '';
          }
        }
        
        // 先从本地列表中移除被删除的歌曲
        setSearchResults(prev => prev.filter(t => t.id !== track.id));
        
        // 如果从播放列表中删除，也要更新播放列表
        setPlaylist(prev => prev.filter(t => t.id !== track.id));
        
        // 延迟刷新，给后端足够的时间更新缓存
        if (source === 'r2') {
          setTimeout(async () => {
            // 强制刷新缓存并重新获取列表
            const r2ApiUrl = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;
            try {
              const refreshResponse = await fetch(`${r2ApiUrl}/?type=music&refresh=true`);
              if (refreshResponse.ok) {
                const data = await refreshResponse.json();
                // 直接使用返回的数据更新列表
                if (data.files) {
                  const tracks = data.files.map((file: any) => ({
                    id: file.key,
                    name: file.customMetadata?.name || file.key,
                    artist: Array.isArray(file.customMetadata?.artist) 
                      ? file.customMetadata.artist 
                      : typeof file.customMetadata?.artist === 'string'
                        ? file.customMetadata.artist.split(/[,，、&]/).map((a: string) => a.trim()).filter(Boolean)
                        : ['未知歌手'],
                    album: file.customMetadata?.album || '未知专辑',
                    pic_id: '',
                    lyric_id: '',
                    source: 'r2',
                    url: file.url,
                  }));
                  setSearchResults(tracks);
                }
              }
            } catch (error) {
              console.error('刷新列表失败:', error);
              // 如果刷新失败，至少保持本地更新的状态
            }
          }, 1500); // 延迟1.5秒再刷新
        }
      } else {
        throw new Error(result.message || '删除失败');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('删除失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 下载嵌入元数据的歌曲
  const handleDownloadWithMetadata = async (track: Track) => {
    try {
      // 并行获取所有需要的数据
      const [songData, picData, lyricData] = await Promise.all([
        fetchMusicApi({ 
          types: 'url', 
          id: track.id, 
          source: track.source, 
          br: bitrate 
        }),
        fetchMusicApi({ 
          types: 'pic', 
          id: track.pic_id, 
          source: track.source,
          size: '500'
        }),
        fetchMusicApi({ 
          types: 'lyric', 
          id: track.lyric_id, 
          source: track.source 
        })
      ]);
      
      if (!songData?.url) {
        toast.error('无法获取下载链接');
        return;
      }
      
      // 下载音频文件
      const audioResponse = await fetch(songData.url);
      if (!audioResponse.ok) {
        throw new Error('音频文件下载失败');
      }
      const audioBlob = await audioResponse.blob();
      
      // 检查是否有封面图片
      let coverBlob: Blob | null = null;
      if (picData?.url) {
        try {
          const coverResponse = await fetch(picData.url);
          if (coverResponse.ok) {
            coverBlob = await coverResponse.blob();
          }
        } catch (error) {
          console.warn('封面图片下载失败:', error);
        }
      }
      
      // 准备表单数据
      const formData = new FormData();
      
      // 判断文件格式
      const isFlac = songData.url.toLowerCase().includes('.flac') || 
                     (songData.br && parseInt(songData.br) > 320);
      const fileExtension = isFlac ? 'flac' : 'mp3';
      const audioFile = new File([audioBlob], `audio.${fileExtension}`, {
        type: isFlac ? 'audio/flac' : 'audio/mpeg'
      });
      
      formData.append('audio_file', audioFile);
      
      // 添加元数据
      formData.append('title', track.name);
      formData.append('artist', track.artist.join(', '));
      formData.append('album', track.album);
      
      // 添加歌词（如果有）
      if (lyricData?.lyric) {
        formData.append('lyrics', lyricData.lyric);
      }
      
      // 添加封面（如果有）
      if (coverBlob) {
        const coverFile = new File([coverBlob], 'cover.jpg', { type: 'image/jpeg' });
        formData.append('cover_image', coverFile);
      }
      
      // 调用元数据处理API
      const metadataResponse = await fetch('http://localhost:8000/api/embed-metadata', {
        method: 'POST',
        body: formData
      });
      
      if (!metadataResponse.ok) {
        throw new Error('元数据处理失败');
      }
      
      // 下载处理后的文件
      const finalBlob = await metadataResponse.blob();
      const downloadUrl = window.URL.createObjectURL(finalBlob);
      
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = downloadUrl;
      a.download = `${track.name} - ${track.artist.join(',')}.${fileExtension}`;
      
      document.body.appendChild(a);
      a.click();
      
      // 清理
      setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
      }, 100);
      
      toast.success('下载完成！音频文件已嵌入歌词和封面');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('下载失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const activeLyricIndex = useMemo(() => {
    // 添加0.5秒的时间偏移，让歌词提前显示
    const adjustedProgress = progress + 0.5;
    return currentTrackDetails.lyric?.findIndex((line, i) => {
      const nextLine = currentTrackDetails.lyric?.[i + 1];
      return adjustedProgress >= line.time && (nextLine ? adjustedProgress < nextLine.time : true);
    }) ?? -1;
  }, [progress, currentTrackDetails.lyric]);

  // Removed the scroll effect as we're now using transform for positioning

  // --- UI Components & Render ---
  const formatTime = (seconds: number) => new Date(seconds * 1000).toISOString().substr(14, 5);

  const currentTrack = playlist[currentTrackIndex];

  return (
    <div className="absolute inset-0 flex flex-col bg-background">
        {/* Split View: Search/Playlist and Now Playing */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
            
            {/* Left Sidebar: Search & Playlist */}
            <div className="border-r bg-muted/5 flex flex-col overflow-hidden h-full">
              {/* Search Header */}
              <div className="p-4 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex-shrink-0">
                <div className="flex gap-2">
                  <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={source === 'r2' ? "搜索云端音乐..." : "搜索歌曲、艺术家、专辑..."}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 bg-secondary/50 h-9 w-full"
                    />
                  </form>
                  
                  {/* Source Selector next to Search */}
                  <Select value={source} onValueChange={(value) => {
                    setSource(value);
                    // 只有切换到 R2 时才清空搜索词
                    if (value === 'r2') {
                      setSearchTerm('');
                    }
                    // handleSearch 会由 useEffect 自动触发
                  }}>
                    <SelectTrigger className="w-[140px] h-9">
                      <SelectValue placeholder="选择音乐源" />
                    </SelectTrigger>
                    <SelectContent>
                      {MUSIC_SOURCES.map((src) => (
                        <SelectItem key={src.value} value={src.value}>
                          {src.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Search Results / Playlist */}
              <ScrollArea className="flex-1 h-0">
                <div className="p-4">
                  {isLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-3 p-3">
                          <Skeleton className="w-12 h-12 rounded" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-1">
                      {searchResults.map((track, index) => {
                        const isCurrentTrack = currentTrack && currentTrack.id === track.id;
                        
                        return (
                          <div
                            key={`${track.id}-${index}`}
                            className={cn(
                              "group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
                              "hover:bg-secondary/80",
                              isCurrentTrack && "bg-secondary"
                            )}
                            onClick={() => { 
                              setPlaylist(searchResults); 
                              playTrack(index, searchResults); 
                            }}
                          >
                            {/* Track Number / Play Icon */}
                            <div className="w-8 h-8 flex items-center justify-center text-sm text-muted-foreground">
                              {isCurrentTrack && isPlaying ? (
                                <div className="flex gap-0.5">
                                  <span className="w-0.5 h-4 bg-primary animate-pulse" />
                                  <span className="w-0.5 h-4 bg-primary animate-pulse" style={{ animationDelay: '0.2s' }} />
                                  <span className="w-0.5 h-4 bg-primary animate-pulse" style={{ animationDelay: '0.4s' }} />
                                </div>
                              ) : (
                                <span className="group-hover:hidden">{index + 1}</span>
                              )}
                              <Play className="w-4 h-4 hidden group-hover:block" />
                            </div>
                            
                            {/* Track Info */}
                            <div className="flex-1 min-w-0">
                              <p className={cn(
                                "font-medium truncate",
                                isCurrentTrack && "text-primary"
                              )}>
                                {track.name}
                              </p>
                              <p className="text-sm text-muted-foreground truncate" title={`${track.artist.join(', ')} · ${track.album}`}>
                                <span className="truncate inline-block max-w-[60%] align-bottom">{track.artist.join(', ')}</span>
                                <span className="mx-1">·</span>
                                <span className="truncate inline-block max-w-[35%] align-bottom">{track.album}</span>
                              </p>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex gap-1">
                              {/* Download Button - R2 源直接下载，其他源显示下拉菜单 */}
                              {track.source === 'r2' ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownloadSong(track);
                                  }}
                                  title="下载歌曲"
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                              ) : (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Download className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                    <DropdownMenuItem onClick={() => handleDownloadSong(track)}>
                                      <FileAudio className="mr-2 h-4 w-4" />
                                      下载歌曲
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDownloadLyrics(track)}>
                                      <FileText className="mr-2 h-4 w-4" />
                                      下载歌词
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDownloadCover(track)}>
                                      <Image className="mr-2 h-4 w-4" />
                                      下载封面
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDownloadWithMetadata(track)}>
                                      <FileCode className="mr-2 h-4 w-4" />
                                      嵌入下载
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                              
                              {/* Settings Button - 只在 R2 源时显示 */}
                              {track.source === 'r2' && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={(e) => e.stopPropagation()}
                                      title="设置"
                                    >
                                      <Settings className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                    <DropdownMenuItem 
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = '.lrc,.txt';
                                        input.onchange = (e) => {
                                          const file = (e.target as HTMLInputElement).files?.[0];
                                          if (file) {
                                            handleUpdateLyrics(track, file);
                                          }
                                        };
                                        input.click();
                                      }}
                                    >
                                      <FileText className="mr-2 h-4 w-4" />
                                      更新歌词
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.onchange = (e) => {
                                          const file = (e.target as HTMLInputElement).files?.[0];
                                          if (file) {
                                            handleUpdateCover(track, file);
                                          }
                                        };
                                        input.click();
                                      }}
                                    >
                                      <Image className="mr-2 h-4 w-4" />
                                      更新封面图
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                              
                              {/* Delete Button - 只在 R2 源时显示 */}
                              {track.source === 'r2' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSong(track);
                                  }}
                                  title="删除歌曲"
                                >
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              )}
                              
                              {/* Upload Button - 只在非 R2 源时显示 */}
                              {track.source !== 'r2' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUploadWithMetadata(track);
                                  }}
                                  title="上传到云端"
                                >
                                  <UploadCloud className="w-4 h-4 text-blue-500" />
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                      <Music className="w-12 h-12 mb-4 opacity-50" />
                      <p>暂无搜索结果</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Right Side: Lyrics Only */}
            <div className="flex flex-col overflow-hidden h-full bg-gradient-to-b from-background to-muted/5">
              {/* Lyrics Content */}
              <div className="flex-1 overflow-hidden h-0 flex items-center justify-center">
                {currentTrack ? (
                  <div className="w-full max-w-4xl mx-auto px-8 h-full flex items-center">
                    <div className="relative w-full" style={{ height: '280px' }}>
                      {/* Gradient masks for blur effect */}
                      <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-background via-background/80 to-transparent pointer-events-none z-10"></div>
                      <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-background via-background/80 to-transparent pointer-events-none z-10"></div>
                      
                      {/* Lyrics container */}
                      <div ref={lyricsContainerRef} className="h-full overflow-hidden relative">
                        {currentTrackDetails.lyric && currentTrackDetails.lyric.length > 0 ? (
                          <div 
                            className="absolute w-full transition-transform duration-500 ease-out"
                            style={{
                              transform: `translateY(${112 - (activeLyricIndex * 56)}px)`
                            }}
                          >
                            {currentTrackDetails.lyric.map((line, i) => {
                              const distanceFromActive = Math.abs(i - activeLyricIndex);
                              const opacity = distanceFromActive === 0 ? 1 : 
                                            distanceFromActive === 1 ? 0.7 : 
                                            distanceFromActive === 2 ? 0.4 : 0.2;
                              
                              return (
                                <p
                                  key={i}
                                  id={`lyric-${i}`}
                                  className={cn(
                                    "transition-all duration-500 cursor-pointer text-center px-8 leading-relaxed",
                                    "hover:opacity-100",
                                    activeLyricIndex === i 
                                      ? 'text-primary font-bold text-2xl md:text-3xl' 
                                      : 'text-muted-foreground text-lg md:text-xl'
                                  )}
                                  style={{ 
                                    height: '56px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    opacity: distanceFromActive > 2 ? 0 : opacity
                                  }}
                                  onClick={() => {
                                    if (audioRef.current) {
                                      audioRef.current.currentTime = line.time;
                                    }
                                  }}
                                >
                                  {line.text}
                                </p>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center">
                            <p className="text-center text-muted-foreground text-xl">暂无歌词</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <Music className="w-24 h-24 mb-6 opacity-20" />
                    <p className="text-2xl font-light">选择一首歌曲开始播放</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Player Bar */}
          <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex-shrink-0">
            <div className="px-4 py-2">
              <div className="flex items-center gap-4 h-16">
                {/* Left: Current Track Info */}
                <div className="flex items-center gap-3 min-w-0 w-80">
                  {currentTrack ? (
                    <>
                      <div className={cn(
                        "relative w-12 h-12 rounded-full overflow-hidden shadow-lg",
                        isPlaying && "animate-spin-slow"
                      )}>
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={currentTrackDetails.pic} />
                          <AvatarFallback>
                            <Music className="w-5 h-5" />
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{currentTrack.name}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {currentTrack.artist.join(', ')}
                        </p>
                      </div>
                      {/* Download Button - R2 源直接下载，其他源显示下拉菜单 */}
                      {currentTrack.source === 'r2' ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDownloadSong(currentTrack)}
                          title="下载歌曲"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="下载选项"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleDownloadSong(currentTrack)}>
                              <FileAudio className="mr-2 h-4 w-4" />
                              下载歌曲
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownloadLyrics(currentTrack)}>
                              <FileText className="mr-2 h-4 w-4" />
                              下载歌词
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownloadCover(currentTrack)}>
                              <Image className="mr-2 h-4 w-4" />
                              下载封面
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownloadWithMetadata(currentTrack)}>
                              <FileCode className="mr-2 h-4 w-4" />
                              嵌入下载
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleLike(currentTrack.id)}
                      >
                        <Heart className={cn(
                          "w-4 h-4",
                          likedTracks.has(currentTrack.id) && "fill-current text-red-500"
                        )} />
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                        <Music className="w-5 h-5" />
                      </div>
                      <span>未在播放</span>
                    </div>
                  )}
                </div>

                {/* Center: Player Controls */}
                <div className="flex-1 max-w-2xl mx-auto">
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={handlePrev} 
                        disabled={playlist.length === 0}
                      >
                        <SkipBack className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="icon" 
                        onClick={handlePlayPause} 
                        disabled={playlist.length === 0} 
                        className="w-10 h-10"
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={handleNext} 
                        disabled={playlist.length === 0}
                      >
                        <SkipForward className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="w-8 h-8"
                        onClick={handlePlayModeToggle}
                        title={playMode === 'loop' ? '循环播放' : playMode === 'single' ? '单曲循环' : '随机播放'}
                      >
                        {playMode === 'loop' && <Repeat className="w-4 h-4 text-primary" />}
                        {playMode === 'single' && <Repeat1 className="w-4 h-4 text-primary" />}
                        {playMode === 'shuffle' && <Shuffle className="w-4 h-4 text-primary" />}
                      </Button>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="flex items-center gap-2 w-full">
                      <span className="text-xs text-muted-foreground w-10 text-right">
                        {formatTime(progress)}
                      </span>
                      <Slider
                        value={[progress]}
                        max={duration || 1}
                        onValueChange={handleSeek}
                        disabled={playlist.length === 0}
                        className="flex-1"
                      />
                      <span className="text-xs text-muted-foreground w-10">
                        {formatTime(duration)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Volume, Bitrate & Extra Controls */}
                <div className="flex items-center gap-2 w-80 justify-end">
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <ListMusic className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-2">
                    <Select value={bitrate} onValueChange={(value) => {
                      setBitrate(value);
                      // 保存音质设置到 localStorage
                      localStorage.setItem('music-player-bitrate', value);
                    }}>
                      <SelectTrigger className="w-[80px] h-9">
                        <SelectValue placeholder="音质" />
                      </SelectTrigger>
                      <SelectContent>
                        {BITRATE_OPTIONS.map((br) => (
                          <SelectItem key={br.value} value={br.value}>
                            {br.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="w-8 h-8"
                      onClick={() => setVolume(v => v > 0 ? 0 : 0.8)}
                    >
                      {volume > 0 ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </Button>
                    <Slider 
                      value={[volume]} 
                      max={1} 
                      step={0.01} 
                      onValueChange={(v) => setVolume(v[0])}
                      className="w-24" 
                    />
                  </div>
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
          </div>
        </div>
      </div>
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (playMode === 'single') {
            audioRef.current?.play();
          } else if (playMode === 'loop') {
            handleNext();
          } else if (playMode === 'shuffle') {
            handleNext();
          }
        }}
      />
    </div>
  );
};

export default MusicPlayerPage;
