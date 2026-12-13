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
      <div className="rounded-2xl border border-[#dadce0] bg-[#f8f9fa] p-12 text-center text-sm text-[#5f6368]">
        Verifying access...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#dadce0] bg-white p-8 text-center shadow-google-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-xl font-bold text-[#202124]">Owner Sign-In Required</h2>
        <p className="mt-2 text-sm text-[#5f6368]">
          This analytics dashboard is private and restricted to the site owner.
        </p>
        <button
          type="button"
          onClick={() => openModal('login')}
          className="mt-6 rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1557b0] transition"
        >
          Sign In as Owner
        </button>
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#fad2cf] bg-[#fce8e6]/60 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#fce8e6] text-[#c5221f]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h2 className="text-xl font-bold text-[#202124]">Access Restricted</h2>
        <p className="mt-2 text-sm text-[#5f6368]">
          Signed in as <span className="font-medium text-[#202124]">{user.email}</span>. Only the site owner can view website analytics.
        </p>
        <a
          href="/curriculum"
          className="mt-6 inline-block rounded-full border border-[#dadce0] bg-white px-5 py-2 text-xs font-semibold text-[#1a73e8] hover:bg-[#f8f9fa]"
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0fe] px-3 py-1 text-xs font-semibold text-[#1967d2]">
            Owner Analytics &bull; {user.email}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#202124]">
            LearnAI Site Performance &amp; Engagement
          </h1>
        </div>
        <button
          type="button"
          onClick={fetchMetrics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-xs font-semibold text-[#3c4043] hover:bg-[#f8f9fa] disabled:opacity-50 shadow-google-sm"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#fad2cf] bg-[#fce8e6] p-4 text-sm text-[#c5221f]">
          {error}
        </div>
      )}

      {metrics && (
        <>
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#dadce0] bg-white p-5 shadow-google-sm">
              <div className="flex items-center justify-between text-xs font-medium text-[#5f6368]">
                <span>Registered Learners</span>
                <Users className="h-4 w-4 text-[#1a73e8]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#202124]">
                {metrics.summary.totalUsers}
              </div>
              <div className="mt-1 text-[11px] text-[#137333]">
                {metrics.summary.activeUsers7d} active in last 7d
              </div>
            </div>

            <div className="rounded-2xl border border-[#dadce0] bg-white p-5 shadow-google-sm">
              <div className="flex items-center justify-between text-xs font-medium text-[#5f6368]">
                <span>Total Pageviews</span>
                <Eye className="h-4 w-4 text-[#ea4335]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#202124]">
                {metrics.summary.totalPageviews}
              </div>
              <div className="mt-1 text-[11px] text-[#5f6368]">
                {metrics.summary.uniqueVisitors} unique visitors
              </div>
            </div>

            <div className="rounded-2xl border border-[#dadce0] bg-white p-5 shadow-google-sm">
              <div className="flex items-center justify-between text-xs font-medium text-[#5f6368]">
                <span>Module Completions</span>
                <CheckCircle2 className="h-4 w-4 text-[#34a853]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#202124]">
                {metrics.summary.totalCompletions}
              </div>
              <div className="mt-1 text-[11px] text-[#5f6368]">Across 17 modules</div>
            </div>

            <div className="rounded-2xl border border-[#dadce0] bg-white p-5 shadow-google-sm">
              <div className="flex items-center justify-between text-xs font-medium text-[#5f6368]">
                <span>Quiz Pass Rate</span>
                <Award className="h-4 w-4 text-[#fbbc04]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#202124]">
                {metrics.summary.quizPassRate}%
              </div>
              <div className="mt-1 text-[11px] text-[#5f6368]">
                {metrics.summary.totalQuizzes} attempts logged
              </div>
            </div>

            <div className="rounded-2xl border border-[#dadce0] bg-white p-5 shadow-google-sm">
              <div className="flex items-center justify-between text-xs font-medium text-[#5f6368]">
                <span>Python Lab Runs</span>
                <Terminal className="h-4 w-4 text-[#9334e6]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#202124]">
                {metrics.summary.totalLabRuns}
              </div>
              <div className="mt-1 text-[11px] text-[#5f6368]">In-browser WASM labs</div>
            </div>
          </div>

          {/* 14-Day Traffic Chart */}
          <div className="rounded-2xl border border-[#dadce0] bg-white p-6 shadow-google-sm">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#202124]">
              <TrendingUp className="h-4 w-4 text-[#1a73e8]" />
              <span>Daily Pageviews &amp; Visitors (Last 14 Days)</span>
            </div>
            {metrics.dailyTraffic.length === 0 ? (
              <p className="text-xs text-[#5f6368]">No traffic recorded yet.</p>
            ) : (
              <div className="flex items-end gap-2 h-40 pt-4 border-b border-[#e8eaed] overflow-x-auto">
                {metrics.dailyTraffic.map((d) => {
                  const barH = Math.max(8, Math.round((d.pageviews / maxViews) * 115));
                  return (
                    <div
                      key={d.day}
                      className="flex flex-col items-center justify-end min-w-[44px] flex-1 group"
                      title={`${d.day}: ${d.pageviews} views, ${d.visitors} visitors, ${d.signups} signups`}
                    >
                      <span className="text-[10px] font-mono text-[#5f6368] mb-1">
                        {d.pageviews}
                      </span>
                      <div
                        className="w-full max-w-[32px] rounded-t-lg bg-[#1a73e8]/85 group-hover:bg-[#1a73e8] transition-all"
                        style={{ height: `${barH}px` }}
                      />
                      <span className="mt-1.5 text-[10px] font-mono text-[#5f6368]">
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
            <div className="rounded-2xl border border-[#dadce0] bg-white p-6 shadow-google-sm">
              <h2 className="text-sm font-semibold text-[#202124] mb-4">Top Pages by Views</h2>
              {metrics.topPages.length === 0 ? (
                <p className="text-xs text-[#5f6368]">No pageviews recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#e8eaed] text-[#5f6368]">
                        <th className="py-2 font-medium">Path</th>
                        <th className="py-2 text-right font-medium">Views</th>
                        <th className="py-2 text-right font-medium">Unique</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.topPages.map((p) => (
                        <tr key={p.path} className="border-b border-[#f1f3f4]">
                          <td className="py-2 font-mono text-[#202124] truncate max-w-[240px]">
                            {p.path}
                          </td>
                          <td className="py-2 text-right font-semibold text-[#1a73e8]">{p.views}</td>
                          <td className="py-2 text-right text-[#5f6368]">{p.unique_visitors}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#dadce0] bg-white p-6 shadow-google-sm">
              <h2 className="text-sm font-semibold text-[#202124] mb-4">
                Most Completed Modules
              </h2>
              {metrics.lessonCompletions.length === 0 ? (
                <p className="text-xs text-[#5f6368]">No module completions recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {metrics.lessonCompletions.map((l) => (
                    <div key={l.slug} className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#3c4043] truncate max-w-[260px]">
                        {l.slug}
                      </span>
                      <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 font-semibold text-[#137333]">
                        {l.completions} done
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Learners */}
          <div className="rounded-2xl border border-[#dadce0] bg-white p-6 shadow-google-sm">
            <h2 className="text-sm font-semibold text-[#202124] mb-4">
              Recent Registered Users
            </h2>
            {metrics.recentUsers.length === 0 ? (
              <p className="text-xs text-[#5f6368]">No registered users yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e8eaed] text-[#5f6368]">
                      <th className="py-2 font-medium">Name</th>
                      <th className="py-2 font-medium">Email</th>
                      <th className="py-2 text-right font-medium">Completed</th>
                      <th className="py-2 text-right font-medium">Joined</th>
                      <th className="py-2 text-right font-medium">Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.recentUsers.map((u) => (
                      <tr key={u.id} className="border-b border-[#f1f3f4]">
                        <td className="py-2.5 font-medium text-[#202124]">{u.name}</td>
                        <td className="py-2.5 text-[#5f6368]">{u.email}</td>
                        <td className="py-2.5 text-right font-semibold text-[#1a73e8]">
                          {u.completed_count}/17
                        </td>
                        <td className="py-2.5 text-right font-mono text-[#5f6368]">
                          {u.created_at.slice(0, 10)}
                        </td>
                        <td className="py-2.5 text-right font-mono text-[#5f6368]">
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
