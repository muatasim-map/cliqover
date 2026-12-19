import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_SERVICES = new Set([
  'Digital Marketing',
  'Digital Development',
  'Creative & Design',
  'AI & Automation',
  'Multiple Services',
  'Other',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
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
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const name = String(record.name ?? '').trim();
  const email = String(record.email ?? '').trim();
  const company = String(record.company ?? '').trim();
  const phone = String(record.phone ?? '').trim();
  const service = String(record.service ?? '').trim();
  const message = String(record.message ?? '').trim();
  const honeypot = String(record.website ?? '').trim();
  const startedAt = Number(record.startedAt ?? 0);

  // Basic spam protection: silent trap on honeypot field, plus fast-bot elapsed check
  if (honeypot.length > 0) {
    return NextResponse.json({ error: 'Spam check failed.' }, { status: 400 });
  }

  const now = Date.now();
  if (!Number.isFinite(startedAt) || startedAt <= 0 || now - startedAt < MIN_HUMAN_ELAPSED_MS) {
    return NextResponse.json(
      { error: 'Please wait a moment before submitting your enquiry.' },
      { status: 400 }
    );
  }

  if (isRateLimited(getClientIp(req), now)) {
    return NextResponse.json(
      { error: 'Too many enquiries sent from your network. Please try again shortly.' },
      { status: 429 }
    );
  }

  // Strict server-side field validation
  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: 'Please enter your full name (2–120 characters).' }, { status: 400 });
  }
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (company.length > 140 || phone.length > 48) {
    return NextResponse.json({ error: 'Company or phone value is too long.' }, { status: 400 });
  }
  if (!ALLOWED_SERVICES.has(service)) {
    return NextResponse.json({ error: 'Please select a valid service option.' }, { status: 400 });
  }
  if (message.length < 10 || message.length > 4000) {
    return NextResponse.json(
      { error: 'Please tell us a bit more about your project (at least 10 characters).' },
      { status: 400 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Email delivery is not configured on the server yet (missing RESEND_API_KEY). Please reach us directly at info@cliqover.com.',
      },
      { status: 503 }
    );
  }

  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || 'info@cliqover.com';
  const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'Cliqover Website <onboarding@resend.dev>';

  const subject = `New Cliqover Enquiry: ${service} — ${name}`;
  const textBody = [
    `New enquiry submitted from cliqover.com`,
    '',
    `Full Name: ${name}`,
    `Email Address: ${email}`,
    company ? `Company: ${company}` : null,
    phone ? `Phone / WhatsApp: ${phone}` : null,
    `Service: ${service}`,
    '',
    'Project Details:',
    message,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #0d0c11; line-height: 1.55; max-width: 600px;">
      <h2 style="margin: 0 0 16px; color: #c50e0d;">New Cliqover Project Enquiry</h2>
      <p style="margin: 4px 0;"><strong>Full Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin: 4px 0;"><strong>Email Address:</strong> ${escapeHtml(email)}</p>
      ${company ? `<p style="margin: 4px 0;"><strong>Company:</strong> ${escapeHtml(company)}</p>` : ''}
      ${phone ? `<p style="margin: 4px 0;"><strong>Phone / WhatsApp:</strong> ${escapeHtml(phone)}</p>` : ''}
      <p style="margin: 4px 0;"><strong>Service:</strong> ${escapeHtml(service)}</p>
      <hr style="border: 0; border-top: 1px solid #e5e5ea; margin: 16px 0;" />
      <p style="margin: 0 0 8px;"><strong>Project Details:</strong></p>
      <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(message)}</p>
    </div>
  `.trim();

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => '');
      console.error('Resend API error:', resendRes.status, errText);
      return NextResponse.json(
        { error: 'Unable to deliver your enquiry right now. Please try again or email info@cliqover.com.' },
        { status: 502 }
      );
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
