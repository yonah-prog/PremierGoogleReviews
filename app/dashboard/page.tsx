'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { getLocations } from '@/lib/google-business';
import { COMPANY_COLORS, COMPANY_BG, type Location, type Review, type CompanyName } from '@/lib/mock-data';

// ── Constants ─────────────────────────────────────────────────

const PI = 'Prime Infusions' as CompanyName;
const PH = 'Premier Hematology' as CompanyName;

// ── Utility helpers ───────────────────────────────────────────

function ratingColor(rating: number): string {
  if (rating >= 4.5) return 'text-green-600';
  if (rating >= 4.0) return 'text-yellow-600';
  return 'text-red-500';
}

function ratingBg(rating: number): string {
  if (rating >= 4.5) return 'bg-green-50 border-green-200';
  if (rating >= 4.0) return 'bg-yellow-50 border-yellow-200';
  return 'bg-red-50 border-red-200';
}

function computeGrowth(snapshots: { reviewCount: number }[]): number {
  if (snapshots.length < 2) return 0;
  const start = snapshots[0].reviewCount;
  const end = snapshots[snapshots.length - 1].reviewCount;
  return start > 0 ? Math.round(((end - start) / start) * 100) : 0;
}

// ── Shared subcomponents ──────────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = rating >= n;
        const half = !filled && rating >= n - 0.5;
        return (
          <svg
            key={n}
            className={`w-3.5 h-3.5 ${filled || half ? 'text-amber-400' : 'text-slate-200'}`}
            viewBox="0 0 20 20" fill="currentColor"
          >
            {half && (
              <defs>
                <linearGradient id={`h${n}`}>
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="50%" stopColor="#e2e8f0" />
                </linearGradient>
              </defs>
            )}
            <path
              fill={half ? `url(#h${n})` : 'currentColor'}
              d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
            />
          </svg>
        );
      })}
    </span>
  );
}

function RatingBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-6 text-right text-slate-400 shrink-0">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
        <div className="h-1.5 rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-slate-400 shrink-0">{count}</span>
    </div>
  );
}

function Sparkline({ data }: { data: { month: string; reviewCount: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={36}>
      <LineChart data={data.slice(-6)} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
        <Line type="monotone" dataKey="reviewCount" stroke="#2563EB" strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function CompanyDot({ company }: { company: CompanyName }) {
  return (
    <span
      className="inline-block w-2 h-2 rounded-full shrink-0"
      style={{ backgroundColor: COMPANY_COLORS[company] }}
    />
  );
}

// ── Stat Card ─────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }: {
  label: string; value: string | number; sub?: string;
  accent?: 'blue' | 'green' | 'yellow' | 'red';
}) {
  const cls = accent === 'green' ? 'text-green-600' : accent === 'yellow' ? 'text-yellow-600' : accent === 'red' ? 'text-red-500' : 'text-blue-600';
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${cls}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Location Card ─────────────────────────────────────────────

function LocationCard({ location, selected, onClick }: {
  location: Location; selected: boolean; onClick: () => void;
}) {
  const isJoint = location.listings.length > 1;
  const growth = computeGrowth(location.combined.monthlySnapshots);

  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white border rounded-xl p-4 shadow-sm transition-all duration-200 cursor-pointer
        hover:shadow-md hover:-translate-y-0.5
        ${selected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'}`}
    >
      {/* Header */}
      <div className="mb-3">
        <h3 className="font-semibold text-slate-900 text-sm leading-tight">{location.locationName}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{location.city}, {location.state}</p>
      </div>

      {/* Rating row */}
      <div className={`flex items-center gap-2 rounded-lg px-3 py-2 border mb-3 ${ratingBg(location.combined.averageRating)}`}>
        <Stars rating={location.combined.averageRating} />
        <span className={`font-bold text-sm ${ratingColor(location.combined.averageRating)}`}>
          {location.combined.averageRating.toFixed(1)}
        </span>
        <span className="text-xs text-slate-500 ml-auto">
          {location.combined.totalReviewCount} {isJoint ? 'combined' : 'reviews'}
        </span>
      </div>

      {/* Per-company breakdown — joint locations only */}
      {isJoint && (
      <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 mb-3">
        {location.listings.map((listing) => (
          <div key={listing.company} className="flex items-center justify-between px-3 py-2 gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <CompanyDot company={listing.company} />
              <span className="text-xs font-medium text-slate-700 truncate">{listing.company}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-xs font-semibold ${ratingColor(listing.averageRating)}`}>
                {listing.averageRating.toFixed(1)}★
              </span>
              <span className="text-xs text-slate-400">{listing.totalReviewCount} reviews</span>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Sparkline + growth */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">6-month trend (combined)</span>
          <span className={`text-xs font-medium ${growth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {growth >= 0 ? '+' : ''}{growth}%
          </span>
        </div>
        <Sparkline data={location.combined.monthlySnapshots} />
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
        <span className="text-xs font-medium text-blue-600">View details →</span>
      </div>
    </button>
  );
}

// ── Detail Panel ──────────────────────────────────────────────

type ReviewFilter = 'all' | CompanyName;

function ReviewCard({ review }: { review: Review }) {
  const date = new Date(review.createTime).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  return (
    <div className="border border-slate-100 rounded-lg p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-medium text-sm text-slate-800">{review.reviewerName}</span>
        <span className="text-xs text-slate-400">{date}</span>
      </div>
      <div className="flex items-center gap-2">
        <Stars rating={review.starRating} />
        <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${COMPANY_BG[review.company]}`}>
          {review.company}
        </span>
      </div>
      <p className="text-sm text-slate-600 line-clamp-3">{review.comment}</p>
    </div>
  );
}

function DetailPanel({ location, onClose }: { location: Location | null; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => {
    if (location && panelRef.current) {
      panelRef.current.scrollTop = 0;
      setReviewFilter('all');
    }
  }, [location]);

  const isJoint = (location?.listings.length ?? 0) > 1;

  // Build chart data — 3 series for joint, 1 series for solo
  const chartData = useMemo(() => {
    if (!location) return [];
    return location.combined.monthlySnapshots.map((snap, i) => {
      const entry: Record<string, string | number> = { month: snap.month };
      location.listings.forEach((l) => { entry[l.company] = l.monthlySnapshots[i].reviewCount; });
      if (isJoint) entry['Combined'] = snap.reviewCount;
      return entry;
    });
  }, [location, isJoint]);

  // All reviews merged and optionally filtered
  const allReviews = useMemo(() => {
    if (!location) return [];
    const merged = location.listings
      .flatMap((l) => l.recentReviews)
      .sort((a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime());
    return reviewFilter === 'all' ? merged : merged.filter((r) => r.company === reviewFilter);
  }, [location, reviewFilter]);

  const filterTabs: { label: string; value: ReviewFilter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Prime Infusions', value: PI },
    ...(isJoint ? [{ label: 'Premier Hematology', value: PH as ReviewFilter }] : []),
  ];

  return (
    <>
      {location && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={location ? `Details for ${location.locationName}` : 'Location details'}
        className={`fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl z-40 overflow-y-auto
          transform transition-transform duration-300 ease-in-out
          ${location ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {location && (
          <div className="flex flex-col">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between gap-3 z-10">
              <div>
                <h2 className="font-semibold text-slate-900 text-base">{location.locationName}</h2>
                <p className="text-sm text-slate-400">{location.city}, {location.state}</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close panel"
                className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-5 py-5 space-y-6">

              {/* ── Combined summary ── */}
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">{isJoint ? 'Combined Performance' : 'Performance'}</p>
                <div className="flex items-center gap-4">
                  <div className="text-center shrink-0">
                    <p className={`text-4xl font-bold ${ratingColor(location.combined.averageRating)}`}>
                      {location.combined.averageRating.toFixed(1)}
                    </p>
                    <Stars rating={location.combined.averageRating} />
                    <p className="text-xs text-slate-400 mt-1">{location.combined.totalReviewCount} reviews</p>
                  </div>
                  <div className="flex-1 space-y-1">
                    {([5, 4, 3, 2, 1] as const).map((star) => (
                      <RatingBar key={star} label={`${star}★`} count={location.combined.ratingDistribution[star]} total={location.combined.totalReviewCount} />
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Company-by-company breakdown — joint only ── */}
              {isJoint && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Breakdown by Company</p>
                <div className="grid grid-cols-2 gap-3">
                  {location.listings.map((listing) => (
                    <div
                      key={listing.company}
                      className="border border-slate-200 rounded-xl p-3 space-y-2"
                      style={{ borderTopColor: COMPANY_COLORS[listing.company], borderTopWidth: 3 }}
                    >
                      <div className="flex items-center gap-1.5">
                        <CompanyDot company={listing.company} />
                        <span className="text-xs font-semibold text-slate-700 leading-tight">{listing.company}</span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className={`text-2xl font-bold ${ratingColor(listing.averageRating)}`}>{listing.averageRating.toFixed(1)}</span>
                        <span className="text-xs text-slate-400">/ 5.0</span>
                      </div>
                      <Stars rating={listing.averageRating} />
                      <p className="text-xs text-slate-500">{listing.totalReviewCount} reviews</p>
                      <div className="space-y-0.5 pt-1">
                        {([5, 4, 3, 2, 1] as const).map((star) => (
                          <RatingBar key={star} label={`${star}★`} count={listing.ratingDistribution[star]} total={listing.totalReviewCount} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              )}

              {/* ── 12-month growth chart ── */}
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Review Growth (12 months)</p>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc', fontSize: '12px', padding: '8px 12px' }}
                      labelStyle={{ color: '#e2e8f0', marginBottom: '4px' }}
                      formatter={(value) => [value ?? 0, '']}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                      formatter={(value) => <span style={{ color: '#475569' }}>{value}</span>}
                    />
                    {isJoint && <Line type="monotone" dataKey="Combined" stroke="#64748b" strokeWidth={2} strokeDasharray="5 3" dot={false} />}
                    <Line type="monotone" dataKey={PI} stroke={COMPANY_COLORS[PI]} strokeWidth={2} dot={{ r: 2.5, fill: COMPANY_COLORS[PI], strokeWidth: 0 }} activeDot={{ r: 4 }} />
                    {isJoint && <Line type="monotone" dataKey={PH} stroke={COMPANY_COLORS[PH]} strokeWidth={2} dot={{ r: 2.5, fill: COMPANY_COLORS[PH], strokeWidth: 0 }} activeDot={{ r: 4 }} />}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* ── Recent reviews ── */}
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Recent Reviews</p>

                {/* Filter tabs — joint only */}
                {isJoint && <div className="flex gap-1 mb-3 p-1 bg-slate-100 rounded-lg">
                  {filterTabs.map((tab) => (
                    <button
                      key={tab.value}
                      onClick={() => setReviewFilter(tab.value)}
                      className={`flex-1 text-xs py-1.5 px-2 rounded-md font-medium transition-colors cursor-pointer truncate
                        ${reviewFilter === tab.value
                          ? 'bg-white text-slate-800 shadow-sm'
                          : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>}

                <div className="space-y-2.5">
                  {allReviews.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-4">No reviews to show</p>
                  ) : (
                    allReviews.map((review) => <ReviewCard key={review.id} review={review} />)
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────

type SortKey = 'name' | 'reviews' | 'rating' | 'growth';

export default function DashboardPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    getLocations().then((data) => { setLocations(data); setLoading(false); });
  }, []);

  const stats = useMemo(() => {
    const totalReviews = locations.reduce((s, l) => s + l.combined.totalReviewCount, 0);
    const avgRating = totalReviews > 0
      ? locations.reduce((s, l) => s + l.combined.averageRating * l.combined.totalReviewCount, 0) / totalReviews
      : 0;
    // Flag location if combined avg OR either company is below 4.0
    const needsAttention = locations.filter(
      (l) => l.combined.averageRating < 4.0 || l.listings.some((li) => li.averageRating < 4.0)
    ).length;
    return { totalReviews, avgRating, needsAttention };
  }, [locations]);

  const filtered = useMemo(() => {
    let result = locations.filter(
      (l) =>
        l.locationName.toLowerCase().includes(search.toLowerCase()) ||
        l.city.toLowerCase().includes(search.toLowerCase()) ||
        l.state.toLowerCase().includes(search.toLowerCase())
    );
    return [...result].sort((a, b) => {
      if (sortBy === 'name') return a.locationName.localeCompare(b.locationName);
      if (sortBy === 'reviews') return b.combined.totalReviewCount - a.combined.totalReviewCount;
      if (sortBy === 'rating') return b.combined.averageRating - a.combined.averageRating;
      if (sortBy === 'growth') return computeGrowth(b.combined.monthlySnapshots) - computeGrowth(a.combined.monthlySnapshots);
      return 0;
    });
  }, [locations, search, sortBy]);

  const selectedLocation = locations.find((l) => l.id === selectedId) ?? null;
  const lastUpdated = new Date().toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-blue-600 rounded-md flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-sm">Premier Reviews</span>
              <span className="hidden sm:flex items-center gap-1.5 text-slate-500 text-xs">
                <span>·</span>
                <span className="flex items-center gap-1"><CompanyDot company={PI} /><span className="text-slate-400">Prime Infusions</span></span>
                <span>·</span>
                <span className="flex items-center gap-1"><CompanyDot company={PH} /><span className="text-slate-400">Premier Hematology</span></span>
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 hidden sm:block">Updated: {lastUpdated}</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        <div>
          <h1 className="text-xl font-bold text-slate-900">Review Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Combined performance across all joint locations</p>
        </div>

        {/* Stats bar */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 h-20 animate-pulse">
                <div className="h-3 bg-slate-100 rounded w-1/2 mb-2" /><div className="h-6 bg-slate-100 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Locations" value={locations.length} sub="Joint practices" accent="blue" />
            <StatCard label="Total Reviews" value={stats.totalReviews.toLocaleString()} sub="Both companies combined" accent="blue" />
            <StatCard
              label="Avg Rating"
              value={stats.avgRating.toFixed(2)}
              sub="Weighted combined avg"
              accent={stats.avgRating >= 4.5 ? 'green' : stats.avgRating >= 4.0 ? 'yellow' : 'red'}
            />
            <StatCard
              label="Needs Attention"
              value={stats.needsAttention}
              sub="Any listing below 4.0"
              accent={stats.needsAttention > 0 ? 'red' : 'green'}
            />
          </div>
        )}

        {/* Search + sort */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              placeholder="Search by location name or city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="relative sm:w-52">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
            </svg>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="name">Sort: Location Name</option>
              <option value="reviews">Sort: Most Reviews</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="growth">Sort: Most Growth</option>
            </select>
          </div>
        </div>

        {!loading && (
          <p className="text-xs text-slate-400">
            Showing <span className="font-medium text-slate-600">{filtered.length}</span> of {locations.length} locations
          </p>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 h-64 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-2/3 mb-2" />
                <div className="h-3 bg-slate-100 rounded w-1/3 mb-4" />
                <div className="h-10 bg-slate-100 rounded mb-3" />
                <div className="h-16 bg-slate-100 rounded mb-3" />
                <div className="h-8 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-10 h-10 text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <p className="text-slate-500 font-medium">No locations match your search</p>
            <button onClick={() => setSearch('')} className="mt-2 text-sm text-blue-600 hover:underline cursor-pointer">Clear search</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((location) => (
              <LocationCard
                key={location.id}
                location={location}
                selected={selectedId === location.id}
                onClick={() => setSelectedId(selectedId === location.id ? null : location.id)}
              />
            ))}
          </div>
        )}
      </main>

      <DetailPanel location={selectedLocation} onClose={() => setSelectedId(null)} />
    </div>
  );
}
