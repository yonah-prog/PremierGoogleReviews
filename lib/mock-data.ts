// ============================================================
// MOCK DATA — mirrors the Google Business Profile API shape.
// Real GBP location IDs are already populated below so the
// location-config mapping is ready the moment API access lands.
//
// Review counts / ratings / snapshots are realistic placeholders
// until the live API replaces them.
// ============================================================

export type CompanyName = 'Prime Infusions' | 'Premier Hematology';

export const COMPANY_COLORS: Record<CompanyName, string> = {
  'Prime Infusions':    '#2563EB', // blue-600
  'Premier Hematology': '#7c3aed', // violet-600
};

export const COMPANY_BG: Record<CompanyName, string> = {
  'Prime Infusions':    'bg-blue-100 text-blue-700',
  'Premier Hematology': 'bg-violet-100 text-violet-700',
};

export interface Review {
  id: string;
  reviewerName: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createTime: string;
  company: CompanyName;
}

export interface MonthlySnapshot {
  month: string;
  reviewCount: number;
}

export interface RatingDistribution {
  5: number; 4: number; 3: number; 2: number; 1: number;
}

export interface CompanyListing {
  company: CompanyName;
  /** Real Google Business Profile location resource ID */
  googleBusinessId: string;
  totalReviewCount: number;
  averageRating: number;
  monthlySnapshots: MonthlySnapshot[];
  ratingDistribution: RatingDistribution;
  recentReviews: Review[];
}

export interface CombinedStats {
  totalReviewCount: number;
  averageRating: number;
  monthlySnapshots: MonthlySnapshot[];
  ratingDistribution: RatingDistribution;
}

export interface Location {
  id: string;
  locationName: string;
  address: string;
  city: string;
  state: string;
  /** [Prime Infusions, Premier Hematology] for joint locations; [Prime Infusions] for solo */
  listings: CompanyListing[];
  combined: CombinedStats;
}

// ── Helpers ───────────────────────────────────────────────────

const MONTHS = [
  "Apr '25","May '25","Jun '25","Jul '25","Aug '25","Sep '25",
  "Oct '25","Nov '25","Dec '25","Jan '26","Feb '26","Mar '26",
];
const snap = (c: number[]): MonthlySnapshot[] =>
  MONTHS.map((month, i) => ({ month, reviewCount: c[i] }));

const addSnaps = (a: MonthlySnapshot[], b: MonthlySnapshot[]): MonthlySnapshot[] =>
  a.map((s, i) => ({ month: s.month, reviewCount: s.reviewCount + b[i].reviewCount }));

const addDist = (a: RatingDistribution, b: RatingDistribution): RatingDistribution =>
  ({ 5:a[5]+b[5], 4:a[4]+b[4], 3:a[3]+b[3], 2:a[2]+b[2], 1:a[1]+b[1] });

const wavg = (a: CompanyListing, b: CompanyListing) => {
  const t = a.totalReviewCount + b.totalReviewCount;
  if (t === 0) return 0; // possible with real API data for a brand-new location
  return Math.round(((a.averageRating * a.totalReviewCount + b.averageRating * b.totalReviewCount) / t) * 10) / 10;
};

function rev(id: string, name: string, stars: 1|2|3|4|5, comment: string, date: string, co: CompanyName): Review {
  return { id, reviewerName: name, starRating: stars, comment, createTime: date, company: co };
}

export type ListingData = Omit<CompanyListing, 'company'>;

/**
 * Builds a Location from per-company listing data, computing the
 * combined stats. Also used by the real API path in google-business.ts.
 */
export function buildLocation(
  id: string, locationName: string, address: string, city: string, state: string,
  piData: ListingData, phData?: ListingData
): Location {
  const pi: CompanyListing = { ...piData, company: 'Prime Infusions' };
  const listings: CompanyListing[] = phData
    ? [pi, { ...phData, company: 'Premier Hematology' }]
    : [pi];
  const ph = listings[1];
  const combined: CombinedStats = ph ? {
    totalReviewCount: pi.totalReviewCount + ph.totalReviewCount,
    averageRating: wavg(pi, ph),
    monthlySnapshots: addSnaps(pi.monthlySnapshots, ph.monthlySnapshots),
    ratingDistribution: addDist(pi.ratingDistribution, ph.ratingDistribution),
  } : {
    totalReviewCount: pi.totalReviewCount,
    averageRating: pi.averageRating,
    monthlySnapshots: pi.monthlySnapshots,
    ratingDistribution: pi.ratingDistribution,
  };
  return { id, locationName, address, city, state, listings, combined };
}

// ── Locations ─────────────────────────────────────────────────

export const MOCK_LOCATIONS: Location[] = [

  // ── Astoria ────────────────────────────────────────────────
  buildLocation('loc-01', 'Astoria', '2531 30th Rd #1F', 'Astoria', 'NY',
    {
      googleBusinessId: '10738696115445060816',
      totalReviewCount: 96, averageRating: 4.7,
      ratingDistribution: { 5:60, 4:24, 3:7, 2:3, 1:2 },
      monthlySnapshots: snap([78,80,82,84,86,87,89,90,92,93,95,96]),
      recentReviews: [
        rev('pi-ast-1','Maria T.',5,'The infusion nurses here are exceptional. My Remicade infusions are comfortable and stress-free every time. Warm blankets and a private bay make a real difference.','2026-03-05','Prime Infusions'),
        rev('pi-ast-2','John R.',5,'First-class infusion suite. Staff monitors vitals closely and makes you feel completely cared for throughout the entire session.','2026-02-18','Prime Infusions'),
        rev('pi-ast-3','Sandra L.',4,'Very professional infusion team. Appointment times are respected and the facility is clean. Minor paperwork delay on first visit only.','2026-01-30','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '09859483569583159843',
      totalReviewCount: 82, averageRating: 4.5,
      ratingDistribution: { 5:39, 4:25, 3:10, 2:5, 1:3 },
      monthlySnapshots: snap([65,67,69,71,73,74,75,76,78,79,81,82]),
      recentReviews: [
        rev('ph-ast-1','Robert K.',5,'Dr. Shapiro finally got my ITP under control after years of failed treatments elsewhere. His depth of knowledge in hematology is remarkable.','2026-03-03','Premier Hematology'),
        rev('ph-ast-2','Angela M.',4,'Thorough hematology workup and clear explanation of my CBC results. The doctor never rushes through consultations.','2026-02-15','Premier Hematology'),
        rev('ph-ast-3','David W.',5,'Managing my sickle cell disease here has been a game changer. Care coordinates seamlessly with the infusion suite next door.','2026-01-28','Premier Hematology'),
      ],
    }
  ),

  // ── Staten Island ──────────────────────────────────────────
  buildLocation('loc-02', 'Staten Island', '1332 Rockland Ave', 'Staten Island', 'NY',
    {
      googleBusinessId: '18213107048251498447',
      totalReviewCount: 38, averageRating: 4.5,
      ratingDistribution: { 5:18, 4:11, 3:5, 2:3, 1:1 },
      monthlySnapshots: snap([25,27,28,29,30,31,32,33,34,36,37,38]),
      recentReviews: [
        rev('pi-si-1','Denise H.',5,'So glad this opened on Staten Island. The infusion nursing team is highly professional and made my first visit completely comfortable.','2026-03-07','Prime Infusions'),
        rev('pi-si-2','Marcus W.',4,'Clean modern facility and knowledgeable nurses. The online check-in is seamless and I was seen within minutes of my appointment time.','2026-02-22','Prime Infusions'),
        rev('pi-si-3','Tanya B.',5,'Excellent care for my biologic infusion. The nurses are attentive throughout and the facility has a calming, professional environment.','2026-01-15','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '02419878893149875297',
      totalReviewCount: 31, averageRating: 4.6,
      ratingDistribution: { 5:17, 4:9, 3:3, 2:1, 1:1 },
      monthlySnapshots: snap([19,21,22,23,24,25,26,27,28,29,30,31]),
      recentReviews: [
        rev('ph-si-1','Jerome L.',5,'Dr. Williams is an outstanding hematologist. He explained my condition clearly and put together a treatment plan that actually works.','2026-03-05','Premier Hematology'),
        rev('ph-si-2','Sandra P.',4,'Great hematology care on Staten Island. The team provides the same quality I experienced at their other New York locations.','2026-02-20','Premier Hematology'),
        rev('ph-si-3','Terrence M.',5,'Appreciated that the hematology and infusion teams coordinate so well. Saved me an extra trip to get everything handled in one visit.','2026-01-12','Premier Hematology'),
      ],
    }
  ),

  // ── Boro Park ──────────────────────────────────────────────
  buildLocation('loc-03', 'Boro Park', '3711 13th Ave', 'Brooklyn', 'NY',
    {
      googleBusinessId: '14210884734638433633',
      totalReviewCount: 71, averageRating: 4.6,
      ratingDistribution: { 5:39, 4:20, 3:7, 2:4, 1:1 },
      monthlySnapshots: snap([55,57,58,60,62,63,64,66,67,68,70,71]),
      recentReviews: [
        rev('pi-bp-1','Rivka G.',5,'The staff is wonderful and very respectful of our community. They accommodated my schedule around Shabbos without any issue.','2026-03-06','Prime Infusions'),
        rev('pi-bp-2','Moshe F.',5,'Excellent infusion center. The nurses are skilled, the facility is spotless, and the whole process runs smoothly every time.','2026-02-21','Prime Infusions'),
        rev('pi-bp-3','Chana R.',4,'Very good care. The team is professional and considerate. Slightly long wait on busy afternoons but worth it for the quality.','2026-01-18','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '11851140499770204088',
      totalReviewCount: 58, averageRating: 4.4,
      ratingDistribution: { 5:24, 4:19, 3:8, 2:5, 1:2 },
      monthlySnapshots: snap([44,46,47,49,50,51,52,54,55,56,57,58]),
      recentReviews: [
        rev('ph-bp-1','Yosef K.',4,'Dr. Rosen is thorough and knowledgeable. Very respectful of our community and takes extra time to explain treatment options clearly.','2026-03-04','Premier Hematology'),
        rev('ph-bp-2','Leah S.',5,'My hemophilia management has improved significantly since coming here. The coordination with the infusion suite makes everything so much easier.','2026-02-18','Premier Hematology'),
        rev('ph-bp-3','Esther M.',4,'Good hematology practice. Lab results are available quickly through the patient portal and the staff always follows up promptly.','2026-01-14','Premier Hematology'),
      ],
    }
  ),

  // ── Brooklyn ───────────────────────────────────────────────
  buildLocation('loc-04', 'Brooklyn', '5221 Foster Ave', 'Brooklyn', 'NY',
    {
      googleBusinessId: '17075831480374234182',
      totalReviewCount: 134, averageRating: 4.7,
      ratingDistribution: { 5:83, 4:33, 3:10, 2:5, 1:3 },
      monthlySnapshots: snap([107,110,113,116,119,121,124,126,128,130,132,134]),
      recentReviews: [
        rev('pi-bk-1','Anthony S.',5,'The Brooklyn location is very well run. Infusion team is experienced and professional — I look forward to my appointments rather than dreading them.','2026-03-07','Prime Infusions'),
        rev('pi-bk-2','Nancy C.',5,'Outstanding nursing care. They remember my preferences from my first visit and go above and beyond to make every session comfortable.','2026-02-23','Prime Infusions'),
        rev('pi-bk-3','Frank M.',4,'Reliable infusion center in Brooklyn. Appointments run on schedule and the pre-visit instructions are always very clear.','2026-02-08','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '12793089318226900212',
      totalReviewCount: 118, averageRating: 4.5,
      ratingDistribution: { 5:57, 4:36, 3:14, 2:7, 1:4 },
      monthlySnapshots: snap([93,96,99,102,104,107,109,111,113,115,117,118]),
      recentReviews: [
        rev('ph-bk-1','Rose T.',5,'Dr. Bernstein is an excellent hematologist who takes the time to truly understand your case. My ITP is finally well-controlled.','2026-03-05','Premier Hematology'),
        rev('ph-bk-2','James K.',4,'Solid hematology practice. The treatment protocol is well-designed and consistently followed at every visit.','2026-02-20','Premier Hematology'),
        rev('ph-bk-3','Linda V.',4,'Good hematology care in Brooklyn. Lab results are communicated quickly and the staff is responsive to follow-up questions.','2026-02-05','Premier Hematology'),
      ],
    }
  ),

  // ── Five Towns ─────────────────────────────────────────────
  buildLocation('loc-05', 'Five Towns', '270 Doughty Blvd', 'Inwood', 'NY',
    {
      googleBusinessId: '00267445265750631918',
      totalReviewCount: 89, averageRating: 4.8,
      ratingDistribution: { 5:62, 4:20, 3:4, 2:2, 1:1 },
      monthlySnapshots: snap([70,72,74,76,78,80,81,83,85,86,88,89]),
      recentReviews: [
        rev('pi-ft-1','Barbara W.',5,'The Five Towns location is exceptional. Private infusion bays, incredibly attentive nursing, and medication is always ready on arrival.','2026-03-08','Prime Infusions'),
        rev('pi-ft-2','Alan H.',5,'My wife has received infusions here for two years. The consistency and quality of care has been absolutely outstanding throughout.','2026-02-25','Prime Infusions'),
        rev('pi-ft-3','Miriam S.',4,'High-quality infusion center serving the Five Towns community. Staff is warm and professional. Extended weekend hours would be a welcome addition.','2026-02-08','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '17380765470396823309',
      totalReviewCount: 77, averageRating: 4.7,
      ratingDistribution: { 5:48, 4:19, 3:5, 2:3, 1:2 },
      monthlySnapshots: snap([60,62,64,66,68,70,71,72,73,75,76,77]),
      recentReviews: [
        rev('ph-ft-1','Steven L.',5,'Dr. Weiss is one of the finest hematologists I have seen. He caught a rare clotting disorder that three previous doctors missed entirely.','2026-03-06','Premier Hematology'),
        rev('ph-ft-2','Helen K.',5,'Superb practice. The coordination between hematology and the infusion suite makes every visit efficient and stress-free.','2026-02-23','Premier Hematology'),
        rev('ph-ft-3','Norman C.',4,'Very competent hematologists. Lab work is processed quickly and results are communicated clearly. Highly recommend for complex cases.','2026-02-06','Premier Hematology'),
      ],
    }
  ),

  // ── Great Neck ─────────────────────────────────────────────
  buildLocation('loc-06', 'Great Neck', '170 Great Neck Rd, Suite 1', 'Great Neck', 'NY',
    {
      googleBusinessId: '02193610038568903837',
      totalReviewCount: 103, averageRating: 4.8,
      ratingDistribution: { 5:72, 4:23, 3:5, 2:2, 1:1 },
      monthlySnapshots: snap([82,85,87,89,91,93,95,97,99,101,102,103]),
      recentReviews: [
        rev('pi-gn-1','Caroline B.',5,'The Great Neck location exceeds every expectation. Private infusion bays, attentive nursing, and medication is always ready on arrival.','2026-03-08','Prime Infusions'),
        rev('pi-gn-2','Thomas H.',5,'Smooth check-in, on-time infusions, and attentive nurses throughout. This is how a medical office should be run.','2026-02-25','Prime Infusions'),
        rev('pi-gn-3','Patricia N.',4,'Excellent care for my Rituxan infusion. The team is very communicative about timing and potential side effects.','2026-02-05','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '14570592726364137037',
      totalReviewCount: 91, averageRating: 4.6,
      ratingDistribution: { 5:50, 4:26, 3:9, 2:4, 1:2 },
      monthlySnapshots: snap([72,74,76,78,80,82,83,85,87,88,90,91]),
      recentReviews: [
        rev('ph-gn-1','Elizabeth F.',5,'Dr. Goldstein\'s approach to my lymphoma management has been outstanding. She explains complex options clearly and involves me in every decision.','2026-03-06','Premier Hematology'),
        rev('ph-gn-2','Michael G.',5,'Extremely thorough bone marrow evaluation and a well-explained treatment plan. Hematology and infusion coordinating on the same visit is incredibly efficient.','2026-02-20','Premier Hematology'),
        rev('ph-gn-3','Susan P.',4,'Very strong hematology practice. Wait times can run 20 minutes past your slot but the quality of care makes it worthwhile.','2026-02-03','Premier Hematology'),
      ],
    }
  ),

  // ── Howard Beach ───────────────────────────────────────────
  buildLocation('loc-07', 'Howard Beach', '161-50 92nd St', 'Howard Beach', 'NY',
    {
      googleBusinessId: '04561367180290153511',
      totalReviewCount: 67, averageRating: 4.5,
      ratingDistribution: { 5:32, 4:20, 3:8, 2:4, 1:3 },
      monthlySnapshots: snap([52,54,55,57,58,60,61,62,64,65,66,67]),
      recentReviews: [
        rev('pi-hb-1','Vincent C.',5,'Great infusion center in Howard Beach. The nurses are experienced, the facility is clean, and I\'ve never had a problem with my appointments.','2026-03-06','Prime Infusions'),
        rev('pi-hb-2','Marie A.',5,'Outstanding care for my Tysabri infusions. The team monitors everything closely and is reassuring throughout the whole process.','2026-02-21','Prime Infusions'),
        rev('pi-hb-3','Sal B.',4,'Good local infusion center. Convenient for Howard Beach and Ozone Park residents. Professional staff and no unnecessary delays.','2026-01-15','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '16859071197866280234',
      totalReviewCount: 54, averageRating: 4.3,
      ratingDistribution: { 5:20, 4:18, 3:9, 2:5, 1:2 },
      monthlySnapshots: snap([41,43,44,45,46,48,49,50,51,52,53,54]),
      recentReviews: [
        rev('ph-hb-1','Donna R.',4,'Dr. Ferrara is knowledgeable and takes time with patients. The practice is growing and appointment availability has improved lately.','2026-03-04','Premier Hematology'),
        rev('ph-hb-2','Tony G.',5,'My polycythemia vera is finally under control since switching here. The treatment protocol is precise and monitored closely at every visit.','2026-02-19','Premier Hematology'),
        rev('ph-hb-3','Angela M.',4,'Good hematology care in Queens. Coordination between hematology and the infusion suite on-site is a huge convenience.','2026-01-12','Premier Hematology'),
      ],
    }
  ),

  // ── Jamaica ────────────────────────────────────────────────
  buildLocation('loc-08', 'Jamaica', '140-40 Queens Blvd', 'Jamaica', 'NY',
    {
      googleBusinessId: '06993402801402501399',
      totalReviewCount: 78, averageRating: 4.4,
      ratingDistribution: { 5:33, 4:25, 3:11, 2:6, 1:3 },
      monthlySnapshots: snap([61,63,64,66,67,69,70,71,73,74,76,78]),
      recentReviews: [
        rev('pi-jm-1','Nora P.',4,'Good infusion center on Queens Blvd. Nurses are professional and the facility is clean. Parking in the area is the only challenge.','2026-03-04','Prime Infusions'),
        rev('pi-jm-2','Oscar T.',5,'Excellent infusion care. My nurse has been handling my IVIG for months and knows exactly how to manage my case.','2026-02-18','Prime Infusions'),
        rev('pi-jm-3','Cynthia W.',4,'Convenient location and a caring team. Appointment reminders are reliable and check-in is always quick and organized.','2026-01-25','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '13680843807972705819',
      totalReviewCount: 65, averageRating: 4.3,
      ratingDistribution: { 5:25, 4:21, 3:10, 2:6, 1:3 },
      monthlySnapshots: snap([50,52,53,55,56,57,58,60,61,63,64,65]),
      recentReviews: [
        rev('ph-jm-1','Tomas V.',4,'Good hematology option in Jamaica. The doctors are well-versed in blood disorders and I feel heard at every appointment.','2026-03-02','Premier Hematology'),
        rev('ph-jm-2','Luisa A.',4,'Dr. Hassan has been excellent managing my anemia. The treatment adjustments have made a noticeable difference in my energy levels.','2026-02-16','Premier Hematology'),
        rev('ph-jm-3','Derek N.',5,'Answered questions about my clotting disorder that I\'d been seeking answers to for years. Care here is genuinely excellent.','2026-01-22','Premier Hematology'),
      ],
    }
  ),

  // ── Manhattan ──────────────────────────────────────────────
  buildLocation('loc-09', 'Manhattan', '55 E 87th St #1D', 'New York', 'NY',
    {
      googleBusinessId: '04361294600974264419',
      totalReviewCount: 156, averageRating: 4.8,
      ratingDistribution: { 5:109, 4:35, 3:8, 2:3, 1:1 },
      monthlySnapshots: snap([124,127,130,134,137,141,144,147,150,152,154,156]),
      recentReviews: [
        rev('pi-man-1','Caroline B.',5,'The Upper East Side location is impeccably run. Infusion bays are private and comfortable, and the nursing staff is among the best I have encountered in ten years of treatment.','2026-03-07','Prime Infusions'),
        rev('pi-man-2','Thomas H.',5,'Smooth check-in, on-time infusions, attentive nurses throughout. This is how a medical practice should be run.','2026-02-22','Prime Infusions'),
        rev('pi-man-3','Patricia N.',4,'Excellent care for my biologic infusion. The team is very communicative about timing and any side effects to watch for.','2026-02-05','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '11765162050212632287',
      totalReviewCount: 143, averageRating: 4.7,
      ratingDistribution: { 5:89, 4:36, 3:10, 2:5, 1:3 },
      monthlySnapshots: snap([113,116,119,122,125,128,131,134,137,139,141,143]),
      recentReviews: [
        rev('ph-man-1','Elizabeth F.',5,'Dr. Goldstein\'s approach to my lymphoma management is outstanding. She explains complex treatment options clearly and involves me in every decision.','2026-03-05','Premier Hematology'),
        rev('ph-man-2','Michael G.',5,'Extremely thorough evaluation and a well-explained treatment plan. The coordination between hematology and infusion on the same visit is incredibly efficient.','2026-02-20','Premier Hematology'),
        rev('ph-man-3','Susan P.',4,'Very strong hematology practice. Wait times can run 20 minutes past your appointment, but the quality of care makes it worth it.','2026-02-03','Premier Hematology'),
      ],
    }
  ),

  // ── Monroe ─────────────────────────────────────────────────
  buildLocation('loc-10', 'Monroe', '505 NY-208', 'Monroe', 'NY',
    {
      googleBusinessId: '02546282416370465456',
      totalReviewCount: 44, averageRating: 4.6,
      ratingDistribution: { 5:24, 4:12, 3:5, 2:2, 1:1 },
      monthlySnapshots: snap([33,34,35,36,37,38,39,40,41,42,43,44]),
      recentReviews: [
        rev('pi-mon-1','Rivky H.',5,'Wonderful infusion center in Monroe. The staff is respectful of our community\'s needs and scheduling around Shabbos and Yom Tov is never an issue.','2026-03-06','Prime Infusions'),
        rev('pi-mon-2','Shlomo W.',5,'Very professional team. My biologic infusions are always handled with care and the nurses are attentive from start to finish.','2026-02-22','Prime Infusions'),
        rev('pi-mon-3','Devorah F.',4,'Convenient for the Monroe community. Clean facility and reliable care. Appreciate that they\'re open late several nights a week.','2026-01-17','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '02872146725826409554',
      totalReviewCount: 38, averageRating: 4.5,
      ratingDistribution: { 5:18, 4:12, 3:5, 2:2, 1:1 },
      monthlySnapshots: snap([28,29,30,31,32,33,34,35,36,36,37,38]),
      recentReviews: [
        rev('ph-mon-1','Yitzchok B.',5,'Dr. Friedman is an exceptional hematologist. He is sensitive to our community\'s needs and takes all the time necessary to explain the treatment plan.','2026-03-04','Premier Hematology'),
        rev('ph-mon-2','Malky G.',4,'Good hematology practice in Monroe. The doctor is thorough and the coordination with the infusion team is a major time-saver.','2026-02-20','Premier Hematology'),
        rev('ph-mon-3','Chaim S.',5,'Extremely knowledgeable hematologist. He diagnosed my condition correctly on the first visit and the treatment has been highly effective.','2026-01-14','Premier Hematology'),
      ],
    }
  ),

  // ── Monsey ─────────────────────────────────────────────────
  buildLocation('loc-11', 'Monsey', '10 Johnsons Ln', 'New City', 'NY',
    {
      googleBusinessId: '06370390402222377380',
      totalReviewCount: 52, averageRating: 4.7,
      ratingDistribution: { 5:32, 4:13, 3:4, 2:2, 1:1 },
      monthlySnapshots: snap([40,41,43,44,45,46,47,48,49,50,51,52]),
      recentReviews: [
        rev('pi-msy-1','Gitty L.',5,'The Monsey location is a true asset to our community. The infusion staff is incredibly caring and accommodates large families with ease.','2026-03-07','Prime Infusions'),
        rev('pi-msy-2','Nuchem R.',5,'Excellent infusion center. The nurses are skilled, professional, and always take extra time to make the experience as comfortable as possible.','2026-02-24','Prime Infusions'),
        rev('pi-msy-3','Faigy B.',4,'Very good care. Convenient for Rockland County residents. The team is responsive and scheduling is flexible around community observances.','2026-01-20','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '07085982702740019542',
      totalReviewCount: 46, averageRating: 4.6,
      ratingDistribution: { 5:25, 4:13, 3:5, 2:2, 1:1 },
      monthlySnapshots: snap([35,36,37,38,39,40,41,42,43,44,45,46]),
      recentReviews: [
        rev('ph-msy-1','Pinchas W.',5,'Dr. Klein is an outstanding hematologist. He is respectful, thorough, and his knowledge of complex blood disorders is exceptional.','2026-03-05','Premier Hematology'),
        rev('ph-msy-2','Leah F.',4,'Excellent hematology care in Monsey. The doctor coordinates well with the infusion suite and my follow-ups are always on time.','2026-02-22','Premier Hematology'),
        rev('ph-msy-3','Binyamin S.',5,'My brother was diagnosed with a serious blood disorder and the team here has been incredible. Caring, communicative, and highly skilled.','2026-02-07','Premier Hematology'),
      ],
    }
  ),

  // ── Port Jefferson ─────────────────────────────────────────
  buildLocation('loc-12', 'Port Jefferson', '2 Medical Dr', 'Port Jefferson Station', 'NY',
    {
      googleBusinessId: '17115093737730924018',
      totalReviewCount: 61, averageRating: 4.6,
      ratingDistribution: { 5:34, 4:17, 3:6, 2:3, 1:1 },
      monthlySnapshots: snap([47,49,50,51,52,54,55,56,58,59,60,61]),
      recentReviews: [
        rev('pi-pj-1','Donna R.',5,'Convenient Suffolk County location. The infusion nurses are incredibly professional and make a long treatment session feel manageable.','2026-03-07','Prime Infusions'),
        rev('pi-pj-2','Craig T.',5,'Best infusion center on Long Island. Clean, organized, with a team that truly cares about patient comfort and outcomes.','2026-02-24','Prime Infusions'),
        rev('pi-pj-3','Fran B.',4,'Reliable and professional care. My IVIG infusions require precise timing and this team manages it flawlessly every visit.','2026-01-18','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '00370478096373238519',
      totalReviewCount: 53, averageRating: 4.4,
      ratingDistribution: { 5:22, 4:17, 3:8, 2:4, 1:2 },
      monthlySnapshots: snap([40,41,42,43,44,46,47,48,49,50,52,53]),
      recentReviews: [
        rev('ph-pj-1','Gary M.',5,'Dr. Rubin is an outstanding hematologist. He diagnosed my thrombocytopenia correctly and the treatment has been highly effective.','2026-03-05','Premier Hematology'),
        rev('ph-pj-2','Joan S.',4,'Good hematology practice in Port Jefferson. Excellent for managing chronic anemia and the team adjusts treatment proactively.','2026-02-20','Premier Hematology'),
        rev('ph-pj-3','Bruce L.',5,'Fantastic care for my myeloma. Dr. Rubin stays current on the latest protocols and discusses every option thoroughly.','2026-01-14','Premier Hematology'),
      ],
    }
  ),

  // ── Queens (Fresh Meadows) ─────────────────────────────────
  buildLocation('loc-13', 'Queens', '163-03 Horace Harding Expy', 'Fresh Meadows', 'NY',
    {
      googleBusinessId: '03536597628022610151',
      totalReviewCount: 87, averageRating: 4.5,
      ratingDistribution: { 5:42, 4:26, 3:10, 2:6, 1:3 },
      monthlySnapshots: snap([68,70,72,74,76,77,79,81,82,84,85,87]),
      recentReviews: [
        rev('pi-qn-1','Jenny C.',5,'Wonderful multilingual staff that made the entire infusion process easy to understand. The nursing team is exceptionally skilled and compassionate.','2026-03-08','Prime Infusions'),
        rev('pi-qn-2','Kevin H.',4,'Great infusion center serving the Queens community. Consistent and professional care with very reasonable wait times.','2026-02-25','Prime Infusions'),
        rev('pi-qn-3','Amy Z.',5,'The Queens team is outstanding. They are precise with timing and always proactive about any concerns during my infusion.','2026-02-10','Prime Infusions'),
      ],
    },
    {
      googleBusinessId: '08534819877035062412',
      totalReviewCount: 74, averageRating: 4.4,
      ratingDistribution: { 5:31, 4:24, 3:10, 2:6, 1:3 },
      monthlySnapshots: snap([58,59,61,62,63,65,66,67,69,70,72,74]),
      recentReviews: [
        rev('ph-qn-1','Mei L.',5,'Dr. Park is an excellent hematologist and speaks Mandarin, which made a world of difference for my mother\'s care. Outstanding practice.','2026-03-06','Premier Hematology'),
        rev('ph-qn-2','Wei C.',4,'Good multilingual hematology practice serving Fresh Meadows. The team communicates clearly across language barriers.','2026-02-22','Premier Hematology'),
        rev('ph-qn-3','Patricia N.',4,'My blood disorder has been well-managed here for eight months. The team keeps detailed records and care is always consistent.','2026-02-07','Premier Hematology'),
      ],
    }
  ),

  // ── Texas Pharmacy (Prime Infusions only — no PH listing) ──
  buildLocation('loc-14', 'Texas Pharmacy', '4807 Sugar Grove Blvd, Suite 702', 'Stafford', 'TX',
    {
      googleBusinessId: '09821746749473062919',
      totalReviewCount: 29, averageRating: 4.3,
      ratingDistribution: { 5:11, 4:9, 3:5, 2:2, 1:2 },
      monthlySnapshots: snap([19,20,21,22,23,24,25,26,27,27,28,29]),
      recentReviews: [
        rev('pi-tx-1','Rachel B.',5,'The specialty pharmacy team here is outstanding. My chemotherapy medications are always filled accurately and on time, which gives me one less thing to worry about.','2026-03-06','Prime Infusions'),
        rev('pi-tx-2','James O.',4,'Very knowledgeable pharmacists who took time to explain my medication interactions clearly. Prescription processing is faster than any other specialty pharmacy I\'ve used.','2026-02-21','Prime Infusions'),
        rev('pi-tx-3','Maria G.',5,'Excellent specialty pharmacy. They coordinate directly with my oncologist which makes the whole process seamless. The staff goes above and beyond every time.','2026-01-18','Prime Infusions'),
      ],
    }
    // No Premier Hematology listing at this location
  ),

];
