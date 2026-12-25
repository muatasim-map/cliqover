'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { SERVICE_PAGE } from '@/lib/site';
import ServiceMedia, { type ServiceMediaConfig } from '@/components/ui/ServiceMedia';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ServiceItem {
  num: string;
  title: string;
  description: string;
  tags: string[];
  link?: { href: string; label: string };
  media: ServiceMediaConfig;
}

const SERVICES: ServiceItem[] = [
  {
    num: '01',
    title: 'Growth Marketing',
    description:
      'Find the right audience, capture their attention and turn it into meaningful business growth.',
    tags: [
      'SEO & GEO',
      'Performance Marketing',
      'Social Media',
      'Paid Advertising',
      'Content Marketing',
      'Email Marketing',
      'B2B Lead Generation',
    ],
    media: {
      kind: 'image',
      src: '/images/services/digital-marketing.jpg',
      compactSrc: '/images/services/digital-marketing-640.webp',
      alt: 'Illustrative marketing growth curve and audience signal graphic',
    },
  },
  {
    num: '02',
    title: 'Websites & Apps',
    description:
      'Websites, applications and custom software. Designed around your business and built from scratch.',
    tags: [
      'Creative Websites',
      'Web Applications',
      'Mobile Apps',
      'Custom Software',
      'E-commerce',
      'CMS',
      'API Integrations',
    ],
    link: { href: SERVICE_PAGE, label: 'See websites and apps' },
    media: {
      kind: 'image',
      src: '/images/services/digital-development.jpg',
      compactSrc: '/images/services/digital-development-640.webp',
      alt: 'Illustrative modular software and web application interface graphic',
    },
  },
  {
    num: '03',
    title: 'Creative & Design',
    description:
      'Distinctive brands, thoughtful interfaces and creative experiences that people remember.',
    tags: [
      'Branding',
      'Visual Identity',
      'UI/UX Design',
      'Art Direction',
      'Graphic Design',
      'Motion Design',
      'AI Video',
    ],
    media: {
      kind: 'image',
      src: '/images/services/creative-design.jpg',
      compactSrc: '/images/services/creative-design-640.webp',
      alt: 'Illustrative editorial brand geometry and visual system composition',
    },
  },
  {
    num: '04',
    title: 'AI & Automation',
    description:
      'Intelligent systems that connect your business, simplify workflows and make everyday work more efficient.',
    tags: [
      'AI Solutions',
      'AI Agents',
      'Workflow Automation',
      'CRM',
      'Odoo',
      'HubSpot',
      'Zoho',
      'ERP Integrations',
    ],
    media: {
      kind: 'image',
      src: '/images/services/ai-automation.jpg',
      compactSrc: '/images/services/ai-automation-640.webp',
      alt: 'Illustrative connected workflow and AI automation pipeline graphic',
    },
  },
];

/** capabilities (S03): Four sticky stacking service cards enhanced with multilayer inner parallax & kinetic entrances */
export default function Capabilities() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const section = sectionRef.current;
      if (!section) return;

      // Stretch-and-settle entrance (transform only: a changing font weight redraws the heading on every frame) for "What we do." synced with the Living Ribbon arrival
      const titleInner = section.querySelector<HTMLElement>('.capabilities__title-inner');
      const lead = section.querySelector<HTMLElement>('.capabilities__lead');

      if (titleInner) {
        gsap.fromTo(
          titleInner,
          { scaleX: 0.9, scaleY: 1.12, yPercent: 34, transformOrigin: '0% 100%' },
          {
            scaleX: 1,
            scaleY: 1,
            yPercent: 0,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 90%',
              end: 'top 38%',
              scrub: 0.55,
            },
          }
        );
      }

      if (lead) {
        gsap.fromTo(
          lead,
          { y: 20, opacity: 0.3 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              end: 'top 46%',
              scrub: 0.5,
            },
          }
        );
      }

      // Per-card multilayer inner choreography (strictly decoupled from outer li.service sticky scale/shade!)
      const cards = gsap.utils.toArray<HTMLElement>('.capabilities__deck > .service', section);
      cards.forEach((card, index) => {
        const mediaImg = card.querySelector<HTMLElement>('.service__media img, .service__media video');
        const mediaFrame = card.querySelector<HTMLElement>('.service__media-parallax');
        const num = card.querySelector<HTMLElement>('.service__num');
        const title = card.querySelector<HTMLElement>('.service__title');
        const desc = card.querySelector<HTMLElement>('.service__line');
        const tags = gsap.utils.toArray<HTMLElement>('.service__tags > li', card);

        // Subtle inner artwork zoom & gentle vertical parallax drift (Card 04 uses gentle scale so side text stays unclipped)
        const isAiCard = card.dataset.service === 'ai-automation';
        if (mediaImg) {
          gsap.fromTo(
            mediaImg,
            isAiCard ? { scale: 1, yPercent: 0 } : { scale: 1.12, xPercent: index % 2 ? 2 : -2, yPercent: 3 },
            {
              scale: isAiCard ? 1 : 1.045,
              xPercent: 0,
              yPercent: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.45,
              },
            }
          );
        }

        // Restrained perspective settle on the inner media frame as the card arrives
        if (mediaFrame) {
          gsap.fromTo(
            mediaFrame,
            { rotateY: index % 2 ? 5 : -5, rotateX: 3, y: 18, transformOrigin: index % 2 ? '85% 50%' : '15% 50%' },
            {
              rotateY: 0,
              rotateX: 0,
              y: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                end: 'top 28%',
                scrub: 0.5,
              },
            }
          );
        }

        // The picture lands with the hero's bounce
        const stage = card.querySelector<HTMLElement>('.service__media-stage');
        if (stage) {
          gsap.fromTo(
            stage,
            { scale: 0.955 },
            {
              scale: 1,
              duration: 1.3,
              ease: 'elastic.out(1, 0.5)',
              scrollTrigger: { trigger: stage, start: 'top 80%', toggleActions: 'play none none reverse' },
            }
          );
        }

        // Staggered heading, description & capability tag reveals
        const textTargets = [num, title, desc].filter((el): el is HTMLElement => Boolean(el));
        if (textTargets.length > 0) {
          gsap.fromTo(
            textTargets,
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              stagger: 0.07,
              ease: 'back.out(1.9)',
              scrollTrigger: {
                trigger: card,
                start: 'top 82%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }

        if (tags.length > 0) {
          gsap.fromTo(
            tags,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.035,
              ease: 'back.out(2.4)',
              scrollTrigger: {
                trigger: card,
                start: 'top 76%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      });
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="capabilities" data-8b-section="capabilities" aria-labelledby="capabilities-title">
      <div className="capabilities__head">
        <h2 className="m-text-3" id="capabilities-title" data-8b-motion="rise">
          <span className="capabilities__title-inner">What we do</span>
          <span className="m-dot" aria-hidden="true" />
        </h2>
        <p className="m-text-5 capabilities__lead">We make the first click count.</p>
      </div>
      <ol className="capabilities__deck" data-8b-items=":scope > .service" data-8b-fixed="4">
        {SERVICES.map((service) => (
          <li
            key={service.title}
            className="service m-surface"
            data-service={service.num === '04' ? 'ai-automation' : undefined}
          >
            <div className="service__text">
              <span className="m-text-6 service__num" aria-hidden="true">
                {service.num} / 04
              </span>
              <h3 className="m-text-4 service__title">{service.title}</h3>
              <p className="m-text-5 service__line">{service.description}</p>
              {service.link && (
                <a className="m-link service__more" href={service.link.href}>
                  <span className="m-link__label">{service.link.label}</span>
                  <svg className="m-link__arrow" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
                  </svg>
                </a>
              )}
              <ul className="service__tags" data-8b-items=":scope > li">
                {service.tags.map((tag) => (
                  <li key={tag} className="m-badge">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            <div className="service__media-stage">
              <div className="service__media-parallax">
                <ServiceMedia media={service.media} />
              </div>
            </div>{" "}
            <span className="service__shade" aria-hidden="true" />
          </li>
        ))}
      </ol>
    </section>
  );
}
