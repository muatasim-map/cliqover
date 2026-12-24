import PortfolioCover from '@/components/ui/PortfolioCover';
import { PORTFOLIO_PROJECTS } from '@/lib/portfolio-projects';
import s from './service-page.module.css';

/** The homepage's projects (lib/portfolio-projects.ts), launched ones first. */
export default function Projects() {
  const projects = [...PORTFOLIO_PROJECTS].sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live'));
  return (
    <section id="projects" className={s.projects} data-8b-section="projects" aria-labelledby="projects-title">
      <header className={s.head}>
        <h2 className="m-text-3" id="projects-title">Projects<span className="m-dot" aria-hidden="true" /></h2>
        <p className="m-text-5">Open one and use it.</p>
      </header>
      <ul className={s.grid}>
        {projects.map((project) => (
          <li key={project.id}>
            <a href={project.url} target="_blank" rel="noopener noreferrer">
              <div className={s.cover}><PortfolioCover slug={project.slug} /></div>
              <div className={s.caption}>
                <div>
                  <h3 className="m-text-7">{project.name}</h3>
                  <p>{project.category}</p>
                </div>
                <span className="m-badge">{project.status === 'live' ? 'Live' : 'Concept'}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
