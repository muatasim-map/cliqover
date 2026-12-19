import { NextRequest, NextResponse } from 'next/server';
import { GOALS, SERVICES, UNDECIDED, projectUrl, validEmail, validPhone } from '@/lib/enquiry';
import { ENQUIRY_OPTIONS } from '@/lib/enquiry-services';

const ALLOWED_SERVICES = new Set([
  'Digital Marketing',
  'Digital Development',
  'Creative & Design',
  'AI & Automation',
  'Multiple Services',
  'Other',
]);

const CONFIGURATOR_SERVICES = new Set<string>(SERVICES.map(([service]) => service));
const ENQUIRY_SERVICE_IDS = new Set<string>(ENQUIRY_OPTIONS.map(({ id }) => id));
const PROJECT_GOALS = new Set<string>(GOALS.map(([goal]) => goal));
const INVALID_LINE = /[\u0000-\u001f\u007f]/;
const MIN_HUMAN_ELAPSED_MS = 1500;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;

const rateStore = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') ?? 'unknown';
}

function isRateLimited(ip: string, now: number): boolean {
  const recent = (rateStore.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    rateStore.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateStore.set(ip, recent);
  return false;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function POST(req: NextRequest) {
  const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 30000) return badRequest('Enquiry is too long.');
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const fields = ['name', 'email', 'company', 'phone', 'service', 'message', 'website', 'goal', 'url'];
  if (fields.some((field) => record[field] != null && typeof record[field] !== 'string')) {
    return badRequest('Invalid enquiry details.');
  }
  const field = (key: string) => (record[key] as string | undefined)?.trim() ?? '';
  const name = field('name');
  const email = field('email');
  const company = field('company');
  const phone = field('phone');
  const message = field('message').replace(/\r\n?/g, '\n');
  const honeypot = field('website');
  const startedAt = record.startedAt;
  const configurator = record.services !== undefined;
  const enquiry = record.serviceIds !== undefined;
  const flexible = enquiry || configurator;
  const selected = record.services;
  const goal = configurator ? field('goal') : '';
  const url = configurator ? field('url') : '';
  const normalizedUrl = url ? projectUrl(url) : null;
  const requestKey = req.headers.get('Idempotency-Key');
  if (requestKey && !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestKey)) {
    return badRequest('Invalid enquiry reference.');
  }

  // Basic spam protection: silent trap on honeypot field, plus fast-bot elapsed check
  if (honeypot.length > 0) {
    return NextResponse.json({ error: 'Spam check failed.' }, { status: 400 });
  }

  const now = Date.now();
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt) || startedAt <= 0 || now - startedAt < MIN_HUMAN_ELAPSED_MS) {
    return NextResponse.json(
      { error: 'Please wait a moment before submitting your enquiry.' },
      { status: 400 }
    );
  }

  if (name.length < 2 || name.length > 120 || INVALID_LINE.test(name)) {
    return NextResponse.json({ error: 'Please enter your full name (2–120 characters).' }, { status: 400 });
  }
  if ((!flexible || email) && !validEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (company.length > 140 || phone.length > 48 || INVALID_LINE.test(company) || INVALID_LINE.test(phone)) {
    return NextResponse.json({ error: 'Company or phone value is too long.' }, { status: 400 });
  }
  if (flexible && ((!email && !phone) || (phone && !validPhone(phone)))) {
    return badRequest('Provide a valid email address or phone number.');
  }
  if (message.length > 4000 || (!flexible && message.length < 10) || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(message)) {
    return badRequest(flexible ? 'Enter a project description of up to 4,000 characters.' : 'Please tell us a bit more about your project (10–4,000 characters).');
  }

  let service = field('service');
  if (enquiry) {
    const ids = record.serviceIds;
    if (configurator || !Array.isArray(ids) || ids.length > ENQUIRY_OPTIONS.length ||
      ids.some((id) => typeof id !== 'string' || !ENQUIRY_SERVICE_IDS.has(id)) || new Set(ids).size !== ids.length) {
      return badRequest('Choose valid services. You can also leave them blank.');
    }
    service = ENQUIRY_OPTIONS.filter(({ id }) => ids.includes(id)).map(({ classification }) => classification).join(', ') || 'No services selected';
  } else if (configurator) {
    if (!Array.isArray(selected) || !selected.length || selected.length > SERVICES.length ||
      selected.some((item) => typeof item !== 'string' || !CONFIGURATOR_SERVICES.has(item)) ||
      new Set(selected).size !== selected.length || (selected.includes(UNDECIDED) && selected.length > 1)) {
      return badRequest('Choose valid services, or select Not Sure Yet on its own.');
    }
    service = SERVICES.filter(([label]) => selected.includes(label)).map(([label]) => label).join(', ');
    if (!PROJECT_GOALS.has(goal)) return badRequest('Select a valid project goal.');
    if (url && !normalizedUrl) return badRequest('Enter a valid website or application address.');
  } else if (!ALLOWED_SERVICES.has(service)) {
    return badRequest('Please select a valid service option.');
  }

  if (isRateLimited(getClientIp(req), now)) {
    return NextResponse.json(
      { error: 'Too many enquiries sent from your network. Please try again shortly.' },
      { status: 429 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Email delivery is temporarily unavailable. Please reach us directly at info@cliqover.com.',
      },
      { status: 503 }
    );
  }

  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || 'info@cliqover.com';
  const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'Cliqover Website <onboarding@resend.dev>';

  const subject = `New Cliqover Enquiry: ${configurator ? goal : service} — ${name}`;
  const textBody = [
    `New enquiry submitted from cliqover.com`,
    '',
    `Full Name: ${name}`,
    email ? `Email Address: ${email}` : null,
    company ? `Company: ${company}` : null,
    phone ? `Phone / WhatsApp: ${phone}` : null,
    `Service: ${service}`,
    goal ? `Project Goal: ${goal}` : null,
    normalizedUrl ? `Existing Website / App: ${normalizedUrl.href}` : null,
    '',
    message ? 'Project Details:' : null,
    message || null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #0d0c11; line-height: 1.55; max-width: 600px;">
      <h2 style="margin: 0 0 16px; color: #c50e0d;">New Cliqover Project Enquiry</h2>
      <p style="margin: 4px 0;"><strong>Full Name:</strong> ${escapeHtml(name)}</p>
      ${email ? `<p style="margin: 4px 0;"><strong>Email Address:</strong> ${escapeHtml(email)}</p>` : ''}
      ${company ? `<p style="margin: 4px 0;"><strong>Company:</strong> ${escapeHtml(company)}</p>` : ''}
      ${phone ? `<p style="margin: 4px 0;"><strong>Phone / WhatsApp:</strong> ${escapeHtml(phone)}</p>` : ''}
      <p style="margin: 4px 0;"><strong>Service:</strong> ${escapeHtml(service)}</p>
      ${goal ? `<p style="margin: 4px 0;"><strong>Project Goal:</strong> ${escapeHtml(goal)}</p>` : ''}
      ${normalizedUrl ? `<p style="margin: 4px 0;"><strong>Existing Website / App:</strong> ${escapeHtml(normalizedUrl.href)}</p>` : ''}
      ${message ? `<hr style="border: 0; border-top: 1px solid #e5e5ea; margin: 16px 0;" />
      <p style="margin: 0 0 8px;"><strong>Project Details:</strong></p>
      <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(message)}</p>` : ''}
    </div>
  `.trim();

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(requestKey ? { 'Idempotency-Key': `cliqover-enquiry/${requestKey}` } : {}),
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        ...(email ? { reply_to: email } : {}),
        subject,
        text: textBody,
        html: htmlBody,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => '');
      console.error('Resend API error:', resendRes.status, errText);
      return NextResponse.json(
        { error: 'Unable to deliver your enquiry right now. Please try again or email info@cliqover.com.' },
        { status: 502 }
      );
    }

    const accepted = await resendRes.json().catch(() => null);
    if (typeof accepted?.id !== 'string' || !accepted.id) {
      return NextResponse.json({ error: 'We couldn’t confirm delivery. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      message: 'Enquiry sent. Thank you — our team will get back to you from info@cliqover.com.',
    });
  } catch (err) {
    console.error('Contact route error:', err);
    return NextResponse.json(
      { error: 'Network error while sending enquiry. Please try again or email info@cliqover.com.' },
      { status: 502 }
    );
  }
}
