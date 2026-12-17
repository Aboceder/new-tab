import { Bookmark } from 'lucide-react';

interface EmptyStateProps {
  searchQuery: string;
  selectedFolder: string | null;
}

const EmptyState = ({ searchQuery, selectedFolder }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card shadow-sm">
        <Bookmark className="h-7 w-7 opacity-60" />
      </div>
      <p className="text-lg font-medium">
        {searchQuery ? '没有找到匹配的书签' : (!selectedFolder ? '暂无收藏的书签' : '该文件夹暂无书签')}
      </p>
      <p className="text-sm mt-2">
        {searchQuery ? '试试其他关键词' : (!selectedFolder ? '右键点击书签选择"喜欢"来添加收藏' : '选择其他文件夹查看')}
      </p>
    </div>
  );
};

export default EmptyState;
