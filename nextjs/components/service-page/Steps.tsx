import { STAGES } from '@/lib/method-stages';
import s from './service-page.module.css';

/** How a project runs: the homepage's four steps at a glance, then the free audit for people who already have a site. */
export default function Steps() {
  return (
    <section id="steps" className={s.steps} data-8b-section="steps" aria-labelledby="steps-title">
      <h2 className="m-text-3" id="steps-title">How it works<span className="m-dot" aria-hidden="true" /></h2>
      <ol>
        {STAGES.map((stage) => (
          <li key={stage.num}>
            <span className="m-text-6" aria-hidden="true">{stage.num}</span>
            <h3 className="m-text-4">{stage.name}</h3>
            <p>{stage.description}</p>
          </li>
        ))}
      </ol>
      <p className={`m-text-5 ${s.audit}`}>
        Already have a website?{' '}
        <a className="m-link" href="/labs">
          <span className="m-link__label">Check it with a free audit</span>
          <svg className="m-link__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" /></svg>
        </a>
      </p>
    </section>
  );
}
