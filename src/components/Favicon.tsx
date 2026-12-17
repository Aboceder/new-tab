import React, { useMemo, useState } from 'react';
import { Bookmark } from 'lucide-react';
import FaviconService from '@/services/faviconService';
import { cn } from '@/lib/utils';

interface FaviconProps {
  url: string;
  className?: string;
  fallbackClassName?: string;
}

const Favicon: React.FC<FaviconProps> = ({ url, className = "h-8 w-8", fallbackClassName }) => {
  const src = useMemo(() => FaviconService.getFavicon(url), [url]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl === url;

  if (failed || !src) {
    return (
      <Bookmark className={cn(fallbackClassName || className, "text-muted-foreground")} />
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={cn(className, "rounded")}
      onError={() => setFailedUrl(url)}
    />
  );
};

export default Favicon;
