import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { fetchMusicApi } from '@/services/musicApi';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Play, Pause, StepForward, StepBack, Volume2, VolumeX, Download } from 'lucide-react';
import { Toaster, toast } from 'sonner';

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
  const [searchTerm, setSearchTerm] = useState('周杰伦');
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

  const audioRef = useRef<HTMLAudioElement>(null);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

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
      toast.error(`No results found for "${searchTerm}" on ${source}.`);
    }
  }, [searchTerm, source]);

  useEffect(() => {
    handleSearch(); // Initial search on component mount
  }, []);

  const playTrack = useCallback(async (index: number) => {
    if (index < 0 || index >= playlist.length) return;
    
    const track = playlist[index];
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
      toast.error("Failed to get playback URL for this song.");
    }
  }, [playlist]);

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
  const handleNext = () => playTrack((currentTrackIndex + 1) % playlist.length);
  const handlePrev = () => playTrack((currentTrackIndex - 1 + playlist.length) % playlist.length);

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

  // --- Lyrics Logic ---
  const parseLRC = (lrcText: string) => {
    return lrcText.split('\n').map(line => {
      const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/);
      if (!match) return null;
      const time = parseInt(match[1]) * 60 + parseInt(match[2]) + parseInt(match[3].padEnd(3, '0')) / 1000;
      const text = match[4].trim();
      return text ? { time, text } : null;
    }).filter((line): line is { time: number; text: string } => line !== null);
  };

  const activeLyricIndex = useMemo(() => {
    return currentTrackDetails.lyric?.findIndex((line, i) => {
      const nextLine = currentTrackDetails.lyric?.[i + 1];
      return progress >= line.time && (nextLine ? progress < nextLine.time : true);
    }) ?? -1;
  }, [progress, currentTrackDetails.lyric]);

  useEffect(() => {
    const activeElement = document.getElementById(`lyric-${activeLyricIndex}`);
    if (activeElement && lyricsContainerRef.current) {
      const container = lyricsContainerRef.current.querySelector('div'); // The inner div of ScrollArea
      if(container) {
        const containerHeight = container.clientHeight;
        const scrollPosition = activeElement.offsetTop - containerHeight / 2 + activeElement.clientHeight / 2;
        container.scrollTo({ top: scrollPosition, behavior: 'smooth' });
      }
    }
  }, [activeLyricIndex]);

  // --- UI Components & Render ---
  const formatTime = (seconds: number) => new Date(seconds * 1000).toISOString().substr(14, 5);

  const currentTrack = playlist[currentTrackIndex];

  return (
    <>
      <Toaster position="top-center" />
      <div className="h-screen flex flex-col">
        <main className="flex-1 grid md:grid-cols-3 gap-4 p-4 overflow-hidden">
          {/* Left Column: Search & Results */}
          <div className="flex flex-col h-full">
            <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="flex gap-2 mb-4">
              <Input
                placeholder="Search for songs, artists..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-grow"
              />
              <Button type="submit" size="icon"><Search className="h-4 w-4" /></Button>
            </form>
            <ScrollArea className="flex-1 border rounded-lg">
              <div className="p-2 space-y-1">
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
                ) : (
                  searchResults.map((track, index) => (
                    <div
                      key={`${track.id}-${index}`}
                      className="flex items-center justify-between p-2 rounded-md hover:bg-secondary cursor-pointer"
                      onClick={() => { setPlaylist(searchResults); playTrack(index); }}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{track.name}</p>
                        <p className="text-sm text-muted-foreground truncate">{track.artist.join(', ')}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Middle Column: Now Playing & Lyrics */}
          <div className="md:col-span-2 flex flex-col h-full items-center justify-center text-center">
            {currentTrack ? (
              <>
                <Avatar className="w-64 h-64 shadow-lg mb-6">
                  <AvatarImage src={currentTrackDetails.pic} alt={currentTrack.name} />
                  <AvatarFallback>{currentTrack.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <h2 className="text-2xl font-bold">{currentTrack.name}</h2>
                <p className="text-lg text-muted-foreground mb-6">{currentTrack.artist.join(', ')}</p>
                <ScrollArea ref={lyricsContainerRef} className="h-64 w-full max-w-lg">
                  <div className="p-4">
                  {currentTrackDetails.lyric && currentTrackDetails.lyric.length > 0 ? (
                    currentTrackDetails.lyric.map((line, i) => (
                      <p
                        key={i}
                        id={`lyric-${i}`}
                        className={`transition-all duration-300 text-lg py-1 ${activeLyricIndex === i ? 'text-primary font-bold scale-105' : 'text-muted-foreground'}`}
                      >
                        {line.text}
                      </p>
                    ))
                  ) : (
                    <p className="text-muted-foreground">No lyrics available.</p>
                  )}
                  </div>
                </ScrollArea>
              </>
            ) : (
              <div className="text-muted-foreground">
                <p>Search for a song to start playing.</p>
              </div>
            )}
          </div>
        </main>

        {/* Bottom: Player Controls */}
        <footer className="border-t bg-background p-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Left: Song Info */}
            <div className="flex items-center gap-3 min-w-0">
              {currentTrack && (
                <>
                  <Avatar>
                    <AvatarImage src={currentTrackDetails.pic} />
                    <AvatarFallback>{currentTrack.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{currentTrack.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{currentTrack.artist.join(', ')}</p>
                  </div>
                </>
              )}
            </div>

            {/* Center: Controls & Progress */}
            <div className="flex flex-col items-center gap-2 w-full max-w-md">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={handlePrev} disabled={playlist.length === 0}><StepBack /></Button>
                <Button size="icon" onClick={handlePlayPause} disabled={playlist.length === 0} className="w-12 h-12">
                  {isPlaying ? <Pause /> : <Play />}
                </Button>
                <Button variant="ghost" size="icon" onClick={handleNext} disabled={playlist.length === 0}><StepForward /></Button>
              </div>
              <div className="flex items-center gap-2 w-full">
                <span className="text-xs text-muted-foreground">{formatTime(progress)}</span>
                <Slider
                  value={[progress]}
                  max={duration || 1}
                  onValueChange={handleSeek}
                  disabled={playlist.length === 0}
                />
                <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
              </div>
            </div>

            {/* Right: Volume & Actions */}
            <div className="flex items-center justify-end gap-4">
              <div className="flex items-center gap-2 w-32">
                <Button variant="ghost" size="icon" onClick={() => setVolume(v => v > 0 ? 0 : 0.8)}>
                  {volume > 0 ? <Volume2 /> : <VolumeX />}
                </Button>
                <Slider value={[volume]} max={1} step={0.01} onValueChange={(v) => setVolume(v[0])} />
              </div>
            </div>
          </div>
        </footer>
      </div>
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleNext}
      />
    </>
  );
};

export default MusicPlayerPage;