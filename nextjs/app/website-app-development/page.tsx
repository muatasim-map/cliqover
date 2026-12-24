import type { Metadata } from 'next';
import A from '@/components/sections/A';
import Navigation from '@/components/sections/Navigation';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';
import Motion from '@/components/Motion';
import FluidCursor from '@/components/ui/FluidCursor';
import FoldHero from '@/components/service-page/FoldHero';
import Build from '@/components/service-page/Build';
import Projects from '@/components/service-page/Projects';
import Steps from '@/components/service-page/Steps';
import s from '@/components/service-page/service-page.module.css';
import { BASE, MARKETS, SERVICE_PAGE, SITE_URL } from '@/lib/site';

const title = 'Website & App Development in Dubai and the Gulf | Cliqover';
const description =
  'Websites, online stores, web apps and mobile apps, designed and built from scratch in Dubai for businesses in the UAE, Saudi Arabia, Kuwait, Bahrain and Oman.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: SERVICE_PAGE },
  openGraph: { type: 'website', url: SERVICE_PAGE, siteName: 'Cliqover Digital', title, description },
  twitter: { card: 'summary_large_image', title, description },
};

const SERVICES = ['Creative websites', 'E-commerce', 'Web applications', 'Mobile apps', 'Custom software', 'CMS', 'API integrations'];

const url = SITE_URL + SERVICE_PAGE;
const structured = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Cliqover Digital',
      url: SITE_URL,
      logo: `${SITE_URL}/apple-touch-icon.png`,
      email: 'info@cliqover.com',
      address: { '@type': 'PostalAddress', addressLocality: BASE.city, addressCountry: BASE.country },
      sameAs: ['https://www.linkedin.com/company/cliqover/', 'https://www.instagram.com/cliqover/', 'https://youtube.com/@cliqover'],
    },
    {
      '@type': 'Service',
      '@id': `${url}#service`,
      name: 'Website and app development',
      serviceType: 'Website and app development',
      description,
      url,
      provider: { '@id': `${SITE_URL}/#organization` },
      areaServed: MARKETS.map((name) => ({ '@type': 'Country', name })),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'What we build',
        itemListElement: SERVICES.map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Website and app development', item: url },
      ],
    },
  ],
};

export default function WebsiteAppDevelopmentPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, '\\u003c') }} />
      <A />
      <Navigation base="/" />
      <main id="main" className={s.main}>
        <FoldHero />
        <Build />
        <Projects />
        <Steps />
        <Contact
          lead="Pick what you need and tell us how to reach you."
          services={['website', 'app', 'commerce', 'software', 'experience', 'systems']}
        />
      </main>
      <Footer base="/" />
      <Motion />
      <FluidCursor />
    </>
  );
}
