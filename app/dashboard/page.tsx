import { getLocations } from '@/lib/google-business';
import DashboardClient from './dashboard-client';

// Regenerate at most hourly — review data doesn't move faster,
// and this keeps GBP API usage far below quota.
export const revalidate = 3600;

// Data is fetched on the server so Google API credentials
// (client secret, refresh tokens) never reach the browser.
export default async function DashboardPage() {
  const locations = await getLocations();
  return <DashboardClient locations={locations} />;
}
