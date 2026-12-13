import type { AppointmentRecord, ClinicSettings, Doctor } from '../domain';
import { formatAddress, formatMoney, VISIT_REASON_LABELS } from '../domain';
import { APPOINTMENT_TYPE_LABELS } from '../booking/pricing';
import { formatDateLong, formatTime12 } from '../booking/time';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}

class ConsoleEmail implements EmailProvider {
  async send(msg: EmailMessage) {
    console.info(`[email:console] → ${msg.to} · ${msg.subject}`);
  }
}

class ResendEmail implements EmailProvider {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}
  async send(msg: EmailMessage) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend failed (${res.status})`);
  }
}

export function getEmailProvider(): EmailProvider {
  if (process.env.EMAIL_PROVIDER === 'resend' && process.env.RESEND_API_KEY)
    return new ResendEmail(process.env.RESEND_API_KEY, process.env.EMAIL_FROM ?? 'Clinic <no-reply@example.com>');
  return new ConsoleEmail();
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function sendBookingConfirmation(args: {
  appointment: AppointmentRecord;
  settings: ClinicSettings;
  doctor: Doctor;
  token: string;
}) {
  const { appointment: a, settings, doctor, token } = args;
  if (!a.patient.email) return; // SMS/WhatsApp provider slots in here later
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const link = `${site}/appointment/confirmation?ref=${encodeURIComponent(a.reference)}&token=${encodeURIComponent(token)}`;
  const rows: [string, string][] = [
    ['Booking ID', a.reference],
    ['Patient', a.patient.patientName],
    ['Visit', a.visitReason ? VISIT_REASON_LABELS[a.visitReason] : APPOINTMENT_TYPE_LABELS[a.type]],
    ['Doctor', `${doctor.honorific} ${doctor.name}`],
    ['When', `${formatDateLong(a.date)}, ${formatTime12(a.startTime)}`],
    ['Paid online', formatMoney(a.advanceAmount, a.currency)],
    ['Clinic', `${settings.clinic.name}, ${formatAddress(settings.clinic.address)}`],
  ];
  await getEmailProvider().send({
    to: a.patient.email,
    subject: `Appointment confirmed · ${a.reference} · ${settings.clinic.name}`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nView or download: ${link}`,
    html: `<table cellpadding="6">${rows
      .map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v)}</td></tr>`)
      .join('')}</table><p><a href="${escapeHtml(link)}">View your confirmation</a></p>`,
  });
}

/** True when real email is configured (otherwise messages only go to the server log). */
export const emailConfigured = () => process.env.EMAIL_PROVIDER === 'resend' && !!process.env.RESEND_API_KEY;

/** Sends a staff member their sign-in email and password (new account or reset). */
export async function sendStaffPassword(args: { to: string; name: string; roleLabel: string; password: string; clinicName: string; reset?: boolean }) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const login = `${site}/admin/login`;
  const intro = args.reset
    ? `Your password for the ${args.clinicName} staff panel has been reset.`
    : `An account has been created for you on the ${args.clinicName} staff panel (role: ${args.roleLabel}).`;
  const lines = [`Hello ${args.name},`, '', intro, '', `Sign in: ${login}`, `Email: ${args.to}`, `Password: ${args.password}`, '', 'Please change this password after you sign in (lock icon next to your name).'];
  await getEmailProvider().send({
    to: args.to,
    subject: args.reset ? `Your new staff panel password · ${args.clinicName}` : `Your staff panel account · ${args.clinicName}`,
    text: lines.join('\n'),
    html: `<p>Hello ${escapeHtml(args.name)},</p><p>${escapeHtml(intro)}</p><table cellpadding="6"><tr><td><strong>Sign in</strong></td><td><a href="${escapeHtml(login)}">${escapeHtml(login)}</a></td></tr><tr><td><strong>Email</strong></td><td>${escapeHtml(args.to)}</td></tr><tr><td><strong>Password</strong></td><td><code style="font-size:16px">${escapeHtml(args.password)}</code></td></tr></table><p>Please change this password after you sign in (lock icon next to your name).</p>`,
  });
}
