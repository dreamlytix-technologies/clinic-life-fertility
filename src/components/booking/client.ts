'use client';
/** Calls for the booking form. They are answered by the demo (src/demo/api.ts), not by a server. */
import type { DayAvailability } from '@/core/booking/slots';
import type { AppointmentType } from '@/core/domain';
import type { ClientCheckout } from '@/core/payments';
import { demoFetch } from '@/demo/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: { method: string; body: string }): Promise<T> {
  const res = await demoFetch(url, init);
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const err = (body as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null)?.error;
    throw new ApiError(res.status, err?.code ?? 'SERVER_ERROR', err?.message ?? 'Something went wrong. Please try again.', err?.fields);
  }
  return body as T;
}

export interface BookableDate {
  date: string;
  label: string;
  open: boolean;
  reason?: string;
  message?: string;
}

export const getDates = (type: AppointmentType) => request<{ dates: BookableDate[] }>(`/api/dates?type=${type}`).then((r) => r.dates);

export const getAvailability = (date: string, type: AppointmentType) =>
  request<DayAvailability>(`/api/availability?date=${encodeURIComponent(date)}&type=${type}`);

export interface CreateBookingResponse {
  reference: string;
  token: string;
  status: string;
  holdExpiresAt?: string;
  amountDue: number;
  checkout: ClientCheckout | null;
}

export const createBooking = (body: unknown) =>
  request<CreateBookingResponse>('/api/bookings', { method: 'POST', body: JSON.stringify(body) });

export type MockResult =
  | { ok: true; orderId: string; paymentId: string }
  | { ok: false; orderId: string; paymentId: string; reason: string };

export const mockCheckout = (orderId: string, outcome: 'success' | 'failure') =>
  request<MockResult>('/api/payments/mock-checkout', { method: 'POST', body: JSON.stringify({ orderId, outcome }) });

export const verifyPayment = (body: { reference: string; token: string; orderId: string; paymentId: string }) =>
  request<{ outcome: string; reference: string; status: string }>('/api/payments/verify', { method: 'POST', body: JSON.stringify(body) });

// ------------------------------------------------------- session resume ---
export interface HeldBooking {
  reference: string;
  token: string;
  holdExpiresAt?: string;
  amountDue: number;
  checkout: ClientCheckout | null;
  type: AppointmentType;
  summary: { title: string; date: string; slotLabel: string; patientName: string };
}

const KEY = 'lfc.pendingBooking';
export const saveHeld = (h: HeldBooking) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* storage unavailable (private mode) */
  }
};
export const loadHeld = (): HeldBooking | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const h = JSON.parse(raw) as HeldBooking;
    if (h.holdExpiresAt && new Date(h.holdExpiresAt).getTime() < Date.now()) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return h;
  } catch {
    return null;
  }
};
export const clearHeld = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};
