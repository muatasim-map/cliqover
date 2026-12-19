import type { CSSProperties } from 'react';
import ProjectEnquiry from '@/components/ui/ProjectEnquiry';

const SOCIALS = [
  { href: 'https://www.linkedin.com/company/cliqover/', label: 'LinkedIn' },
  { href: 'https://www.instagram.com/cliqover/', label: 'Instagram' },
  { href: 'https://youtube.com/@cliqover', label: 'YouTube' },
];

/** contact (S08): Inline guided enquiry and direct contact links. */
export default function Contact() {
  return (
    <section id="contact" data-8b-section="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <h2 className="m-text-3 contact__title" id="contact-title" style={{ '--len': '10' } as CSSProperties}>
        <span className="contact__voice">Let&apos;s talk</span>
        <span className="m-dot" aria-hidden="true" />
      </h2>
      <ProjectEnquiry />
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
