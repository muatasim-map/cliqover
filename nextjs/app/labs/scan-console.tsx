import { useEffect, useRef } from 'react';
import { type AuditStage, type AuditTelemetry } from '@/lib/labs/contract';
import s from './terminal.module.css';

const titles: Record<string, [string, string, string]> = {
  validating: ['Platform detection', 'Identifying your website.', 'Checking what kind of public website we can assess.'],
  connecting: ['Website connection', 'Establishing a connection.', 'Checking whether your public website can be reached.'],
  discoverability: ['Search & AI discoverability', 'Examining your online visibility.', 'Checking how search engines and AI platforms discover your website.'],
  performance_experience: ['Performance & experience', 'Measuring website experience.', 'Reviewing available performance and experience signals.'],
  trust_marketing: ['Trust & marketing', 'Inspecting your digital foundations.', 'Reviewing website trust and marketing signals.'],
  ai_analysis: ['Content review', 'Understanding your content.', 'Reviewing the public content collected during the scan.'],
  scoring: ['Diagnostic report', 'Preparing your diagnostic report.', 'Combining the completed assessments.'],
};

function state(status: string) {
  if (['completed', 'complete', 'passed'].includes(status)) return 'complete';
  if (['started', 'running', 'in_progress'].includes(status)) return 'active';
  if (['pending', 'queued'].includes(status)) return 'queued';
  return 'unavailable';
}

export default function ScanConsole({ url, stages, telemetry, seconds, cancel }: {
  url: string; stages: AuditStage[]; telemetry: AuditTelemetry; seconds: number; cancel: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const current = [...stages].reverse().find(stage => state(stage.status) === 'active');
  const copy = current ? titles[current.id] : undefined;
  const { completedModules, totalModules } = telemetry;
  const measured = typeof completedModules === 'number' && typeof totalModules === 'number' && totalModules > 0;
  const percentage = measured ? Math.round(100 * completedModules / totalModules) : undefined;
  const elapsed = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  return <section className={s.console} aria-label="Live website diagnostic">
    <div className={s.consoleHero}>
      <div className={s.instrument} aria-hidden="true">
        <div className={s.orbitalFrame}>
          {[0, 1, 2, 3].map(i => <div key={i} className={s.trace}><i /></div>)}
          <span className={s.instrumentReadout}><b>{measured ? completedModules + '/' + totalModules : '—'}</b><small>Modules completed</small></span>
        </div>
      </div>
      <div className={s.consoleCopy}>
        <p className={s.target}>◎ <span>{url}</span></p>
        <h2 ref={heading} tabIndex={-1} aria-live="polite"><span key={current?.id ?? 'waiting'}>{copy?.[1] ?? current?.title ?? (stages.length ? 'Assessment underway.' : 'Starting your diagnostic.')}</span></h2>
        <p>{copy?.[2] ?? (stages.length ? 'Monitoring the latest assessment signals.' : 'Waiting for the diagnostic service to respond.')}</p>
        <div className={s.progressLabel}><label htmlFor="labs-scan-progress">Diagnostic progress</label><span>{percentage !== undefined && percentage + '%'}</span></div>
        <progress id="labs-scan-progress" max={measured ? totalModules : 1} value={measured ? completedModules : undefined} />
        <div className={s.progressLabel}><span>{measured ? completedModules + ' of ' + totalModules + ' modules' : 'Awaiting module count'}</span><span>{elapsed} elapsed</span></div>
      </div>
    </div>
    {stages.length > 0 && <ol className={s.stageList}>
      {stages.map(stage => {
        const status = state(stage.status);
        const tone = status === 'active' && current?.id !== stage.id ? 'running' : status;
        return <li key={stage.id} data-state={tone} aria-current={current?.id === stage.id ? 'step' : undefined}>
          <span className={s.stageDot} aria-hidden="true">{status === 'complete' ? '✓' : status === 'unavailable' ? '!' : '•'}</span>
          <strong>{titles[stage.id]?.[0] ?? stage.title}</strong>
          <span>{status === 'complete' ? 'Complete' : status === 'active' ? 'Analyzing' : status === 'queued' ? 'Queued' : stage.status === 'warning' ? 'Limited availability' : 'Unavailable'}</span>
        </li>;
      })}
    </ol>}
    <div className={s.consoleFooter}><span>{telemetry.partialChecksCount !== undefined ? telemetry.partialChecksCount + ' checks reported' : 'Inspecting public website signals'}</span><button type="button" onClick={cancel}>Cancel scan</button></div>
  </section>;
}
