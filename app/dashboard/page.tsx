import { getLocations } from '@/lib/google-business';
import DashboardClient from './dashboard-client';

// Data is fetched on the server so Google API credentials
// (client secret, refresh tokens) never reach the browser.
export default async function DashboardPage() {
  const locations = await getLocations();
  return <DashboardClient locations={locations} />;
}
