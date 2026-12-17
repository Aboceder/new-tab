import type { KeyboardEvent, RefObject } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SEARCH_ENGINES, type SearchEngine } from '@/lib/search';

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  engine: SearchEngine;
  onToggleEngine: () => void;
}

const SearchBar = ({
  inputRef,
  value,
  onChange,
  onKeyDown,
  engine,
  onToggleEngine,
}: SearchBarProps) => {
  const current = SEARCH_ENGINES[engine];

  return (
    <div className="mb-6">
      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder="/ 或 ⌘ + K 聚焦"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pl-12 pr-12 h-12 text-base rounded-2xl border-border/70 bg-card shadow-sm focus-visible:shadow-md focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all"
          onKeyDown={onKeyDown}
        />
        <Button
          size="icon"
          variant="ghost"
          onClick={onToggleEngine}
          title={`当前引擎：${current.name}，点击切换`}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full hover:bg-transparent"
        >
          <img
            src={current.icon}
            alt={current.name}
            className="h-5 w-5"
          />
        </Button>
      </div>
    </div>
  );
};

export default SearchBar;
