import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Group } from '@/types/api';

interface GroupSelectorProps {
  groups: Group[];
  loading: boolean;
  selectedGroupId: string | null;
  onGroupChange: (groupId: string) => void;
}

function gameModeIcon(group: Group): string {
  return group.gameMode === 'HARDCORE_GROUP_IRONMAN' ? '💀' : '👥';
}

export function GroupSelector({ groups, loading, selectedGroupId, onGroupChange }: GroupSelectorProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Group
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (groups.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Group
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No groups are being tracked yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4" />
          Group
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {groups.map(group => (
          <button
            key={group.id}
            onClick={() => onGroupChange(group.id)}
            aria-pressed={group.id === selectedGroupId}
            className={cn(
              'rounded-md border px-3 py-2 text-sm transition-colors',
              group.id === selectedGroupId
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-border hover:bg-accent'
            )}
          >
            <span className="mr-1.5">{gameModeIcon(group)}</span>
            {group.name}
            <span className="ml-1.5 text-muted-foreground">({group.size})</span>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
