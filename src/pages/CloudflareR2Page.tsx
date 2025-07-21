import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/lib/toast';
import { UploadCloud, Trash2, Copy, Music, Video, File as FileIcon, Image as ImageIcon } from 'lucide-react';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger, ContextMenuSeparator } from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';

const API_BASE_URL = import.meta.env.VITE_CLOUDFLARE_R2_API_URL;

type FileType = 'Image' | 'Music' | 'Video' | 'Other';
type FilterType = FileType | 'All';

interface R2File {
  key: string;
  url: string;
  size: number;
  uploaded: string;
  customMetadata?: {
    contentType?: string;
    originalName?: string;
  };
}

interface FilesByType {
  Image: R2File[];
  Music: R2File[];
  Video: R2File[];
  Other: R2File[];
}

interface LoadingState {
  Image: boolean;
  Music: boolean;
  Video: boolean;
  Other: boolean;
}

interface CursorState {
  Image?: string;
  Music?: string;
  Video?: string;
  Other?: string;
}

interface HasMoreState {
  Image: boolean;
  Music: boolean;
  Video: boolean;
  Other: boolean;
}

const getFileType = (contentType: string = '', fileName: string = ''): FileType => {
  // 首先尝试根据 contentType 判断
  if (contentType) {
    if (contentType.startsWith('image/')) return 'Image';
    if (contentType.startsWith('audio/')) return 'Music';
    if (contentType.startsWith('video/')) return 'Video';
  }
  
  // 如果没有 contentType，根据文件扩展名判断
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  
  // 图片扩展名
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'];
  if (imageExts.includes(ext)) return 'Image';
  
  // 音频扩展名
  const audioExts = ['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'wma', 'opus', 'ape'];
  if (audioExts.includes(ext)) return 'Music';
  
  // 视频扩展名
  const videoExts = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm', 'm4v', 'mpg', 'mpeg'];
  if (videoExts.includes(ext)) return 'Video';
  
  return 'Other';
};

const CloudflareR2Page: React.FC = () => {
  const [filesByType, setFilesByType] = useState<FilesByType>({
    Image: [],
    Music: [],
    Video: [],
    Other: [],
  });
  const [loadingState, setLoadingState] = useState<LoadingState>({
    Image: false,
    Music: false,
    Video: false,
    Other: false,
  });
  const [cursorState, setCursorState] = useState<CursorState>({});
  const [hasMoreState, setHasMoreState] = useState<HasMoreState>({
    Image: true,
    Music: true,
    Video: true,
    Other: true,
  });
  const [isUploading, setIsUploading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('Image');

  const fetchFiles = async (type: FileType, cursor?: string, refresh: boolean = false) => {
    setLoadingState(prev => ({ ...prev, [type]: true }));
    
    try {
      const params = new URLSearchParams({
        type: type.toLowerCase(),
        limit: '50',
      });
      
      if (cursor) {
        params.append('cursor', cursor);
      }
      
      if (refresh) {
        params.append('refresh', 'true');
      }
      
      const response = await fetch(`${API_BASE_URL}/?${params}`);
      if (!response.ok) throw new Error('Failed to fetch files.');
      
      const data = await response.json();
      if (data.success) {
        setFilesByType(prev => ({
          ...prev,
          [type]: cursor ? [...prev[type], ...data.files] : data.files,
        }));
        
        setCursorState(prev => ({
          ...prev,
          [type]: data.cursor,
        }));
        
        setHasMoreState(prev => ({
          ...prev,
          [type]: data.truncated,
        }));
      } else {
        throw new Error(data.message || 'An unknown error occurred.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load files.');
    } finally {
      setLoadingState(prev => ({ ...prev, [type]: false }));
    }
  };

  // 加载当前激活类型的文件
  useEffect(() => {
    if (activeFilter !== 'All' && filesByType[activeFilter].length === 0 && hasMoreState[activeFilter]) {
      fetchFiles(activeFilter);
    }
  }, [activeFilter]);

  // 初始加载图片
  useEffect(() => {
    fetchFiles('Image');
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    
    setIsUploading(true);
    const formData = new FormData();
    
    // 判断文件类型并决定如何处理文件名
    const fileType = getFileType(file.type, file.name);
    let uploadFile = file;
    
    // 如果是歌词文件，重命名到 lyrics/ 目录
    if (file.name.endsWith('.lrc') || file.name.endsWith('.txt')) {
      const timestamp = Date.now();
      const newFileName = `lyrics/manual_${timestamp}.lrc`;
      uploadFile = new File([file], newFileName, { type: file.type || 'text/plain' });
    }
    // 如果是音乐文件，准备元数据
    else if (fileType === 'Music') {
      // 从文件名解析歌曲信息
      const nameWithoutExt = file.name.replace(/\.(mp3|flac|m4a|wav)$/i, '');
      const parts = nameWithoutExt.split('-').map(p => p.trim());
      
      let name = nameWithoutExt;
      let artist = ['未知歌手'];
      let album = '未知专辑';
      
      if (parts.length >= 3) {
        name = parts[0];
        artist = parts[1].split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
        album = parts.slice(2).join('-');
      } else if (parts.length === 2) {
        name = parts[0];
        artist = parts[1].split(/[,，、&]/).map(a => a.trim()).filter(Boolean);
      }
      
      // 准备元数据
      const metadata = {
        originalName: file.name,
        name: name,
        artist: artist,
        album: album,
        uploadedAt: new Date().toISOString()
      };
      
      // 添加元数据到 formData
      formData.append('originalName', file.name);
      formData.append('metadata', JSON.stringify(metadata));
      
      // 将每个元数据字段单独传递
      Object.entries(metadata).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(`customMetadata[${key}]`, 
            typeof value === 'object' ? JSON.stringify(value) : String(value)
          );
        }
      });
    }
    
    formData.append('file', uploadFile);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();
      if (response.ok && result.success) {
        toast.success(`File '${file.name}' uploaded successfully!`);
        // 刷新对应类型的文件列表
        const uploadedFileType = getFileType(result.contentType || '', result.originalName || '');
        fetchFiles(uploadedFileType, undefined, true);
      } else {
        throw new Error(result.message || 'Upload failed.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    multiple: false,
  });

  const handleDelete = async (key: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${key}`, { method: 'DELETE' });
      const result = await response.json();
      if (response.ok && result.success) {
        toast.success('File deleted successfully!');
        // 从所有类型中删除该文件
        setFilesByType(prev => {
          const newState = { ...prev };
          Object.keys(newState).forEach(type => {
            newState[type as FileType] = newState[type as FileType].filter(file => file.key !== key);
          });
          return newState;
        });
      } else {
        throw new Error(result.message || 'Deletion failed.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Deletion failed.');
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('URL copied to clipboard!');
  };

  const currentFiles = useMemo(() => {
    if (activeFilter === 'All') {
      // 合并所有类型的文件
      return Object.values(filesByType).flat();
    }
    return filesByType[activeFilter];
  }, [filesByType, activeFilter]);

  const isLoading = activeFilter === 'All' 
    ? Object.values(loadingState).some(loading => loading)
    : loadingState[activeFilter];

  const loadMore = () => {
    if (activeFilter !== 'All' && hasMoreState[activeFilter] && !loadingState[activeFilter]) {
      fetchFiles(activeFilter, cursorState[activeFilter]);
    }
  };

  const renderContent = () => {
    if (isLoading && currentFiles.length === 0) {
      return <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
      </div>;
    }
    if (currentFiles.length === 0) {
      return <div className="text-center py-12 text-gray-500">No files found for this category.</div>;
    }

    const isCardView = activeFilter === 'Image' || activeFilter === 'Video';

    if (isCardView) {
      return <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {currentFiles.map(file => (
          <ContextMenu key={file.key}>
            <ContextMenuTrigger>
              <div className="group border rounded-lg overflow-hidden cursor-pointer">
                <Dialog>
                  <DialogTrigger asChild>
                    <div className="w-full h-48 bg-muted flex items-center justify-center">
                      {activeFilter === 'Image' ? (
                        <img src={file.url} alt={file.key} className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" />
                      ) : (
                        <Video className="h-16 w-16 text-gray-400" />
                      )}
                    </div>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl p-0">
                    {activeFilter === 'Image' ? (
                      <img src={file.url} alt={file.key} className="max-h-[80vh] w-auto" />
                    ) : (
                      <video src={file.url} controls autoPlay className="w-full max-h-[80vh]" />
                    )}
                  </DialogContent>
                </Dialog>
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem onClick={() => handleCopyUrl(file.url)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Link
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem className="text-red-600" onClick={() => handleDelete(file.key)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>;
    }

    return <div className="space-y-2">
      {currentFiles.map(file => (
        <div key={file.key} className="flex items-center justify-between p-2 border rounded-lg hover:bg-gray-50">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {activeFilter === 'Music' ? <Music className="h-5 w-5 text-blue-500" /> : <FileIcon className="h-5 w-5 text-gray-500" />}
            <span className="truncate font-mono text-sm">{file.customMetadata?.originalName || file.key}</span>
          </div>
          {activeFilter === 'Music' && (
            <audio controls src={file.url} className="h-8 mx-4" />
          )}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => handleCopyUrl(file.url)}><Copy className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(file.key)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
          </div>
        </div>
      ))}
    </div>;
  };

  const FilterButton: React.FC<{ filter: FilterType, children: React.ReactNode }> = ({ filter, children }) => (
    <Button
      variant={activeFilter === filter ? 'default' : 'outline'}
      onClick={() => setActiveFilter(filter)}
    >
      {children}
    </Button>
  );

  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Cloudflare R2 Storage</h1>
      </header>

      <div {...getRootProps()} className={cn(
        "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer mb-6 transition-colors",
        isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400",
        isUploading && "cursor-not-allowed opacity-50"
      )}>
        <input {...getInputProps()} disabled={isUploading} />
        <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
        {isUploading ? (
          <p className="mt-2 text-sm text-gray-600">Uploading...</p>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            {isDragActive ? "Drop the file here..." : "Drag & drop a file here, or click to select"}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 mb-6">
        <FilterButton filter="Image"><ImageIcon className="mr-2 h-4 w-4" />Image</FilterButton>
        <FilterButton filter="Music"><Music className="mr-2 h-4 w-4" />Music</FilterButton>
        <FilterButton filter="Video"><Video className="mr-2 h-4 w-4" />Video</FilterButton>
        <FilterButton filter="Other"><FileIcon className="mr-2 h-4 w-4" />Other</FilterButton>
      </div>

      <div>
        {renderContent()}
        {activeFilter !== 'All' && hasMoreState[activeFilter] && currentFiles.length > 0 && (
          <div className="flex justify-center mt-6">
            <Button 
              onClick={loadMore}
              disabled={loadingState[activeFilter]}
              variant="outline"
            >
              {loadingState[activeFilter] ? 'Loading...' : 'Load More'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CloudflareR2Page;