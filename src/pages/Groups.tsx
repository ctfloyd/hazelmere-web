import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { GroupSelector } from '@/components/GroupSelector';
import { GroupRankChart } from '@/components/charts/GroupRankChart';
import { useAllGroups, useGroupProgress, useGroupRankHistory } from '@/hooks/useGroups';
import { TrendingUp, TrendingDown, Minus, Target } from 'lucide-react';
import type { GroupGoal, GroupProgress } from '@/types/api';

const RANGE_OPTIONS = [
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: '1 year', days: 365 },
];

function describeGoal(goal: GroupGoal): string {
  if (goal.type === 'GROUP') {
    return `Overtake ${goal.targetGroupName}`;
  }
  return `Break into the top ${goal.targetRank?.toLocaleString()}`;
}

function hasKnownTarget(goal: GroupGoal): boolean {
  if (goal.type === 'GROUP') {
    return (goal.targetGroupRank ?? 0) > 0;
  }
  return (goal.targetRank ?? 0) > 0;
}

function PositionSummary({ progress }: { progress: GroupProgress }) {
  const isRanked = progress.rank > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Current standing</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isRanked ? (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">#{progress.rank.toLocaleString()}</span>
            {progress.prestiged && <span className="text-sm text-muted-foreground">✨ prestiged</span>}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not currently placed on the group ironman hiscores.
          </p>
        )}

        {progress.hasBaseline && isRanked && (progress.previousRank ?? 0) > 0 && (
          <MovementLine positionsGained={progress.positionsGained} previousRank={progress.previousRank!} />
        )}

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Total level</dt>
            <dd className="font-medium">{progress.totalLevel.toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Total xp</dt>
            <dd className="font-medium">{progress.totalExperience.toLocaleString()}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

function MovementLine({ positionsGained, previousRank }: { positionsGained: number; previousRank: number }) {
  if (positionsGained > 0) {
    return (
      <p className="flex items-center gap-1.5 text-sm text-green-500">
        <TrendingUp className="h-4 w-4" />
        Up {positionsGained.toLocaleString()} {positionsGained === 1 ? 'place' : 'places'} (was #
        {previousRank.toLocaleString()})
      </p>
    );
  }

  if (positionsGained < 0) {
    const dropped = Math.abs(positionsGained);
    return (
      <p className="flex items-center gap-1.5 text-sm text-red-500">
        <TrendingDown className="h-4 w-4" />
        Down {dropped.toLocaleString()} {dropped === 1 ? 'place' : 'places'} (was #
        {previousRank.toLocaleString()})
      </p>
    );
  }

  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Minus className="h-4 w-4" />
      Holding position
    </p>
  );
}

function GoalCard({ progress }: { progress: GroupProgress }) {
  const goal = progress.activeGoal;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Target className="h-4 w-4" />
          Current goal
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!goal ? (
          <p className="text-sm text-muted-foreground">No goal set.</p>
        ) : (
          <div className="space-y-1">
            <p className="font-medium">{describeGoal(goal)}</p>
            {!hasKnownTarget(goal) ? (
              <p className="text-sm text-muted-foreground">
                Waiting on their position to show up on the hiscores.
              </p>
            ) : progress.rank <= 0 ? null : (progress.positionsToGoal ?? 0) > 0 ? (
              <p className="text-sm text-muted-foreground">
                {progress.positionsToGoal!.toLocaleString()}{' '}
                {progress.positionsToGoal === 1 ? 'place' : 'places'} to go
              </p>
            ) : (
              <p className="text-sm text-green-500">Within reach</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ContributionsCard({ progress }: { progress: GroupProgress }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Contributions (last day)</CardTitle>
      </CardHeader>
      <CardContent>
        {!progress.hasBaseline ? (
          <p className="text-sm text-muted-foreground">
            No earlier snapshot to compare against yet.
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {progress.members.map(member => (
              <li key={member.runescapeName} className="flex items-center justify-between gap-4">
                <span className="truncate">{member.runescapeName}</span>
                <span className="shrink-0 text-muted-foreground">
                  {member.levelsGained === 0 && member.experienceGained === 0
                    ? '—'
                    : `${member.levelsGained.toLocaleString()} ${
                        member.levelsGained === 1 ? 'level' : 'levels'
                      }, ${member.experienceGained.toLocaleString()} xp`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function Groups() {
  const { data: groups, loading: groupsLoading, error: groupsError } = useAllGroups();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (!selectedGroupId && groups && groups.length > 0) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  const { data: points, loading: historyLoading, error: historyError } = useGroupRankHistory(
    selectedGroupId,
    days
  );
  const { data: progress, loading: progressLoading, error: progressError } = useGroupProgress(
    selectedGroupId,
    1
  );

  const selectedGroup = useMemo(
    () => groups?.find(group => group.id === selectedGroupId) ?? null,
    [groups, selectedGroupId]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Group Ironman</h1>
        <p className="text-sm text-muted-foreground">
          Leaderboard position over time for tracked group ironman teams.
        </p>
      </div>

      {groupsError && <ErrorAlert error={groupsError} />}

      <GroupSelector
        groups={groups ?? []}
        loading={groupsLoading}
        selectedGroupId={selectedGroupId}
        onGroupChange={setSelectedGroupId}
      />

      {selectedGroup && (
        <>
          <div className="flex flex-wrap gap-2">
            {RANGE_OPTIONS.map(option => (
              <button
                key={option.days}
                onClick={() => setDays(option.days)}
                aria-pressed={option.days === days}
                className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                  option.days === days
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:bg-accent'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {historyError && <ErrorAlert error={historyError} />}

          {historyLoading ? (
            <Skeleton className="h-[320px] w-full" />
          ) : (
            <GroupRankChart points={points ?? []} title={`${selectedGroup.name} — leaderboard position`} />
          )}

          {progressError && <ErrorAlert error={progressError} />}

          {progressLoading ? (
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : (
            progress && (
              <div className="grid gap-4 md:grid-cols-3">
                <PositionSummary progress={progress} />
                <GoalCard progress={progress} />
                <ContributionsCard progress={progress} />
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
