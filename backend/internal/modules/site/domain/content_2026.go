package domain

// Defaults of the 2026 site keys: the copy and photos the site shipped with
// (Galo's Website Design 2026 for the home page, the brand deck for Our
// Story, The Space and the Training intro). Staff edits overlay them field
// by field. frontend/src/features/site/content-2026.ts holds the same copy
// as the outage fallback.

func init() {
	for key, value := range defaults2026 {
		Defaults[key] = value
	}
}

const (
	homeImg  = "/site/home"
	aboutImg = "/site/about"
)

func photos(urls ...string) []any {
	out := make([]any, len(urls))
	for i, u := range urls {
		out[i] = map[string]any{"image_url": u}
	}
	return out
}

var defaults2026 = map[string]map[string]any{
	"landing": {
		"hero": map[string]any{"title": "NEW HABIT STARTS HERE.", "image_url": homeImg + "/hero.webp"},
		"intro": map[string]any{
			"kicker": "Not your ordinary gym",
			"title":  "More Than a Workout.",
			"lead":   "NUHABIT is a performance lab designed around the way you live, move and work.",
			"text": "At NUHABIT, we believe fitness is more than just a workout — it's a way of life. Bringing together coached hybrid training, intentional recovery, functional spaces and a like-minded community, we create an environment where building healthier, stronger and more sustainable habits becomes part of your everyday routine.\n\n" +
				"From performance-driven training and personalised coaching to dedicated recovery facilities, nutritious food and spaces designed for work and connection, every element of NUHABIT is built around the way you live, move and grow.\n\n" +
				"Whether you're starting from zero, rediscovering your motivation or pushing for your next personal best, we're here to support every stage of your journey. It's not about being the best from day one, but about showing up, staying consistent and becoming a better version of yourself.\nThis is where performance meets purpose. This is where better habits begin.",
			"cta_label": "Get to know us",
			"cta_href":  "/brand",
			"image_url": homeImg + "/intro-gym.webp",
		},
		"approach": map[string]any{
			"title": "The NUHABIT Approach",
			"items": []any{
				map[string]any{"title": "Performance", "lead": "Built to Perform.", "text": "Purpose-driven training that challenges you at every level. From personal training to coach-led hybrid classes, every session is designed to help you move forward.", "link_label": "Explore Training", "link_href": "/training", "image_url": homeImg + "/approach-performance.webp"},
				map[string]any{"title": "Recovery", "lead": "Reset. Recharge. Repeat.", "text": "Recovery is part of the process. Make time for sauna sessions, cold plunges and intentional recovery before getting back to your day.", "link_label": "Explore Training", "link_href": "/training", "image_url": homeImg + "/approach-group.webp"},
				map[string]any{"title": "Community", "lead": "Better Together.", "text": "Surround yourself with people who show up, push forward and grow together. From group classes to sporting events, find your people and make consistency a habit.", "link_label": "Explore Training", "link_href": "/training", "image_url": homeImg + "/approach-cold-plunge.webp"},
			},
		},
		"routine": map[string]any{"line_1": "Change Your Routine.", "line_2": "Change Your Game.", "image_url": homeImg + "/routine-bg.webp"},
		"training": map[string]any{
			"kicker": "Train With Purpose.",
			"items": []any{
				map[string]any{"title": "Hybrid Training", "text": "Build strength, endurance and overall fitness through structured, coach-led training.", "image_url": homeImg + "/training-hybrid.webp", "link_label": "Explore Training", "link_href": "/training"},
				map[string]any{"title": "Personal Training", "text": "One-to-one sessions with a coach who plans around your goals, your schedule and your progress.", "image_url": homeImg + "/training-personal.webp", "link_label": "Meet the coaches", "link_href": "/training/coaches"},
				map[string]any{"title": "Performance Classes", "text": "Coach-led group classes built on an 8-week block, with a baseline test at the start and a race simulation at the end.", "image_url": homeImg + "/training-classes.webp", "link_label": "See the timetable", "link_href": "/training/timetable"},
				map[string]any{"title": "All Fitness Levels", "text": "New to training or getting ready to race, every class scales to where you are. A coach sets your baseline on a free trial.", "image_url": homeImg + "/training-levels.webp", "link_label": "Book a free trial", "link_href": "/#trial"},
			},
		},
		"facilities": map[string]any{
			"title": "Lifestyle & Facilities",
			"items": []any{
				map[string]any{"title": "Sauna", "text": "Slow down and unwind.", "image_url": homeImg + "/facility-sauna.webp"},
				map[string]any{"title": "Shower Hub", "text": "Refresh and get back to your day.", "image_url": homeImg + "/facility-shower.webp"},
				map[string]any{"title": "Cold Plunge", "text": "Reset and recharge.", "image_url": homeImg + "/facility-sauna.webp"},
				map[string]any{"title": "The Workspace", "text": "Catch up on work, take a meeting or stay productive between sessions.", "image_url": homeImg + "/facility-workspace.webp"},
			},
		},
		"community": map[string]any{
			"title":     "Find Your People.",
			"lead":      "Training is personal. Progress is shared.",
			"text":      "NUHABIT is home to people who believe in showing up, getting better and enjoying the process. Through community workouts, sporting events and shared experiences, we're building something bigger than fitness.",
			"cta_label": "Be part of the movement",
			"image_url": homeImg + "/community.webp",
		},
		"location": map[string]any{"title": "Location"},
		"socials":  map[string]any{"title": "Socials", "photos": photos(homeImg+"/socials-1.webp", homeImg+"/socials-2.webp")},
	},
	"footer": {
		"newsletter_title":       "Good Habit Starts With You.",
		"newsletter_placeholder": "Your email here",
		"newsletter_submit":      "Subscribe now",
		"newsletter_success":     "Thanks. You're on the list.",
		"copyright":              "2026 Copyright information goes here.",
	},
	"story": {
		"kicker":    "Our Story",
		"title":     "A better life, built through better habits.",
		"text":      "We want NUHABIT to be the place where training, recovery, community and lifestyle come together, so everyday people can build healthier lives they keep up every day.",
		"image_url": aboutImg + "/story-hero.webp",
		"shift": map[string]any{
			"kicker": "Why we started",
			"title":  "Fitness is moving from workouts to lifestyle.",
			"text":   "Strength, running, recovery, nutrition and community used to live in different places: a gym, a run club, a studio, a spa, a café. You had the choices but no single place to go. NUHABIT brings those habits under one roof.",
		},
		"habits": map[string]any{
			"kicker": "One place",
			"title":  "Four habits, one home.",
			"items": []any{
				map[string]any{"title": "Perform", "points": []any{"Strength", "Conditioning", "Hybrid training", "Personal training"}},
				map[string]any{"title": "Recover", "points": []any{"Sauna", "Cold plunge"}},
				map[string]any{"title": "Fuel", "points": []any{"Coffee", "Protein shakes", "Healthy meals"}},
				map[string]any{"title": "Connect", "points": []any{"Run club", "Events", "Community classes", "Social nights"}},
			},
		},
		"day": map[string]any{
			"kicker": "A day at NUHABIT",
			"title":  "Built around your whole day.",
			"text":   "Train before work, recover, grab breakfast, take your meetings, then come back for a class and dinner with your people.",
			"moments": []any{
				map[string]any{"time": "07:00", "label": "Train", "image_url": aboutImg + "/day-train.webp"},
				map[string]any{"time": "08:00", "label": "Recover", "image_url": aboutImg + "/day-recover.webp"},
				map[string]any{"time": "08:30", "label": "Coffee & breakfast", "image_url": aboutImg + "/day-coffee.webp"},
				map[string]any{"time": "09:00", "label": "Work & meet", "image_url": aboutImg + "/day-work.webp"},
				map[string]any{"time": "18:00", "label": "Community class", "image_url": aboutImg + "/day-community.webp"},
				map[string]any{"time": "19:30", "label": "Social & dinner", "image_url": aboutImg + "/day-social.webp"},
			},
		},
		"cta": map[string]any{"title": "Your new habit starts here.", "label": "Join NUHABIT", "href": "/join"},
	},
	"venue": {
		"kicker":    "The Space",
		"title":     "Train, recover and refuel on one floor.",
		"text":      "Our home is Pasaraya Blok M in South Jakarta: a training floor, a recovery area, a café and a place to work, so you can do it all in one trip.",
		"image_url": aboutImg + "/space-hero.webp",
		"zones": []any{
			map[string]any{"title": "The training floor", "text": "Built around the fundamentals: strength, endurance and hybrid performance. A running track, turf lanes, racks and conditioning machines for open gym, classes and personal training.", "image_url": aboutImg + "/space-training.webp"},
			map[string]any{"title": "Recovery", "text": "Recovery has its own space here, away from the gym floor. Sauna and cold plunge sessions to reset after training or before your day.", "image_url": aboutImg + "/space-recovery.webp"},
			map[string]any{"title": "Changing rooms", "text": "Showers and lockers so you can go straight from a session to work or dinner.", "image_url": aboutImg + "/space-changing.webp"},
			map[string]any{"title": "Fuel", "text": "Coffee, breakfast and shakes in the morning, high-protein meals at lunch, snacks and grab-and-go in the afternoon, dinner in the evening.", "image_url": aboutImg + "/space-fuel.webp"},
			map[string]any{"title": "Work & lounge", "text": "Tables and a quiet corner to take a call or a meeting between sessions.", "image_url": aboutImg + "/space-work.webp"},
		},
		"gallery": photos(
			aboutImg+"/space-gallery-1.webp", aboutImg+"/space-turf.webp", aboutImg+"/space-gallery-2.webp",
			aboutImg+"/space-gallery-3.webp", aboutImg+"/space-gallery-4.webp", aboutImg+"/space-gallery-5.webp",
		),
	},
	"location": {
		"name":      "Pasaraya Blok M, 3rd Floor",
		"address":   []any{"Jl. Iskandarsyah II No.2,", "RT.3/RW.1, Melawai, Kec. Kby. Baru, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12160"},
		"map_query": "Pasaraya Blok M, Jl. Iskandarsyah II No.2, Melawai, Kebayoran Baru, Jakarta Selatan",
		"map_label": "Open in Google Map",
		"kicker":    "Getting here",
		"title":     "One of South Jakarta's busiest corners.",
		"distances": []any{
			map[string]any{"place": "SCBD", "km": "3"},
			map[string]any{"place": "Kebayoran Lama", "km": "3"},
			map[string]any{"place": "Senayan", "km": "4"},
			map[string]any{"place": "Kemang", "km": "5"},
			map[string]any{"place": "Sudirman", "km": "8"},
			map[string]any{"place": "Kuningan", "km": "9"},
		},
		"entrances": []any{"Main lobby", "Menara Sentraya", "Melawai Plaza", "MRT access", "Bluebird drop-off"},
	},
	"training_intro": {
		"kicker":    "Training",
		"title":     "Performance is the engine.",
		"text":      "Strength, endurance and hybrid performance are the foundation. Formats like HYROX-based training sit on top as a way in, not the whole story.",
		"image_url": aboutImg + "/training-floor.webp",
		"portfolio": []any{"Open gym", "Strength", "Functional conditioning", "Hybrid training", "Run club", "Personal training", "Beginner & performance programs", "Race prep"},
	},
}
