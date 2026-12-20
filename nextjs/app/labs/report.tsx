import { useState } from 'react';
import {
  Accessibility, Activity, ChartNoAxesColumnIncreasing, CodeXml, FileSearch, FileText,
  Globe2, ImageIcon, LayoutTemplate, MapPin, MessageSquare, Network, ScanLine,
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

const point = (i: number, n: number, radius: number) => {
  const angle = 2 * Math.PI * i / n - Math.PI / 2;
  return [110 + Math.cos(angle) * radius, 110 + Math.sin(angle) * radius];
};

function Radar({ categories, selected, select }: {
  categories: Category[]; selected: string; select: (id: string) => void;
}) {
  const count = categories.length;
  const width = .79 / count;
  const xy = (index: number, r: number) => point(index, count, r).join(' ');
  return <div className={s.radar}>
    {count > 0 && <svg className={s.radarReveal} viewBox="0 0 220 220" role="group" aria-label="Digital fingerprint category scores">
      {[30, 47, 66, 85, 102].map(r => <circle key={r} cx="110" cy="110" r={r} fill="none" stroke="currentColor" opacity=".21" />)}
      {categories.map((c, i) => {
        const available = typeof c.score === 'number';
        const r = available ? 34 + .64 * Math.max(0, Math.min(100, c.score!)) : 98;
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
      <button aria-pressed={!selected} onClick={() => select('')}>All categories</button>
      {categories.map(c => <button key={c.id} aria-pressed={c.id === selected} onClick={() => select(c.id)}>
        <span>{c.label}</span><b>{measure(c.score)}</b>
      </button>)}
    </div>
  </div>;
}

export function Finding({ check }: { check: Check }) {
  return <details className={s.finding}>
    <summary><strong>{check.name}</strong><span>{label(check.status)}{check.severity && check.severity !== 'none' ? ' / ' + label(check.severity) : ''}</span>
      {check.evidenceType && Object.hasOwn(evidenceLabels, check.evidenceType) && <span className={s.evidenceTag}>{evidenceLabels[check.evidenceType]}</span>}
    </summary>
    {check.observedResult && <p>{check.observedResult}</p>}
    {check.evidence && <p><b>Evidence</b> · {check.evidence}</p>}
    {check.businessImpact && <p><b>Why it matters</b> · {check.businessImpact}</p>}
    {check.relevantService && <p><b>How Cliqover can help</b> · {check.relevantService}</p>}
    {check.sourceUrl && <p><b>Source</b> · {check.sourceUrl}</p>}
  </details>;
}

export function ExperienceResults({ report }: { report: Report }) {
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
      {typeof summary === 'string' && summary.trim() && <p><b>AI-assisted interpretation</b> · {summary}</p>}
      {checks.map(check => <Finding key={check.id} check={check} />)}
    </details>)}
  </div>;
}

export function ModuleRows({ modules }: { modules: Report['modules'] }) {
  return modules.length ? <ul className={s.reportModules}>{modules.map(m => {
    const Icon = Object.hasOwn(moduleIcons, m.id) ? moduleIcons[m.id] ?? ScanLine : ScanLine;
    return <li key={m.id} data-status={m.status}>
      <Icon className={s.moduleIcon} aria-hidden="true" size={28} strokeWidth={1.9} />
      <strong>{m.name}</strong>
      <span className={s.moduleStatus}><i aria-hidden="true" />{label(m.status)}</span>
      <span className={s.moduleCount}>{typeof m.assessedCount === 'number' && typeof m.checksCount === 'number' ? m.assessedCount + '/' + m.checksCount : '—'} checks</span>
    </li>;
  })}</ul> : <p>No module updates received.</p>;
}

export function auditEnquiryMessage(report: Report) {
  const issues = report.checks.filter(check => ['issue_detected', 'needs_attention'].includes(check.status));
  const priority = report.priorityFindings?.length ? report.priorityFindings : issues;
  return ['I’d like to discuss the Cliqover Labs results for ' + report.finalUrl + '.',
    ...priority.slice(0, 3).map(check => '• ' + check.name),
  ].join('\n').slice(0, 4000);
}

export function AuditReport({ report, reset, embedded = false }: { report: Report; reset: () => void; embedded?: boolean }) {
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
  const vitals = Object.entries(report.webVitals ?? {}).filter(([key, value]) =>
    !['strategy', 'source', 'hasScreenshot'].includes(key) && (value === null || typeof value === 'number'));
  const Title = embedded ? 'h2' : 'h1';
  const discuss = () => {
    const message = auditEnquiryMessage(report);
    if (embedded) window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: message }));
    else {
      try { sessionStorage.setItem('cliqover:labs-enquiry', message); } catch {}
    }
  };
  return <div className={s.report} data-embedded={embedded}>
    <section className={s.reportHead}>
      <div><p className={s.eyebrow}>Diagnostic report / {report.auditId}</p><Title className={s.reportTitle} tabIndex={-1} id="labs-report">{report.identity?.title || 'Website assessment'}</Title><p>{report.finalUrl}</p><a className={s.findingsJump} href="#labs-findings">Review findings ↓</a></div>
      <button className="m-btn" onClick={reset}><span className="m-btn__label">Start new scan</span><span aria-hidden="true">↗</span></button>
    </section>
    <div className={s.resultsGrid}>
      <section className={s.panel + ' ' + s.scorePanel}><h2>Overall website score</h2><div className={s.score}>{measure(report.overallScore)}{typeof report.overallScore === 'number' && <small> / 100</small>}</div><p>{report.scoreLabel}</p>
        <dl className={s.scoreMeta}>
          <div><dt>Assessment coverage</dt><dd>{measure(report.overallCoveragePercent, '%')}</dd></div>
          <div><dt>Scan duration</dt><dd>{typeof report.metrics?.durationMs === 'number' ? (report.metrics.durationMs / 1000).toFixed(2) + ' s' : 'Not measured'}</dd></div>
        </dl><p>{report.coverageLabel}</p>
        {report.aiSummary?.executiveSummary && <p>{report.aiSummary.executiveSummary}</p>}
      </section>
      <section className={s.panel}><h2>Digital fingerprint</h2><Radar categories={report.categories} selected={category} select={id => { select(id); setSeverity(''); }} />{chosen && <p>{chosen.description} Coverage: {measure(chosen.coveragePercent, '%')} ({chosen.assessedCount}/{chosen.totalApplicableCount} applicable checks).</p>}</section>
    </div>
    {report.modules.some(module => module.id === 'mobile_experience' || module.id === 'conversion_design') &&
      <section className={s.panel}><h2>Website experience</h2><ExperienceResults report={report} /></section>}
    <section className={s.panel} id="labs-findings"><h2>Findings &amp; evidence</h2>
      <div className={s.filters}>
        <label>Severity <select value={severity} onChange={e => setSeverity(e.target.value)}><option value="">All severities</option>{levels.map(l => <option key={l} value={l}>{label(l)}</option>)}</select></label>
        <label><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Show all checks</label>
        <span role="status">{findings.length} shown{chosen ? ' in ' + chosen.label : ''}</span>
        {(category || severity || all) && <button type="button" className={s.clearFilters} onClick={() => { select(''); setSeverity(''); setAll(false); }}>Clear filters</button>}
      </div>
      {findings.length ? findings.map(c => <Finding key={c.id} check={c} />) : <p>{checks.length && !issues.length && !all && !severity ? 'No issues were reported in this view. Turn on Show all checks to review the assessment.' : 'No checks match these filters.'}</p>}
    </section>
    <div className={s.resultsGrid}>
      <section className={s.panel}><h2>Diagnostic module matrix</h2><ModuleRows modules={report.modules.filter(m => !category || m.categoryId === category)} /></section>
      <section className={s.panel}><h2>Issue severity</h2>
        {levels.length ? levels.map(level => {
          const count = issues.filter(c => (c.severity || 'unspecified') === level).length;
          return <button className={s.distribution} key={level} aria-pressed={severity === level} onClick={() => setSeverity(severity === level ? '' : level)}>
            <span>{label(level)}</span><progress max={issues.length} value={count} /><b>{count}</b>
          </button>;
        }) : <p>No issues reported in this view.</p>}
        <h2>Measurements</h2>
        {report.metrics && <dl className={s.metrics}>
          <div><dt>Pages inspected</dt><dd>{measure(report.metrics.pagesInspected)}</dd></div>
          <div><dt>Links checked</dt><dd>{measure(report.metrics.linksChecked)}</dd></div>
          <div><dt>Backend scan time</dt><dd>{measure(report.metrics.durationMs, ' ms')}</dd></div>
        </dl>}
        {vitals.length > 0 && <dl className={s.metrics}>{vitals.map(([key, value]) => <div key={key}><dt>{key.replace(/([a-z])([A-Z])/g, '$1 $2')}</dt><dd>{measure(value, key.endsWith('Ms') ? ' ms' : '')}</dd></div>)}</dl>}
        {(report.providers ?? []).map(p => <p key={p.id}><b>{p.name} / {label(p.status)}</b><br />{p.message}</p>)}
      </section>
    </div>
    <section className={s.panel}><h2>Relevant Cliqover services</h2>
      {(report.recommendedServices ?? []).length ? <ul className={s.services}>{report.recommendedServices.map(item => <li key={item.service}><strong>{item.service}</strong><span>{item.findingCount} related findings</span></li>)}</ul> : <p>No specific services were recommended for this scan.</p>}
      <a className="m-btn" href={embedded ? "#contact" : "/#contact"} onClick={discuss}><span className="m-btn__label">Discuss my results</span><span aria-hidden="true">↗</span></a>
    </section>
    <section className={s.panel}><h2>Assessment scope</h2><p>{report.scopeNote}</p>{report.aiSummary?.caveat && <p>{report.aiSummary.caveat}</p>}{(report.limitations ?? []).length > 0 && <ul>{report.limitations.map(item => <li key={item}>{item}</li>)}</ul>}</section>
  </div>;
}
