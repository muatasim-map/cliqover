import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import A from '@/components/sections/A';
import Navigation from '@/components/sections/Navigation';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';
import Motion from '@/components/Motion';
import FluidCursor from '@/components/ui/FluidCursor';
import { ABOUT_PAGE } from '@/lib/site';
import s from './about.module.css';

const title = 'About us | Cliqover, Growth Agency in Dubai';
const description = 'Meet the people behind Cliqover: marketing, websites, development, design and AI in one growth team in Dubai.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: ABOUT_PAGE },
  openGraph: { type: 'website', url: ABOUT_PAGE, siteName: 'Cliqover Digital', title, description },
  twitter: { card: 'summary_large_image', title, description },
};

/** `fold` picks a different part of the liquid picture for each portrait. */
const TEAM = [
  { name: 'Salahudeen', initials: 'S', role: 'Growth & Performance Marketing Consultant', line: 'Plans the campaigns that bring in customers.', fold: '20% 30%' },
  { name: 'Karthiketan', initials: 'K', role: 'Website Designer & WordPress Developer', line: 'Designs and builds websites that are easy to run.', fold: '75% 20%' },
  { name: 'Ajay Kumar', initials: 'AK', role: 'Marketer', line: 'Gets your business in front of the right people.', fold: '35% 80%' },
  { name: 'Muatasim Ahmed', initials: 'MA', role: 'Developer, Designer & AI Specialist', line: 'Turns ideas into products, and busywork into automation.', fold: '85% 75%' },
];

const SKILLS = ['Marketing', 'Websites', 'Apps', 'Design', 'Automation', 'AI'];

const GROWTH = [
  { verb: 'Get found', line: 'Search, social and paid campaigns that put you in front of the right people.' },
  { verb: 'Get chosen', line: 'Brands, websites and apps that make saying yes easy.' },
  { verb: 'Get further', line: 'AI and automation that take care of the routine, so you can take on more.' },
];

export default function AboutPage() {
  return (
    <>
      <A />
      <Navigation base="/" />
      <main id="main">
        <section className={s.hero} id="about" data-8b-section="about" aria-labelledby="about-title">
          <div className={s.sphere} aria-hidden="true"><i /></div>
          <h1 className={s.title} id="about-title">
            We&apos;re here to help you <span className={s.grow}>grow.</span>
          </h1>
          <div className={s.intro}>
            <p className={`m-text-5 ${s.lead}`}>
              Cliqover is a growth agency in Dubai. Marketing, design, development and AI sit in one small team, so the people who plan your growth work side by side with the people who build it.
            </p>
            <a className="m-btn" href="#team"><span className="m-btn__label">Meet the team</span></a>
          </div>
        </section>

        <div className={s.band} aria-hidden="true">
          <div className={s.belt}>
            {[0, 1, 2, 3].map((copy) => (
              <span key={copy}>{SKILLS.map((skill) => <b key={skill}>{skill}<i /></b>)}</span>
            ))}
          </div>
        </div>

        <section className={s.team} id="team" data-8b-section="team" aria-labelledby="team-title">
          <h2 className={s.heading} id="team-title">Four people. One goal<span className="m-dot" aria-hidden="true" /></h2>
          <ul className={s.people}>
            {TEAM.map((person) => (
              <li key={person.name} className={s.person} style={{ '--fold': person.fold } as CSSProperties}>
                <span className={s.initials} aria-hidden="true">{person.initials}</span>
                <div className={s.card}>
                  <h3 className={s.name}>{person.name}</h3>
                  <p className={s.role}>{person.role}</p>
                  <p className={s.line}>{person.line}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.growth} data-8b-section="growth" aria-labelledby="growth-title">
          <h2 className={s.heading} id="growth-title">How we grow you<span className="m-dot" aria-hidden="true" /></h2>
          <ol className={s.steps}>
            {GROWTH.map((step) => (
              <li key={step.verb} className={s.step}>
                <h3>{step.verb}</h3>
                <p>{step.line}</p>
              </li>
            ))}
          </ol>
        </section>

        <Contact />
      </main>
      <Footer base="/" />
      <Motion />
      <FluidCursor />
    </>
  );
}
