/**
 * Fictional demo data for testing booking flows. Every camp name starts with "DEMO –",
 * every email ends in @demo.piocamp.test, and every person is made up.
 * Locations use neighborhood-level coordinates with obviously fake street names.
 */

export const DEMO_EMAIL_DOMAIN = "demo.piocamp.test";

export type DemoAddon = {
  kind: "before_care" | "after_care" | "lunch" | "bus";
  name: string;
  price: number;
  start?: string;
  end?: string;
  capacity?: number;
};

export type DemoSessionPlan = {
  /** ISO Monday dates of the weeks this program runs. */
  weeks: string[];
  /** Length of each session in weeks (2 = two-week sessions). */
  weeksPerSession?: number;
  scheduleType: "full_day" | "half_day_am" | "half_day_pm" | "overnight";
  startTime: string;
  endTime: string;
  daysOfWeek?: number[];
  capacity: number;
  waitlistCapacity: number;
  price: number; // dollars per session
  earlyBirdPrice?: number;
  addons?: DemoAddon[];
};

export type DemoProgram = {
  name: string;
  description: string;
  campTypes: string[];
  sports?: string[];
  minAge: number;
  maxAge: number;
  dayOrOvernight: "day" | "overnight";
  adaFeatures?: string[];
  inclusionNotes?: string;
  mealsProvided?: boolean;
  transportation?: boolean;
  licensedChildcare?: boolean;
  whatToBring: string;
  sessions: DemoSessionPlan;
  questions?: Array<{
    label: string;
    type: "text" | "long_text" | "select" | "checkbox";
    options?: string[];
    required?: boolean;
  }>;
};

export type DemoCamp = {
  key: string;
  name: string;
  description: string;
  isNonprofit?: boolean;
  commissionPct?: number;
  hasFinancialAid?: boolean;
  staffRatio: string;
  location: { name: string; neighborhood: string; city: string; lat: number; lng: number; adaFeatures?: string[] };
  programs: DemoProgram[];
  discounts?: Array<{
    type: "sibling" | "multi_week" | "promo_code" | "scholarship";
    valueType: "pct" | "fixed";
    value: number;
    code?: string;
    rules?: Record<string, unknown>;
  }>;
};

// Mondays of summer 2027. June 7 is the first full week; July 5 is the Independence Day (observed) week.
export const SUMMER_2027_WEEKS = [
  "2027-06-07",
  "2027-06-14",
  "2027-06-21",
  "2027-06-28",
  "2027-07-05",
  "2027-07-12",
  "2027-07-19",
  "2027-07-26",
  "2027-08-02",
  "2027-08-09",
];
export const HOLIDAY_WEEK = "2027-07-05"; // no camp Monday July 5; 4-day week at 80% price

const allWeeks = SUMMER_2027_WEEKS;
const careAddons: DemoAddon[] = [
  { kind: "before_care", name: "Before care", price: 60, start: "07:30", end: "09:00", capacity: 15 },
  { kind: "after_care", name: "After care", price: 75, start: "15:00", end: "17:30", capacity: 15 },
];

export const demoCamps: DemoCamp[] = [
  {
    key: "sunny-peaks",
    name: "DEMO – Sunny Peaks Day Camp",
    description:
      "A fictional classic day camp for testing PioCamp. Games, crafts, nature walks and splash days in a big neighborhood park.",
    staffRatio: "1:8",
    location: {
      name: "Sunny Peaks Park",
      neighborhood: "Park Hill",
      city: "Denver",
      lat: 39.7487,
      lng: -104.9218,
      adaFeatures: ["wheelchair_accessible", "accessible_restrooms"],
    },
    programs: [
      {
        name: "Summer Day Camp",
        description: "Full-day camp with a different theme every week: Space Week, Wild West, Water Wizards and more.",
        campTypes: ["Day camp general", "Outdoor & Nature"],
        minAge: 6,
        maxAge: 11,
        dayOrOvernight: "day",
        adaFeatures: ["wheelchair_accessible", "accessible_restrooms", "allergy_aware"],
        inclusionNotes: "Nut-free campus. Paved paths throughout the park.",
        whatToBring: "Water bottle, sunscreen, packed lunch (nut-free), swimsuit and towel on Wednesdays.",
        sessions: {
          weeks: allWeeks,
          scheduleType: "full_day",
          startTime: "09:00",
          endTime: "15:00",
          capacity: 24,
          waitlistCapacity: 10,
          price: 375,
          earlyBirdPrice: 340,
          addons: [...careAddons, { kind: "lunch", name: "Hot lunch", price: 45 }],
        },
        questions: [{ label: "Which friend would your camper like to be grouped with?", type: "text" }],
      },
    ],
    discounts: [
      { type: "sibling", valueType: "pct", value: 10, rules: { applies_to: "additional_children" } },
      { type: "multi_week", valueType: "pct", value: 5, rules: { min_weeks: 4 } },
      { type: "promo_code", valueType: "fixed", value: 25, code: "SUNNY25" },
    ],
  },
  {
    key: "rocket-lab",
    name: "DEMO – Rocket Lab STEM Camp",
    description: "A fictional STEM camp: build rockets, code robots and run messy experiments.",
    staffRatio: "1:8",
    location: { name: "Rocket Lab Studio", neighborhood: "Highland", city: "Denver", lat: 39.7616, lng: -105.0115 },
    programs: [
      {
        name: "Morning Rocketry",
        description: "Design, build and launch model rockets. Each camper takes one home.",
        campTypes: ["STEM/Coding"],
        minAge: 8,
        maxAge: 13,
        dayOrOvernight: "day",
        adaFeatures: ["sensory_friendly"],
        inclusionNotes: "Quiet room available. Noise-reducing headphones on launch days.",
        whatToBring: "Snack, water bottle, closed-toe shoes.",
        sessions: {
          weeks: allWeeks.slice(1, 9),
          scheduleType: "half_day_am",
          startTime: "09:00",
          endTime: "12:00",
          capacity: 16,
          waitlistCapacity: 6,
          price: 225,
        },
      },
      {
        name: "Afternoon Robot Coding",
        description: "Program small robots to solve mazes and races. No coding experience needed.",
        campTypes: ["STEM/Coding"],
        minAge: 8,
        maxAge: 13,
        dayOrOvernight: "day",
        adaFeatures: ["sensory_friendly"],
        whatToBring: "Snack and water bottle.",
        sessions: {
          weeks: allWeeks.slice(1, 9),
          scheduleType: "half_day_pm",
          startTime: "13:00",
          endTime: "16:00",
          capacity: 16,
          waitlistCapacity: 6,
          price: 225,
        },
      },
    ],
    discounts: [{ type: "multi_week", valueType: "fixed", value: 20, rules: { min_weeks: 2, per_week: true } }],
  },
  {
    key: "mile-high-soccer",
    name: "DEMO – Mile High Soccer Academy",
    description: "A fictional soccer camp with small-sided games and skills stations for every level.",
    staffRatio: "1:10",
    location: { name: "Demo Fields", neighborhood: "Central Park", city: "Denver", lat: 39.7614, lng: -104.8822 },
    programs: [
      {
        name: "Soccer Skills Camp",
        description: "Dribbling, passing and shooting in the morning; scrimmages after lunch.",
        campTypes: ["Sports"],
        sports: ["soccer"],
        minAge: 5,
        maxAge: 12,
        dayOrOvernight: "day",
        transportation: true,
        whatToBring: "Shin guards, cleats, ball (size 3 or 4), water, lunch.",
        sessions: {
          weeks: allWeeks,
          scheduleType: "full_day",
          startTime: "09:00",
          endTime: "14:00",
          capacity: 30,
          waitlistCapacity: 10,
          price: 295,
          earlyBirdPrice: 265,
          addons: [{ kind: "bus", name: "Bus from Demo Rec Center", price: 40, capacity: 20 }],
        },
        questions: [
          {
            label: "Has your child played on a club team?",
            type: "select",
            options: ["No", "Rec league", "Club team"],
            required: true,
          },
        ],
      },
    ],
    discounts: [{ type: "sibling", valueType: "fixed", value: 30 }],
  },
  {
    key: "little-easels",
    name: "DEMO – Little Easels Art Studio",
    description: "A fictional art studio camp for young artists: painting, clay and collage.",
    staffRatio: "1:6",
    location: {
      name: "Little Easels Studio",
      neighborhood: "Washington Park",
      city: "Denver",
      lat: 39.7006,
      lng: -104.9706,
    },
    programs: [
      {
        name: "Mini Masters Mornings",
        description: "Each week explores a famous artist with a kid-sized project to take home.",
        campTypes: ["Arts & Crafts"],
        minAge: 4,
        maxAge: 8,
        dayOrOvernight: "day",
        adaFeatures: ["allergy_aware", "aide_allowed"],
        inclusionNotes: "Nut-free studio. Families are welcome to send a 1:1 aide at no charge.",
        whatToBring: "Clothes that can get messy, snack, water.",
        sessions: {
          weeks: allWeeks.slice(1, 9),
          scheduleType: "half_day_am",
          startTime: "09:00",
          endTime: "12:00",
          capacity: 12,
          waitlistCapacity: 5,
          price: 195,
        },
      },
    ],
  },
  {
    key: "front-range-explorers",
    name: "DEMO – Front Range Explorers",
    description: "A fictional outdoor adventure camp: hiking, climbing walls, creek science and campfire songs.",
    staffRatio: "1:6",
    location: { name: "Explorers Base Camp", neighborhood: "Golden", city: "Golden", lat: 39.7555, lng: -105.2211 },
    programs: [
      {
        name: "Explorers Day Camp",
        description: "Daily trips to foothills trails and parks. Transport from base camp included.",
        campTypes: ["Outdoor & Nature", "Specialty/Adventure"],
        minAge: 9,
        maxAge: 14,
        dayOrOvernight: "day",
        transportation: true,
        whatToBring: "Daypack, 2 water bottles, hiking shoes, rain jacket, lunch.",
        sessions: {
          weeks: allWeeks,
          scheduleType: "full_day",
          startTime: "08:30",
          endTime: "16:00",
          capacity: 20,
          waitlistCapacity: 8,
          price: 425,
        },
      },
      {
        name: "Explorers Overnight Week",
        description: "Five nights of tent camping with daily hikes. Sunday drop-off, Friday pick-up.",
        campTypes: ["Outdoor & Nature", "Overnight"],
        minAge: 11,
        maxAge: 14,
        dayOrOvernight: "overnight",
        mealsProvided: true,
        whatToBring: "Sleeping bag, pad, headlamp, layers. Full packing list sent after registration.",
        sessions: {
          weeks: ["2027-07-12", "2027-07-26"],
          scheduleType: "overnight",
          startTime: "16:00",
          endTime: "12:00",
          daysOfWeek: [7, 1, 2, 3, 4, 5],
          capacity: 14,
          waitlistCapacity: 6,
          price: 950,
        },
      },
    ],
  },
  {
    key: "stage-lights",
    name: "DEMO – Stage Lights Theater Camp",
    description: "A fictional musical theater camp. Every two-week session ends with a show for families.",
    staffRatio: "1:10",
    location: { name: "Stage Lights Playhouse", neighborhood: "Baker", city: "Denver", lat: 39.7126, lng: -104.9879 },
    programs: [
      {
        name: "Two-Week Musical",
        description: "Auditions on day one, rehearsals, costumes and a real performance on the last Friday.",
        campTypes: ["Theater & Dance", "Music"],
        minAge: 7,
        maxAge: 15,
        dayOrOvernight: "day",
        whatToBring: "Comfortable shoes, water, lunch. Costume pieces listed after casting.",
        sessions: {
          weeks: ["2027-06-07", "2027-06-21", "2027-07-12", "2027-07-26"],
          weeksPerSession: 2,
          scheduleType: "full_day",
          startTime: "09:00",
          endTime: "15:00",
          capacity: 30,
          waitlistCapacity: 10,
          price: 650,
          addons: [{ kind: "after_care", name: "After care", price: 120, start: "15:00", end: "17:30", capacity: 12 }],
        },
        questions: [{ label: "Any stage experience? (optional)", type: "long_text" }],
      },
    ],
  },
  {
    key: "bright-futures",
    name: "DEMO – Bright Futures Inclusion Camp",
    description:
      "A fictional inclusive day camp where kids of all abilities play together, with trained staff and low ratios.",
    isNonprofit: true,
    commissionPct: 7.5,
    hasFinancialAid: true,
    staffRatio: "1:4",
    location: {
      name: "Bright Futures Center",
      neighborhood: "Belmar",
      city: "Lakewood",
      lat: 39.7106,
      lng: -105.0817,
      adaFeatures: ["wheelchair_accessible", "accessible_restrooms", "sensory_friendly"],
    },
    programs: [
      {
        name: "All Abilities Day Camp",
        description: "Adaptive sports, music, art and swimming. Staff trained in special needs; nurse on site daily.",
        campTypes: ["Day camp general"],
        minAge: 5,
        maxAge: 14,
        dayOrOvernight: "day",
        licensedChildcare: true,
        adaFeatures: [
          "wheelchair_accessible",
          "accessible_restrooms",
          "sensory_friendly",
          "aide_allowed",
          "special_needs_trained",
          "medication_admin",
          "asl_interpreter",
          "inclusion_program",
        ],
        inclusionNotes: "ASL interpreter available with 2 weeks' notice. Nurse can give scheduled medications.",
        whatToBring: "Water bottle, swimsuit, any comfort items.",
        sessions: {
          weeks: allWeeks,
          scheduleType: "full_day",
          startTime: "09:00",
          endTime: "15:00",
          capacity: 15,
          waitlistCapacity: 5,
          price: 310,
          addons: careAddons,
        },
        questions: [{ label: "What helps your child have a great day?", type: "long_text", required: true }],
      },
    ],
    discounts: [{ type: "scholarship", valueType: "pct", value: 50, code: "BRIGHT50" }],
  },
  {
    key: "chef-junior",
    name: "DEMO – Chef Junior Cooking Camp",
    description: "A fictional cooking camp: knife skills, baking and a family tasting on Friday.",
    staffRatio: "1:5",
    location: { name: "Chef Junior Kitchen", neighborhood: "Lowry", city: "Denver", lat: 39.7187, lng: -104.8988 },
    programs: [
      {
        name: "Afternoon Kitchen",
        description: "Cook a full meal each week. Recipes are nut-free and adapted for food allergies.",
        campTypes: ["Cooking"],
        minAge: 7,
        maxAge: 12,
        dayOrOvernight: "day",
        mealsProvided: true,
        adaFeatures: ["allergy_aware"],
        whatToBring: "Apron if you have one; hair ties for long hair.",
        sessions: {
          weeks: allWeeks.slice(0, 8),
          scheduleType: "half_day_pm",
          startTime: "13:00",
          endTime: "16:00",
          capacity: 10,
          waitlistCapacity: 4,
          price: 240,
        },
      },
    ],
  },
];

/** Shared question library (spec 7.3): answered once per child, reused at every camp. */
export const commonQuestions = [
  {
    key: "swim_ability",
    label: "How well does your child swim?",
    type: "select",
    options: ["Not yet", "Beginner (shallow end)", "Comfortable in deep water"],
    required: true,
  },
  {
    key: "photo_consent",
    label: "May the camp share photos that include your child?",
    type: "checkbox",
    required: false,
  },
  { key: "sunscreen_consent", label: "May staff help apply sunscreen?", type: "checkbox", required: false },
  {
    key: "pickup_notes",
    label: "Anything staff should know about drop-off or pick-up?",
    type: "long_text",
    required: false,
  },
  {
    key: "how_heard",
    label: "How did you hear about this camp?",
    type: "select",
    options: ["Friend", "School", "Search", "PioCamp", "Other"],
    required: false,
  },
] as const;

export type DemoChild = {
  first: string;
  dob: string;
  grade: number;
  tshirt: string;
  color: string;
  health?: Record<string, string>;
};

export type DemoFamily = {
  key: string;
  householdName: string;
  neighborhood: string;
  lat: number;
  lng: number;
  last: string;
  owner: { first: string; last?: string; phone: string };
  partner?: { first: string; last: string; phone: string };
  children: DemoChild[];
  emergency: { name: string; phone: string; relationship: string; canPickUp: boolean };
  pickup?: { name: string; phone: string };
  interests: { carpool: boolean; afterschool: boolean };
};

// 555-01xx numbers are reserved for fiction.
export const demoFamilies: DemoFamily[] = [
  {
    key: "family1",
    householdName: "The Demo-Rivera Family",
    neighborhood: "Park Hill, Denver",
    lat: 39.7501,
    lng: -104.9265,
    last: "Demo-Rivera",
    owner: { first: "Maya", phone: "303-555-0101" },
    children: [
      {
        first: "Ava",
        dob: "2018-09-14",
        grade: 3,
        tshirt: "Youth M",
        color: "#0A7A8C",
        health: { allergies: "Peanuts (severe) — carries an EpiPen", medications: "EpiPen as needed" },
      },
      { first: "Leo", dob: "2021-11-02", grade: 0, tshirt: "Youth XS", color: "#F5A623" },
    ],
    emergency: {
      name: "Rosa Demo-Rivera (grandmother)",
      phone: "303-555-0102",
      relationship: "Grandmother",
      canPickUp: true,
    },
    pickup: { name: "Rosa Demo-Rivera", phone: "303-555-0102" },
    interests: { carpool: true, afterschool: true },
  },
  {
    key: "family2",
    householdName: "The Demo-Chen-Okafor Family",
    neighborhood: "Highland, Denver",
    lat: 39.7602,
    lng: -105.0101,
    last: "Demo-Chen",
    owner: { first: "Jordan", phone: "303-555-0111" },
    partner: { first: "Sam", last: "Demo-Okafor", phone: "303-555-0112" },
    children: [
      { first: "Nia", dob: "2015-06-20", grade: 6, tshirt: "Adult S", color: "#7A3E8E" },
      {
        first: "Theo",
        dob: "2017-08-05",
        grade: 4,
        tshirt: "Youth M",
        color: "#2F64A8",
        health: { dietary_needs: "Vegetarian" },
      },
      { first: "Iris", dob: "2020-12-11", grade: 1, tshirt: "Youth S", color: "#A8336A" },
    ],
    emergency: { name: "Dana Demo-Lee (neighbor)", phone: "303-555-0113", relationship: "Neighbor", canPickUp: true },
    interests: { carpool: true, afterschool: false },
  },
  {
    key: "family3",
    householdName: "The Demo-Novak Family",
    neighborhood: "Washington Park, Denver",
    lat: 39.6995,
    lng: -104.9681,
    last: "Demo-Novak",
    owner: { first: "Elena", phone: "720-555-0121" },
    children: [
      {
        first: "Max",
        dob: "2016-04-22",
        grade: 5,
        tshirt: "Youth L",
        color: "#2D6A3E",
        health: { medical_conditions: "ADHD", medications: "Daily medication taken at home before camp" },
      },
    ],
    emergency: { name: "Peter Demo-Novak (uncle)", phone: "720-555-0122", relationship: "Uncle", canPickUp: false },
    interests: { carpool: false, afterschool: true },
  },
  {
    key: "family4",
    householdName: "The Demo-Haddad Family",
    neighborhood: "Belmar, Lakewood",
    lat: 39.7089,
    lng: -105.0779,
    last: "Demo-Haddad",
    owner: { first: "Omar", phone: "720-555-0131" },
    children: [
      {
        first: "Layla",
        dob: "2019-10-30",
        grade: 2,
        tshirt: "Youth S",
        color: "#B8452A",
        health: {
          accessibility_needs: "Uses a wheelchair; needs an accessible restroom",
          physician_name: "Dr. Demo Clinic",
          physician_phone: "720-555-0139",
        },
      },
      { first: "Sami", dob: "2014-07-15", grade: 7, tshirt: "Adult M", color: "#1C2B4A" },
    ],
    emergency: { name: "Nadia Demo-Haddad (aunt)", phone: "720-555-0132", relationship: "Aunt", canPickUp: true },
    pickup: { name: "Nadia Demo-Haddad", phone: "720-555-0132" },
    interests: { carpool: false, afterschool: false },
  },
  {
    key: "family5",
    householdName: "The Demo-Brooks Family",
    neighborhood: "Lowry, Denver",
    lat: 39.7172,
    lng: -104.8941,
    last: "Demo-Brooks",
    owner: { first: "Taylor", phone: "303-555-0141" },
    children: [{ first: "Quinn", dob: "2020-05-03", grade: 1, tshirt: "Youth S", color: "#0A7A8C" }],
    emergency: {
      name: "Casey Demo-Brooks",
      phone: "303-555-0142",
      relationship: "Parent (other household)",
      canPickUp: true,
    },
    interests: { carpool: true, afterschool: true },
  },
];

/**
 * Who's registered where. week = ISO Monday of the session's first week.
 * status "cancelled" demonstrates that cancelled registrations don't give camps access.
 */
export const demoRegistrations: Array<{
  family: string;
  child: string;
  camp: string;
  program: string;
  week: string;
  status: "confirmed" | "waitlisted" | "cancelled";
  addons?: Array<DemoAddon["kind"]>;
}> = [
  {
    family: "family1",
    child: "Ava",
    camp: "sunny-peaks",
    program: "Summer Day Camp",
    week: "2027-06-07",
    status: "confirmed",
    addons: ["after_care"],
  },
  {
    family: "family1",
    child: "Ava",
    camp: "sunny-peaks",
    program: "Summer Day Camp",
    week: "2027-06-14",
    status: "confirmed",
    addons: ["after_care"],
  },
  {
    family: "family1",
    child: "Leo",
    camp: "little-easels",
    program: "Mini Masters Mornings",
    week: "2027-06-14",
    status: "confirmed",
  },
  {
    family: "family2",
    child: "Nia",
    camp: "stage-lights",
    program: "Two-Week Musical",
    week: "2027-06-07",
    status: "confirmed",
  },
  {
    family: "family2",
    child: "Theo",
    camp: "rocket-lab",
    program: "Morning Rocketry",
    week: "2027-06-21",
    status: "confirmed",
  },
  {
    family: "family2",
    child: "Iris",
    camp: "chef-junior",
    program: "Afternoon Kitchen",
    week: "2027-06-07",
    status: "waitlisted",
  },
  {
    family: "family3",
    child: "Max",
    camp: "front-range-explorers",
    program: "Explorers Day Camp",
    week: "2027-06-14",
    status: "confirmed",
  },
  {
    family: "family3",
    child: "Max",
    camp: "front-range-explorers",
    program: "Explorers Day Camp",
    week: "2027-06-21",
    status: "confirmed",
  },
  {
    family: "family4",
    child: "Layla",
    camp: "bright-futures",
    program: "All Abilities Day Camp",
    week: "2027-06-07",
    status: "confirmed",
    addons: ["before_care"],
  },
  {
    family: "family4",
    child: "Layla",
    camp: "bright-futures",
    program: "All Abilities Day Camp",
    week: "2027-06-14",
    status: "confirmed",
    addons: ["before_care"],
  },
  {
    family: "family4",
    child: "Sami",
    camp: "mile-high-soccer",
    program: "Soccer Skills Camp",
    week: "2027-06-14",
    status: "cancelled",
  },
];

/** Sessions that start full (held spots), so waitlists can be tested. */
export const fullSessions: Array<{ camp: string; program: string; week: string }> = [
  { camp: "chef-junior", program: "Afternoon Kitchen", week: "2027-06-07" },
];

/** Saved camps: demo program keys or real-camp slugs. */
export const demoSaved: Array<{ family: string; campSlug: string }> = [
  { family: "family1", campSlug: "denver-zoo" },
  { family: "family5", campSlug: "denver-museum-of-nature-science" },
  { family: "family5", campSlug: "butterfly-pavilion" },
  { family: "family5", campSlug: "demo-sunny-peaks-day-camp" },
];
