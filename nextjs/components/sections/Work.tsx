import PortfolioCover from '@/components/ui/PortfolioCover';
import WorkAtmosphere from '@/components/ui/WorkAtmosphere';
import WorkTitle from '@/components/ui/WorkTitle';
import { PORTFOLIO_PROJECTS } from '@/lib/portfolio-projects';

/** work (S04): selected work: seven bespoke living portfolio covers on a horizontal track (animation: scene:work) */
export default function Work() {
  return (
    <section id="work" data-8b-section="work" aria-labelledby="work-title">
      <div className="work__plate" aria-hidden="true" />
      <div className="work__stage">
        <WorkAtmosphere />
        <div className="work__head">
          <WorkTitle />
          <p className="m-text-5 work__lead">
            <span className="work__lead-muted">Your imagination.</span>
            <span className="work__lead-strong">Our execution.</span>
          </p>
        </div>
        <div className="work__window">
          <ul className="work__track" data-8b-items=":scope > .case" data-8b-fixed={PORTFOLIO_PROJECTS.length}>
            {PORTFOLIO_PROJECTS.map((project) => (
              <li key={project.id} className="case">
                <a
                  className="case__link"
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${project.name} — ${project.category}`}
                >
                  <div className="case__media">
                    <div className="case__img">
                      <PortfolioCover slug={project.slug} />
                    </div>
                    <span className="case__sheen" aria-hidden="true" />
                  </div>{" "}
                  <span className="m-badge case__tag">{project.category}</span>{" "}
                  <div className="case__text">
                    <h3 className="m-text-4 case__name">{project.name}</h3>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="work__progress" aria-hidden="true">
          <span className="work__progress-fill" />
          <span className="work__bead" />
        </div>
      </div>
    </section>
  );
}
