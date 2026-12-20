import { useState } from 'react';
import { Activity, ChartNoAxesColumnIncreasing, Clock3, Crosshair, Layers3, ListChecks, Printer } from 'lucide-react';
import { ExperienceResults, Finding, ModuleRows, auditEnquiryMessage, categoryEnquiryMessage, scoreBand, useScoreCount } from '@/app/labs/report';
import { label, measure, type Category, type Report } from '@/lib/labs/contract';
import s from './labs.module.css';

const clamp = (score: number) => Math.min(100, Math.max(0, score));
const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, moderate: 2, low: 3, info: 4 };

function EmptyPanel({ message }: { message: string }) {
  return <div className={s.emptyPanel}><span aria-hidden="true">·</span><p>{message}</p></div>;
}

function Fingerprint({ categories, score, selected }: {
  categories: Category[]; score: number | null | undefined; selected: string;
}) {
  const point = (radius: number, angle: number) =>
    [160 + radius * Math.cos(angle), 160 + radius * Math.sin(angle)].join(' ');
  return <svg className={s.chart} viewBox="0 0 320 320" aria-hidden="true">
    {[65, 92, 119, 145].map(r => <circle key={r} cx="160" cy="160" r={r} fill="none" stroke="#37323a" />)}
    {categories.map((category, index) => {
      const angle = (index / categories.length) * Math.PI * 2 - Math.PI / 2;
      const half = Math.PI * .8 / categories.length;
      const start = angle - half;
      const end = angle + half;
      const inner = 45;
      const assessed = typeof category.score === 'number';
      const outer = assessed ? 46 + .99 * clamp(category.score!) : 145;
      const arc = outer + ' ' + outer + ' 0 0 1 ';
      const d = 'M ' + point(inner, start) + ' L ' + point(outer, start) + ' A ' + arc + point(outer, end)
        + ' L ' + point(inner, end) + ' A 45 45 0 0 0 ' + point(inner, start) + ' Z';
      return <path key={category.id} d={d} fill={assessed ? category.id === selected ? '#e84943' : '#a31e1c' : 'none'}
        opacity={selected && selected !== category.id ? .38 : 1} stroke={assessed ? '#f36961' : '#756d77'} strokeDasharray={assessed ? undefined : '3 4'} />;
    })}
    <circle cx="160" cy="160" r="44" fill="#141217" stroke={typeof score === 'number' ? '#ed5049' : '#574f5b'} />
    <text x="160" y="166" textAnchor="middle" className={s.chartScore}>{typeof score === 'number' ? score : '—'}</text>
    <text x="160" y="184" textAnchor="middle" className={s.chartLabel}>SCORE</text>
  </svg>;
}

export default function LabsDashboard({ report, scanning }: { report?: Report; scanning: boolean }) {
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const empty = scanning ? 'Awaiting audit results.' : 'Awaiting audit.';
  const categories = report?.categories ?? [];
  const activeCategory = categories.some(item => item.id === category) ? category : '';
  const checks = (report?.checks ?? []).filter(check => !activeCategory || check.categoryId === activeCategory);
  const issues = checks.filter(check => ['issue_detected', 'needs_attention'].includes(check.status));
  const priorities = new Map((report?.priorityFindings ?? []).map((check, index) => [check.id, index]));
  const groups = [...new Set(issues.map(check => check.severity || 'unspecified'))].sort((a, b) =>
    (severityRank[a] ?? 5) - (severityRank[b] ?? 5));
  const activeSeverity = groups.includes(severity) ? severity : '';
  const findings = issues.filter(check => !activeSeverity || (check.severity || 'unspecified') === activeSeverity)
    .sort((a, b) => (priorities.get(a.id) ?? Infinity) - (priorities.get(b.id) ?? Infinity));
  const time = report?.metrics?.durationMs;
  const modules = (report?.modules ?? []).filter(module => !activeCategory || module.categoryId === activeCategory);
  const band = scoreBand(report?.overallScore);
  const animatedScore = useScoreCount(report?.overallScore);

  return <section className={s.dashboard} data-ready={Boolean(report)} aria-labelledby="labs-report">
    <div className={s.dashboardLead}>
      <div>
        <h3 id="labs-report" tabIndex={-1}>{report ? 'Audit report' : 'Website report'}</h3>
        <p>{report?.finalUrl ?? 'Run an audit to populate your report.'}</p>
      </div>
      {!report && <span className={s.reportState} role="status"><i aria-hidden="true" />{scanning ? 'Audit in progress' : 'Awaiting audit'}</span>}
      {report && <div className={s.leadActions}>
        <button type="button" className={s.ghostButton} onClick={() => window.print()}>
          <Printer size={15} aria-hidden="true" /> Print summary
        </button>
        <a className={s.button} href="#contact" onClick={() =>
          window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: auditEnquiryMessage(report) }))
        }>Fix these gaps with Cliqover <span aria-hidden="true">↗</span></a>
      </div>}
    </div>
    <dl className={s.stats}>
      <div><dt><Activity aria-hidden="true" />Website score</dt><dd>{report ? (typeof animatedScore === 'number' ? animatedScore : measure(report.overallScore)) : '—'}{typeof report?.overallScore === 'number' && <small>/100</small>}</dd>{report && <span className={s.bandPill} data-tone={band.tone}>{band.label}</span>}{report?.scoreLabel && <p>{report.scoreLabel}</p>}</div>
      <div><dt><Crosshair aria-hidden="true" />Assessment coverage</dt><dd>{report ? measure(report.overallCoveragePercent, '%') : '—'}</dd>{report?.coverageLabel && <p>{report.coverageLabel}</p>}</div>
      <div><dt><Clock3 aria-hidden="true" />Scan time</dt><dd>{typeof time === 'number' ? <>{(time / 1000).toFixed(2)}<small> s</small></> : report ? 'Not measured' : '—'}</dd></div>
    </dl>
    {report?.aiSummary?.executiveSummary && <p className={s.reportSummary}>{report.aiSummary.executiveSummary}</p>}
    <div className={s.overview}>
      <section className={s.panel}>
        <h4><span><ChartNoAxesColumnIncreasing aria-hidden="true" />Category monitor</span><span>/100</span></h4>
        {categories.length ? <ul className={s.liveBars}>
          {categories.map(item => <li key={item.id} className={s.liveBarRow}><button type="button" aria-pressed={item.id === activeCategory} onClick={() => {
            setCategory(item.id === activeCategory ? '' : item.id);
            setSeverity('');
          }}><span>{item.label}</span><span className={s.barTrack} aria-hidden="true">
            {typeof item.score === 'number' && <i style={{ width: clamp(item.score) + '%' }} />}
          </span><strong>{measure(item.score)}</strong></button>
          {report && <a className={s.barAsk} href="#contact" onClick={() =>
            window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: categoryEnquiryMessage(report, item) }))
          }>Ask →</a>}</li>)}
        </ul> : <EmptyPanel message="Category scores appear after your audit." />}
      </section>
      <figure className={s.panel}>
        <h4><span><Crosshair aria-hidden="true" />Digital fingerprint</span></h4>
        <Fingerprint categories={categories} score={typeof animatedScore === 'number' ? animatedScore : report?.overallScore} selected={activeCategory} />
        <figcaption>{report ? 'Select a category to narrow the report.' : empty}</figcaption>
      </figure>
    </div>
    <section className={s.panel}>
      <h4><span><Layers3 aria-hidden="true" />Assessment matrix</span>{report && <span>{modules.length} modules</span>}</h4>
      {report ? <ModuleRows modules={modules} /> : <EmptyPanel message="Module status appears here." />}
    </section>
    {report?.modules.some(module => module.id === 'mobile_experience' || module.id === 'conversion_design') &&
      <section className={s.panel}><h4>Website experience</h4><ExperienceResults report={report} /></section>}
    <section className={s.panel}>
      <h4><span><ListChecks aria-hidden="true" />Observed gaps</span>{report && <span>{findings.length} shown</span>}</h4>
      {(activeCategory || activeSeverity) && <button className={s.resetView} type="button" onClick={() => { setCategory(''); setSeverity(''); }}>Clear filters</button>}
      {groups.length > 0 && <div className={s.severity} aria-label="Filter findings by severity">
        {groups.map(level => {
          const count = issues.filter(check => (check.severity || 'unspecified') === level).length;
          return <button type="button" key={level} data-level={level} aria-pressed={activeSeverity === level} onClick={() => setSeverity(level === activeSeverity ? '' : level)}>
            <span>{label(level)}</span><span className={s.severityTrack} aria-hidden="true"><i style={{ width: (100 * count / issues.length) + '%' }} /></span><strong>{count}</strong>
          </button>;
        })}
      </div>}
      {findings.length ? findings.map(check => <Finding key={check.id} check={check} contactHref="#contact" onAsk={report ? () =>
        window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: `I’d like to discuss "${check.name}" flagged on ${report.finalUrl}.` }))
      : undefined} />)
        : <EmptyPanel message={report ? 'No issues were reported in this view.' : 'Findings and evidence appear here.'} />}
    </section>
    {report && <details className={s.sampleDetails}><summary>Assessment scope and limitations</summary>
      <div className={s.panel}><p>{report.scopeNote}</p>
        {(report.limitations ?? []).length > 0 && <ul className={s.limitations}>{report.limitations.map(item => <li key={item}>{item}</li>)}</ul>}
      </div>
    </details>}
  </section>;
}
