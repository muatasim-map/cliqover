import { useEffect, useState } from 'react';
import {
  Accessibility, Activity, ChartNoAxesColumnIncreasing, CodeXml, FileSearch, FileText,
  Globe2, ImageIcon, LayoutTemplate, MapPin, MessageSquare, Network, Printer, ScanLine,
  Search, Settings2, Share2, ShieldCheck, Smartphone, Sparkles, Target, Unlink, type LucideIcon,
} from 'lucide-react';
import { label, measure, type Category, type Check, type Report } from '@/lib/labs/contract';
import s from './terminal.module.css';

const moduleIcons: Partial<Record<string, LucideIcon>> = {
  seo_foundations: Search,
  ai_search_readiness: Sparkles,
  speed_performance: Activity,
  visual_uiux: LayoutTemplate,
  content_intelligence: FileText,
  accessibility_intelligence: Accessibility,
  security_trust: ShieldCheck,
  social_media_readiness: Share2,
  marketing_tracking: ChartNoAxesColumnIncreasing,
  customer_contact: MessageSquare,
  sitemap_health: Network,
  search_indexing: FileSearch,
  structured_data: CodeXml,
  broken_links: Unlink,
  image_optimization: ImageIcon,
  website_configuration: Settings2,
  gcc_localization: MapPin,
  international_readiness: Globe2,
  mobile_experience: Smartphone,
  conversion_design: Target,
};

const evidenceLabels: Record<string, string> = {
  measured: 'Measured',
  inferred: 'Inferred',
  ai_assisted: 'AI-assisted',
  unavailable: 'Evidence unavailable',
  not_applicable: 'Not applicable',
};

export function scoreBand(score: number | null | undefined): { label: string; tone: 'critical' | 'warning' | 'good' | 'neutral' } {
  if (typeof score !== 'number' || !Number.isFinite(score)) return { label: 'Pending', tone: 'neutral' };
  if (score < 45) return { label: 'Critical gaps', tone: 'critical' };
  if (score < 70) return { label: 'Needs attention', tone: 'warning' };
  if (score < 85) return { label: 'Solid foundation', tone: 'good' };
  return { label: 'Strong performance', tone: 'good' };
}

export function categoryEnquiryMessage(report: Report, category: Category) {
  const gaps = report.checks
    .filter(c => c.categoryId === category.id && ['issue_detected', 'needs_attention'].includes(c.status))
    .slice(0, 3)
    .map(c => '• ' + c.name);
  return [
    `I’d like help improving ${category.label} (${measure(category.score)}/100) for ${report.finalUrl}.`,
    ...gaps,
  ].join('\n').slice(0, 4000);
}

export function sendLabsEnquiry(message: string, embedded: boolean) {
  if (embedded) {
    window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: message }));
  } else {
    try { sessionStorage.setItem('cliqover:labs-enquiry', message); } catch {}
  }
}

const point = (i: number, n: number, radius: number) => {
  const angle = 2 * Math.PI * i / n - Math.PI / 2;
  return [110 + Math.cos(angle) * radius, 110 + Math.sin(angle) * radius];
};

function Radar({ categories, selected, select, contactHref, onAskCategory }: {
  categories: Category[];
  selected: string;
  select: (id: string) => void;
  contactHref: string;
  onAskCategory: (cat: Category) => void;
}) {
  const count = categories.length;
  const width = 0.79 / count;
  const xy = (index: number, r: number) => point(index, count, r).join(' ');
  return <div className={s.radar}>
    {count > 0 && <svg className={s.radarReveal} viewBox="0 0 220 220" role="group" aria-label="Digital fingerprint category scores">
      {[30, 47, 66, 85, 102].map(r => <circle key={r} cx="110" cy="110" r={r} fill="none" stroke="currentColor" opacity=".21" />)}
      {categories.map((c, i) => {
        const available = typeof c.score === 'number';
        const r = available ? 34 + 0.64 * Math.max(0, Math.min(100, c.score!)) : 98;
        const a = i - width / 2;
        const b = i + width / 2;
        const d = ['M', xy(a, 30), 'L', xy(a, r), 'A', r, r, 0, 0, 1, xy(b, r), 'L', xy(b, 30), 'A', 30, 30, 0, 0, 0, xy(a, 30), 'Z'].join(' ');
        const toggle = () => select(c.id === selected ? '' : c.id);
        return <path key={c.id} d={d} className={s.segment} role="button" tabIndex={0}
          data-available={available} aria-pressed={c.id === selected} aria-label={c.label + ' · ' + measure(c.score)}
          onClick={toggle} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } }} />;
      })}
    </svg>}
    <div className={s.legend} aria-label="Filter report by category">
      <button type="button" aria-pressed={!selected} onClick={() => select('')}><span>All categories</span></button>
      {categories.map(c => (
        <div className={s.legendItem} key={c.id}>
          <button type="button" aria-pressed={c.id === selected} onClick={() => select(c.id)}>
            <span>{c.label}</span><b>{measure(c.score)}</b>
          </button>
          <a
            className={s.askLink}
            href={contactHref}
            onClick={() => onAskCategory(c)}
            aria-label={`Ask Cliqover about ${c.label}`}
          >
            Ask team →
          </a>
        </div>
      ))}
    </div>
  </div>;
}

/**
 * Customer-facing, gap-focused Finding card:
 * Clearly communicates WHAT is missing and WHY it matters to the business —
 * without giving away technical DIY fix recipes — and invites them to connect with Cliqover.
 */
export function Finding({ check, contactHref = '#contact', onAsk }: {
  check: Check;
  contactHref?: string;
  onAsk?: () => void;
}) {
  return <details className={s.finding}>
    <summary>
      <strong>{check.name}</strong>
      <span
        className={s.findingStatus}
        data-status={check.status}
        data-severity={check.severity || undefined}
      >
        {label(check.status)}{check.severity && check.severity !== 'none' ? ' · ' + label(check.severity) : ''}
      </span>
      {check.evidenceType && Object.hasOwn(evidenceLabels, check.evidenceType) && (
        <span className={s.evidenceTag}>{evidenceLabels[check.evidenceType]}</span>
      )}
    </summary>
    <div className={s.findingBody}>
      {check.observedResult && <p><b>What we observed</b> · {check.observedResult}</p>}
      {check.businessImpact && <p><b>Why it matters</b> · {check.businessImpact}</p>}
      <div className={s.findingHelp}>
        <span>{check.relevantService ? <><b>Cliqover service</b> · {check.relevantService}</> : 'Our team can walk you through what this means for your business.'}</span>
        <a className={s.askLink} href={contactHref} onClick={onAsk}>Fix with Cliqover →</a>
      </div>
    </div>
  </details>;
}

export function ExperienceResults({ report, contactHref, onAskCheck }: {
  report: Report;
  contactHref?: string;
  onAskCheck?: (check: Check) => void;
}) {
  const sections = [
    { id: 'mobile_experience', summary: report.aiSummary?.mobileInterpretation },
    { id: 'conversion_design', summary: report.aiSummary?.conversionInterpretation },
    { id: 'visual_uiux', summary: report.aiSummary?.uiuxInterpretation },
    { id: 'speed_performance' },
    { id: 'gcc_localization' },
  ].flatMap(section => {
    const auditModule = report.modules.find(item => item.id === section.id);
    return auditModule ? [{ ...section, auditModule, checks: report.checks.filter(item => item.moduleId === section.id) }] : [];
  });
  if (!sections.some(section => section.id === 'mobile_experience' || section.id === 'conversion_design')) return null;
  return <div className={s.experienceResults}>
    {sections.map(({ id, auditModule, summary, checks }) => <details key={id} open={id === 'mobile_experience' || id === 'conversion_design'}>
      <summary><strong>{auditModule.name}</strong><span>{label(auditModule.status)}</span></summary>
      {typeof summary === 'string' && summary.trim() && <p><b>AI-assisted perspective</b> · {summary}</p>}
      {checks.map(check => (
        <Finding
          key={check.id}
          check={check}
          contactHref={contactHref}
          onAsk={onAskCheck ? () => onAskCheck(check) : undefined}
        />
      ))}
    </details>)}
  </div>;
}

export function ModuleRows({ modules }: { modules: Report['modules'] }) {
  return modules.length ? <ul className={s.reportModules}>{modules.map(m => {
    const Icon = Object.hasOwn(moduleIcons, m.id) ? moduleIcons[m.id] ?? ScanLine : ScanLine;
    return <li key={m.id} data-status={m.status}>
      <Icon className={s.moduleIcon} aria-hidden="true" size={24} strokeWidth={1.9} />
      <strong>{m.name}</strong>
      <span className={s.moduleStatus}><i aria-hidden="true" />{label(m.status)}</span>
      <span className={s.moduleCount}>{typeof m.assessedCount === 'number' && typeof m.checksCount === 'number' ? m.assessedCount + '/' + m.checksCount : '—'} checks</span>
    </li>;
  })}</ul> : <p>No module updates received.</p>;
}

export function auditEnquiryMessage(report: Report) {
  const issues = report.checks.filter(check => ['issue_detected', 'needs_attention'].includes(check.status));
  const priority = report.priorityFindings?.length ? report.priorityFindings : issues;
  return [
    `I’d like to discuss the Cliqover Labs findings for ${report.finalUrl} (Score: ${measure(report.overallScore)}/100).`,
    ...priority.slice(0, 3).map(check => '• ' + check.name),
  ].join('\n').slice(0, 4000);
}

export function useScoreCount(target: number | null | undefined, duration = 680) {
  const [val, setVal] = useState<number | null>(() => (typeof target === 'number' ? target : null));

  useEffect(() => {
    if (typeof target !== 'number' || !Number.isFinite(target)) {
      setVal(null);
      return;
    }
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    setVal(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return val;
}

export function AuditReport({ report, reset, embedded = false }: { report: Report; reset: () => void; embedded?: boolean }) {
  const animatedScore = useScoreCount(report.overallScore);
  const [category, select] = useState('');
  const [severity, setSeverity] = useState('');
  const [all, setAll] = useState(false);
  const checks = report.checks.filter(c => !category || c.categoryId === category);
  const issues = checks.filter(c => ['issue_detected', 'needs_attention'].includes(c.status));
  const levels = [...new Set(issues.map(c => c.severity || 'unspecified'))];
  const highest = new Map((report.priorityFindings ?? []).map((c, i) => [c.id, i]));
  const findings = (all ? checks : issues).filter(c => !severity || (c.severity || 'unspecified') === severity)
    .sort((a, b) => (highest.get(a.id) ?? Infinity) - (highest.get(b.id) ?? Infinity));
  const chosen = report.categories.find(c => c.id === category);
  const band = scoreBand(report.overallScore);
  const contactHref = embedded ? '#contact' : '/#contact';
  const vitals = Object.entries(report.webVitals ?? {}).filter(([key, value]) =>
    !['strategy', 'source', 'hasScreenshot'].includes(key) && (value === null || typeof value === 'number'));
  const Title = embedded ? 'h2' : 'h1';

  const discuss = () => sendLabsEnquiry(auditEnquiryMessage(report), embedded);
  const askCategory = (cat: Category) => sendLabsEnquiry(categoryEnquiryMessage(report, cat), embedded);
  const askCheck = (check: Check) => sendLabsEnquiry(
    `I’d like to discuss "${check.name}" flagged on ${report.finalUrl}.`,
    embedded
  );

  return <div className={s.report} data-embedded={embedded}>
    <section className={s.reportHead}>
      <div>
        <p className={s.eyebrow}>Diagnostic report · {report.auditId}</p>
        <Title className={s.reportTitle} tabIndex={-1} id="labs-report">{report.identity?.title || 'Website assessment'}</Title>
        <p className={s.reportUrl}>{report.finalUrl}</p>
        <a className={s.findingsJump} href="#labs-findings">Review missing areas ↓</a>
      </div>
      <div className={s.headActions}>
        <button type="button" className={s.ghostBtn} onClick={() => window.print()}>
          <Printer size={15} aria-hidden="true" />
          <span>Print / Save summary</span>
        </button>
        <button type="button" className={s.ghostBtn} onClick={reset}>Start new scan</button>
        <a className={s.primaryBtn} href={contactHref} onClick={discuss}>Fix these gaps with Cliqover ↗</a>
      </div>
    </section>

    <div className={s.resultsGrid}>
      <section className={s.panel + ' ' + s.scorePanel}>
        <h2>Overall website score</h2>
        <div className={s.scoreRow}>
          <div className={s.score}>{typeof animatedScore === 'number' ? animatedScore : measure(report.overallScore)}{typeof report.overallScore === 'number' && <small> / 100</small>}</div>
          <span className={s.statusPill} data-tone={band.tone}>{band.label}</span>
        </div>
        <p className={s.scoreDesc}>{report.scoreLabel}</p>
        {report.aiSummary?.executiveSummary && <p>{report.aiSummary.executiveSummary}</p>}
        <dl className={s.scoreMeta}>
          <div><dt>Assessment coverage</dt><dd>{measure(report.overallCoveragePercent, '%')}</dd></div>
          <div><dt>Missing / flagged items</dt><dd>{issues.length}</dd></div>
          <div><dt>Scan duration</dt><dd>{typeof report.metrics?.durationMs === 'number' ? (report.metrics.durationMs / 1000).toFixed(2) + ' s' : 'Not measured'}</dd></div>
        </dl>
      </section>

      <section className={s.panel}>
        <h2>Digital fingerprint</h2>
        <Radar categories={report.categories} selected={category} select={id => { select(id); setSeverity(''); }} contactHref={contactHref} onAskCategory={askCategory} />
        {chosen && <p>{chosen.description} Coverage: {measure(chosen.coveragePercent, '%')} ({chosen.assessedCount}/{chosen.totalApplicableCount} applicable checks).</p>}
      </section>
    </div>

    {report.modules.some(module => module.id === 'mobile_experience' || module.id === 'conversion_design') && (
      <section className={s.panel}>
        <h2>Website experience</h2>
        <ExperienceResults report={report} contactHref={contactHref} onAskCheck={askCheck} />
      </section>
    )}

    <section className={s.panel} id="labs-findings">
      <h2>What your website is missing</h2>
      <div className={s.filters}>
        <label>Severity
          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            <option value="">All severities</option>
            {levels.map(l => <option key={l} value={l}>{label(l)}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Show all checks</label>
        <span role="status">{findings.length} shown{chosen ? ' in ' + chosen.label : ''}</span>
        {(category || severity || all) && (
          <button type="button" className={s.clearFilters} onClick={() => { select(''); setSeverity(''); setAll(false); }}>Clear filters</button>
        )}
      </div>
      {findings.length
        ? findings.map(c => <Finding key={c.id} check={c} contactHref={contactHref} onAsk={() => askCheck(c)} />)
        : <p>{checks.length && !issues.length && !all && !severity ? 'No gaps were flagged in this view. Turn on Show all checks to review the assessment.' : 'No checks match these filters.'}</p>}
    </section>

    <div className={s.resultsGrid}>
      <section className={s.panel}>
        <h2>Diagnostic module matrix</h2>
        <ModuleRows modules={report.modules.filter(m => !category || m.categoryId === category)} />
      </section>
      <section className={s.panel}>
        <h2>Gap severity breakdown</h2>
        {levels.length ? levels.map(level => {
          const count = issues.filter(c => (c.severity || 'unspecified') === level).length;
          return <button className={s.distribution} key={level} aria-pressed={severity === level} onClick={() => setSeverity(severity === level ? '' : level)}>
            <span>{label(level)}</span><progress max={issues.length} value={count} /><b>{count}</b>
          </button>;
        }) : <p>No gaps reported in this view.</p>}
        <h2>Scan overview</h2>
        {report.metrics && <dl className={s.metrics}>
          <div><dt>Pages inspected</dt><dd>{measure(report.metrics.pagesInspected)}</dd></div>
          <div><dt>Links checked</dt><dd>{measure(report.metrics.linksChecked)}</dd></div>
          <div><dt>Backend scan time</dt><dd>{measure(report.metrics.durationMs, ' ms')}</dd></div>
        </dl>}
        {vitals.length > 0 && <dl className={s.metrics}>{vitals.map(([key, value]) => <div key={key}><dt>{key.replace(/([a-z])([A-Z])/g, '$1 $2')}</dt><dd>{measure(value, key.endsWith('Ms') ? ' ms' : '')}</dd></div>)}</dl>}
      </section>
    </div>

    <section className={s.panel + ' ' + s.ctaPanel}>
      <div>
        <h2>Ready to close these gaps?</h2>
        <p>This diagnostic shows where you stand and what’s holding you back. Connect with the Cliqover team for a tailored action plan built around your business.</p>
      </div>
      <a className={s.primaryBtn} href={contactHref} onClick={discuss}>Fix these gaps with Cliqover ↗</a>
    </section>

    <section className={s.panel}>
      <h2>Assessment scope</h2>
      <p>{report.scopeNote}</p>
      {report.aiSummary?.caveat && <p>{report.aiSummary.caveat}</p>}
      {(report.limitations ?? []).length > 0 && <ul>{report.limitations.map(item => <li key={item}>{item}</li>)}</ul>}
    </section>
  </div>;
}
