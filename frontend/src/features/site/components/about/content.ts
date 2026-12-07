/**
 * Copy and photos for Our Story, The Space and the Training intro, taken from
 * the NUHABIT deck (2026). Only what the brand says about itself is here:
 * market figures, revenue, pricing benchmarks, the investment offer and the
 * project timeline stay out of the public site on purpose.
 */

const IMG = "/site/about";

export const STORY = {
  kicker: "Our Story",
  title: "A better life, built through better habits.",
  text: "We want NUHABIT to be the place where training, recovery, community and lifestyle come together, so everyday people can build healthier lives they keep up every day.",
  image: `${IMG}/story-hero.webp`,
  shift: {
    kicker: "Why we started",
    title: "Fitness is moving from workouts to lifestyle.",
    text: "Strength, running, recovery, nutrition and community used to live in different places: a gym, a run club, a studio, a spa, a café. You had the choices but no single place to go. NUHABIT brings those habits under one roof.",
  },
  habits: {
    kicker: "One place",
    title: "Four habits, one home.",
    items: [
      { title: "Perform", tone: "performance", points: ["Strength", "Conditioning", "Hybrid training", "Personal training"] },
      { title: "Recover", tone: "recovery", points: ["Sauna", "Cold plunge"] },
      { title: "Fuel", tone: "fuel", points: ["Coffee", "Protein shakes", "Healthy meals"] },
      { title: "Connect", tone: "community", points: ["Run club", "Events", "Community classes", "Social nights"] },
    ],
  },
  day: {
    kicker: "A day at NUHABIT",
    title: "Built around your whole day.",
    text: "Train before work, recover, grab breakfast, take your meetings, then come back for a class and dinner with your people.",
    moments: [
      { time: "07:00", label: "Train", image: `${IMG}/day-train.webp` },
      { time: "08:00", label: "Recover", image: `${IMG}/day-recover.webp` },
      { time: "08:30", label: "Coffee & breakfast", image: `${IMG}/day-coffee.webp` },
      { time: "09:00", label: "Work & meet", image: `${IMG}/day-work.webp` },
      { time: "18:00", label: "Community class", image: `${IMG}/day-community.webp` },
      { time: "19:30", label: "Social & dinner", image: `${IMG}/day-social.webp` },
    ],
  },
  cta: { title: "Your new habit starts here.", label: "Join NUHABIT", href: "/join" },
} as const;

export type HabitTone = (typeof STORY.habits.items)[number]["tone"];

export const SPACE = {
  kicker: "The Space",
  title: "Train, recover and refuel on one floor.",
  text: "Our home is Pasaraya Blok M in South Jakarta: a training floor, a recovery area, a café and a place to work, so you can do it all in one trip.",
  image: `${IMG}/space-hero.webp`,
  zones: [
    {
      title: "The training floor",
      text: "Built around the fundamentals: strength, endurance and hybrid performance. A running track, turf lanes, racks and conditioning machines for open gym, classes and personal training.",
      image: `${IMG}/space-training.webp`,
    },
    {
      title: "Recovery",
      text: "Recovery has its own space here, away from the gym floor. Sauna and cold plunge sessions to reset after training or before your day.",
      image: `${IMG}/space-recovery.webp`,
    },
    {
      title: "Changing rooms",
      text: "Showers and lockers so you can go straight from a session to work or dinner.",
      image: `${IMG}/space-changing.webp`,
    },
    {
      title: "Fuel",
      text: "Coffee, breakfast and shakes in the morning, high-protein meals at lunch, snacks and grab-and-go in the afternoon, dinner in the evening.",
      image: `${IMG}/space-fuel.webp`,
    },
    {
      title: "Work & lounge",
      text: "Tables and a quiet corner to take a call or a meeting between sessions.",
      image: `${IMG}/space-work.webp`,
    },
  ],
  gallery: [
    `${IMG}/space-gallery-1.webp`,
    `${IMG}/space-turf.webp`,
    `${IMG}/space-gallery-2.webp`,
    `${IMG}/space-gallery-3.webp`,
    `${IMG}/space-gallery-4.webp`,
    `${IMG}/space-gallery-5.webp`,
  ],
} as const;

/** How to reach Pasaraya Blok M: distances and the building's entrances. */
export const GETTING_HERE = {
  kicker: "Getting here",
  title: "One of South Jakarta's busiest corners.",
  distances: [
    { place: "SCBD", km: 3 },
    { place: "Kebayoran Lama", km: 3 },
    { place: "Senayan", km: 4 },
    { place: "Kemang", km: 5 },
    { place: "Sudirman", km: 8 },
    { place: "Kuningan", km: 9 },
  ],
  entrances: ["Main lobby", "Menara Sentraya", "Melawai Plaza", "MRT access", "Bluebird drop-off"],
} as const;

export const TRAINING_INTRO = {
  kicker: "Training",
  title: "Performance is the engine.",
  text: "Strength, endurance and hybrid performance are the foundation. Formats like HYROX-based training sit on top as a way in, not the whole story.",
  image: `${IMG}/training-floor.webp`,
  portfolio: [
    "Open gym",
    "Strength",
    "Functional conditioning",
    "Hybrid training",
    "Run club",
    "Personal training",
    "Beginner & performance programs",
    "Race prep",
  ],
} as const;
