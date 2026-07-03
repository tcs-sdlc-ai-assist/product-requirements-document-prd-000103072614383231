import {
  TrendingUp,
  TrendingDown,
  Users,
  ShieldCheck,
  Heart,
  FileText,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import useFetch from '../hooks/useFetch';
import { fetchDashboardMetrics } from '../services/api';
import Card from '../components/Card';
import Skeleton from '../components/Skeleton';
import Alert from '../components/Alert';
import Button from '../components/Button';

/* ------------------------------------------------------------------ */
/*  Static mock trend data for KPI cards                               */
/* ------------------------------------------------------------------ */
const TRENDS = {
  enrollments: { value: 12.4, direction: 'up' },
  eligibility: { value: 3.1, direction: 'up' },
  careTasks: { value: 8.2, direction: 'down' },
  claims: { value: 5.7, direction: 'up' },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/**
 * Format a large number with locale separators.
 *
 * @param {number} n
 * @returns {string}
 */
function fmt(n) {
  return typeof n === 'number' ? n.toLocaleString() : '—';
}

/**
 * Format an ISO timestamp to a short readable string.
 *
 * @param {string} iso
 * @returns {string}
 */
function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/**
 * Format a month string like "2024-06" to "Jun 24".
 *
 * @param {string} m
 * @returns {string}
 */
function fmtMonth(m) {
  try {
    const [year, month] = m.split('-');
    const d = new Date(Number(year), Number(month) - 1);
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  } catch {
    return m;
  }
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

/**
 * TrendBadge — small inline trend indicator (arrow + percentage).
 */
function TrendBadge({ value, direction }) {
  const isUp = direction === 'up';
  const color = isUp
    ? 'text-success-600 dark:text-success-400'
    : 'text-error-600 dark:text-error-400';
  const Icon = isUp ? TrendingUp : TrendingDown;

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
      {value}%
    </span>
  );
}

/**
 * KpiCard — a single KPI stat card with icon, value, trend, and optional breakdown.
 */
function KpiCard({ icon: Icon, label, value, trend, breakdown }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
          {label}
        </span>
        <Icon
          size={20}
          strokeWidth={1.5}
          className="text-foreground-muted"
          aria-hidden="true"
        />
      </div>

      <div className="flex items-end justify-between">
        <span className="text-2xl font-semibold tabular-nums text-foreground">
          {fmt(value)}
        </span>
        {trend && <TrendBadge value={trend.value} direction={trend.direction} />}
      </div>

      {breakdown && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-foreground-muted">
          {breakdown.map((item) => (
            <span key={item.label}>
              <span className="font-medium text-foreground">{fmt(item.count)}</span>{' '}
              {item.label}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

/**
 * SkeletonCards — loading placeholder for the KPI grid.
 */
function SkeletonCards() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="flex flex-col gap-4">
          <Skeleton width="40%" height="0.75rem" />
          <Skeleton width="50%" height="1.75rem" />
          <Skeleton width="100%" height="0.75rem" />
        </Card>
      ))}
    </div>
  );
}

/**
 * SkeletonChart — loading placeholder for the enrollment trend chart.
 */
function SkeletonChart() {
  return (
    <Card title="Enrollment Trend">
      <Skeleton variant="rect" width="100%" height="280px" />
    </Card>
  );
}

/**
 * SkeletonActivity — loading placeholder for the recent activity feed.
 */
function SkeletonActivity() {
  return (
    <Card title="Recent Activity">
      <div className="flex flex-col gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton variant="circle" width="2rem" height="2rem" />
            <div className="flex-1 space-y-1.5">
              <Skeleton width="60%" height="0.75rem" />
              <Skeleton width="30%" height="0.625rem" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Custom Recharts tooltip                                            */
/* ------------------------------------------------------------------ */

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-overlay">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-foreground-muted">
        Enrollments:{' '}
        <span className="font-medium tabular-nums text-foreground">
          {fmt(payload[0].value)}
        </span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Dashboard page                                                     */
/* ------------------------------------------------------------------ */

/**
 * Dashboard — executive overview with KPI cards, enrollment trend chart,
 * and a recent activity feed.
 */
export default function Dashboard() {
  const { data: metrics, loading, error, refetch } = useFetch(fetchDashboardMetrics);

  /* ---- Error state ---- */
  if (error) {
    return (
      <div className="mx-auto max-w-content px-6 py-10">
        <Alert variant="error">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {error?.response?.data?.error ||
                error?.message ||
                'Failed to load dashboard metrics.'}
            </span>
            <Button variant="secondary" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  /* ---- Loading state ---- */
  if (loading || !metrics) {
    return (
      <div className="mx-auto max-w-content space-y-8 px-6 py-10">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-foreground-muted">Loading metrics…</p>
        </div>
        <SkeletonCards />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonChart />
          </div>
          <SkeletonActivity />
        </div>
      </div>
    );
  }

  /* ---- Derive KPI values ---- */
  const enrollmentsByStatus = metrics.enrollmentsByStatus ?? {};
  const totalEnrollments =
    (enrollmentsByStatus.draft ?? 0) +
    (enrollmentsByStatus.submitted ?? 0) +
    (enrollmentsByStatus.approved ?? 0) +
    (enrollmentsByStatus.rejected ?? 0);

  const eligibilityCounts = metrics.eligibilityCounts ?? {};
  const totalEligibility =
    (eligibilityCounts.valid ?? 0) +
    (eligibilityCounts.expired ?? 0) +
    (eligibilityCounts.pending ?? 0);

  const openCareTasks = metrics.openCareTasks ?? 0;

  const claimsByStatus = metrics.claimsByStatus ?? {};
  const totalClaims =
    (claimsByStatus.submitted ?? 0) +
    (claimsByStatus.adjudicated ?? 0) +
    (claimsByStatus.denied ?? 0);

  const enrollmentTrend = (metrics.enrollmentTrend ?? []).map((pt) => ({
    ...pt,
    label: fmtMonth(pt.month),
  }));

  const recentActivity = metrics.recentActivity ?? [];

  /* ---- Render ---- */
  return (
    <div className="mx-auto max-w-content space-y-8 px-6 py-10">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Executive overview of the C-SNP Lifecycle Management Platform.
        </p>
      </div>

      {/* ---- KPI cards ---- */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Total Enrollments"
          value={totalEnrollments}
          trend={TRENDS.enrollments}
          breakdown={[
            { label: 'draft', count: enrollmentsByStatus.draft ?? 0 },
            { label: 'submitted', count: enrollmentsByStatus.submitted ?? 0 },
            { label: 'approved', count: enrollmentsByStatus.approved ?? 0 },
            { label: 'rejected', count: enrollmentsByStatus.rejected ?? 0 },
          ]}
        />

        <KpiCard
          icon={ShieldCheck}
          label="Eligibility"
          value={totalEligibility}
          trend={TRENDS.eligibility}
          breakdown={[
            { label: 'valid', count: eligibilityCounts.valid ?? 0 },
            { label: 'expired', count: eligibilityCounts.expired ?? 0 },
            { label: 'pending', count: eligibilityCounts.pending ?? 0 },
          ]}
        />

        <KpiCard
          icon={Heart}
          label="Open Care Tasks"
          value={openCareTasks}
          trend={TRENDS.careTasks}
        />

        <KpiCard
          icon={FileText}
          label="Claims"
          value={totalClaims}
          trend={TRENDS.claims}
          breakdown={[
            { label: 'submitted', count: claimsByStatus.submitted ?? 0 },
            { label: 'adjudicated', count: claimsByStatus.adjudicated ?? 0 },
            { label: 'denied', count: claimsByStatus.denied ?? 0 },
          ]}
        />
      </div>

      {/* ---- Chart + Activity ---- */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Enrollment trend chart */}
        <Card title="Enrollment Trend" className="lg:col-span-2">
          {enrollmentTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={enrollmentTrend}
                margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
              >
                <defs>
                  <linearGradient id="tealGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#019e8a" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#019e8a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-border"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: 'currentColor' }}
                  className="text-foreground-muted"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'currentColor' }}
                  className="text-foreground-muted"
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#019e8a"
                  strokeWidth={2}
                  fill="url(#tealGradient)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, fill: '#019e8a' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-foreground-muted">
              No enrollment trend data available.
            </p>
          )}
        </Card>

        {/* Recent activity feed */}
        <Card title="Recent Activity">
          {recentActivity.length > 0 ? (
            <ul className="flex flex-col divide-y divide-border">
              {recentActivity.map((item, idx) => (
                <li
                  key={`${item.entityId}-${idx}`}
                  className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                    <FileText size={14} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">
                      <span className="font-medium capitalize">{item.action}</span>{' '}
                      <span className="text-foreground-muted">{item.entity}</span>{' '}
                      <span className="font-mono text-xs text-foreground-muted">
                        {item.entityId}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      {fmtDate(item.timestamp)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-foreground-muted">
              No recent activity.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
