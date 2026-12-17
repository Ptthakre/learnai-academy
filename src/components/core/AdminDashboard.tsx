import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Eye,
  CheckCircle2,
  Award,
  Terminal,
  RefreshCw,
  Lock,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../lib/learningStore';

interface AdminMetrics {
  owner: string;
  summary: {
    totalUsers: number;
    activeUsers7d: number;
    totalPageviews: number;
    uniqueVisitors: number;
    totalCompletions: number;
    totalQuizzes: number;
    quizPassRate: number;
    totalLabRuns: number;
  };
  dailyTraffic: Array<{
    day: string;
    pageviews: number;
    visitors: number;
    signups: number;
  }>;
  topPages: Array<{
    path: string;
    views: number;
    unique_visitors: number;
  }>;
  lessonCompletions: Array<{
    slug: string;
    completions: number;
  }>;
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    created_at: string;
    last_seen_at: string;
    completed_count: number;
  }>;
}

export default function AdminDashboard() {
  const { user, resolved, openModal } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchMetrics = useCallback(async () => {
    if (!user?.isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/metrics', { credentials: 'same-origin' });
      const data = (await res.json()) as AdminMetrics & { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Failed to load metrics.');
        setMetrics(null);
      } else {
        setMetrics(data);
      }
    } catch {
      setError('Unable to connect to analytics service.');
    } finally {
      setLoading(false);
    }
  }, [user?.isAdmin]);

  useEffect(() => {
    if (resolved && user?.isAdmin) {
      void fetchMetrics();
    }
  }, [resolved, user?.isAdmin, fetchMetrics]);

  if (!resolved) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-12 text-center text-sm text-muted">
        Verifying access...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-card-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-xl font-bold text-ink">Owner Sign-In Required</h2>
        <p className="mt-2 text-sm text-muted">
          This analytics dashboard is private and restricted to the site owner.
        </p>
        <button
          type="button"
          onClick={() => openModal('login')}
          className="mt-6 rounded-full bg-brand-solid px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition shadow-card-sm"
        >
          Sign In as Owner
        </button>
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-danger/30 bg-danger-soft/60 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h2 className="text-xl font-bold text-ink">Access Restricted</h2>
        <p className="mt-2 text-sm text-muted">
          Signed in as <span className="font-semibold text-ink">{user.email}</span>. Only the site owner can view website analytics.
        </p>
        <a
          href="/curriculum"
          className="mt-6 inline-block rounded-full border border-line bg-surface px-5 py-2 text-xs font-semibold text-brand hover:bg-surface2"
        >
          Back to Curriculum
        </a>
      </div>
    );
  }

  const maxViews = Math.max(1, ...(metrics?.dailyTraffic.map((d) => d.pageviews) ?? [1]));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink border border-brand/20">
            Owner Analytics &bull; {user.email}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-ink">
            LearnAI Site Performance &amp; Engagement
          </h1>
        </div>
        <button
          type="button"
          onClick={fetchMetrics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-body hover:bg-surface2 disabled:opacity-50 shadow-card-sm transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger-ink">
          {error}
        </div>
      )}

      {metrics && (
        <>
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Registered Learners</span>
                <Users className="h-4 w-4 text-brand" />
              </div>
              <div className="mt-2 text-2xl font-bold text-ink">
                {metrics.summary.totalUsers}
              </div>
              <div className="mt-1 text-[11px] text-ok-ink">
                {metrics.summary.activeUsers7d} active in last 7d
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Total Pageviews</span>
                <Eye className="h-4 w-4 text-accent" />
              </div>
              <div className="mt-2 text-2xl font-bold text-ink">
                {metrics.summary.totalPageviews}
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {metrics.summary.uniqueVisitors} unique visitors
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Module Completions</span>
                <CheckCircle2 className="h-4 w-4 text-ok" />
              </div>
              <div className="mt-2 text-2xl font-bold text-ink">
                {metrics.summary.totalCompletions}
              </div>
              <div className="mt-1 text-[11px] text-muted">Across 17 modules</div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Quiz Pass Rate</span>
                <Award className="h-4 w-4 text-warn" />
              </div>
              <div className="mt-2 text-2xl font-bold text-ink">
                {metrics.summary.quizPassRate}%
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {metrics.summary.totalQuizzes} attempts logged
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-sm">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Python Lab Runs</span>
                <Terminal className="h-4 w-4 text-violetBrand" />
              </div>
              <div className="mt-2 text-2xl font-bold text-ink">
                {metrics.summary.totalLabRuns}
              </div>
              <div className="mt-1 text-[11px] text-muted">In-browser WASM labs</div>
            </div>
          </div>

          {/* 14-Day Traffic Chart */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-card-sm">
            <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
              <TrendingUp className="h-4 w-4 text-brand" />
              <span>Daily Pageviews &amp; Visitors (Last 14 Days)</span>
            </div>
            {metrics.dailyTraffic.length === 0 ? (
              <p className="text-xs text-muted">No traffic recorded yet.</p>
            ) : (
              <div className="flex items-end gap-2 h-40 pt-4 border-b border-line overflow-x-auto">
                {metrics.dailyTraffic.map((d) => {
                  const barH = Math.max(8, Math.round((d.pageviews / maxViews) * 115));
                  return (
                    <div
                      key={d.day}
                      className="flex flex-col items-center justify-end min-w-[44px] flex-1 group"
                      title={`${d.day}: ${d.pageviews} views, ${d.visitors} visitors, ${d.signups} signups`}
                    >
                      <span className="text-[10px] font-mono text-muted mb-1">
                        {d.pageviews}
                      </span>
                      <div
                        className="w-full max-w-[32px] rounded-t-lg bg-gradient-to-t from-brand to-accent opacity-85 group-hover:opacity-100 transition-all"
                        style={{ height: `${barH}px` }}
                      />
                      <span className="mt-1.5 text-[10px] font-mono text-muted">
                        {d.day.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top Pages & Lesson Completions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-card-sm">
              <h2 className="text-sm font-bold text-ink mb-4">Top Pages by Views</h2>
              {metrics.topPages.length === 0 ? (
                <p className="text-xs text-muted">No pageviews recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-muted">
                        <th className="py-2 font-semibold">Path</th>
                        <th className="py-2 text-right font-semibold">Views</th>
                        <th className="py-2 text-right font-semibold">Unique</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.topPages.map((p) => (
                        <tr key={p.path} className="border-b border-line/60">
                          <td className="py-2 font-mono text-ink truncate max-w-[240px]">
                            {p.path}
                          </td>
                          <td className="py-2 text-right font-semibold text-brand">{p.views}</td>
                          <td className="py-2 text-right text-muted">{p.unique_visitors}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6 shadow-card-sm">
              <h2 className="text-sm font-bold text-ink mb-4">
                Most Completed Modules
              </h2>
              {metrics.lessonCompletions.length === 0 ? (
                <p className="text-xs text-muted">No module completions recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {metrics.lessonCompletions.map((l) => (
                    <div key={l.slug} className="flex items-center justify-between text-xs">
                      <span className="font-mono text-body truncate max-w-[280px]">
                        {l.slug}
                      </span>
                      <span className="rounded-full bg-ok-soft border border-ok/25 px-2.5 py-0.5 font-semibold text-ok-ink">
                        {l.completions} done
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Learners */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-card-sm">
            <h2 className="text-sm font-bold text-ink mb-4">
              Recent Registered Users
            </h2>
            {metrics.recentUsers.length === 0 ? (
              <p className="text-xs text-muted">No registered users yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-muted">
                      <th className="py-2 font-semibold">Name</th>
                      <th className="py-2 font-semibold">Email</th>
                      <th className="py-2 text-right font-semibold">Completed</th>
                      <th className="py-2 text-right font-semibold">Joined</th>
                      <th className="py-2 text-right font-semibold">Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.recentUsers.map((u) => (
                      <tr key={u.id} className="border-b border-line/60">
                        <td className="py-2.5 font-semibold text-ink">{u.name}</td>
                        <td className="py-2.5 text-muted">{u.email}</td>
                        <td className="py-2.5 text-right font-semibold text-brand">
                          {u.completed_count}/17
                        </td>
                        <td className="py-2.5 text-right font-mono text-muted">
                          {u.created_at.slice(0, 10)}
                        </td>
                        <td className="py-2.5 text-right font-mono text-muted">
                          {u.last_seen_at.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
