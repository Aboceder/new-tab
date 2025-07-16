import React, { useState, useEffect } from 'react';
import { Bookmark } from 'lucide-react';
import FaviconService from '@/services/faviconService';
import { cn } from '@/lib/utils';

interface FaviconProps {
  url: string;
  className?: string;
  fallbackClassName?: string;
}

const Favicon: React.FC<FaviconProps> = ({ url, className = "h-8 w-8", fallbackClassName }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadFavicon = async () => {
      try {
        setLoading(true);
        setError(false);
        const favicon = await FaviconService.getFavicon(url);
        if (mounted) {
          setSrc(favicon);
          setLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadFavicon();

    return () => {
      mounted = false;
    };
  }, [url]);

  if (loading) {
    return (
      <div className={cn(className, "rounded bg-muted animate-pulse")} />
    );
  }

  if (error || !src) {
    return (
      <Bookmark className={cn(fallbackClassName || className, "text-muted-foreground")} />
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={cn(className, "rounded")}
      onError={() => setError(true)}
    />
  );
};

export default Favicon;
