// ============================================================
// LOCATION CONFIG — the source of truth for pairing Google
// Business Profile listings into dashboard locations.
//
// IDs verified against Business Profile Manager on 2026-07-22.
// Each ID is the numeric GBP location ID (shown as "Store code"
// in Business Profile Manager and used in v4 API paths).
//
// Note: Atlanta was removed — no GBP listings exist for it.
// Staten Island was added — both companies have verified
// listings there.
// ============================================================

export interface LocationConfigEntry {
  id: string;
  locationName: string;
  address: string;
  city: string;
  state: string;
  /** Prime Infusions GBP location ID (every location has one) */
  piId: string;
  /** Premier Hematology GBP location ID (joint locations only) */
  phId?: string;
}

export const LOCATION_CONFIG: LocationConfigEntry[] = [
  { id: 'loc-01', locationName: 'Astoria',        address: '2531 30th Rd #1F',                 city: 'Astoria',                state: 'NY', piId: '10738696115445060816', phId: '09859483569583159843' },
  { id: 'loc-02', locationName: 'Staten Island',  address: '1332 Rockland Ave',                city: 'Staten Island',          state: 'NY', piId: '18213107048251498447', phId: '02419878893149875297' },
  { id: 'loc-03', locationName: 'Boro Park',      address: '3711 13th Ave',                    city: 'Brooklyn',               state: 'NY', piId: '14210884734638433633', phId: '11851140499770204088' },
  { id: 'loc-04', locationName: 'Brooklyn',       address: '5221 Foster Ave',                  city: 'Brooklyn',               state: 'NY', piId: '17075831480374234182', phId: '12793089318226900212' },
  { id: 'loc-05', locationName: 'Five Towns',     address: '270 Doughty Blvd',                 city: 'Inwood',                 state: 'NY', piId: '00267445265750631918', phId: '17380765470396823309' },
  { id: 'loc-06', locationName: 'Great Neck',     address: '170 Great Neck Rd, Suite 1',       city: 'Great Neck',             state: 'NY', piId: '02193610038568903837', phId: '14570592726364137037' },
  { id: 'loc-07', locationName: 'Howard Beach',   address: '161-50 92nd St',                   city: 'Howard Beach',           state: 'NY', piId: '04561367180290153511', phId: '16859071197866280234' },
  { id: 'loc-08', locationName: 'Jamaica',        address: '140-40 Queens Blvd',               city: 'Jamaica',                state: 'NY', piId: '06993402801402501399', phId: '13680843807972705819' },
  { id: 'loc-09', locationName: 'Manhattan',      address: '55 E 87th St #1D',                 city: 'New York',               state: 'NY', piId: '04361294600974264419', phId: '11765162050212632287' },
  { id: 'loc-10', locationName: 'Monroe',         address: '505 NY-208',                       city: 'Monroe',                 state: 'NY', piId: '02546282416370465456', phId: '02872146725826409554' },
  { id: 'loc-11', locationName: 'Monsey',         address: '10 Johnsons Ln',                   city: 'New City',               state: 'NY', piId: '06370390402222377380', phId: '07085982702740019542' },
  { id: 'loc-12', locationName: 'Port Jefferson', address: '2 Medical Dr',                     city: 'Port Jefferson Station', state: 'NY', piId: '17115093737730924018', phId: '00370478096373238519' },
  { id: 'loc-13', locationName: 'Queens',         address: '163-03 Horace Harding Expy',       city: 'Fresh Meadows',          state: 'NY', piId: '03536597628022610151', phId: '08534819877035062412' },
  { id: 'loc-14', locationName: 'Texas Pharmacy', address: '4807 Sugar Grove Blvd, Suite 702', city: 'Stafford',               state: 'TX', piId: '09821746749473062919' },
];
