'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import LabsArtwork from '@/components/ui/LabsArtwork';
import { asReport, label, object, type AuditStage, type AuditTelemetry, type Report } from '@/lib/labs/contract';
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
  const [telemetry, setTelemetry] = useState<AuditTelemetry>({});
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [cancelled, setCancelled] = useState(false);
  const current = useRef<AbortController | null>(null);
  const entry = useRef<HTMLInputElement>(null);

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
    setTelemetry({});
    let result: Report | undefined;
    let streamFailure = false;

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
      const { stage, label: title, status, completedModules, totalModules, partialChecksCount } = packet;
      if ((type === 'stage' || type === 'partial') && typeof stage === 'string' && typeof status === 'string') {
        const update = { id: stage, title: typeof title === 'string' ? title : label(stage), status };
        setStages(previous => previous.some(item => item.id === stage)
          ? previous.map(item => item.id === stage ? update : item)
          : [...previous, update]);
        setTelemetry(previous => ({
          completedModules: typeof completedModules === 'number' ? completedModules : previous.completedModules,
          totalModules: typeof totalModules === 'number' ? totalModules : previous.totalModules,
          partialChecksCount: typeof partialChecksCount === 'number' ? partialChecksCount : previous.partialChecksCount,
        }));
        return;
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
    ? <ScanConsole url={url} stages={stages} telemetry={telemetry} seconds={seconds} cancel={() => { setCancelled(true); current.current?.abort(); }} />
    : undefined;

  if (landing) return landing(scan, error, url, cancelled, report, scanning);
  const experience = report ? <AuditReport report={report} reset={reset} /> : scanning;

  return <main className={s.shell}>
    <header className={s.header}>
      <Link href="/" className={s.brand} aria-label="Cliqover home">
        <Image src="/images/logo/labs.svg" alt="" width={32} height={32} />
        <Image className={s.wordmark} src="/images/logo/logo.svg" alt="Cliqover" width={152} height={46} /><span>Labs</span>
      </Link>
      <Link href="/#work" className={s.back}>View our work <span aria-hidden="true">↗</span></Link>
    </header>
    {experience ?? <div className={s.workspace}>
      <section className={s.intro}>
        <p className={s.eyebrow}>Website diagnostics</p>
        <h1>What’s holding your website back<span className={s.question}>?</span></h1>
        <p>See where your website stands on search visibility, accessibility, and technical health.</p>
        <form className={s.form} onSubmit={event => { event.preventDefault(); void scan(url); }} aria-busy={busy}>
          <label htmlFor="labs-url">Website address</label>
          <input ref={entry} id="labs-url" type="text" inputMode="url" autoCapitalize="none" autoComplete="url" spellCheck={false} maxLength={2048} placeholder="example.com" required value={url} onChange={e => setUrl(e.target.value)} aria-describedby={error ? 'labs-entry-feedback' : undefined} />
          <button className="m-btn"><span className="m-btn__label">Start diagnostic</span><span aria-hidden="true">↗</span></button>
        </form>
        {error && <p className={s.entryError} id="labs-entry-feedback" role="alert">{error}</p>}
        {cancelled && <p className={s.entryNotice} role="status">Scan cancelled. You can edit the address or try again.</p>}
      </section>
      <div className={s.art}><LabsArtwork /></div>
      <section className={s.panel + ' ' + s.capabilities}><h2>What we check</h2><ul>{capabilities.map(c => <li key={c}>{c}</li>)}</ul></section>
    </div>}
  </main>;
}
