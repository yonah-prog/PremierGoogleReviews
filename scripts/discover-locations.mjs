/**
 * Discovers your GBP account ID and all location resource names.
 * Run this once to get the data needed to build location-config.ts.
 *
 * Usage:
 *   node scripts/discover-locations.mjs
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir = dirname(fileURLToPath(import.meta.url));

// Load .env.local manually
const envPath = join(__dir, '..', '.env.local');
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(l => l.includes('='))
    .map(l => l.split('=').map(s => s.trim()))
    .map(([k, ...v]) => [k, v.join('=')])
);

async function getAccessToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(`Token error: ${data.error} — ${data.error_description}`);
  return data.access_token;
}

async function main() {
  console.log('\n🔍 Discovering GBP accounts and locations...\n');

  const token = await getAccessToken();
  console.log('✅ Access token obtained\n');

  // List accounts
  const accountsRes = await fetch(
    'https://mybusinessaccountmanagement.googleapis.com/v1/accounts',
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const accountsData = await accountsRes.json();

  if (accountsData.error) {
    console.error('❌ Error fetching accounts:', JSON.stringify(accountsData.error, null, 2));
    return;
  }

  const accounts = accountsData.accounts ?? [];
  console.log(`Found ${accounts.length} account(s):\n`);

  for (const account of accounts) {
    console.log(`Account: ${account.name}`);
    console.log(`  Display name: ${account.accountName}`);
    console.log(`  Type: ${account.type}\n`);

    // List locations for this account
    const locRes = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const locData = await locRes.json();

    if (locData.error) {
      console.error(`  ❌ Error fetching locations:`, JSON.stringify(locData.error, null, 2));
      continue;
    }

    const locations = locData.locations ?? [];
    console.log(`  Locations (${locations.length}):`);
    for (const loc of locations) {
      const city = loc.storefrontAddress?.locality ?? 'unknown city';
      const state = loc.storefrontAddress?.administrativeArea ?? '';
      console.log(`    ${loc.title} — ${city}, ${state}`);
      console.log(`      resource: ${loc.name}`);
    }
    console.log('');
  }
}

main().catch(err => {
  console.error('❌ Fatal error:', err.message);
  process.exit(1);
});
