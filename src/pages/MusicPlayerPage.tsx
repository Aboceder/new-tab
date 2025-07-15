import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { fetchMusicApi } from '@/services/musicApi';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Search, 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  Heart,
  ListMusic,
  Music,
  Shuffle,
  Repeat,
  Repeat1,
  MoreHorizontal,
  ChevronDown
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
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
}

interface TrackDetails {
  url: string;
}

interface TrackPic {
  url: string;
}

interface TrackLyric {
  lyric: string;
}

const MusicPlayerPage: React.FC = () => {
  // --- State Management ---
  const [searchTerm, setSearchTerm] = useState('邓紫棋');
  const [source, setSource] = useState('netease');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [playlist, setPlaylist] = useState<Track[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);
  const [currentTrackDetails, setCurrentTrackDetails] = useState<{ pic?: string; url?: string; lyric?: { time: number; text: string }[] }>({});
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);

  // New states for enhanced features
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [shuffleMode, setShuffleMode] = useState(false);
  const [likedTracks, setLikedTracks] = useState<Set<string>>(new Set());
  const [showLyrics, setShowLyrics] = useState(true);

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
    if (!searchTerm.trim()) return;
    setIsLoading(true);
    setSearchResults([]);
    const data = await fetchMusicApi({ types: 'search', source, name: searchTerm });
    setIsLoading(false);
    if (data && Array.isArray(data)) {
      setSearchResults(data);
    } else {
      toast.error(`未找到 "${searchTerm}" 的搜索结果`);
    }
  }, [searchTerm, source]);

  useEffect(() => {
    handleSearch(); // Initial search on component mount
  }, []);

  const playTrack = useCallback(async (index: number, tracks?: Track[]) => {
    const trackList = tracks || playlist;
    if (index < 0 || index >= trackList.length) return;
    
    const track = trackList[index];
    setCurrentTrackIndex(index);
    setIsPlaying(false);
    setProgress(0);
    setDuration(0);
    setCurrentTrackDetails({});

    const [songData, picData, lyricData] = await Promise.all([
      fetchMusicApi({ types: 'url', id: track.id, source: track.source, br: '999' }),
      fetchMusicApi({ types: 'pic', id: track.pic_id, source: track.source }),
      fetchMusicApi({ types: 'lyric', id: track.lyric_id, source: track.source })
    ]);

    const parsedLyrics = lyricData?.lyric ? parseLRC(lyricData.lyric) : [];
    setCurrentTrackDetails({
      url: songData?.url,
      pic: picData?.url,
      lyric: parsedLyrics,
    });

    if (audioRef.current && songData?.url) {
      audioRef.current.src = songData.url;
      audioRef.current.play().catch(e => console.error("Playback error:", e));
    } else {
      toast.error("无法获取该歌曲的播放链接");
    }
  }, [playlist, parseLRC]);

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
    if (shuffleMode) {
      const nextIndex = Math.floor(Math.random() * playlist.length);
      playTrack(nextIndex);
    } else {
      playTrack((currentTrackIndex + 1) % playlist.length);
    }
  };
  
  const handlePrev = () => {
    if (shuffleMode) {
      const prevIndex = Math.floor(Math.random() * playlist.length);
      playTrack(prevIndex);
    } else {
      playTrack((currentTrackIndex - 1 + playlist.length) % playlist.length);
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

  // Handle repeat mode cycling
  const handleRepeatToggle = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    setRepeatMode(modes[(currentIndex + 1) % modes.length]);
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

  const activeLyricIndex = useMemo(() => {
    return currentTrackDetails.lyric?.findIndex((line, i) => {
      const nextLine = currentTrackDetails.lyric?.[i + 1];
      return progress >= line.time && (nextLine ? progress < nextLine.time : true);
    }) ?? -1;
  }, [progress, currentTrackDetails.lyric]);

  // Removed the scroll effect as we're now using transform for positioning

  // --- UI Components & Render ---
  const formatTime = (seconds: number) => new Date(seconds * 1000).toISOString().substr(14, 5);

  const currentTrack = playlist[currentTrackIndex];

  return (
    <>
      <Toaster position="top-center" />
      <div className="absolute inset-0 flex flex-col bg-background">
        {/* Split View: Search/Playlist and Now Playing */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[500px_1fr] xl:grid-cols-[550px_1fr] min-h-0">
            
            {/* Left Sidebar: Search & Playlist */}
            <div className="border-r bg-muted/5 flex flex-col overflow-hidden h-full">
              {/* Search Header */}
              <div className="p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex-shrink-0">
                <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                  <Music className="w-4 h-4" />
                  搜索音乐
                </h2>
                <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索歌曲、艺术家、专辑..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 bg-secondary/50 h-9"
                  />
                </form>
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
                        const isCurrentTrack = currentTrackIndex === index && playlist === searchResults;
                        const isLiked = likedTracks.has(track.id);
                        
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
                              <p className="text-sm text-muted-foreground truncate">
                                {track.artist.join(', ')} · {track.album}
                              </p>
                            </div>
                            
                            {/* Like Button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLike(track.id);
                              }}
                            >
                              <Heart className={cn(
                                "w-4 h-4",
                                isLiked && "fill-current text-red-500"
                              )} />
                            </Button>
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
                        className="w-8 h-8"
                        onClick={() => setShuffleMode(!shuffleMode)}
                      >
                        <Shuffle className={cn(
                          "w-4 h-4",
                          shuffleMode && "text-primary"
                        )} />
                      </Button>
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
                        onClick={handleRepeatToggle}
                      >
                        {repeatMode === 'off' && <Repeat className="w-4 h-4" />}
                        {repeatMode === 'all' && <Repeat className="w-4 h-4 text-primary" />}
                        {repeatMode === 'one' && <Repeat1 className="w-4 h-4 text-primary" />}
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

                {/* Right: Volume & Extra Controls */}
                <div className="flex items-center gap-2 w-80 justify-end">
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <ListMusic className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-2">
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
        </div>
      
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (repeatMode === 'one') {
            audioRef.current?.play();
          } else if (repeatMode === 'all' || currentTrackIndex < playlist.length - 1) {
            handleNext();
          }
        }}
      />
    </>
  );
};

export default MusicPlayerPage;
