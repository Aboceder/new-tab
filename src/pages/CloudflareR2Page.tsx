import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Toaster, toast } from 'sonner';
import { UploadCloud, Trash2, Copy, Music, Video, File as FileIcon, Image as ImageIcon, MoreVertical } from 'lucide-react';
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
  };
}

const getFileType = (contentType: string = ''): FileType => {
  if (contentType.startsWith('image/')) return 'Image';
  if (contentType.startsWith('audio/')) return 'Music';
  if (contentType.startsWith('video/')) return 'Video';
  return 'Other';
};

const CloudflareR2Page: React.FC = () => {
  const [allFiles, setAllFiles] = useState<R2File[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('Image');

  const fetchFiles = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/`);
      if (!response.ok) throw new Error('Failed to fetch files.');
      const data = await response.json();
      if (data.success) {
        setAllFiles(data.files);
      } else {
        throw new Error(data.message || 'An unknown error occurred.');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load files.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();
      if (response.ok && result.success) {
        toast.success(`File '${result.originalName}' uploaded successfully!`);
        fetchFiles(); // Refresh the list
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
        setAllFiles(allFiles.filter(file => file.key !== key));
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

  const filteredFiles = useMemo(() => {
    if (activeFilter === 'All') return allFiles;
    return allFiles.filter(file => getFileType(file.customMetadata?.contentType) === activeFilter);
  }, [allFiles, activeFilter]);

  const renderContent = () => {
    if (isLoading) {
      return <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
      </div>;
    }
    if (filteredFiles.length === 0) {
      return <div className="text-center py-12 text-gray-500">No files found for this category.</div>;
    }

    const isCardView = activeFilter === 'Image' || activeFilter === 'Video';

    if (isCardView) {
      return <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredFiles.map(file => (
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
      {filteredFiles.map(file => (
        <div key={file.key} className="flex items-center justify-between p-2 border rounded-lg hover:bg-gray-50">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {activeFilter === 'Music' ? <Music className="h-5 w-5 text-blue-500" /> : <FileIcon className="h-5 w-5 text-gray-500" />}
            <span className="truncate font-mono text-sm">{file.key}</span>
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
      <Toaster position="top-center" richColors />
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

      <div>{renderContent()}</div>
    </div>
  );
};

export default CloudflareR2Page;