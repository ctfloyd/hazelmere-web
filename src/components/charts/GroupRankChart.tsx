import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { GroupRankPoint } from '@/types/api';

interface GroupRankChartProps {
  points: GroupRankPoint[];
  title?: string;
}

interface ChartPoint {
  timestamp: number;
  rank: number;
  totalLevel: number;
  totalExperience: number;
}

export function GroupRankChart({ points, title = 'Leaderboard position' }: GroupRankChartProps) {
  const data = useMemo<ChartPoint[]>(
    () =>
      points.map(point => ({
        timestamp: new Date(point.timestamp).getTime(),
        rank: point.rank,
        totalLevel: point.totalLevel,
        totalExperience: point.totalExperience,
      })),
    [points]
  );

  const domain = useMemo<[number, number]>(() => {
    if (data.length === 0) {
      return [0, 1];
    }

    const ranks = data.map(point => point.rank);
    const best = Math.min(...ranks);
    const worst = Math.max(...ranks);
    const padding = Math.max(1, Math.round((worst - best) * 0.1));

    return [Math.max(1, best - padding), worst + padding];
  }, [data]);

  const formatDate = (value: number) =>
    new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No ranked snapshots in this range yet. A group only appears here once it has been
            located on the leaderboard.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={formatDate}
                className="text-muted-foreground"
                fontSize={12}
              />
              <YAxis
                reversed
                domain={domain}
                allowDecimals={false}
                tickFormatter={(value: number) => value.toLocaleString()}
                className="text-muted-foreground"
                fontSize={12}
                width={64}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '0.5rem',
                }}
                labelFormatter={(label: number) =>
                  new Date(label).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                  })
                }
                formatter={(value: number, name: string) => {
                  if (name === 'rank') {
                    return [`#${value.toLocaleString()}`, 'Position'];
                  }
                  return [value.toLocaleString(), name];
                }}
              />
              <Line
                type="monotone"
                dataKey="rank"
                stroke="hsl(142, 71%, 45%)"
                strokeWidth={2}
                dot={data.length <= 60}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
