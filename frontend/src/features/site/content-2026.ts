import type { FooterContent, LandingContent, LocationContent, StoryContent, TrainingIntroContent, VenueContent } from "./types";

/**
 * Copy and photos the 2026 site shipped with: Galo's Website Design 2026 for
 * the home page, the NUHABIT deck for Our Story, The Space and the Training
 * intro. Staff edit them on Situs → Konten; the Go module
 * (backend/internal/modules/site/domain/content_2026.go) holds the same
 * values as its defaults. These render only while the API is unreachable.
 *
 * Only what the brand says about itself is here: market figures, revenue,
 * pricing benchmarks, the investment offer and the project timeline from
 * the deck stay off the public site on purpose.
 */

const HOME = "/site/home";
const ABOUT = "/site/about";

const photos = (...urls: string[]) => urls.map((image_url) => ({ image_url }));

export const FOOTER: FooterContent = {
  newsletter_title: "Good Habit Starts With You.",
  newsletter_placeholder: "Your email here",
  newsletter_submit: "Subscribe now",
  newsletter_success: "Thanks. You're on the list.",
  copyright: "2026 Copyright information goes here.",
};

export const TRAINING_INTRO: TrainingIntroContent = {
  kicker: "Training",
  title: "Performance is the engine.",
  text: "Strength, endurance and hybrid performance are the foundation. Formats like HYROX-based training sit on top as a way in, not the whole story.",
  image_url: `${ABOUT}/training-floor.webp`,
  portfolio: ["Open gym", "Strength", "Functional conditioning", "Hybrid training", "Run club", "Personal training", "Beginner & performance programs", "Race prep"],
};

export const LOCATION: LocationContent = {
  name: "Pasaraya Blok M, 3rd Floor",
  address: ["Jl. Iskandarsyah II No.2,", "RT.3/RW.1, Melawai, Kec. Kby. Baru, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12160"],
  map_query: "Pasaraya Blok M, Jl. Iskandarsyah II No.2, Melawai, Kebayoran Baru, Jakarta Selatan",
  map_label: "Open in Google Map",
  kicker: "Getting here",
  title: "One of South Jakarta's busiest corners.",
  distances: [
    { place: "SCBD", km: "3" },
    { place: "Kebayoran Lama", km: "3" },
    { place: "Senayan", km: "4" },
    { place: "Kemang", km: "5" },
    { place: "Sudirman", km: "8" },
    { place: "Kuningan", km: "9" },
  ],
  entrances: ["Main lobby", "Menara Sentraya", "Melawai Plaza", "MRT access", "Bluebird drop-off"],
};

export const STORY: StoryContent = {
  kicker: "Our Story",
  title: "A better life, built through better habits.",
  text: "We want NUHABIT to be the place where training, recovery, community and lifestyle come together, so everyday people can build healthier lives they keep up every day.",
  image_url: `${ABOUT}/story-hero.webp`,
  shift: {
    kicker: "Why we started",
    title: "Fitness is moving from workouts to lifestyle.",
    text: "Strength, running, recovery, nutrition and community used to live in different places: a gym, a run club, a studio, a spa, a café. You had the choices but no single place to go. NUHABIT brings those habits under one roof.",
  },
  habits: {
    kicker: "One place",
    title: "Four habits, one home.",
    items: [
      { title: "Perform", points: ["Strength", "Conditioning", "Hybrid training", "Personal training"] },
      { title: "Recover", points: ["Sauna", "Cold plunge"] },
      { title: "Fuel", points: ["Coffee", "Protein shakes", "Healthy meals"] },
      { title: "Connect", points: ["Run club", "Events", "Community classes", "Social nights"] },
    ],
  },
  day: {
    kicker: "A day at NUHABIT",
    title: "Built around your whole day.",
    text: "Train before work, recover, grab breakfast, take your meetings, then come back for a class and dinner with your people.",
    moments: [
      { time: "07:00", label: "Train", image_url: `${ABOUT}/day-train.webp` },
      { time: "08:00", label: "Recover", image_url: `${ABOUT}/day-recover.webp` },
      { time: "08:30", label: "Coffee & breakfast", image_url: `${ABOUT}/day-coffee.webp` },
      { time: "09:00", label: "Work & meet", image_url: `${ABOUT}/day-work.webp` },
      { time: "18:00", label: "Community class", image_url: `${ABOUT}/day-community.webp` },
      { time: "19:30", label: "Social & dinner", image_url: `${ABOUT}/day-social.webp` },
    ],
  },
  cta: { title: "Your new habit starts here.", label: "Join NUHABIT", href: "/join" },
};

export const VENUE: VenueContent = {
  kicker: "The Space",
  title: "Train, recover and refuel on one floor.",
  text: "Our home is Pasaraya Blok M in South Jakarta: a training floor, a recovery area, a café and a place to work, so you can do it all in one trip.",
  image_url: `${ABOUT}/space-hero.webp`,
  zones: [
    {
      title: "The training floor",
      text: "Built around the fundamentals: strength, endurance and hybrid performance. A running track, turf lanes, racks and conditioning machines for open gym, classes and personal training.",
      image_url: `${ABOUT}/space-training.webp`,
    },
    {
      title: "Recovery",
      text: "Recovery has its own space here, away from the gym floor. Sauna and cold plunge sessions to reset after training or before your day.",
      image_url: `${ABOUT}/space-recovery.webp`,
    },
    { title: "Changing rooms", text: "Showers and lockers so you can go straight from a session to work or dinner.", image_url: `${ABOUT}/space-changing.webp` },
    {
      title: "Fuel",
      text: "Coffee, breakfast and shakes in the morning, high-protein meals at lunch, snacks and grab-and-go in the afternoon, dinner in the evening.",
      image_url: `${ABOUT}/space-fuel.webp`,
    },
    { title: "Work & lounge", text: "Tables and a quiet corner to take a call or a meeting between sessions.", image_url: `${ABOUT}/space-work.webp` },
  ],
  gallery: photos(
    `${ABOUT}/space-gallery-1.webp`,
    `${ABOUT}/space-turf.webp`,
    `${ABOUT}/space-gallery-2.webp`,
    `${ABOUT}/space-gallery-3.webp`,
    `${ABOUT}/space-gallery-4.webp`,
    `${ABOUT}/space-gallery-5.webp`,
  ),
};

export const LANDING: LandingContent = {
  hero: { title: "NEW HABIT STARTS HERE.", image_url: `${HOME}/hero.webp` },
  intro: {
    kicker: "Not your ordinary gym",
    title: "More Than a Workout.",
    lead: "NUHABIT is a performance lab designed around the way you live, move and work.",
    text: [
      "At NUHABIT, we believe fitness is more than just a workout — it's a way of life. Bringing together coached hybrid training, intentional recovery, functional spaces and a like-minded community, we create an environment where building healthier, stronger and more sustainable habits becomes part of your everyday routine.",
      "From performance-driven training and personalised coaching to dedicated recovery facilities, nutritious food and spaces designed for work and connection, every element of NUHABIT is built around the way you live, move and grow.",
      "Whether you're starting from zero, rediscovering your motivation or pushing for your next personal best, we're here to support every stage of your journey. It's not about being the best from day one, but about showing up, staying consistent and becoming a better version of yourself.\nThis is where performance meets purpose. This is where better habits begin.",
    ].join("\n\n"),
    cta_label: "Get to know us",
    cta_href: "/brand",
    image_url: `${HOME}/intro-gym.webp`,
  },
  approach: {
    title: "The NUHABIT Approach",
    items: [
      {
        title: "Performance",
        lead: "Built to Perform.",
        text: "Purpose-driven training that challenges you at every level. From personal training to coach-led hybrid classes, every session is designed to help you move forward.",
        link_label: "Explore Training",
        link_href: "/training",
        image_url: `${HOME}/approach-performance.webp`,
      },
      {
        title: "Recovery",
        lead: "Reset. Recharge. Repeat.",
        text: "Recovery is part of the process. Make time for sauna sessions, cold plunges and intentional recovery before getting back to your day.",
        link_label: "Explore Training",
        link_href: "/training",
        image_url: `${HOME}/approach-group.webp`,
      },
      {
        title: "Community",
        lead: "Better Together.",
        text: "Surround yourself with people who show up, push forward and grow together. From group classes to sporting events, find your people and make consistency a habit.",
        link_label: "Explore Training",
        link_href: "/training",
        image_url: `${HOME}/approach-cold-plunge.webp`,
      },
    ],
  },
  routine: { line_1: "Change Your Routine.", line_2: "Change Your Game.", image_url: `${HOME}/routine-bg.webp` },
  training: {
    kicker: "Train With Purpose.",
    items: [
      {
        title: "Hybrid Training",
        text: "Build strength, endurance and overall fitness through structured, coach-led training.",
        image_url: `${HOME}/training-hybrid.webp`,
        link_label: "Explore Training",
        link_href: "/training",
      },
      {
        title: "Personal Training",
        text: "One-to-one sessions with a coach who plans around your goals, your schedule and your progress.",
        image_url: `${HOME}/training-personal.webp`,
        link_label: "Meet the coaches",
        link_href: "/training/coaches",
      },
      {
        title: "Performance Classes",
        text: "Coach-led group classes built on an 8-week block, with a baseline test at the start and a race simulation at the end.",
        image_url: `${HOME}/training-classes.webp`,
        link_label: "See the timetable",
        link_href: "/training/timetable",
      },
      {
        title: "All Fitness Levels",
        text: "New to training or getting ready to race, every class scales to where you are. A coach sets your baseline on a free trial.",
        image_url: `${HOME}/training-levels.webp`,
        link_label: "Book a free trial",
        link_href: "/#trial",
      },
    ],
  },
  facilities: {
    title: "Lifestyle & Facilities",
    items: [
      { title: "Sauna", text: "Slow down and unwind.", image_url: `${HOME}/facility-sauna.webp` },
      { title: "Shower Hub", text: "Refresh and get back to your day.", image_url: `${HOME}/facility-shower.webp` },
      { title: "Cold Plunge", text: "Reset and recharge.", image_url: `${HOME}/facility-sauna.webp` },
      { title: "The Workspace", text: "Catch up on work, take a meeting or stay productive between sessions.", image_url: `${HOME}/facility-workspace.webp` },
    ],
  },
  community: {
    title: "Find Your People.",
    lead: "Training is personal. Progress is shared.",
    text: "NUHABIT is home to people who believe in showing up, getting better and enjoying the process. Through community workouts, sporting events and shared experiences, we're building something bigger than fitness.",
    cta_label: "Be part of the movement",
    image_url: `${HOME}/community.webp`,
  },
  location: { title: "Location" },
  socials: { title: "Socials", photos: photos(`${HOME}/socials-1.webp`, `${HOME}/socials-2.webp`) },
};
