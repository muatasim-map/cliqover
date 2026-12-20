'use client';

import Image from 'next/image';
import Terminal from '@/app/labs/terminal';
import LabsDashboard from './LabsDashboard';
import { Activity, Code2, Globe2, ScanLine, Search, Shield, Sparkles } from 'lucide-react';
import LabsArtwork from '@/components/ui/LabsArtwork';
import s from './labs.module.css';

const signals = [
  { name: 'SEO', Icon: Search }, { name: 'AI search', Icon: Sparkles },
  { name: 'Website UX', Icon: ScanLine }, { name: 'Technical health', Icon: Code2 },
  { name: 'Security', Icon: Shield }, { name: 'Marketing', Icon: Activity },
];

export default function Labs() {
  return <section className={s.section} id="labs" data-8b-section="labs" aria-label="Cliqover Labs">
    <div className={s.inner}>
      <Terminal landing={(scan, error, lastUrl, cancelled, report, scanning) => <>
      {scanning ?? (
      <header className={s.header}>
        <div>
          <p className={s.kicker}><Image src="/images/logo/labs.svg" alt="" width={28} height={28} />Cliqover Labs</p>
          <h2 id="home-labs-title">Check what’s holding you <em>back<span aria-hidden="true">.</span></em></h2>
          <p>Discover what’s affecting your online visibility, website experience, and customer acquisition.</p>
          <form className={s.form} action="/labs" method="get" onSubmit={event => {
            event.preventDefault();
            const target = String(new FormData(event.currentTarget).get('url') ?? '').trim();
            scan(target);
          }}>
            <input type="hidden" name="run" value="1" />
            <Globe2 size={18} aria-hidden="true" />
            <input name="url" type="text" inputMode="url" autoComplete="url" spellCheck={false} required maxLength={2048} aria-label="Website address" aria-describedby={error ? 'home-labs-feedback' : 'home-labs-hint'} placeholder="example.com" defaultValue={lastUrl} />
            <button className={s.button}>Run free audit <span aria-hidden="true">↗</span></button>
          </form>
          {error ? <p className={s.formError} id="home-labs-feedback" role="alert">{error}</p>
            : cancelled ? <p className={s.formHint} role="status">Scan cancelled. You can edit the address or try again.</p>
            : <p className={s.formHint} id="home-labs-hint">Public website · ~20–40 seconds · No sign-up required</p>}
        </div>
        <div className={s.art} aria-hidden="true">
          <LabsArtwork embedded />
          {signals.map(({ name, Icon }) => <span className={s.signal} key={name}><Icon size={15} />{name}</span>)}
        </div>
      </header>
      )}

      {report && <LabsDashboard key={report.auditId} report={report} scanning={false} />}
      </>} />
    </div>
  </section>;
}
