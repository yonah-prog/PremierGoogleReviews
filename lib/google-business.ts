// ============================================================
// Google Business Profile API Abstraction Layer
//
// SERVER-ONLY MODULE. The `server-only` import below makes the
// build fail if this file is ever pulled into client code —
// the real API uses OAuth secrets that must never reach the
// browser. Call these functions from server components or
// route handlers only, and pass the resulting data down as
// props (see app/dashboard/page.tsx).
//
// Data source is auto-detected: if all required env vars are
// present, live data is fetched from the Google Business
// Profile (legacy v4) API; otherwise mock data is served.
//
// .env.local (server-side only — never NEXT_PUBLIC_):
//   GOOGLE_CLIENT_ID=...
//   GOOGLE_CLIENT_SECRET=...
//   GOOGLE_REFRESH_TOKEN=...     ← one account manages both companies
//   GBP_ACCOUNT_ID_PI=...        ← Prime Infusions location-group account #
//   GBP_ACCOUNT_ID_PH=...        ← Premier Hematology location-group account #
//
// Only the legacy Google My Business API (v4) is used — it is
// the only GBP API that serves reviews, and the only one this
// project currently has quota for. Location names/addresses come
// from lib/location-config.ts (verified against Business Profile
// Manager), so the Account Management / Business Information
// APIs are not needed.
//   Reviews reference:
//   https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list
// ============================================================

import 'server-only';
import {
  MOCK_LOCATIONS, buildLocation,
  type Location, type ListingData, type Review, type CompanyName,
  type RatingDistribution, type MonthlySnapshot,
} from './mock-data';
import { LOCATION_CONFIG } from './location-config';

const ENV = {
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
  accountPi: process.env.GBP_ACCOUNT_ID_PI,
  accountPh: process.env.GBP_ACCOUNT_ID_PH,
};

const USE_REAL_API = Boolean(
  ENV.clientId && ENV.clientSecret && ENV.refreshToken && ENV.accountPi && ENV.accountPh
);

// ── Public API functions ──────────────────────────────────────

/**
 * Returns all locations with pre-computed combined stats
 * and per-company listing breakdowns.
 */
export async function getLocations(): Promise<Location[]> {
  if (!USE_REAL_API) {
    await delay(300);
    return MOCK_LOCATIONS;
  }

  const token = await getAccessToken();

  return Promise.all(
    LOCATION_CONFIG.map(async (cfg) => {
      const [piData, phData] = await Promise.all([
        fetchListingData(token, ENV.accountPi!, cfg.piId, 'Prime Infusions'),
        cfg.phId
          ? fetchListingData(token, ENV.accountPh!, cfg.phId, 'Premier Hematology')
          : Promise.resolve(undefined),
      ]);
      return buildLocation(cfg.id, cfg.locationName, cfg.address, cfg.city, cfg.state, piData, phData);
    })
  );
}

/**
 * Returns a single location (with both listings) by its shared location ID.
 */
export async function getLocation(locationId: string): Promise<Location | null> {
  const locations = await getLocations();
  return locations.find((l) => l.id === locationId) ?? null;
}

// ── Real API: reviews via legacy v4 ───────────────────────────

interface V4Review {
  reviewId: string;
  reviewer?: { displayName?: string; isAnonymous?: boolean };
  starRating: 'STAR_RATING_UNSPECIFIED' | 'ONE' | 'TWO' | 'THREE' | 'FOUR' | 'FIVE';
  comment?: string;
  createTime: string;
  updateTime?: string;
}

interface V4ReviewsResponse {
  reviews?: V4Review[];
  averageRating?: number;
  totalReviewCount?: number;
  nextPageToken?: string;
  error?: { code: number; message: string; status: string };
}

const STAR_MAP: Record<string, 1 | 2 | 3 | 4 | 5> = {
  ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
};

const MAX_REVIEW_PAGES = 40; // 40 × 50 = 2,000 reviews per listing, well above current counts

/**
 * Fetches every review for one listing and derives the stats the
 * dashboard needs (distribution + monthly trend are not provided
 * by the API, so they are computed from the full review list).
 */
async function fetchListingData(
  token: string,
  accountId: string,
  locationId: string,
  company: CompanyName
): Promise<ListingData> {
  const all: V4Review[] = [];
  let averageRating = 0;
  let totalReviewCount = 0;
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_REVIEW_PAGES; page++) {
    const url = new URL(
      `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${locationId}/reviews`
    );
    url.searchParams.set('pageSize', '50');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const data: V4ReviewsResponse = await res.json();
    if (!res.ok || data.error) {
      throw new Error(
        `GBP reviews fetch failed for ${company} location ${locationId}: ` +
        `${data.error?.status ?? res.status} — ${data.error?.message ?? 'unknown error'}`
      );
    }

    all.push(...(data.reviews ?? []));
    averageRating = data.averageRating ?? averageRating;
    totalReviewCount = data.totalReviewCount ?? totalReviewCount;
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  const ratingDistribution: RatingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of all) {
    const s = STAR_MAP[r.starRating];
    if (s) ratingDistribution[s]++;
  }

  // Reviews arrive newest-first; keep the 5 most recent for the panel
  const recentReviews: Review[] = all.slice(0, 5).map((r) => ({
    id: r.reviewId,
    reviewerName: r.reviewer?.displayName ?? 'Google user',
    starRating: STAR_MAP[r.starRating] ?? 5,
    comment: r.comment ?? '',
    createTime: r.createTime,
    company,
  }));

  return {
    googleBusinessId: locationId,
    totalReviewCount,
    averageRating: Math.round(averageRating * 10) / 10,
    ratingDistribution,
    monthlySnapshots: computeMonthlySnapshots(all, totalReviewCount),
    recentReviews,
  };
}

/**
 * Cumulative review count at the end of each of the last 12 months,
 * derived from review createTime values: total today minus reviews
 * created after that month ended. (The API has no historical stats
 * endpoint, so this is reconstructed from the full review list.)
 */
function computeMonthlySnapshots(reviews: V4Review[], total: number): MonthlySnapshot[] {
  const now = new Date();
  const snapshots: MonthlySnapshot[] = [];
  for (let i = 11; i >= 0; i--) {
    // First day of the month AFTER the month being snapshotted
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 1));
    const monthStart = new Date(Date.UTC(monthEnd.getUTCFullYear(), monthEnd.getUTCMonth() - 1, 1));
    const createdAfter = reviews.filter((r) => new Date(r.createTime) >= monthEnd).length;
    snapshots.push({
      month: monthStart.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) +
        " '" + String(monthStart.getUTCFullYear()).slice(-2),
      reviewCount: Math.max(0, total - createdAfter),
    });
  }
  return snapshots;
}

// ── OAuth ─────────────────────────────────────────────────────

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) return cachedToken.value;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: ENV.clientId!,
      client_secret: ENV.clientSecret!,
      refresh_token: ENV.refreshToken!,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`OAuth token refresh failed: ${data.error ?? res.status} — ${data.error_description ?? ''}`);
  }
  // Refresh 5 minutes before actual expiry
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 300) * 1000 };
  return data.access_token;
}

// ── Helpers ───────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
