'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GOALS, SERVICES, UNDECIDED, projectUrl, validEmail, validPhone } from '@/lib/enquiry';

const emptyDraft = { services: [] as string[], goal: '', message: '', url: '', name: '', company: '', email: '', phone: '' };
const steps = ['Services', 'Direction', 'Context', 'Contact'];
const headings = [
  <>What can we<br /> build <em>together?</em></>,
  <>Where are you<br /> <em>headed?</em></>,
  <>Every great idea<br /> starts <em>somewhere.</em></>,
  <>Let’s make<br /> it <em>happen.</em></>,
];
const guidance = [
  'Pick all the services that fit your project.',
  'Choose the goal that comes closest to what you have in mind.',
  'Share as much or as little as you like. You can continue with both fields blank.',
  'Leave an email address or phone number so we can get back to you.',
];

function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

export default function ProjectEnquiry() {
  const heading = useRef<HTMLHeadingElement>(null);
  const focusStep = useRef(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>();
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [editing, setEditing] = useState(false);
  const busy = useRef(false);
  const started = useRef(0);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    const title = heading.current;
    if (!focusStep.current || !title) return;
    focusStep.current = false;
    title.focus({ preventScroll: true });
    const { top, bottom } = title.getBoundingClientRect();
    if (top < 76 || bottom > window.innerHeight) title.scrollIntoView({ block: 'start' });
  }, [step, sent]);

  function restart() {
    setDraft(emptyDraft);
    setSent(false);
    started.current = 0;
    attempt.current = null;
    goTo(0);
  }

  function goTo(next: number, fromSummary = false) {
    focusStep.current = true;
    setDirection(next < step ? 'back' : 'forward');
    setStatus('');
    setEditing(fromSummary);
    setStep(next);
  }

  function selectService(service: string) {
    setDraft((current) => {
      const previous = current.services;
      const services = previous.includes(service) ? previous.filter((item) => item !== service)
        : service === UNDECIDED ? [service] : [...previous.filter((item) => item !== UNDECIDED), service];
      return { ...current, services };
    });
    setStatus('');
  }

  async function proceed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || sent) return;
    if (!started.current) started.current = Date.now();
    const form = event.currentTarget;
    const error = (message: string, field?: string) => {
      setStatus(message);
      if (field) form.querySelector<HTMLElement>('[name="' + field + '"]')?.focus();
    };
    if (step === 0 && !draft.services.length) return error('Choose at least one service, or select Not Sure Yet.');
    if (step === 1 && !draft.goal) return error('Choose a direction to continue.');
    if (step === 2 && draft.url.trim() && !projectUrl(draft.url.trim())) {
      return error('Enter a valid website address, such as example.com.', 'url');
    }
    if (step < 3) return goTo(editing ? 3 : step + 1);

    const name = draft.name.trim();
    const email = draft.email.trim();
    const phone = draft.phone.trim();
    if (name.length < 2 || /[\r\n]/.test(name)) return error('Enter your full name (at least two characters).', 'name');
    if (email && !validEmail(email)) return error('Enter a valid email address or clear the email field.', 'email');
    if (phone && !validPhone(phone)) return error('Enter a valid phone number or clear the phone field.', 'phone');
    if (!email && !phone) return error('Add an email address or a phone number.', 'email');

    const payload = {
      ...draft, name, email, phone,
      company: draft.company.trim(), url: draft.url.trim(), message: draft.message.trim(),
      website: String(new FormData(form).get('website') ?? ''),
      startedAt: started.current,
    };
    const body = JSON.stringify(payload);
    if (attempt.current?.body !== body) {
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const key = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      attempt.current = { body, key };
    }

    busy.current = true;
    setSending(true);
    setStatus('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': attempt.current.key },
        body,
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        setStatus(result?.error || 'We couldn’t send your enquiry. Try again or email info@cliqover.com.');
        return;
      }
      focusStep.current = true;
      setSent(true);
    } catch {
      setStatus('We couldn’t confirm your enquiry. Try again or email info@cliqover.com.');
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <form className="enquiry enquiry__shell" id="project-enquiry" aria-labelledby="enquiry-title" noValidate onSubmit={proceed}>
        <div className="enquiry__viewport">
          {sent ? (
            <section className="enquiry__success">
              <div className="enquiry__seal"><Icon path="M7 16l6 6L26 9" /></div>
              <h3 className="enquiry__title" id="enquiry-title" tabIndex={-1} ref={heading}>Enquiry <em>sent.</em></h3>
              <p>Thanks for sharing your project. The Cliqover team will be in touch using the contact details you provided.</p>
            </section>
          ) : (
            <div key={step} className="enquiry__spread" data-direction={direction}>
              <div className="enquiry__intro">
                <p className="enquiry__step"><span>0{step + 1}</span> / 04 &nbsp; {steps[step]}</p>
                <h3 className="enquiry__title" id="enquiry-title" tabIndex={-1} ref={heading}>{headings[step]}</h3>
                <p>{guidance[step]}</p>
              </div>
              {step < 2 && (
                <div className={'enquiry__choices enquiry__choices--' + (step === 0 ? 'services' : 'goals')} role="group" aria-labelledby="enquiry-title">
                  {(step === 0 ? SERVICES : GOALS).map(([title, description, path]) => {
                    const selected = step === 0 ? draft.services.includes(title) : draft.goal === title;
                    return (
                      <label className="enquiry__tile" key={title} data-selected={selected}>
                        <input type={step === 0 ? 'checkbox' : 'radio'} name={step === 0 ? 'services' : 'goal'}
                          checked={selected} onChange={() => {
                            if (step === 0) selectService(title);
                            else {
                              setDraft({ ...draft, goal: title });
                              setStatus('');
                            }
                          }} />
                        <Icon path={path} />
                        <span className="enquiry__indicator" aria-hidden="true" />
                        <span className="enquiry__tile-copy"><strong>{title}</strong><span>{description}</span></span>
                      </label>
                    );
                  })}
                </div>
              )}
              {step === 2 && (
                <div className="enquiry__context">
                  <label>Project description <small>Optional</small>
                    <textarea className="m-field" name="message" rows={6} maxLength={4000} placeholder="What sparked the idea? Tell us what you’d like to make possible."
                      value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} />
                  </label>
                  <label>Existing website or application URL <small>Optional</small>
                    <input className="m-field" name="url" inputMode="url" maxLength={2048} placeholder="example.com" value={draft.url}
                      onChange={(event) => setDraft({ ...draft, url: event.target.value })} />
                  </label>
                </div>
              )}
              {step === 3 && (
                <div className="enquiry__final">
                  <div className="enquiry__fields">
                    {([
                      ['name', 'Full name', 'Required', 'text', 'name', 120],
                      ['company', 'Company name', 'Optional', 'text', 'organization', 140],
                      ['email', 'Email address', '', 'email', 'email', 160],
                      ['phone', 'Phone / WhatsApp', '', 'tel', 'tel', 48],
                    ] as const).map(([field, label, note, type, autocomplete, max]) => (
                      <label key={field}>{label} {note && <small>{note}</small>}
                        <input className="m-field" name={field} type={type} autoComplete={autocomplete} maxLength={max} required={field === 'name'}
                          readOnly={sending} value={draft[field]} onChange={(event) => setDraft({ ...draft, [field]: event.target.value })} />
                      </label>
                    ))}
                  </div>
                  <div className="enquiry__summary">
                    <h4>Project summary</h4>
                    {([
                      ['Services', SERVICES.filter(([service]) => draft.services.includes(service)).map(([service]) => service).join(', ')],
                      ['Direction', draft.goal],
                      ['Context', [draft.message.trim(), draft.url.trim()].filter(Boolean).join('\n') || 'Nothing added yet'],
                    ] as const).map(([label, value], index) => (
                      <div className="enquiry__summary-row" key={label}>
                        <strong>{label}</strong><p>{value}</p>
                        <button type="button" disabled={sending} aria-label={'Edit ' + label.toLowerCase()} onClick={() => goTo(index, true)}>Edit</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="enquiry__trap" aria-hidden="true">
          <label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <footer className="enquiry__footer">
          <div className="enquiry__progress" role="progressbar" aria-label="Enquiry progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={sent ? 4 : step + 1} aria-valuetext={sent ? 'Enquiry sent' : 'Step ' + (step + 1) + ' of 4: ' + steps[step]}>
            {steps.map((label, index) => <span key={label} data-reached={sent || index <= step} />)}
          </div>
          <p className="enquiry__status" role="status">{sending ? 'Sending your enquiry…' : status}</p>
          <div className="enquiry__actions">
            {sent ? <button type="button" className="m-btn enquiry__primary" onClick={restart}>Start another enquiry <span aria-hidden="true">↗</span></button> : (
              <>
                {step > 0 && <button className="enquiry__back" type="button" disabled={sending} onClick={() => goTo(step - 1)}><span aria-hidden="true">←</span> Back</button>}
                <button className="m-btn enquiry__primary" type="submit" disabled={sending}>
                  <span className="m-btn__label">{sending ? 'Sending…' : step === 3 ? 'Send enquiry' : editing ? 'Save and review' : 'Continue'}</span><span aria-hidden="true">↗</span>
                </button>
              </>
            )}
          </div>
        </footer>
    </form>
  );
}
