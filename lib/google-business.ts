// ============================================================
// Google Business Profile API Abstraction Layer
//
// Current state: all data returns from mock-data.ts.
//
// When your API access is approved:
//   1. Set USE_REAL_API = true
//   2. Add to .env.local:
//        GOOGLE_CLIENT_ID=...
//        GOOGLE_CLIENT_SECRET=...
//        GOOGLE_REFRESH_TOKEN_PI=...      ← Prime Infusions account
//        GOOGLE_REFRESH_TOKEN_PH=...      ← Premier Hematology account
//   3. Each function has a TODO comment showing what to replace.
//
// NOTE on pairing strategy (real API):
//   Both companies have separate Google Business accounts. When
//   fetching real data you will get two flat lists of locations.
//   To group them into Location pairs for this dashboard, use
//   the matching config in lib/location-config.ts (create that
//   file mapping each GBP location resource name to a shared
//   location ID, e.g. "accounts/.../locations/abc" → "loc-01").
// ============================================================

import { MOCK_LOCATIONS, type Location } from './mock-data';

const USE_REAL_API = false; // flip to true when API access is approved

// ── Public API functions ──────────────────────────────────────

/**
 * Returns all locations with pre-computed combined stats
 * and per-company listing breakdowns.
 */
export async function getLocations(): Promise<Location[]> {
  if (USE_REAL_API) {
    // TODO: Replace with real Google Business Profile API calls
    //
    // Step 1 — fetch all locations for BOTH company accounts in parallel:
    // const [piLocations, phLocations] = await Promise.all([
    //   fetchAllLocations(PRIME_INFUSIONS_ACCOUNT_ID, await getAccessToken('pi')),
    //   fetchAllLocations(PREMIER_HEMATOLOGY_ACCOUNT_ID, await getAccessToken('ph')),
    // ]);
    //
    // Step 2 — fetch review summaries for each location:
    // const piWithStats = await Promise.all(piLocations.map(fetchLocationWithStats));
    // const phWithStats = await Promise.all(phLocations.map(fetchLocationWithStats));
    //
    // Step 3 — pair locations using location-config.ts mapping,
    // then compute combined stats and return Location[].
    throw new Error('Real API not yet configured. Set USE_REAL_API = false to use mock data.');
  }

  await delay(300);
  return MOCK_LOCATIONS;
}

/**
 * Returns a single location (with both listings) by its shared location ID.
 */
export async function getLocation(locationId: string): Promise<Location | null> {
  if (USE_REAL_API) {
    // TODO: Fetch both listings for this location using the config mapping,
    // then merge into a Location object.
    throw new Error('Real API not yet configured.');
  }

  await delay(150);
  return MOCK_LOCATIONS.find((l) => l.id === locationId) ?? null;
}

/**
 * Returns all reviews for a single company listing at a location.
 * companyIndex: 0 = Prime Infusions, 1 = Premier Hematology
 */
export async function getListingReviews(
  locationId: string,
  companyIndex: 0 | 1,
  pageSize = 5
) {
  if (USE_REAL_API) {
    // TODO: Replace with real Google Business Profile API call
    // Reference: https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list
    //
    // const listing = locationConfig[locationId][companyIndex];
    // const response = await fetch(
    //   `https://mybusiness.googleapis.com/v4/${listing.resourceName}/reviews?pageSize=${pageSize}`,
    //   { headers: { Authorization: `Bearer ${await getAccessToken(listing.company)}` } }
    // );
    // return (await response.json()).reviews.map(transformReview);
    throw new Error('Real API not yet configured.');
  }

  await delay(100);
  const location = MOCK_LOCATIONS.find((l) => l.id === locationId);
  return location?.listings[companyIndex].recentReviews.slice(0, pageSize) ?? [];
}

// ── Helpers ───────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// When USE_REAL_API = true, add these helpers:
//
// async function getAccessToken(company: 'pi' | 'ph'): Promise<string> {
//   const refreshToken = company === 'pi'
//     ? process.env.GOOGLE_REFRESH_TOKEN_PI!
//     : process.env.GOOGLE_REFRESH_TOKEN_PH!;
//   const response = await fetch('https://oauth2.googleapis.com/token', {
//     method: 'POST',
//     body: new URLSearchParams({
//       client_id: process.env.GOOGLE_CLIENT_ID!,
//       client_secret: process.env.GOOGLE_CLIENT_SECRET!,
//       refresh_token: refreshToken,
//       grant_type: 'refresh_token',
//     }),
//   });
//   return (await response.json()).access_token;
// }
