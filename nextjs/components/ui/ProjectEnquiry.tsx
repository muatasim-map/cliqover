'use client';

import { ArrowUpRight, Check } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { validEmail, validPhone } from '@/lib/enquiry';
import { ENQUIRY_GUIDANCE, ENQUIRY_OPTIONS, ENQUIRY_SERVICES, type EnquiryOption } from '@/lib/enquiry-services';

const iconPaths = {
  PanelsTopLeft: 'M3 5h18v14H3z M3 9h18 M6 7h.1M8.5 7h.1 M7 13h4m-4 3h4m4-3h3v3h-3z',
  Smartphone: 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5Z M10 5.5h4m-3 13h2m-4-8 3-1.5 3 1.5v3L12 15l-3-1.5z',
  Target: 'M18.7 10a7.5 7.5 0 1 1-4.7-4.7 M15.5 11a4 4 0 1 1-2.5-2.5 M11.5 12.5 19 5m-4 0h4v4',
  Search: 'M20 20l-4-4 M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z M7 13l2.5-2.5 2 1 2.5-3',
  Sparkles: 'M11 3l2.2 5.8L19 11l-5.8 2.2L11 19l-2.2-5.8L3 11l5.8-2.2L11 3Z M19 3v4m-2-2h4m-1 10v5m-2.5-2.5h5',
  MessageCircle: 'M3 4.5h14.5v10H9l-4 3v-3H3z M9 18h6l4 3v-3h2V9h-1 M6.5 9.5h.1m3.6 0h.1m3.6 0h.1',
  ShoppingBag: 'M4 7h16l1 13H3L4 7Z M8.5 9V6a3.5 3.5 0 0 1 7 0v3 M8 14l2.5 2.5L16 12',
  Fingerprint: 'M12 2.5 21.5 12 12 21.5 2.5 12 12 2.5Z M12 7v10m-5-5h10 M7.3 7.3l9.4 9.4m0-9.4-9.4 9.4',
  MousePointer2: 'M12 19H4V4h16v6 M4 8h16M8 12h4m-4 3h2 M14 11l7 4-3 .8-.8 3.2-3.2-8Z',
  CodeXml: 'M12 2.5 21 7l-9 4.5L3 7l9-4.5Z M3 11l9 4.5 9-4.5 M3 15l9 4.5 9-4.5',
  Workflow: 'M3 5h5v5H3z M16 14h5v5h-5z M8 7.5h6a4 4 0 0 1 0 8H9m2.5-2.5L9 15.5l2.5 2.5 M17.5 4v3m-1.5-1.5h3',
  Network: 'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4m-6 4v-4h12v4',
  CircleHelp: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7m0 3.5h.1',
} satisfies Record<EnquiryOption['icon'], string>;
const fields = [
  ['name', 'Full name', false, 'text', 'name', 120],
  ['company', 'Company name', true, 'text', 'organization', 140],
  ['email', 'Email address', false, 'email', 'email', 160],
  ['phone', 'Phone / WhatsApp', false, 'tel', 'tel', 48],
] as const;
export type ServiceId = EnquiryOption['id'];

export default function ProjectEnquiry({ services }: { services?: ServiceId[] }) {
  const [selected, setSelected] = useState<ServiceId[]>([]);
  const [hovered, setHovered] = useState<ServiceId>();
  const [focused, setFocused] = useState<ServiceId>();
  const [status, setStatus] = useState('');
  const [invalidField, setInvalidField] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);
  const started = useRef(0);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    started.current = Date.now();
    const prefill = (message: unknown) => {
      const field = messageField.current;
      if (!field || field.readOnly || typeof message !== 'string' || !message || field.value.includes(message)) return;
      field.value = [field.value.trim(), message].filter(Boolean).join('\n\n').slice(0, field.maxLength);
    };
    const receive = (event: Event) => prefill((event as CustomEvent<unknown>).detail);
    try {
      const saved = sessionStorage.getItem('cliqover:labs-enquiry');
      if (saved) {
        sessionStorage.removeItem('cliqover:labs-enquiry');
        prefill(saved);
      }
    } catch {}
    window.addEventListener('cliqover:labs-enquiry', receive);
    return () => window.removeEventListener('cliqover:labs-enquiry', receive);
  }, []);

  function toggle(id: ServiceId) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function serviceButton(option: EnquiryOption, guidance = false) {
    const size = guidance ? 22 : 30;
    return (
      <button key={option.id} type="button"
        className={guidance ? 'enquiry__tile enquiry__guidance' : 'enquiry__tile'}
        disabled={sending || sent} aria-pressed={selected.includes(option.id)}
        data-selected={selected.includes(option.id)}
        onClick={() => toggle(option.id)}
        onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setFocused(option.id); }}
        onBlur={() => setFocused(undefined)}
        onPointerDown={() => setFocused(undefined)}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(option.id); }}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) setFocused(undefined);
        }}
        onPointerLeave={() => setHovered(undefined)}>
        <span className="enquiry__icon">
          <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d={iconPaths[option.icon]} />
          </svg>
        </span>
        <span className="enquiry__tile-copy"><strong>{option.title}</strong>{option.label && <span>{option.label}</span>}</span>
        <Check className="enquiry__check" size={17} strokeWidth={2.6} aria-hidden="true" />
      </button>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || sent) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const error = (message: string, field: string) => {
      setStatus(message);
      setInvalidField(field);
      const input = form.elements.namedItem(field);
      if (input instanceof HTMLElement) input.focus();
    };
    const name = read('name');
    const email = read('email');
    const phone = read('phone');
    if (name.length < 2) return error('Enter your full name (at least two characters).', 'name');
    if (!email && !phone) return error('Add an email address or a phone number.', 'email');
    if (email && !validEmail(email)) return error('Enter a valid email address or clear the email field.', 'email');
    if (phone && !validPhone(phone)) return error('Enter a valid phone number or clear the phone field.', 'phone');

    const body = JSON.stringify({
      name, email, phone, company: read('company'), message: read('message'),
      serviceIds: ENQUIRY_OPTIONS.filter(({ id }) => selected.includes(id)).map(({ id }) => id),
      website: read('website'), startedAt: started.current,
    });
    if (attempt.current?.body !== body) {
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      attempt.current = { body, key: hex.replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5') };
    }

    busy.current = true;
    setSending(true);
    setStatus('');
    setInvalidField(undefined);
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
      form.reset();
      setHovered(undefined);
      setFocused(undefined);
      setSent(true);
    } catch {
      setStatus('We couldn’t confirm your enquiry. Try again or email info@cliqover.com.');
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  useEffect(() => {
    if (sent) heading.current?.focus();
  }, [sent]);

  const active = ENQUIRY_OPTIONS.find(({ id }) => id === (focused ?? hovered ?? selected.at(-1)));
  const serviceSummary = ENQUIRY_OPTIONS.filter(({ id }) => selected.includes(id)).map(({ id, title }) => id === ENQUIRY_GUIDANCE.id ? 'Help me get started' : title);

  return (
    <div className="enquiry">
      <section className="m-surface enquiry__selector" aria-labelledby="enquiry-title">
        <h3 className="enquiry__title" id="enquiry-title">What would you like to do?</h3>
        <p className="enquiry__lead">Select what you&apos;d like to achieve.</p>
        <div className="enquiry__choices" role="group" aria-labelledby="enquiry-title">
          {ENQUIRY_SERVICES.filter(({ id }) => !services || services.includes(id)).map((option) => serviceButton(option))}
        </div>
        {serviceButton(ENQUIRY_GUIDANCE, true)}
        <div className="enquiry__context" aria-live="polite">
          <p key={active?.id ?? 'neutral'}>{active?.description ?? 'Pick as many as you like, or go straight to the form.'}</p>
        </div>
      </section>

      <form className="m-surface contact__form enquiry__form" aria-labelledby="enquiry-form-title" aria-busy={sending} onSubmit={submit} noValidate>
        <h3 className="enquiry__title" id="enquiry-form-title" tabIndex={-1} ref={heading}>{sent ? 'Enquiry sent.' : 'Tell us about yourself.'}</h3>
        {sent ? (
          <>
            <img className="enquiry__lamp" src="/images/logo/lamp.svg" alt="" width={96} height={96} />
            <p className="enquiry__lead">Thanks for getting in touch. We’ll reply using the contact details you provided.</p>
            <button type="button" className="m-btn enquiry__primary" onClick={() => {
              setSelected([]);
              setSent(false);
              started.current = Date.now();
              attempt.current = null;
              heading.current?.focus();
            }}><span className="m-btn__label">Start another enquiry</span><ArrowUpRight aria-hidden="true" size={22} /></button>
          </>
        ) : (
          <>
            <p className="enquiry__lead">No technical knowledge needed.</p>
            <div className="enquiry__fields">
              {fields.map(([field, label, optional, type, autocomplete, max]) => (
                <label key={field} className="enquiry__field">{label} {optional && <small>(optional)</small>}
                  <input className="m-field" name={field} type={type} autoComplete={autocomplete} maxLength={max}
                    required={field === 'name'} readOnly={sending} aria-invalid={invalidField === field || undefined}
                    onChange={() => { if (invalidField === field) { setInvalidField(undefined); setStatus(''); } }}
                    aria-describedby={invalidField === field ? 'enquiry-status' : field === 'email' || field === 'phone' ? 'enquiry-contact-hint' : undefined} />
                </label>
              ))}
              <p className="enquiry__hint" id="enquiry-contact-hint">Add an email address or a phone number so we can reply.</p>
              <label className="enquiry__field">Anything else we should know? <small>(optional)</small>
                <textarea ref={messageField} className="m-field" name="message" rows={3} maxLength={4000} readOnly={sending} />
              </label>
            </div>
            <div className="enquiry__summary">
              <strong>Selected services</strong>
              <p>{serviceSummary.length ? serviceSummary.join(' · ') : 'None selected (optional)'}</p>
            </div>
            <div hidden><label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <div className="enquiry__actions">
              <button className="m-btn enquiry__primary" type="submit" disabled={sending}>
                <span className="m-btn__label">{sending ? 'Sending…' : 'Let’s get started.'}</span><ArrowUpRight aria-hidden="true" size={22} />
              </button>
              <p className="contact__status enquiry__status" id="enquiry-status" role="status">{status}</p>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
