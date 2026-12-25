import type { CSSProperties } from 'react';
import WishLamp from '@/components/ui/WishLamp';
import ProjectEnquiry, { type ServiceId } from '@/components/ui/ProjectEnquiry';

const SOCIALS = [
  { href: 'https://www.linkedin.com/company/cliqover/', label: 'LinkedIn' },
  { href: 'https://www.instagram.com/cliqover/', label: 'Instagram' },
  { href: 'https://youtube.com/@cliqover', label: 'YouTube' },
];

/** contact (S08): Inline guided enquiry and direct contact links. */
export default function Contact({ lead = 'Whatever you\'re planning next, let\'s talk about it.', services }: { lead?: string; /** Services to offer in the form; all of them unless given. */ services?: ServiceId[] }) {
  return (
    <section id="contact" data-8b-section="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <header className="contact__header">
        <h2 className="m-text-3 contact__title" id="contact-title" style={{ '--len': '13' } as CSSProperties}>
          <span className="contact__line"><span className="contact__voice">Let&apos;s make it</span></span>{' '}
          <span className="contact__line contact__line--dark"><span className="contact__voice">happen<span className="m-dot">.</span></span></span>
        </h2>
        <div className="contact__aside">
          <WishLamp />
          <p className="contact__lead">{lead}</p>
        </div>
      </header>
      <ProjectEnquiry services={services} />
      <div className="contact__grid">
        <div className="contact__info">
          <dl className="contact__places">
            <div>
              <dt className="m-text-6">General Enquiries</dt>
              <dd className="m-text">
                <a className="m-link-2" href="mailto:info@cliqover.com">
                  info@cliqover.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="m-text-6">Projects &amp; Collaborations</dt>
              <dd className="m-text">
                <a className="m-link-2" href="mailto:cliqover@gmail.com">
                  cliqover@gmail.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="m-text-6">Based in Dubai, UAE</dt>
              <dd className="m-text">Working with businesses worldwide.</dd>
            </div>
          </dl>

          <div className="contact__socials" aria-label="Cliqover social profiles">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                className="m-link-2"
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
