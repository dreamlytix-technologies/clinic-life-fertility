/**
 * Demo checkout: no payment gateway is connected and no money moves.
 * It keeps the steps of a real one (open order → pay → confirm), so the booking flow works the same.
 */
import { randomBytes, toHex } from '../ids';

export interface ClientCheckout {
  orderId: string;
  amount: number; // paise
  currency: string;
}

export const PAYMENT_PROVIDER = 'mock';

const id = (prefix: string) => `${prefix}_demo_${toHex(randomBytes(7))}`;
/** Payments "approved" by the demo checkout on this page: paymentId → orderId. */
const approved = new Map<string, string>();

export const createOrder = (amount: number, currency: string): ClientCheckout => ({ orderId: id('order'), amount, currency });

export function simulatePayment(orderId: string, outcome: 'success' | 'failure') {
  const paymentId = id('pay');
  if (outcome === 'failure') return { ok: false as const, orderId, paymentId, reason: 'Payment declined (demo)' };
  approved.set(paymentId, orderId);
  return { ok: true as const, orderId, paymentId };
}

export const isApproved = (orderId: string, paymentId: string) => approved.get(paymentId) === orderId;
