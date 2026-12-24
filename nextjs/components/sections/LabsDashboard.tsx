import { useState } from 'react';
import { Layers3, ListChecks, Printer } from 'lucide-react';
import { ExperienceResults, Finding, ModuleRows, auditEnquiryMessage, scoreBand } from '@/app/labs/report';
import { label, measure, type Report } from '@/lib/labs/contract';
import s from './labs.module.css';

const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, moderate: 2, low: 3, info: 4 };

function EmptyPanel({ message }: { message: string }) {
  return <div className={s.emptyPanel}><span aria-hidden="true">·</span><p>{message}</p></div>;
}

export default function LabsDashboard({ report, scanning, category, setCategory }: {
  report?: Report; scanning: boolean; category: string; setCategory: (id: string) => void;
}) {
  const [severity, setSeverity] = useState('');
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
  const modules = (report?.modules ?? []).filter(module => !activeCategory || module.categoryId === activeCategory);
  const band = scoreBand(report?.overallScore);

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
    {report?.aiSummary?.executiveSummary && <p className={s.reportSummary}>{report.aiSummary.executiveSummary}</p>}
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
    {report && <div className={s.stickyBar} role="region" aria-label="Report summary actions">
      <div className={s.stickyInfo}>
        <span className={s.stickyScore} data-tone={band.tone}>{measure(report.overallScore)}/100</span>
        <span className={s.stickyUrl}>{report.finalUrl}</span>
      </div>
      <a className={s.button} href="#contact" onClick={() =>
        window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: auditEnquiryMessage(report) }))
      }>Fix these gaps <span aria-hidden="true">↗</span></a>
    </div>}
  </section>;
}
