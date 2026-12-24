'use client';

import { useState } from 'react';
import Image from 'next/image';
import Terminal from '@/app/labs/terminal';
import LabsDashboard from './LabsDashboard';
import { Globe2 } from 'lucide-react';
import LabsSpecimen from '@/components/ui/LabsSpecimen';
import { categoryEnquiryMessage } from '@/app/labs/report';
import { exampleAudit } from '@/lib/labs/example';
import s from './labs.module.css';

export default function Labs() {
  const [category, setCategory] = useState('');
  return <section className={s.section} id="labs" data-8b-section="labs" aria-label="Cliqover Labs">
    <div className={s.inner}>
      <Terminal landing={(scan, error, lastUrl, cancelled, report, scanning) => <>
      {scanning ?? (
      <header className={s.header}>
        <div>
          <p className={s.kicker}><Image src="/images/logo/labs.svg" alt="" width={28} height={28} />Cliqover Labs</p>
          <h2 id="home-labs-title">Check what’s holding you <em>back<span aria-hidden="true">.</span></em></h2>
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
            : <p className={s.formHint} id="home-labs-hint">Public website · Results in under a minute · No sign-up required</p>}
        </div>
      </header>
      )}

      {!scanning && <LabsSpecimen key={'specimen-' + (report?.auditId ?? 'example')} data={report ?? exampleAudit} example={!report}
        selected={category} onSelect={setCategory} askHref={report ? '#contact' : undefined}
        onAsk={report ? item => window.dispatchEvent(new CustomEvent('cliqover:labs-enquiry', { detail: categoryEnquiryMessage(report, item) })) : undefined} />}

      {report && <LabsDashboard key={report.auditId} report={report} scanning={false} category={category} setCategory={setCategory} />}
      </>} />
    </div>
  </section>;
}
