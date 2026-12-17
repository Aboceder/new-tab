import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type SettingsSection = 'appearance' | 'theme';

interface CollapsibleCardProps {
  id: SettingsSection;
  open: boolean;
  onToggle: (id: SettingsSection) => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const CollapsibleCard = ({
  id,
  open,
  onToggle,
  icon: Icon,
  title,
  description,
  headerRight,
  children,
}: CollapsibleCardProps) => {
  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardHeader
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => onToggle(id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle(id);
          }
        }}
        className="cursor-pointer select-none px-6 py-4 transition-colors hover:bg-muted/40"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2">
              <Icon className="w-5 h-5 shrink-0" />
              {title}
            </CardTitle>
            <CardDescription className="mt-1.5">{description}</CardDescription>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-center">
            {headerRight}
            <ChevronDown
              className={cn(
                'h-5 w-5 text-muted-foreground transition-transform duration-200',
                open && 'rotate-180'
              )}
            />
          </div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="border-t px-6 pt-4 pb-5">
          {children}
        </CardContent>
      )}
    </Card>
  );
};

export default CollapsibleCard;
