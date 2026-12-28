const unsplash = (id: string, width = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

export const site = {
  name: "Gairigaun Eco Regency",
  shortName: "Gairigaun",
  tagline: "Reconnecting Nature",
  phone: "+977 9851040635",
  phoneHref: "tel:+9779851040635",
  email: "stay@gairigaun.com",
  address: "Chandragiri Municipality, Ward 1, Kathmandu",
  locality: "Chandragiri, Kathmandu",
  whatsappNumber: "9779851040635",
  whatsappUrl: "https://wa.me/9779851040635",
  instagram: "@gairigaunecoregency",
  hours: "Every day · 7:00 AM – 9:00 PM",
  coordinates: { lat: 27.710247, lng: 85.228269 },
  directionsUrl:
    "https://share.google/hw2hgG9KFDfwn7Buu",
  mapEmbedUrl: "https://www.google.com/maps?q=Gairigaun+Eco+Regency+Chandragiri&output=embed",
};

export function whatsappUrl(message: string): string {
  return `${site.whatsappUrl}?text=${encodeURIComponent(message)}`;
}

export const navLinks = [
  { label: "Villas", href: "#villas" },
  { label: "Packages", href: "#packages" },
  { label: "Events", href: "#events" },
  { label: "Gallery", href: "#gallery" },
  { label: "Journal", href: "#journal" },
  { label: "Reviews", href: "#reviews" },
  { label: "Visit", href: "#visit" },
];

export const heroImage = "/images/banner_1.jpg";
export const introImage = unsplash("photo-1544735716-392fe2489ffa", 1200);
export const storyImageSmall = unsplash("photo-1441974231531-c6227db76b6e", 800);

export const introFacts = [
  { value: "20 min", label: "From Kathmandu's Ring Road" },
  { value: "1,520 m", label: "Fresh air above the valley" },
  { value: "3", label: "Private garden villas" },
  { value: "100%", label: "Garden-to-table produce" },
];

export type Villa = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  rate: number;
  sleeps: number;
  image: string;
  badge?: string;
};

export const villas: Villa[] = [
  {
    id: "garden-villa",
    name: "Garden Villa",
    tagline: "Wrapped in greenery",
    description:
      "A warm one-bedroom villa opening straight onto the kitchen garden, with a private veranda for slow mornings and tea among the flowers.",
    details: ["1 Bedroom", "Garden view", "Private veranda"],
    rate: 7500,
    sleeps: 2,
    image: unsplash("photo-1449158743715-0a90ebb6d2d8", 1200),
    badge: "Couple's favourite",
  },
  {
    id: "ridge-view-villa",
    name: "Ridge View Villa",
    tagline: "Sunrise over the valley",
    description:
      "Set on the upper terrace with wide windows and a timber deck that looks across the valley — made for long views and unhurried evenings.",
    details: ["2 Bedrooms", "Ridge view", "Sunrise deck"],
    rate: 9500,
    sleeps: 4,
    image: unsplash("photo-1470770841072-f978cf4d019e", 1200),
    badge: "Best view",
  },
  {
    id: "family-villa",
    name: "Family Villa",
    tagline: "Room for everyone",
    description:
      "Our spacious three-bedroom villa with a private lawn, indoor-outdoor dining and plenty of room for children to roam and families to gather.",
    details: ["3 Bedrooms", "Private lawn", "Family dining"],
    rate: 14000,
    sleeps: 6,
    image: unsplash("photo-1580587771525-78b9dba3b914", 1200),
    badge: "Family",
  },
];

export type Package = {
  id: string;
  name: string;
  price: number;
  unit: string;
  perPerson: boolean;
  description: string;
  inclusions: string[];
  image: string;
  badge?: string;
  active: boolean;
};

export const defaultPackages: Package[] = [
  {
    id: "weekend-unwind",
    name: "Weekend Unwind",
    price: 12500,
    unit: "for two · 2 nights",
    perPerson: false,
    description:
      "A restorative weekend in a Garden Villa — slow mornings, a guided village walk and an evening under the stars by the bonfire.",
    inclusions: [
      "2 nights in a Garden Villa",
      "Breakfast & garden dinner",
      "Evening bonfire with tea",
      "Guided village walk",
    ],
    image: unsplash("photo-1475483768296-6163e08872a1", 900),
    badge: "Weekend favourite",
    active: true,
  },
  {
    id: "team-offsite-day",
    name: "Team Offsite Day",
    price: 3200,
    unit: "per person · day retreat",
    perPerson: true,
    description:
      "Swap the boardroom for the garden. A full day of focused work and fresh air, with a quiet meeting space and meals from our kitchen.",
    inclusions: [
      "Garden boardroom for the day",
      "Farm-to-table lunch & tea breaks",
      "Facilitated team activities",
      "Projector, Wi-Fi & flip charts",
    ],
    image: unsplash("photo-1464366400600-7168b8af9bc3", 900),
    badge: "For teams 8–40",
    active: true,
  },
  {
    id: "family-day-out",
    name: "Family Day Out",
    price: 2500,
    unit: "per person · full day",
    perPerson: true,
    description:
      "A day in the hills for all ages — lawns to run on, a nature trail to explore and a long lunch that nobody has to cook.",
    inclusions: [
      "Full-day access to lawns & pool",
      "Lunch from the garden kitchen",
      "Nature trail for all ages",
      "Kids' games & bonfire snacks",
    ],
    image: unsplash("photo-1566073771259-6a8506099945", 900),
    badge: "All ages",
    active: true,
  },
];

export const packages = defaultPackages;

export const eventTypes = [
  "Private celebration",
  "Corporate offsite & team day",
  "Wedding & reception",
  "Birthday & family gathering",
  "School / community group",
  "Other",
];

export type EventItem = {
  id: string;
  date: string;
  title: string;
  time: string;
  category: string;
  description: string;
  price?: string;
  image: string;
  enquiryType: string;
};

export const events: EventItem[] = [
  {
    id: "new-year-bonfire-brunch",
    date: "2027-01-01",
    title: "New Year Bonfire Brunch",
    time: "11:00 AM – 4:00 PM",
    category: "Festival",
    description:
      "Welcome the new year slowly with a long garden brunch, warming bonfire and live acoustic music across the lawns.",
    price: "NPR 2,500 / guest",
    image: unsplash("photo-1475483768296-6163e08872a1", 900),
    enquiryType: "Private celebration",
  },
  {
    id: "valentines-garden-dinner",
    date: "2027-02-14",
    title: "Valentine's Garden Dinner",
    time: "6:00 PM – 10:00 PM",
    category: "Dining",
    description:
      "A candlelit table for two in the garden, a five-course seasonal menu and a quiet corner of the hills to yourselves.",
    price: "NPR 3,500 / couple",
    image: unsplash("photo-1519225421980-715cb0215aed", 900),
    enquiryType: "Private celebration",
  },
  {
    id: "holi-garden-colour-fest",
    date: "2027-03-13",
    title: "Holi Garden Colour Fest",
    time: "10:00 AM – 3:00 PM",
    category: "Festival",
    description:
      "Celebrate spring with natural colours, dhol music, festive food and plenty of space for the whole family to play.",
    price: "NPR 1,800 / guest",
    image: unsplash("photo-1530103862676-de8c9debad1d", 900),
    enquiryType: "Community / cultural event",
  },
  {
    id: "baisakh-garden-feast",
    date: "2027-04-14",
    title: "Baisakh Garden Feast",
    time: "12:00 PM – 5:00 PM",
    category: "Dining",
    description:
      "A Nepali New Year feast under the trees — traditional dishes, music and a toast to the season ahead.",
    price: "NPR 2,200 / guest",
    image: unsplash("photo-1464366400600-7168b8af9bc3", 900),
    enquiryType: "Private celebration",
  },
  {
    id: "summer-acoustic-evening",
    date: "2027-05-01",
    title: "Summer Acoustic Evening",
    time: "5:30 PM – 9:00 PM",
    category: "Music",
    description:
      "An open-air evening of acoustic sets, wood-fired bites and sunset views from the ridge lawn.",
    price: "NPR 1,500 / guest",
    image: unsplash("photo-1470229722913-7c0e2dbbafd3", 900),
    enquiryType: "Community / cultural event",
  },
];

export type GalleryCategory = "stay" | "nature" | "events" | "video";

export type GalleryItem = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: GalleryCategory;
  span?: "wide" | "tall";
  videoSrc?: string;
  poster?: string;
};

export const galleryItems: GalleryItem[] = [
  {
    id: "garden-villa",
    src: villas[0].image,
    alt: "A timber garden villa surrounded by trees",
    caption: "Garden Villa in the afternoon light",
    category: "stay",
    span: "wide",
  },
  {
    id: "ridge-view-villa",
    src: villas[1].image,
    alt: "A lakeside ridge villa beneath mountains at dawn",
    caption: "Ridge View Villa — first light",
    category: "stay",
  },
  {
    id: "family-villa",
    src: villas[2].image,
    alt: "A spacious family villa with a private pool and lawn",
    caption: "Family Villa & private lawn",
    category: "stay",
  },
  {
    id: "villa-bedroom",
    src: unsplash("photo-1611892440504-42a792e24d32", 1000),
    alt: "Warm timber bedroom with garden views",
    caption: "Slow mornings in the villa",
    category: "stay",
  },
  {
    id: "ridge-mist",
    src: heroImage,
    alt: "Mist drifting over green Himalayan foothills",
    caption: "Mist lifting off the ridge",
    category: "nature",
    span: "wide",
  },
  {
    id: "forest-path",
    src: unsplash("photo-1523712999610-f77fbcfc3843", 1000),
    alt: "Sunlight filtering through a tall forest",
    caption: "The forest trail above the village",
    category: "nature",
    span: "tall",
  },
  {
    id: "garden-walk",
    src: unsplash("photo-1585320806297-9794b3e4eeae", 1000),
    alt: "A rose-lined garden path in full bloom",
    caption: "The rose walk in June",
    category: "nature",
  },
  {
    id: "old-tree",
    src: unsplash("photo-1518495973542-4542c06a5843", 1000),
    alt: "An ancient tree canopy lit by sunbeams",
    caption: "Under the old garden tree",
    category: "nature",
  },
  {
    id: "garden-table",
    src: unsplash("photo-1519225421980-715cb0215aed", 1000),
    alt: "A candlelit garden table set for a celebration",
    caption: "Garden dinner for two",
    category: "events",
  },
  {
    id: "tented-feast",
    src: unsplash("photo-1464366400600-7168b8af9bc3", 1000),
    alt: "A long banquet table under a garden marquee",
    caption: "A long-table celebration",
    category: "events",
    span: "wide",
  },
  {
    id: "bonfire-night",
    src: unsplash("photo-1475483768296-6163e08872a1", 1000),
    alt: "Friends gathered around a bonfire at night",
    caption: "Bonfire evenings",
    category: "events",
  },
  {
    id: "garden-bloom-video",
    src: publicAsset("/media/garden-bloom-poster.jpg"),
    alt: "A red flower blooming in the garden",
    caption: "Garden in bloom — short film",
    category: "video",
    videoSrc: "/media/garden-bloom.mp4",
    poster: publicAsset("/media/garden-bloom-poster.jpg"),
  },
  {
    id: "river-reel-video",
    src: publicAsset("/media/gairigaun-reel-poster.jpg"),
    alt: "Aerial view of clear river water rushing over rocks",
    caption: "Where the water runs wild — nature reel",
    category: "video",
    videoSrc: "/media/gairigaun-reel.mp4",
    poster: publicAsset("/media/gairigaun-reel-poster.jpg"),
  },
];

function publicAsset(path: string): string {
  return path;
}

export type JournalPost = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  body: string[];
};

export const journalPosts: JournalPost[] = [
  {
    id: "slow-mornings",
    title: "Slow mornings at the foot of Chandragiri",
    excerpt:
      "Mist in the garden, tea picked at dawn, and the unhurried art of waking up without an alarm.",
    category: "Slow Living",
    date: "18 Nov 2026",
    readTime: "5 min read",
    image: unsplash("photo-1533089860892-a7c6f0a88666", 1000),
    body: [
      "The first light reaches the garden slowly here. It catches the tops of the trees, then slips down to the veranda, and only then does the kettle go on. There is no hurry to begin the day at Gairigaun — the hills seem to set the schedule instead.",
      "Our morning ritual is simple: a flask of lemongrass tea left outside your villa door, breakfast laid out with whatever the garden gave us that week, and nowhere in particular to be. For guests who wake early, the ridge path is soft underfoot and quiet enough to hear the village below stirring.",
      "By mid-morning the mist has lifted, the birds have moved into the shade, and the day feels wide open. It is the kind of morning that makes you wonder why mornings elsewhere are so loud.",
    ],
  },
  {
    id: "garden-to-table",
    title: "From our garden to your table",
    excerpt:
      "What is growing this month, and how our kitchen turns a small harvest into long, generous meals.",
    category: "Kitchen",
    date: "04 Nov 2026",
    readTime: "4 min read",
    image: unsplash("photo-1466692476868-aef1dfb1e735", 1000),
    body: [
      "Our kitchen is deliberately small. Menus are written each morning after a walk through the garden beds, which means what reaches your plate is often picked the same day — sometimes the same hour.",
      "This season the beds are full of mustard greens, coriander, radish, tomatoes and the last of the beans. Our cook pairs them with local rice, lentils, ginger from the market and fresh curd, cooking over wood and serving everything family-style.",
      "Nothing is wasted: trimmings go to the compost that feeds the beds, and surplus herbs are dried for the tea trays in the villas. It is a quiet loop, and it is the heart of how we cook.",
    ],
  },
  {
    id: "ridge-walk",
    title: "A ridge walk above the Kathmandu valley",
    excerpt:
      "A gentle half-day trail from our gate to a viewpoint over the valley, with birdsong all the way.",
    category: "Nature",
    date: "21 Oct 2026",
    readTime: "6 min read",
    image: unsplash("photo-1501555088652-021faa106b9b", 1000),
    body: [
      "The path begins just beyond the upper garden, where a narrow trail climbs through village terraces and into a belt of broadleaf forest. It is neither steep nor long, but it rewards an early start with soft light and the valley opening below.",
      "Along the way our guide points out the plants villagers use every day — mugwort for tea, bamboo for fencing, and the tall sal trees that shade the path. On clear mornings, the rooftops of Kathmandu seem to float in the haze far below.",
      "We usually turn back at the old resting stone, about two hours from the gate, where there is a view of the ridge and a flask of tea waiting. The walk is included for staying guests — just tell us the evening before and we will pack a basket.",
    ],
  },
];

export type Review = {
  id: string;
  name: string;
  location?: string;
  stay?: string;
  rating: number;
  quote: string;
  createdAt?: string;
};

export const seedReviews: Review[] = [
  {
    id: "seed-ananya",
    name: "Ananya Shrestha",
    location: "Kathmandu",
    stay: "Garden Villa · Nov 2026",
    rating: 5,
    quote:
      "We came for a weekend and left feeling like we had been away for a week. The garden villa, the morning mist over the valley and the warmth of the team — everything was unhurried and generous.",
  },
  {
    id: "seed-rohan",
    name: "Rohan Karki",
    location: "Lalitpur",
    stay: "Team Offsite Day · Oct 2026",
    rating: 5,
    quote:
      "Our team offsite at Gairigaun was the most productive two days we have had. The garden meeting space, the food and the quiet did more for us than any boardroom.",
  },
  {
    id: "seed-maya",
    name: "Maya Gurung",
    location: "Bhaktapur",
    stay: "Family Villa · Sep 2026",
    rating: 5,
    quote:
      "The children ran free on the lawn while we sat under the trees with tea. A perfect family day out just minutes from the city — we are already planning our next visit.",
  },
  {
    id: "seed-claire",
    name: "Claire & Daniel",
    location: "Pokhara",
    stay: "Ridge View Villa · Aug 2026",
    rating: 5,
    quote:
      "Sunrise from the deck was unforgettable. The villa was warm, thoughtful and full of small details that made us feel at home. Reconnecting with nature, exactly as promised.",
  },
];
