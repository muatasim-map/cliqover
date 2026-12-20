'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Globe2 } from 'lucide-react';
import LabsArtwork from '@/components/ui/LabsArtwork';
import { asReport, label, object, type AuditFeedEntry, type AuditModuleProgress, type AuditStage, type AuditTelemetry, type Report } from '@/lib/labs/contract';
import { AuditReport } from './report';
import ScanConsole from './scan-console';
import s from './terminal.module.css';

const capabilities = [
  'SEO Analysis', 'AI Search Readiness · GEO/AEO', 'Content Analysis', 'Accessibility Analysis',
  'Website Security Analysis', 'Social Media Analysis', 'Marketing & Analytics Analysis',
  'Customer Acquisition Analysis', 'Sitemap Analysis', 'Search Indexability', 'Structured Data Analysis',
  'Broken Link Detection', 'Image Optimization Analysis', 'Website Technical Analysis', 'International Readiness',
  'Mobile Website Experience', 'Conversion Design',
];

export default function Terminal({ landing }: { landing?: (scan: (url: string) => void, error: string, lastUrl: string, cancelled: boolean, report: Report | undefined, scanning: ReactNode) => ReactNode } = {}) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Report>();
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

  useEffect(() => {
    if (!busy) return;
    const start = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);
  useEffect(() => () => current.current?.abort(), []);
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
    const controller = new AbortController();
    current.current = controller;
    setUrl(address);
    setBusy(true);
    setReport(undefined);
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

      // Capture genuine module-level progress arrays or individual module updates if streamed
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
        if (parsed.length) setModules(parsed);
      }

      const moduleId = packet.moduleId ?? data.moduleId;
      if (typeof moduleId === 'string' && typeof status === 'string') {
        const modName = typeof packet.moduleName === 'string' ? packet.moduleName : typeof rawTitle === 'string' ? rawTitle : label(moduleId);
        const modGroup = typeof packet.categoryId === 'string' ? label(packet.categoryId) : typeof stage === 'string' ? label(stage) : undefined;
        setModules(previous => {
          const next: AuditModuleProgress = {
            id: moduleId,
            name: modName,
            group: modGroup,
            status,
            assessedCount: typeof packet.assessedCount === 'number' ? packet.assessedCount : undefined,
            checksCount: typeof packet.checksCount === 'number' ? packet.checksCount : undefined,
          };
          return previous.some(item => item.id === moduleId)
            ? previous.map(item => item.id === moduleId ? { ...item, ...next } : item)
            : [...previous, next];
        });
      }

      if ((type === 'stage' || type === 'partial' || type === 'module') && typeof stage === 'string' && typeof status === 'string') {
        const friendlyTitle = typeof rawTitle === 'string' ? rawTitle : label(stage);
        const update: AuditStage = {
          id: stage,
          title: friendlyTitle,
          status,
          detail: detailText,
        };
        setStages(previous => previous.some(item => item.id === stage)
          ? previous.map(item => item.id === stage ? update : item)
          : [...previous, update]);

        const prevCompleted = lastCompletedRef.current;
        const prevChecks = lastChecksRef.current;
        const nextCompleted = typeof completedModules === 'number' ? completedModules : prevCompleted;
        const nextChecks = typeof partialChecksCount === 'number' ? partialChecksCount : prevChecks;
        const didPulse = nextCompleted > prevCompleted || statusTone(status) === 'complete';
        lastCompletedRef.current = nextCompleted;
        lastChecksRef.current = nextChecks;

        setTelemetry(previous => ({
          completedModules: typeof completedModules === 'number' ? completedModules : previous.completedModules,
          totalModules: typeof totalModules === 'number' ? totalModules : previous.totalModules,
          partialChecksCount: typeof partialChecksCount === 'number' ? partialChecksCount : previous.partialChecksCount,
          pulseSeq: didPulse ? (previous.pulseSeq ?? 0) + 1 : previous.pulseSeq ?? 0,
        }));

        // Verified feed line from genuine streamed event only
        const tone = statusTone(status);
        if (detailText) {
          pushFeed(stage, detailText, tone);
        } else if (type === 'partial' && nextChecks > prevChecks) {
          pushFeed(stage, `${friendlyTitle} · ${nextChecks} checks reported`, tone);
        } else if (tone === 'complete') {
          pushFeed(stage, `${friendlyTitle} completed`, 'complete');
        } else if (tone === 'warning' || tone === 'unavailable') {
          pushFeed(stage, `${friendlyTitle} · ${label(status)}`, tone);
        } else {
          pushFeed(stage, `${friendlyTitle} underway`, 'active');
        }
        return;
      }

      if (detailText) {
        pushFeed(type || 'status', detailText, statusTone(typeof status === 'string' ? status : 'info'));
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
      if (!controller.signal.aborted) setReport(result);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(streamFailure && cause instanceof Error ? cause.message : 'The diagnostic connection was interrupted. Please try again.');
      }
    } finally {
      if (current.current === controller) {
        current.current = null;
        setBusy(false);
      }
    }
  }, []);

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
    setReport(undefined);
    setUrl('');
    setError('');
    setCancelled(false);
    requestAnimationFrame(() => (entry.current ?? document.querySelector<HTMLInputElement>('#labs input[name="url"]'))?.focus());
  }

  const scanning = busy
    ? <ScanConsole url={url} stages={stages} modules={modules} feed={feed} telemetry={telemetry} seconds={seconds} cancel={() => { setCancelled(true); current.current?.abort(); }} />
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
        <p className={s.introLead}>Discover where your site stands on search visibility, AI readiness, user experience, and security — and what you may be missing.</p>
        <form className={s.form} onSubmit={event => { event.preventDefault(); void scan(url); }} aria-busy={busy}>
          <Globe2 className={s.formIcon} size={18} aria-hidden="true" />
          <input ref={entry} id="labs-url" type="text" inputMode="url" autoCapitalize="none" autoComplete="url" spellCheck={false} maxLength={2048} placeholder="example.com" aria-label="Website address" required value={url} onChange={e => setUrl(e.target.value)} aria-describedby={error ? 'labs-entry-feedback' : undefined} />
          <button type="submit">Run free audit <span aria-hidden="true">↗</span></button>
        </form>
        <ul className={s.trustRow} aria-label="Audit details">
          <li>Public website</li>
          <li>~20–40 seconds</li>
          <li>No sign-up required</li>
        </ul>
        {error && <p className={s.entryError} id="labs-entry-feedback" role="alert">{error}</p>}
        {cancelled && <p className={s.entryNotice} role="status">Scan cancelled. You can edit the address or try again.</p>}
      </section>
      <div className={s.art}><LabsArtwork /></div>
      <section className={s.capabilities}><h2>What we assess</h2><ul>{capabilities.map(c => <li key={c}>{c}</li>)}</ul></section>
    </div>}
  </main>;
}
