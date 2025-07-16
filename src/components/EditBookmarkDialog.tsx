import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Bookmark, Link, Tag } from 'lucide-react';
import type { BookmarkItem } from '@/types/chrome-bookmarks';

interface EditBookmarkDialogProps {
  bookmark: BookmarkItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (bookmark: BookmarkItem) => void;
}

const EditBookmarkDialog: React.FC<EditBookmarkDialogProps> = ({
  bookmark,
  open,
  onOpenChange,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (bookmark) {
      setTitle(bookmark.title);
      setUrl(bookmark.url);
    }
  }, [bookmark]);

  const handleSave = () => {
    if (bookmark && title.trim() && url.trim()) {
      onSave({
        ...bookmark,
        title: title.trim(),
        url: url.trim(),
      });
      onOpenChange(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bookmark className="h-5 w-5" />
            编辑书签
          </DialogTitle>
          <DialogDescription>
            修改书签的标题和网址
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title" className="flex items-center gap-1">
              <Tag className="h-4 w-4" />
              标题
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入书签标题"
              className="h-10"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="url" className="flex items-center gap-1">
              <Link className="h-4 w-4" />
              网址
            </Label>
            <Input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="https://example.com"
              className="h-10"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            onClick={handleSave}
            disabled={!title.trim() || !url.trim()}
          >
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditBookmarkDialog;
