'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Globe2 } from 'lucide-react';
import LabsSpecimen from '@/components/ui/LabsSpecimen';
import { exampleAudit } from '@/lib/labs/example';
import { asReport, label, object, type AuditFeedEntry, type AuditModuleProgress, type AuditStage, type AuditTelemetry, type Report } from '@/lib/labs/contract';
import { AuditReport } from './report';
import ScanConsole from './scan-console';
import s from './terminal.module.css';

const MIN_CINEMATIC_MS = 8000;
const MORPH_MS = 1650;

type QueuedEvent =
  | {
      kind: 'stage';
      stage: string;
      status: string;
      friendlyTitle: string;
      detail?: string;
      completedModules?: number;
      totalModules?: number;
      partialChecksCount?: number;
      feedText: string;
      tone: AuditFeedEntry['status'];
    }
  | {
      kind: 'modules';
      modules: AuditModuleProgress[];
    }
  | {
      kind: 'module';
      module: AuditModuleProgress;
    }
  | {
      kind: 'feed';
      id: string;
      text: string;
      tone: AuditFeedEntry['status'];
    };

export default function Terminal({ landing }: { landing?: (scan: (url: string) => void, error: string, lastUrl: string, cancelled: boolean, report: Report | undefined, scanning: ReactNode) => ReactNode } = {}) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [morphing, setMorphing] = useState(false);
  const [reportReady, setReportReady] = useState(false);
  const [report, setReport] = useState<Report>();
  const [morphReport, setMorphReport] = useState<Report>();
  const [stages, setStages] = useState<AuditStage[]>([]);
  const [modules, setModules] = useState<AuditModuleProgress[]>([]);
  const [feed, setFeed] = useState<AuditFeedEntry[]>([]);
  const [telemetry, setTelemetry] = useState<AuditTelemetry>({});
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [cancelled, setCancelled] = useState(false);

  const current = useRef<AbortController | null>(null);
  const entry = useRef<HTMLInputElement>(null);
  const scanStartRef = useRef(0);
  const lastCompletedRef = useRef(0);
  const lastChecksRef = useRef(0);
  const lastFeedKeyRef = useRef('');
  const queueRef = useRef<QueuedEvent[]>([]);
  const streamDoneRef = useRef(false);
  const pendingReportRef = useRef<Report | undefined>(undefined);
  const scoringQueuedRef = useRef(false);
  const pumpTimerRef = useRef<number | null>(null);
  const morphTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (pumpTimerRef.current !== null) {
      window.clearTimeout(pumpTimerRef.current);
      pumpTimerRef.current = null;
    }
    if (morphTimerRef.current !== null) {
      window.clearTimeout(morphTimerRef.current);
      morphTimerRef.current = null;
    }
  }, []);

  const finishIntoMorph = useCallback((finalReport: Report) => {
    if (current.current?.signal.aborted) return;
    if (pumpTimerRef.current !== null) {
      window.clearTimeout(pumpTimerRef.current);
      pumpTimerRef.current = null;
    }
    queueRef.current = [];

    if (reducedMotionRef.current) {
      pendingReportRef.current = undefined;
      setMorphReport(undefined);
      setMorphing(false);
      setReportReady(false);
      setReport(finalReport);
      current.current = null;
      setBusy(false);
      return;
    }

    setMorphReport(finalReport);
    setTelemetry(prev => ({
      completedModules: finalReport.modules.length || prev.completedModules,
      totalModules: finalReport.modules.length || prev.totalModules,
      partialChecksCount: finalReport.checks.length || prev.partialChecksCount,
      pulseSeq: (prev.pulseSeq ?? 0) + 1,
    }));
    setMorphing(true);

    morphTimerRef.current = window.setTimeout(() => {
      morphTimerRef.current = null;
      if (current.current?.signal.aborted) return;
      pendingReportRef.current = undefined;
      setMorphReport(undefined);
      setMorphing(false);
      setReportReady(false);
      setReport(finalReport);
      current.current = null;
      setBusy(false);
    }, MORPH_MS);
  }, []);

  const revealNow = useCallback(() => {
    const finalReport = pendingReportRef.current;
    if (!finalReport || morphTimerRef.current !== null) return;
    finishIntoMorph(finalReport);
  }, [finishIntoMorph]);

  useEffect(() => {
    if (!busy || morphing) return;
    const start = scanStartRef.current || Date.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [busy, morphing]);

  useEffect(() => () => {
    clearTimers();
    current.current?.abort();
  }, [clearTimers]);

  useEffect(() => { if (report) document.getElementById('labs-report')?.focus(); }, [report]);
  useEffect(() => {
    if (!busy && (error || cancelled)) {
      (entry.current ?? document.querySelector<HTMLInputElement>('#labs input[name="url"]'))?.focus();
    }
  }, [busy, error, cancelled]);

  const scan = useCallback(async (target: string) => {
    const address = target.trim();
    if (current.current) return;
    if (!address) {
      setError('Enter a public website address to start your audit.');
      return;
    }

    clearTimers();
    const controller = new AbortController();
    current.current = controller;
    reducedMotionRef.current = typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setUrl(address);
    setBusy(true);
    setMorphing(false);
    setReportReady(false);
    setReport(undefined);
    setMorphReport(undefined);
    setError('');
    setCancelled(false);
    setSeconds(0);
    setStages([]);
    setModules([]);
    setFeed([]);
    setTelemetry({});

    scanStartRef.current = Date.now();
    lastCompletedRef.current = 0;
    lastChecksRef.current = 0;
    lastFeedKeyRef.current = '';
    queueRef.current = [];
    streamDoneRef.current = false;
    pendingReportRef.current = undefined;
    scoringQueuedRef.current = false;

    let result: Report | undefined;
    let streamFailure = false;

    const pushFeed = (id: string, text: string, status: AuditFeedEntry['status']) => {
      const clean = text.trim();
      if (!clean) return;
      const dedupeKey = `${id}:${status}:${clean}`;
      if (lastFeedKeyRef.current === dedupeKey) return;
      lastFeedKeyRef.current = dedupeKey;
      const elapsedSec = Math.max(0, Math.floor((Date.now() - scanStartRef.current) / 1000));
      setFeed(previous => [...previous, { id: `${dedupeKey}:${previous.length}`, text: clean, status, elapsedSec }].slice(-14));
    };

    const statusTone = (status: string): AuditFeedEntry['status'] => {
      if (['completed', 'complete', 'passed'].includes(status)) return 'complete';
      if (['started', 'running', 'in_progress'].includes(status)) return 'active';
      if (['warning', 'partial', 'partially_assessed', 'limited'].includes(status)) return 'warning';
      if (['unavailable', 'failed', 'error'].includes(status)) return 'unavailable';
      return 'info';
    };

    const applyEvent = (ev: QueuedEvent) => {
      if (ev.kind === 'modules') {
        setModules(ev.modules);
        return;
      }
      if (ev.kind === 'module') {
        setModules(previous => previous.some(item => item.id === ev.module.id)
          ? previous.map(item => item.id === ev.module.id ? { ...item, ...ev.module } : item)
          : [...previous, ev.module]);
        return;
      }
      if (ev.kind === 'feed') {
        pushFeed(ev.id, ev.text, ev.tone);
        return;
      }

      const update: AuditStage = {
        id: ev.stage,
        title: ev.friendlyTitle,
        status: ev.status,
        detail: ev.detail,
      };
      setStages(previous => previous.some(item => item.id === ev.stage)
        ? previous.map(item => item.id === ev.stage ? update : item)
        : [...previous, update]);

      const prevCompleted = lastCompletedRef.current;
      const nextCompleted = typeof ev.completedModules === 'number' ? ev.completedModules : prevCompleted;
      const nextChecks = typeof ev.partialChecksCount === 'number' ? ev.partialChecksCount : lastChecksRef.current;
      const didPulse = nextCompleted > prevCompleted || ev.tone === 'complete';
      lastCompletedRef.current = nextCompleted;
      lastChecksRef.current = nextChecks;

      setTelemetry(previous => ({
        completedModules: typeof ev.completedModules === 'number' ? ev.completedModules : previous.completedModules,
        totalModules: typeof ev.totalModules === 'number' ? ev.totalModules : previous.totalModules,
        partialChecksCount: typeof ev.partialChecksCount === 'number' ? ev.partialChecksCount : previous.partialChecksCount,
        pulseSeq: didPulse ? (previous.pulseSeq ?? 0) + 1 : previous.pulseSeq ?? 0,
      }));

      pushFeed(ev.stage, ev.feedText, ev.tone);
    };

    const schedulePump = (delay = 0) => {
      if (pumpTimerRef.current !== null || controller.signal.aborted) return;
      pumpTimerRef.current = window.setTimeout(() => {
        pumpTimerRef.current = null;
        if (controller.signal.aborted) return;

        // Under reduced motion, drain immediately without artificial pacing
        if (reducedMotionRef.current) {
          while (queueRef.current.length > 0) {
            applyEvent(queueRef.current.shift()!);
          }
          if (streamDoneRef.current && pendingReportRef.current) {
            finishIntoMorph(pendingReportRef.current);
          }
          return;
        }

        const next = queueRef.current.shift();
        if (next) {
          applyEvent(next);
          const remaining = queueRef.current.length;
          const elapsed = Date.now() - scanStartRef.current;
          const timeLeft = Math.max(0, MIN_CINEMATIC_MS - elapsed);

          let nextDelay: number;
          if (next.kind === 'modules' || next.kind === 'module') {
            nextDelay = remaining > 6 ? 180 : 320;
          } else if (next.kind === 'stage') {
            nextDelay = streamDoneRef.current && remaining > 0
              ? Math.max(450, Math.min(1100, Math.floor(timeLeft / (remaining + 1))))
              : remaining > 4 ? 700 : 1000;
          } else {
            nextDelay = remaining > 5 ? 520 : 880;
          }
          schedulePump(nextDelay);
          return;
        }

        // Queue is empty: if real report has arrived, gracefully close out the scoring chapter
        if (streamDoneRef.current && pendingReportRef.current) {
          const finalReport = pendingReportRef.current;
          const elapsed = Date.now() - scanStartRef.current;

          if (!scoringQueuedRef.current && elapsed < MIN_CINEMATIC_MS - 1200) {
            scoringQueuedRef.current = true;
            const totalMods = finalReport.modules.length;
            const totalChecks = finalReport.checks.length;
            const realCats = finalReport.categories.length;
            queueRef.current.push({
              kind: 'modules',
              modules: finalReport.modules.map(m => ({
                id: m.id,
                name: m.name,
                group: m.categoryId ? label(m.categoryId) : undefined,
                status: m.status,
                assessedCount: m.assessedCount,
                checksCount: m.checksCount,
              })),
            });
            queueRef.current.push({
              kind: 'stage',
              stage: 'scoring',
              status: 'running',
              friendlyTitle: 'Digital fingerprint',
              detail: `Synthesizing ${realCats} diagnostic categories from ${totalChecks} checks.`,
              completedModules: totalMods,
              totalModules: totalMods,
              partialChecksCount: totalChecks,
              feedText: `Synthesizing ${realCats} diagnostic categories from ${totalChecks} checks.`,
              tone: 'active',
            });
            schedulePump(350);
            return;
          }

          const remainingMs = MIN_CINEMATIC_MS - elapsed;
          if (remainingMs > 200) {
            pumpTimerRef.current = window.setTimeout(() => {
              pumpTimerRef.current = null;
              if (!controller.signal.aborted && pendingReportRef.current) {
                finishIntoMorph(pendingReportRef.current);
              }
            }, Math.min(remainingMs, 2600));
          } else {
            finishIntoMorph(finalReport);
          }
        }
      }, delay);
    };

    const enqueue = (ev: QueuedEvent) => {
      if (reducedMotionRef.current) {
        applyEvent(ev);
        return;
      }
      queueRef.current.push(ev);
      schedulePump(queueRef.current.length === 1 ? 60 : undefined);
    };

    function receive(value: unknown) {
      const packet = object(value);
      const data = object(packet.data ?? packet.payload);
      const type = String(packet.type ?? packet.event ?? '');
      const nextReport = [value, packet.result, packet.report, packet.audit, data, data.result, data.report, data.audit]
        .map(asReport).find(Boolean);
      if (nextReport) { result = nextReport; return; }
      if (type === 'error' || packet.error || data.error) {
        streamFailure = true;
        throw new Error('The diagnostic service could not complete this assessment.');
      }

      const stage = packet.stage ?? data.stage;
      const rawTitle = packet.label ?? data.label ?? packet.title ?? data.title;
      const status = packet.status ?? data.status;
      const completedModules = packet.completedModules ?? data.completedModules;
      const totalModules = packet.totalModules ?? data.totalModules;
      const partialChecksCount = packet.partialChecksCount ?? data.partialChecksCount;
      const detailText = [packet.message, packet.summary, packet.detail, packet.observation, data.message, data.summary, data.detail]
        .find(item => typeof item === 'string' && item.trim().length > 0) as string | undefined;

      const rawModules = Array.isArray(packet.modules) ? packet.modules : Array.isArray(data.modules) ? data.modules : null;
      if (rawModules) {
        const parsed: AuditModuleProgress[] = rawModules.flatMap(item => {
          const m = object(item);
          if (typeof m.id !== 'string' || typeof m.status !== 'string') return [];
          return [{
            id: m.id,
            name: typeof m.name === 'string' ? m.name : label(m.id),
            group: typeof m.categoryId === 'string' ? label(m.categoryId) : typeof m.group === 'string' ? m.group : undefined,
            status: m.status,
            assessedCount: typeof m.assessedCount === 'number' ? m.assessedCount : undefined,
            checksCount: typeof m.checksCount === 'number' ? m.checksCount : undefined,
          }];
        });
        if (parsed.length) enqueue({ kind: 'modules', modules: parsed });
      }

      const moduleId = packet.moduleId ?? data.moduleId;
      if (typeof moduleId === 'string' && typeof status === 'string') {
        const modName = typeof packet.moduleName === 'string' ? packet.moduleName : typeof rawTitle === 'string' ? rawTitle : label(moduleId);
        const modGroup = typeof packet.categoryId === 'string' ? label(packet.categoryId) : typeof stage === 'string' ? label(stage) : undefined;
        enqueue({
          kind: 'module',
          module: {
            id: moduleId,
            name: modName,
            group: modGroup,
            status,
            assessedCount: typeof packet.assessedCount === 'number' ? packet.assessedCount : undefined,
            checksCount: typeof packet.checksCount === 'number' ? packet.checksCount : undefined,
          },
        });
      }

      if ((type === 'stage' || type === 'partial' || type === 'module') && typeof stage === 'string' && typeof status === 'string') {
        const friendlyTitle = typeof rawTitle === 'string' ? rawTitle : label(stage);
        const tone = statusTone(status);
        const feedText = detailText
          ? detailText
          : type === 'partial' && typeof partialChecksCount === 'number'
            ? `${friendlyTitle} · ${partialChecksCount} checks reported`
            : tone === 'complete'
              ? `${friendlyTitle} completed`
              : tone === 'warning' || tone === 'unavailable'
                ? `${friendlyTitle} · ${label(status)}`
                : `${friendlyTitle} underway`;

        enqueue({
          kind: 'stage',
          stage,
          status,
          friendlyTitle,
          detail: detailText,
          completedModules: typeof completedModules === 'number' ? completedModules : undefined,
          totalModules: typeof totalModules === 'number' ? totalModules : undefined,
          partialChecksCount: typeof partialChecksCount === 'number' ? partialChecksCount : undefined,
          feedText,
          tone,
        });
        return;
      }

      if (detailText) {
        enqueue({
          kind: 'feed',
          id: type || 'status',
          text: detailText,
          tone: statusTone(typeof status === 'string' ? status : 'info'),
        });
      }
    }

    try {
      const response = await fetch('/api/labs/audit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: address }), signal: controller.signal,
      });
      const type = response.headers.get('content-type') || '';
      if (!response.ok) {
        const payload = object(await response.json().catch(() => undefined));
        const message = object(payload.error).message;
        streamFailure = true;
        throw new Error(typeof message === 'string' ? message : 'The diagnostic service is unavailable.');
      }
      if (type.includes('ndjson') && response.body) {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let pending = '';
        try {
          while (!result) {
            const { done, value } = await reader.read();
            if (done) {
              if (pending.trim()) receive(JSON.parse(pending));
              break;
            }
            const lines = (pending + value).split('\n');
            pending = lines.pop() || '';
            for (const line of lines) if (line.trim()) receive(JSON.parse(line));
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
      } else {
        receive(await response.json());
      }
      if (!result) {
        streamFailure = true;
        throw new Error('The connection ended before the assessment arrived. Please try again.');
      }

      if (!controller.signal.aborted) {
        pendingReportRef.current = result;
        streamDoneRef.current = true;
        setReportReady(true);
        if (reducedMotionRef.current) {
          finishIntoMorph(result);
        } else {
          schedulePump(120);
        }
      }
    } catch (cause) {
      clearTimers();
      queueRef.current = [];
      streamDoneRef.current = false;
      pendingReportRef.current = undefined;
      if (!controller.signal.aborted) {
        setError(streamFailure && cause instanceof Error ? cause.message : 'The diagnostic connection was interrupted. Please try again.');
        setReportReady(false);
        setMorphing(false);
        setMorphReport(undefined);
        if (current.current === controller) {
          current.current = null;
          setBusy(false);
        }
      }
    }
  }, [clearTimers, finishIntoMorph]);

  const cancelScan = useCallback(() => {
    clearTimers();
    queueRef.current = [];
    streamDoneRef.current = false;
    pendingReportRef.current = undefined;
    setCancelled(true);
    setMorphing(false);
    setReportReady(false);
    setMorphReport(undefined);
    current.current?.abort();
    current.current = null;
    setBusy(false);
  }, [clearTimers]);

  useEffect(() => {
    if (landing) return;
    const location = new URL(window.location.href);
    const target = location.searchParams.get('url')?.trim();
    if (!target || target.length > 2048) return;
    setUrl(target);
    if (location.searchParams.get('run') !== '1') return;

    const timer = window.setTimeout(() => {
      location.searchParams.delete('run');
      location.searchParams.delete('url');
      window.history.replaceState(null, '', location);
      void scan(target);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [scan, landing]);

  function reset() {
    clearTimers();
    setReport(undefined);
    setMorphReport(undefined);
    setMorphing(false);
    setReportReady(false);
    setUrl('');
    setError('');
    setCancelled(false);
    requestAnimationFrame(() => (entry.current ?? document.querySelector<HTMLInputElement>('#labs input[name="url"]'))?.focus());
  }

  const scanning = busy
    ? <ScanConsole
        url={url}
        stages={stages}
        modules={modules}
        feed={feed}
        telemetry={telemetry}
        seconds={seconds}
        cancel={cancelScan}
        morphing={morphing}
        morphReport={morphReport}
        reportReady={reportReady}
        revealNow={revealNow}
      />
    : undefined;

  if (landing) return landing(scan, error, url, cancelled, report, scanning);
  const experience = report ? <AuditReport report={report} reset={reset} /> : scanning;

  return <main className={s.shell}>
    <header className={s.header}>
      <Link href="/" className={s.brand} aria-label="Cliqover home">
        <Image src="/images/logo/labs.svg" alt="" width={28} height={28} />
        <Image className={s.wordmark} src="/images/logo/logo.svg" alt="Cliqover" width={138} height={42} />
        <span className={s.brandBadge}>Labs</span>
      </Link>
      <nav className={s.headerNav} aria-label="Labs navigation">
        <Link href="/#work" className={s.back}>View our work</Link>
        <Link href="/#contact" className={s.headerCta}>Start a project ↗</Link>
      </nav>
    </header>
    {experience ?? <div className={s.workspace}>
      <section className={s.intro}>
        <p className={s.eyebrow}>Website diagnostics</p>
        <h1>What’s holding your website back<span className={s.question}>?</span></h1>
        <form className={s.form} onSubmit={event => { event.preventDefault(); void scan(url); }} aria-busy={busy}>
          <Globe2 className={s.formIcon} size={18} aria-hidden="true" />
          <input ref={entry} id="labs-url" type="text" inputMode="url" autoCapitalize="none" autoComplete="url" spellCheck={false} maxLength={2048} placeholder="example.com" aria-label="Website address" required value={url} onChange={e => setUrl(e.target.value)} aria-describedby={error ? 'labs-entry-feedback' : undefined} />
          <button type="submit">Run free audit <span aria-hidden="true">↗</span></button>
        </form>
        <ul className={s.trustRow} aria-label="Audit details">
          <li>Public website</li>
          <li>Results in under a minute</li>
          <li>No sign-up required</li>
        </ul>
        {error && <p className={s.entryError} id="labs-entry-feedback" role="alert">{error}</p>}
        {cancelled && <p className={s.entryNotice} role="status">Scan cancelled. You can edit the address or try again.</p>}
      </section>
      <div className={s.example}><LabsSpecimen data={exampleAudit} example /></div>
    </div>}
  </main>;
}
