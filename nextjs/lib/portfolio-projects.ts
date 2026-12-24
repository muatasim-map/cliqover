/**
 * Every project on the site. The homepage and the website and app page both read this list.
 * To add one: put a desktop and a phone screenshot in public/images/portfolio-lab/projects/ and add an entry below,
 * desktop first. Its cover is made from those two pictures; `background` sets the colour behind them.
 */
export interface PortfolioProjectMeta {
  slug: string;
  id: string;
  name: string;
  category: string;
  url: string;
  /** 'live' for a launched product, 'concept' for a demo. Live projects come first on the website and app page. */
  status: 'live' | 'concept';
  background?: string;
  directionNote?: string;
  sources: { src: string; alt: string }[];
}

export const PORTFOLIO_PROJECTS: PortfolioProjectMeta[] = [
  {
    slug: 'district1',
    id: 'P01',
    name: 'District1',
    category: 'Sports Tech · Booking App',
    url: 'https://district1-demo1.vercel.app/',
    status: 'concept',
    directionNote:
      'Tactical Split-Stage (Approved Benchmark): #080A09 obsidian court grid, authentic stadium aerial plane, and bleed-cropped Graphite Titanium phone with live #C5FF41 booking flow on hover.',
    sources: [
      { src: '/images/portfolio-lab/district1/desktop-home.png', alt: 'District 1 desktop home' },
      { src: '/images/portfolio-lab/district1/desktop-court.png', alt: 'District 1 court map' },
      { src: '/images/portfolio-lab/district1/mobile-court.png', alt: 'District 1 mobile booking' },
    ],
  },
  {
    slug: 'arkan',
    id: 'P02',
    name: 'Arkan Tech',
    category: 'Industrial · Engineering',
    url: 'https://arkandemo.vercel.app/',
    status: 'concept',
    directionNote:
      'Industrial Monumentality: Deep #050A12 navy, #3CA8E0 industrial cyan, left telemetry rail, angled frameless blueprint web canvas, and live hover preview.',
    sources: [
      { src: '/images/portfolio-lab/projects/arkan-desktop.png', alt: 'Arkan desktop' },
      { src: '/images/portfolio-lab/projects/arkan-mobile.png', alt: 'Arkan mobile' },
    ],
  },
  {
    slug: 'precisign',
    id: 'P03',
    name: 'PreciSign',
    category: 'Enterprise SaaS · E-Sign',
    url: 'https://precisign-showcase.vercel.app/',
    status: 'concept',
    directionNote:
      'Paper to Digital: #0E1D2C petrol navy stage pairing a tactile approval document with an animated #075C70 vector signature path and elevated SaaS dashboard.',
    sources: [
      { src: '/images/portfolio-lab/projects/precisign-desktop.png', alt: 'PreciSign desktop' },
      { src: '/images/portfolio-lab/projects/precisign-mobile.png', alt: 'PreciSign mobile' },
    ],
  },
  {
    slug: 'azmeel',
    id: 'P04',
    name: 'Azmeel Travels',
    category: 'Luxury Aviation · Travel',
    url: 'https://azmeel-demowebsite.vercel.app/',
    status: 'concept',
    directionNote:
      'Above the Clouds: #0C1F44 aviation navy & #EFE6D8 warm sand horizon, cabin-window hero framing, and layered mobile travel view.',
    sources: [
      { src: '/images/portfolio-lab/projects/azmeel-desktop.png', alt: 'Azmeel desktop' },
      { src: '/images/portfolio-lab/projects/azmeel-mobile.png', alt: 'Azmeel mobile' },
    ],
  },
  {
    slug: 'deenflix',
    id: 'P05',
    name: 'Deenflix',
    category: 'Streaming · Entertainment',
    url: 'https://deenflixdemo1.vercel.app/',
    status: 'concept',
    directionNote:
      'The Cinema Wall: #080808 obsidian theater with #E50914 ambient glow, widescreen streaming wall, mobile app rail, and live hover preview.',
    sources: [
      { src: '/images/portfolio-lab/projects/deenflix-desktop.png', alt: 'Deenflix desktop' },
      { src: '/images/portfolio-lab/projects/deenflix-mobile.png', alt: 'Deenflix mobile' },
    ],
  },
  {
    slug: 'blindbuy',
    id: 'P06',
    name: 'Blind Buy',
    category: 'Brand & Web Experience',
    url: 'https://blind-buy-landingpage.vercel.app/',
    status: 'concept',
    directionNote:
      'The Unknown: #151515 charcoal canvas with #FFA63D / #FF0000 editorial geometry, frameless hero showcase, and opposing parallax mobile strip.',
    sources: [
      { src: '/images/portfolio-lab/projects/blindbuy-desktop.png', alt: 'Blind Buy desktop' },
      { src: '/images/portfolio-lab/projects/blindbuy-mobile.png', alt: 'Blind Buy mobile' },
    ],
  },
  {
    slug: 'sehrifinder',
    id: 'P07',
    name: 'Sehri Finder',
    category: 'Community · Discovery',
    url: 'https://www.sehrifinder.com/',
    status: 'live',
    directionNote:
      'Before Dawn: #0A2E23 deep emerald & #D4AF35 warm gold pre-dawn atmosphere centering the mobile community discovery interface.',
    sources: [
      { src: '/images/portfolio-lab/projects/sehri-desktop.png', alt: 'Sehri Finder desktop' },
      { src: '/images/portfolio-lab/projects/sehri-mobile.png', alt: 'Sehri Finder mobile' },
    ],
  },
];
