import { useEffect, useMemo, useRef } from 'react';
import {
  type AuditFeedEntry,
  type AuditModuleProgress,
  type AuditStage,
  type AuditTelemetry,
  label,
} from '@/lib/labs/contract';
import s from './terminal.module.css';

const STAGE_COPY: Record<string, { group: string; headline: string; desc: string }> = {
  validating: {
    group: 'Website identity',
    headline: 'Mapping your digital presence.',
    desc: 'Identifying platform signals and public entry points.',
  },
  connecting: {
    group: 'Connection',
    headline: 'Establishing a connection.',
    desc: 'Verifying live reachability across your public website.',
  },
  discoverability: {
    group: 'Search & AI discoverability',
    headline: 'Examining your discoverability.',
    desc: 'Inspecting how search engines and AI platforms find you.',
  },
  performance_experience: {
    group: 'Website experience',
    headline: 'Evaluating your website experience.',
    desc: 'Reviewing responsiveness, speed signals, and visual clarity.',
  },
  trust_marketing: {
    group: 'Trust & pathways',
    headline: 'Examining customer pathways.',
    desc: 'Assessing security trust, analytics, and enquiry touchpoints.',
  },
  ai_analysis: {
    group: 'Content intelligence',
    headline: 'Understanding your content.',
    desc: 'Synthesizing messaging clarity and positioning signals.',
  },
  scoring: {
    group: 'Digital fingerprint',
    headline: 'Assembling your digital fingerprint.',
    desc: 'Combining all completed assessments into your score.',
  },
};

type MatrixState = 'complete' | 'active' | 'partial' | 'queued' | 'unavailable' | 'na';

function normalizeState(status: string): MatrixState {
  const key = status.toLowerCase();
  if (['completed', 'complete', 'passed'].includes(key)) return 'complete';
  if (['started', 'running', 'in_progress', 'analyzing'].includes(key)) return 'active';
  if (['partial', 'partially_assessed', 'warning', 'limited'].includes(key)) return 'partial';
  if (['not_applicable', 'skipped', 'na'].includes(key)) return 'na';
  if (['pending', 'queued'].includes(key)) return 'queued';
  return 'unavailable';
}

function statusLabel(state: MatrixState): string {
  if (state === 'complete') return 'Complete';
  if (state === 'active') return 'Analyzing';
  if (state === 'partial') return 'Partial';
  if (state === 'queued') return 'Queued';
  if (state === 'na') return 'N/A';
  return 'Unavailable';
}

function formatClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * Orbital Intelligence Core:
 * Lightweight multi-axis 3D gyroscope with true front/back depth occlusion,
 * SVG progress-arc illumination, curved particle trails, and event-driven
 * energy pulses whenever real backend modules complete.
 */
function OrbitalCore({
  completed,
  total,
  progressRatio,
  pulseSeq,
}: {
  completed?: number;
  total?: number;
  progressRatio?: number;
  pulseSeq: number;
}) {
  const radius = 114;
  const circ = 2 * Math.PI * radius;
  const hasProgress = typeof progressRatio === 'number' && Number.isFinite(progressRatio);
  const dashOffset = hasProgress ? circ * (1 - Math.max(0.03, Math.min(1, progressRatio))) : circ * 0.78;
  const glowOpacity = hasProgress ? 0.35 + progressRatio * 0.55 : 0.38;

  return (
    <div className={s.instrument} aria-hidden="true">
      <div className={s.orbitalCore} data-measured={hasProgress} style={{ '--core-glow': String(glowOpacity) } as React.CSSProperties}>
        {/* Ambient spherical core illumination */}
        <div className={s.coreHalo} />

        {/* Back-half occluded orbital planes */}
        <div className={s.orbitLayer + ' ' + s.orbitBack}>
          <span className={s.gyro + ' ' + s.gyroA}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroB}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroC}><i className={s.comet} /></span>
        </div>

        {/* Precision SVG radial progress illumination ring */}
        <svg className={s.progressSvg} viewBox="0 0 260 260">
          <circle cx="130" cy="130" r={radius} className={s.progressTrackSvg} />
          <circle
            cx="130"
            cy="130"
            r={radius}
            className={s.progressArcSvg}
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            data-indeterminate={!hasProgress}
          />
        </svg>

        {/* Energy pulse ring triggered ONLY by actual backend module/stage completions */}
        {pulseSeq > 0 && <span key={pulseSeq} className={s.energyPulse} />}

        {/* Central computational nucleus holding stable tabular module counter */}
        <div className={s.nucleus}>
          <b>{hasProgress && typeof completed === 'number' && typeof total === 'number' ? `${completed}/${total}` : '—'}</b>
          <small>{hasProgress ? 'Modules done' : 'Connecting'}</small>
        </div>

        {/* Front-half foreground orbital planes (clipped cleanly across lower hemisphere for true 3D pass-around) */}
        <div className={s.orbitLayer + ' ' + s.orbitFront}>
          <span className={s.gyro + ' ' + s.gyroA}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroB}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroC}><i className={s.comet} /></span>
        </div>
      </div>
    </div>
  );
}

export default function ScanConsole({
  url,
  stages,
  modules = [],
  feed = [],
  telemetry,
  seconds,
  cancel,
}: {
  url: string;
  stages: AuditStage[];
  modules?: AuditModuleProgress[];
  feed?: AuditFeedEntry[];
  telemetry: AuditTelemetry;
  seconds: number;
  cancel: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  const currentStage = [...stages].reverse().find(stage => normalizeState(stage.status) === 'active')
    ?? stages[stages.length - 1];
  const copy = currentStage ? STAGE_COPY[currentStage.id] : undefined;

  const { completedModules, totalModules, partialChecksCount, pulseSeq = 0 } = telemetry;
  const measured = typeof completedModules === 'number' && typeof totalModules === 'number' && totalModules > 0;
  const progressRatio = measured ? completedModules / totalModules : undefined;
  const elapsed = formatClock(seconds);

  // Recent genuine intelligence observations (newest at top, max 5 compact lines)
  const recentFeed = useMemo(() => [...feed].slice(-5).reverse(), [feed]);

  // Compact matrix derives strictly from real streamed modules (if available) or real stages
  const matrixItems = useMemo(() => {
    if (modules.length > 0) {
      return modules.map(m => ({
        id: m.id,
        title: m.name,
        meta: m.group,
        state: normalizeState(m.status),
        isCurrent: normalizeState(m.status) === 'active',
      }));
    }
    return stages.map(st => ({
      id: st.id,
      title: STAGE_COPY[st.id]?.group ?? st.title ?? label(st.id),
      meta: undefined,
      state: normalizeState(st.status),
      isCurrent: currentStage?.id === st.id && normalizeState(st.status) === 'active',
    }));
  }, [modules, stages, currentStage]);

  return (
    <section className={s.console} aria-label="Live website diagnostic">
      <div className={s.consoleHero}>
        <OrbitalCore
          completed={completedModules}
          total={totalModules}
          progressRatio={progressRatio}
          pulseSeq={pulseSeq}
        />

        <div className={s.consoleCopy}>
          <div className={s.consoleTopRow}>
            <p className={s.target}>
              <i className={s.liveDot} aria-hidden="true" />
              <span>{url}</span>
            </p>
            <span className={s.elapsedBadge}>{elapsed}</span>
          </div>

          {/* Kinetic masked headline container (stable height prevents layout shift) */}
          <div className={s.headlineMask}>
            <h2 ref={heading} tabIndex={-1} aria-live="polite">
              <span key={currentStage?.id ?? 'waiting'} className={s.headlineReveal}>
                {copy?.headline ?? currentStage?.title ?? 'Mapping your digital presence.'}
              </span>
            </h2>
          </div>

          <p className={s.stageDesc} key={(currentStage?.id ?? 'waiting') + '-desc'}>
            {copy?.desc ?? 'Inspecting public website signals as they arrive.'}
          </p>

          {/* Compact Live Intelligence Feed (verified backend events only) */}
          {recentFeed.length > 0 && (
            <div className={s.intelFeed} aria-label="Live diagnostic activity">
              <div className={s.feedHead}>
                <span>Live intelligence</span>
                {typeof partialChecksCount === 'number' && <b>{partialChecksCount} checks</b>}
              </div>
              <ol className={s.feedList}>
                {recentFeed.map((entry, idx) => (
                  <li key={entry.id} data-status={entry.status} data-latest={idx === 0}>
                    <i className={s.feedDot} aria-hidden="true" />
                    <span className={s.feedText}>{entry.text}</span>
                    <time className={s.feedTime}>{formatClock(entry.elapsedSec)}</time>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      {/* Compact Diagnostic Matrix (2–3 columns, thin separators, zero bloated cards) */}
      {matrixItems.length > 0 && (
        <div className={s.matrixWrap}>
          <div className={s.matrixHead}>
            <span>Diagnostic matrix</span>
            <span>{matrixItems.filter(i => i.state === 'complete').length} / {matrixItems.length} complete</span>
          </div>
          <ul className={s.diagMatrix}>
            {matrixItems.map(item => (
              <li
                key={item.id}
                data-state={item.state}
                aria-current={item.isCurrent ? 'step' : undefined}
              >
                <span className={s.matrixDot} aria-hidden="true" />
                <strong>{item.title}</strong>
                <span className={s.matrixState}>{statusLabel(item.state)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={s.consoleFooter}>
        <span>{measured ? `${Math.round((progressRatio ?? 0) * 100)}% assessed` : 'Awaiting module telemetry'}</span>
        <button type="button" onClick={cancel}>Cancel scan</button>
      </div>
    </section>
  );
}
