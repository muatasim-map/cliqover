import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  type AuditFeedEntry,
  type AuditModuleProgress,
  type AuditStage,
  type AuditTelemetry,
  type Report,
  label,
} from '@/lib/labs/contract';
import s from './terminal.module.css';

export const STAGE_ORDER = [
  'validating',
  'connecting',
  'discoverability',
  'performance_experience',
  'trust_marketing',
  'ai_analysis',
  'scoring',
] as const;

const DEFAULT_STAGE_COPY = {
  group: 'Website identity',
  protocol: 'DNS · TLS',
  headline: 'Mapping your digital presence.',
  desc: 'Identifying platform signals and public entry points.',
  speed: '1.0',
};

const STAGE_COPY: Record<string, typeof DEFAULT_STAGE_COPY> = {
  validating: DEFAULT_STAGE_COPY,
  connecting: {
    group: 'Connection',
    protocol: 'HTTP · ROOT',
    headline: 'Establishing a connection.',
    desc: 'Verifying live reachability across your public website.',
    speed: '1.15',
  },
  discoverability: {
    group: 'Discoverability',
    protocol: 'SEO · GEO',
    headline: 'Examining your discoverability.',
    desc: 'Inspecting search indexability, sitemaps, and AI crawler signals.',
    speed: '1.45',
  },
  performance_experience: {
    group: 'Experience',
    protocol: 'CWV · UX',
    headline: 'Evaluating your website experience.',
    desc: 'Reviewing responsiveness, speed signals, and visual clarity.',
    speed: '1.6',
  },
  trust_marketing: {
    group: 'Trust & pathways',
    protocol: 'SEC · TAG',
    headline: 'Examining customer pathways.',
    desc: 'Assessing security trust, analytics, and enquiry touchpoints.',
    speed: '1.4',
  },
  ai_analysis: {
    group: 'Intelligence',
    protocol: 'NLP · COPY',
    headline: 'Understanding your content.',
    desc: 'Synthesizing messaging clarity and positioning signals.',
    speed: '1.55',
  },
  scoring: {
    group: 'Digital fingerprint',
    protocol: 'VEC · SCORE',
    headline: 'Assembling your digital fingerprint.',
    desc: 'Combining all completed assessments into your score.',
    speed: '0.85',
  },
};

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·:';

function useDecodeText(text: string, duration = 400): string {
  const [display, setDisplay] = useState(text);
  const prevRef = useRef(text);

  useEffect(() => {
    if (text === prevRef.current) return;
    prevRef.current = text;

    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text);
      return;
    }

    const len = text.length;
    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      if (t >= 1) {
        setDisplay(text);
        return;
      }
      const locked = Math.floor(t * (len + 4)) - 2;
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        if (ch === ' ' || ch === '.' || ch === '·' || ch === '/') {
          out += ch;
        } else if (i <= locked) {
          out += ch;
        } else if (i <= locked + 4) {
          const seed = Math.abs(Math.floor(now * 0.045) + i * 7);
          out += GLYPHS[seed % GLYPHS.length];
        } else {
          out += ch;
        }
      }
      setDisplay(out);
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [text, duration]);

  return display;
}

function useMorphScore(active: boolean, target: number | null | undefined, duration = 1150) {
  const [val, setVal] = useState<number>(0);

  useEffect(() => {
    if (!active || typeof target !== 'number' || !Number.isFinite(target)) {
      setVal(0);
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
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, target, duration]);

  return val;
}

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

const fpPoint = (i: number, n: number, radius: number) => {
  const angle = (2 * Math.PI * i) / n - Math.PI / 2;
  return [110 + Math.cos(angle) * radius, 110 + Math.sin(angle) * radius];
};

/**
 * Orbital Intelligence Core → Digital Fingerprint Morph:
 * Multi-axis 3D gyroscope with depth occlusion, traveling particle nodes,
 * stage-reactive speed, SVG progress arc, and seamless morph directly into
 * the real Digital Fingerprint category geometry when the report completes.
 */
function OrbitalCore({
  completed,
  total,
  progressRatio,
  pulseSeq,
  orbitSpeed,
  morphReport,
  isMorphing,
  stageIndex,
  checksCount,
  elapsed,
  protocol,
}: {
  completed?: number;
  total?: number;
  progressRatio?: number;
  pulseSeq: number;
  orbitSpeed: string;
  morphReport?: Report;
  isMorphing: boolean;
  stageIndex: number;
  checksCount?: number;
  elapsed: string;
  protocol: string;
}) {
  const radius = 114;
  const circ = 2 * Math.PI * radius;
  const hasProgress = typeof progressRatio === 'number' && Number.isFinite(progressRatio);
  const ratio = isMorphing ? 1 : hasProgress ? Math.max(0.03, Math.min(1, progressRatio!)) : 0.22;
  const dashOffset = circ * (1 - ratio);
  const glowOpacity = isMorphing ? 0.92 : hasProgress ? 0.35 + ratio * 0.55 : 0.38;
  const morphScore = useMorphScore(isMorphing, morphReport?.overallScore);

  const categories = morphReport?.categories ?? [];
  const wedgeWidth = categories.length > 0 ? 0.79 / categories.length : 0;
  const xy = (index: number, r: number) => fpPoint(index, categories.length, r).join(' ');

  return (
    <div className={s.instrument} aria-hidden="true">
      <div
        className={s.orbitalCore}
        data-measured={hasProgress || isMorphing}
        data-morphing={isMorphing}
        style={{ '--core-glow': String(glowOpacity), '--orbit-speed': orbitSpeed } as CSSProperties}
      >
        <div className={s.coreHalo} />

        {/* Back-half occluded orbital planes */}
        <div className={s.orbitLayer + ' ' + s.orbitBack}>
          <span className={s.gyro + ' ' + s.gyroA}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroB}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroC}><i className={s.comet} /></span>
        </div>

        {/* Morph layer: exact Digital Fingerprint geometry matching report.tsx */}
        {isMorphing && categories.length > 0 && (
          <svg className={s.morphSvg} viewBox="0 0 220 220">
            {[30, 47, 66, 85, 102].map((r, i) => (
              <circle
                key={r}
                cx="110"
                cy="110"
                r={r}
                className={s.morphGridRing}
                style={{ '--ring-i': i } as CSSProperties}
              />
            ))}
            {categories.map((cat, i) => {
              const available = typeof cat.score === 'number';
              const r = available ? 34 + 0.64 * Math.max(0, Math.min(100, cat.score!)) : 98;
              const a = i - wedgeWidth / 2;
              const b = i + wedgeWidth / 2;
              const d = ['M', xy(a, 30), 'L', xy(a, r), 'A', r, r, 0, 0, 1, xy(b, r), 'L', xy(b, 30), 'A', 30, 30, 0, 0, 0, xy(a, 30), 'Z'].join(' ');
              return (
                <path
                  key={cat.id}
                  d={d}
                  className={s.morphWedge}
                  data-available={available}
                  style={{ '--wedge-i': i } as CSSProperties}
                />
              );
            })}
          </svg>
        )}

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
            data-indeterminate={!hasProgress && !isMorphing}
          />
        </svg>

        {pulseSeq > 0 && <span key={pulseSeq} className={s.energyPulse} />}
        {isMorphing && <span className={s.morphBurst} />}

        {/* Central computational nucleus */}
        <div className={s.nucleus}>
          <b>
            {isMorphing && typeof morphReport?.overallScore === 'number'
              ? morphScore
              : hasProgress && typeof completed === 'number' && typeof total === 'number'
                ? `${completed}/${total}`
                : '—'}
          </b>
          <small>
            {isMorphing
              ? 'Fingerprint'
              : hasProgress
                ? 'Modules done'
                : 'Connecting'}
          </small>
        </div>

        {/* Front-half foreground orbital planes */}
        <div className={s.orbitLayer + ' ' + s.orbitFront}>
          <span className={s.gyro + ' ' + s.gyroA}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroB}><i className={s.comet} /></span>
          <span className={s.gyro + ' ' + s.gyroC}><i className={s.comet} /></span>
        </div>
      </div>

      {/* Compact monospaced telemetry beneath sphere (strictly genuine values) */}
      <dl className={s.coreTelemetry}>
        <div>
          <dt>Stage</dt>
          <dd>{String(Math.min(STAGE_ORDER.length, stageIndex + 1)).padStart(2, '0')}/{String(STAGE_ORDER.length).padStart(2, '0')}</dd>
        </div>
        <div>
          <dt>Layer</dt>
          <dd>{isMorphing ? 'LOCKED' : protocol}</dd>
        </div>
        <div>
          <dt>Checks</dt>
          <dd>{typeof checksCount === 'number' ? checksCount : '—'}</dd>
        </div>
        <div>
          <dt>Elapsed</dt>
          <dd>{elapsed}</dd>
        </div>
      </dl>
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
  morphing = false,
  morphReport,
  reportReady = false,
  revealNow,
}: {
  url: string;
  stages: AuditStage[];
  modules?: AuditModuleProgress[];
  feed?: AuditFeedEntry[];
  telemetry: AuditTelemetry;
  seconds: number;
  cancel: () => void;
  morphing?: boolean;
  morphReport?: Report;
  reportReady?: boolean;
  revealNow?: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  const currentStage = [...stages].reverse().find(stage => normalizeState(stage.status) === 'active')
    ?? stages[stages.length - 1];

  const activeStageKey = morphing ? 'scoring' : currentStage?.id ?? 'validating';
  const stageMeta = STAGE_COPY[activeStageKey] ?? DEFAULT_STAGE_COPY;
  const stageIndex = Math.max(0, STAGE_ORDER.indexOf(activeStageKey as (typeof STAGE_ORDER)[number]));

  const targetHeadline = morphing
    ? 'Digital fingerprint ready.'
    : currentStage
      ? (STAGE_COPY[currentStage.id]?.headline ?? currentStage.title ?? 'Mapping your digital presence.')
      : 'Mapping your digital presence.';

  const targetDesc = morphing
    ? 'Translating verified diagnostic signals into your interactive report.'
    : currentStage
      ? (STAGE_COPY[currentStage.id]?.desc ?? 'Inspecting public website signals as they arrive.')
      : 'Inspecting public website signals as they arrive.';

  const targetKicker = morphing
    ? 'LOCKED · FINGERPRINT'
    : `${String(stageIndex + 1).padStart(2, '0')} / ${String(STAGE_ORDER.length).padStart(2, '0')} · ${stageMeta.group}`;

  const decodedHeadline = useDecodeText(targetHeadline, 420);
  const decodedKicker = useDecodeText(targetKicker, 300);

  const { completedModules, totalModules, partialChecksCount, pulseSeq = 0 } = telemetry;
  const measured = typeof completedModules === 'number' && typeof totalModules === 'number' && totalModules > 0;
  const progressRatio = measured ? completedModules / totalModules : undefined;
  const checksCount = morphing && morphReport ? morphReport.checks.length : partialChecksCount;
  const elapsed = formatClock(seconds);

  // Up to 6 recent genuine intelligence observations (newest at top, graduated emphasis)
  const recentFeed = useMemo(() => [...feed].slice(-6).reverse(), [feed]);

  // Map real stage statuses for the 7-segment chapter progress bar
  const chapterStates = useMemo(() => {
    const map = new Map<string, MatrixState>();
    for (const st of stages) map.set(st.id, normalizeState(st.status));
    return STAGE_ORDER.map((id, idx) => {
      if (morphing) return { id, label: STAGE_COPY[id]?.group ?? label(id), state: 'complete' as MatrixState };
      const raw = map.get(id);
      if (raw) return { id, label: STAGE_COPY[id]?.group ?? label(id), state: raw };
      if (idx === stageIndex) return { id, label: STAGE_COPY[id]?.group ?? label(id), state: 'active' as MatrixState };
      if (idx < stageIndex) return { id, label: STAGE_COPY[id]?.group ?? label(id), state: 'complete' as MatrixState };
      return { id, label: STAGE_COPY[id]?.group ?? label(id), state: 'queued' as MatrixState };
    });
  }, [stages, stageIndex, morphing]);

  // Compact matrix derives strictly from real streamed modules or real stages
  const matrixItems = useMemo(() => {
    if (modules.length > 0) {
      return modules.map(m => ({
        id: m.id,
        title: m.name,
        state: morphing && normalizeState(m.status) === 'active' ? ('complete' as MatrixState) : normalizeState(m.status),
        isCurrent: !morphing && normalizeState(m.status) === 'active',
      }));
    }
    return stages.map(st => ({
      id: st.id,
      title: STAGE_COPY[st.id]?.group ?? st.title ?? label(st.id),
      state: morphing && normalizeState(st.status) === 'active' ? ('complete' as MatrixState) : normalizeState(st.status),
      isCurrent: !morphing && currentStage?.id === st.id && normalizeState(st.status) === 'active',
    }));
  }, [modules, stages, currentStage, morphing]);

  return (
    <section className={s.console} data-morphing={morphing} aria-label="Live website diagnostic">
      {/* Segmented 7-chapter diagnostic progress bar */}
      <ol className={s.chapterBar} aria-label="Diagnostic stages">
        {chapterStates.map(ch => (
          <li key={ch.id} data-state={ch.state} title={ch.label}>
            <span className={s.chapterTrack} aria-hidden="true"><i /></span>
            <span className={s.chapterLabel}>{ch.label}</span>
          </li>
        ))}
      </ol>

      <div className={s.consoleHero}>
        <OrbitalCore
          completed={completedModules}
          total={totalModules}
          progressRatio={progressRatio}
          pulseSeq={pulseSeq}
          orbitSpeed={morphing ? '0.45' : stageMeta.speed}
          morphReport={morphReport}
          isMorphing={morphing}
          stageIndex={stageIndex}
          checksCount={checksCount}
          elapsed={elapsed}
          protocol={stageMeta.protocol}
        />

        <div className={s.consoleCopy}>
          <div className={s.consoleTopRow}>
            <p className={s.target}>
              <i className={s.liveDot} data-locked={morphing} aria-hidden="true" />
              <span>{url}</span>
            </p>
            <span className={s.chapterKicker}>{decodedKicker}</span>
          </div>

          <div className={s.headlineMask}>
            <h2 ref={heading} tabIndex={-1} aria-live="polite" className={s.consoleHeadline}>
              <span key={morphing ? 'morph' : currentStage?.id ?? 'waiting'} className={s.headlineReveal}>
                {decodedHeadline}
              </span>
            </h2>
          </div>

          <p className={s.stageDesc} key={(morphing ? 'morph' : currentStage?.id ?? 'waiting') + '-desc'}>
            {targetDesc}
          </p>

          {recentFeed.length > 0 && (
            <div className={s.intelFeed} aria-label="Live diagnostic activity">
              <div className={s.feedHead}>
                <span>Live intelligence</span>
                {typeof checksCount === 'number' && <b>{checksCount} checks</b>}
              </div>
              <ol className={s.feedList}>
                {recentFeed.map((entry, idx) => (
                  <li
                    key={entry.id}
                    data-status={entry.status}
                    data-latest={idx === 0}
                    style={{ '--feed-rank': idx } as CSSProperties}
                  >
                    {idx === 0 && !morphing && <span className={s.scanBeam} aria-hidden="true" />}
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

      {matrixItems.length > 0 && (
        <div className={s.matrixWrap}>
          <div className={s.matrixHead}>
            <span>Diagnostic matrix</span>
            <span>{matrixItems.filter(i => i.state === 'complete').length} / {matrixItems.length} complete</span>
          </div>
          <ul className={s.diagMatrix}>
            {matrixItems.map((item, idx) => (
              <li
                key={item.id}
                data-state={item.state}
                aria-current={item.isCurrent ? 'step' : undefined}
                style={{ '--item-i': Math.min(idx, 18) } as CSSProperties}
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
        <span>
          {morphing
            ? 'Opening interactive report…'
            : measured
              ? `${Math.round((progressRatio ?? 0) * 100)}% assessed`
              : 'Initializing diagnostic telemetry'}
        </span>
        <div className={s.footerActions}>
          {reportReady && !morphing && revealNow && (
            <button type="button" className={s.skipBtn} onClick={revealNow}>
              View results now <span aria-hidden="true">↗</span>
            </button>
          )}
          {!morphing && (
            <button type="button" onClick={cancel}>Cancel scan</button>
          )}
        </div>
      </div>
    </section>
  );
}
