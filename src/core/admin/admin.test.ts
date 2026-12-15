import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createSeed } from '../content/base-seed';
import { simulatePayment } from '../payments';
import { BookingError, createBooking, verifyPayment } from '../booking/service';
import { zonedToUtc } from '../booking/time';
import { MemoryStore } from '../store/memory';
import { DEMO_PASSWORD, hashPassword, identify, login, logout, verifyPassword } from './auth';
import { appointmentPatchSchema, changeOwnPassword, createStaffBooking, recordCentrePayment, createStaffAccount, createStaffAccountWithPassword, resetStaffPassword, staffDayAvailability, updateStaffAccount } from './service';

const seed = createSeed({
  clinic: {
    name: 'Test Clinic',
    phone: '+910000000000',
    phoneDisplay: '+91 00000 00000',
    email: 't@example.com',
    address: { line1: '1 Road', city: 'Malda', state: 'West Bengal', postalCode: '732103', country: 'IN' },
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    locale: 'en-IN',
  },
  rules: { maxPerSlot: 1 },
  doctor: {
    id: 'doc', slug: 'doc', honorific: 'Dr.', name: 'Test', specialization: 'Obstetrics & Gynaecology', qualifications: ['MBBS'],
    experienceSince: 2004, shortBio: '', biography: '', approach: '', previousExperience: [], languages: [], memberships: [],
  },
  testimonials: [],
  gallery: [],
});

const MONDAY_9AM = zonedToUtc('2026-11-16', '09:00', 'Asia/Kolkata');

/** Book and pay (mock) → a CONFIRMED booking. */
async function confirmed(store: MemoryStore, slot: string, name: string, phone: string) {
  const res = await createBooking(
    store,
    {
      patient: { patientName: name, age: 30, gender: 'FEMALE', contactNumber: phone, email: '' },
      appointment: { type: 'CONSULTATION', date: '2026-11-16', slot, visitReason: 'GYNAE' },
      consent: true,
      idempotencyKey: randomUUID(),
    },
    MONDAY_9AM,
  );
  const sim = simulatePayment(res.checkout!.orderId, 'success');
  assert.ok(sim.ok);
  await verifyPayment(store, { reference: res.reference, token: res.token, orderId: sim.orderId, paymentId: sim.paymentId }, MONDAY_9AM);
  return (await store.findByReference(res.reference))!;
}

test('passwords are hashed and verified', async () => {
  const h = await hashPassword('correct horse battery');
  assert.match(h, /^pbkdf2\$/);
  assert.equal(await verifyPassword('correct horse battery', h), true);
  assert.equal(await verifyPassword('wrong password!!', h), false);
});

test('sample staff: one account per role signs in with the demo password; sessions end on logout', async () => {
  const { createSampleStore, SAMPLE_STAFF } = await import('../store/sample');
  const store = await createSampleStore(seed);
  assert.equal(await login(store, SAMPLE_STAFF[0]!.email, 'nope-nope-nope'), null);
  for (const s of SAMPLE_STAFF) {
    const ok = await login(store, s.email.toUpperCase(), DEMO_PASSWORD);
    assert.equal(ok?.user.role, s.role);
    assert.equal((await identify(store, ok!.token))?.email, s.email);
    await logout(store, ok!.token);
    assert.equal(await identify(store, ok!.token), null);
  }
});

test('demo data survives a page reload: dump → JSON → restore', async () => {
  const store = new MemoryStore(seed);
  const a = await confirmed(store, '10:00', 'Rita Sen', '9000000001');
  await store.setSlotBlocked('STANDARD', '2026-11-16', '11:00', true);
  await createStaffAccount(store, { name: 'Desk', email: 'desk@x.test', role: 'STAFF', password: 'desk-pass-123' });
  const again = new MemoryStore(seed).restore(JSON.parse(JSON.stringify(store.dump())));
  assert.deepEqual(await again.findById(a.id), JSON.parse(JSON.stringify(a)));
  assert.equal((await again.listSlotBlocks('STANDARD', '2026-11-16')).length, 1);
  assert.ok(await login(again, 'desk@x.test', 'desk-pass-123'));
});

test('expired sessions and deactivated accounts are rejected', async () => {
  const store = new MemoryStore(seed);
  const admin = await createStaffAccount(store, { name: 'Owner', email: 'o@x.test', role: 'ADMIN', password: 'owner-pass-123' });
  const staff = await createStaffAccount(store, { name: 'Desk', email: 'desk@x.test', role: 'STAFF', password: 'desk-pass-123' });
  const s = await login(store, 'desk@x.test', 'desk-pass-123', MONDAY_9AM);
  assert.ok(s);
  assert.equal(await identify(store, s.token, new Date(MONDAY_9AM.getTime() + 13 * 3600_000)), null, 'expired after 12 h');

  const s2 = await login(store, 'desk@x.test', 'desk-pass-123');
  assert.ok(s2);
  await updateStaffAccount(store, staff.id, { active: false }, admin.id);
  assert.equal(await identify(store, s2.token), null, 'deactivation signs out');
  assert.equal(await login(store, 'desk@x.test', 'desk-pass-123'), null);

  // The last active admin cannot be removed or demoted.
  await assert.rejects(updateStaffAccount(store, admin.id, { role: 'STAFF' }, 'someone-else'), (e) => e instanceof BookingError && e.code === 'LAST_ADMIN');
  // Duplicate emails are refused.
  await assert.rejects(createStaffAccount(store, { name: 'Xavier', email: 'O@x.test', role: 'STAFF', password: 'another-pass-1' }), (e) => e instanceof BookingError && e.code === 'EMAIL_TAKEN');
});

test('staff edits are validated, saved and recorded in history', async () => {
  const store = new MemoryStore(seed);
  const a = await confirmed(store, '10:00', 'Rita Sen', '98765 00001');
  assert.equal(appointmentPatchSchema.safeParse({ age: 200 }).success, false);
  const parsed = appointmentPatchSchema.parse({ patientName: 'Rita Sen Gupta', age: 31, staffNote: 'Bring old scans' });
  const after = await store.updateDetails(a.id, parsed, 'desk@x.test');
  assert.equal(after.patient.patientName, 'Rita Sen Gupta');
  assert.equal(after.patient.age, 31);
  assert.equal(after.staffNote, 'Bring old scans');
  assert.equal(after.history?.at(-1)?.action, 'EDIT');
  assert.match(after.history!.at(-1)!.note!, /name, age, staff note/);
});

test('cancelling frees the slot and records the change in history', async () => {
  const store = new MemoryStore(seed);
  const b = await confirmed(store, '10:15', 'Mala Roy', '98765 00002');
  await store.updateStatus(b.id, 'CANCELLED', 'desk');
  assert.equal((await store.findById(b.id))?.history?.at(-1)?.note, 'CONFIRMED → CANCELLED');
  const day = await staffDayAvailability(store, '2026-11-16', { now: MONDAY_9AM });
  assert.equal(day.slots.find((s) => s.start === '10:15')?.status, 'AVAILABLE');
});

test('print slip follows the status: only a fully paid Confirmed booking, never cancelled', async () => {
  const { canPrintSlip } = await import('./roles');
  const store = new MemoryStore(seed);
  const today = '2026-11-16';
  const b = await createStaffBooking(store, { date: today, slot: '11:30', patientName: 'Asha Das', age: 34, gender: 'FEMALE', contactNumber: '9876500021', email: '', visitReason: 'GYNAE' }, 'desk', MONDAY_9AM);
  assert.equal(canPrintSlip('ADMIN', b, today), false, 'money still due → no slip');
  const paid = await recordCentrePayment(store, b.id, { amount: b.consultationFee, mode: 'CASH' }, 'desk', MONDAY_9AM);
  assert.equal(canPrintSlip('ADMIN', paid, today), true, 'fully paid Confirmed → slip');
  assert.equal(canPrintSlip('STAFF', paid, today), true);
  assert.equal(canPrintSlip('DOCTOR', paid, today), false, 'doctor has no slip permission');
  for (const status of ['CANCELLED', 'NO_SHOW', 'PENDING', 'REFUNDED', 'COMPLETED'] as const) {
    assert.equal(canPrintSlip('ADMIN', { ...paid, status }, today), false, `${status} → no slip`);
  }
});

test('front desk: Add appointment books a free slot as Confirmed (offline); Payment records money at the centre', async () => {
  const { balanceDue, displayStatus, isOfflineBooking, paidAtCentre, paidOnline, slipAmount } = await import('../domain');
  assert.equal(slipAmount(61000), 60000, 'slip shows ₹600 for a ₹610 fee');
  assert.equal(slipAmount(71000), 70000, 'slip shows ₹700 for a ₹710 fee');
  const store = new MemoryStore(seed);
  const patient = { patientName: 'Asha Das', age: 34, gender: 'FEMALE', contactNumber: '9876500011', email: '', visitReason: 'GYNAE' };

  // Free slot → Confirmed, nothing paid, whole fee due.
  const b = await createStaffBooking(store, { date: '2026-11-16', slot: '10:30', ...patient }, 'desk@x.test', MONDAY_9AM);
  assert.equal(b.status, 'CONFIRMED');
  assert.equal(isOfflineBooking(b), true);
  assert.equal(balanceDue(b), b.consultationFee);
  assert.equal(displayStatus(b), 'OFFLINE', 'booked at the desk, unpaid → shows Offline');
  // The slot is now taken (capacity 1), and bad input is refused with field errors.
  await assert.rejects(createStaffBooking(store, { date: '2026-11-16', slot: '10:30', ...patient, patientName: 'Other Person', contactNumber: '9876500012' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'SLOT_FULL');
  await assert.rejects(createStaffBooking(store, { date: '2026-11-16', slot: '10:45', ...patient, contactNumber: '12' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.status === 422 && !!e.fields?.contactNumber);

  // Part payment with a corrected mobile number, then the rest; more than the balance is refused; then it is fully paid.
  const part = await recordCentrePayment(store, b.id, { amount: 30000, mode: 'CASH', patient: { patientName: 'Asha Das', age: 35, gender: 'FEMALE', contactNumber: '9876500099', email: '' } }, 'desk', MONDAY_9AM);
  assert.equal(part.patient.contactNumber, '9876500099', 'details corrected in the Payment popup are saved');
  assert.equal(part.patient.age, 35);
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 100, mode: 'CASH', patient: { patientName: 'Asha Das', age: 35, gender: 'FEMALE', contactNumber: '12', email: '' } }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && !!e.fields?.contactNumber);
  assert.equal(paidAtCentre((await store.findById(b.id))!), 30000, 'a refused popup saves no payment');
  assert.equal(paidAtCentre(part), 30000, '₹300 (amounts are in paise)');
  assert.equal(isOfflineBooking(part), true, 'still offline: no online payment');
  assert.equal(displayStatus(part), 'OFFLINE', 'part paid → still Offline');
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 99999, mode: 'UPI', upiRef: '412345678901' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'TOO_MUCH');
  // Card is no longer taken; UPI needs a transaction number.
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 100, mode: 'CARD' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && !!e.fields?.mode);
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 100, mode: 'UPI' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && !!e.fields?.upiRef);
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 100, mode: 'UPI', upiRef: '12-3' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && !!e.fields?.upiRef);
  const part2 = await recordCentrePayment(store, b.id, { amount: 100, mode: 'UPI', upiRef: ' 4123 4567 8901 ' }, 'desk', MONDAY_9AM);
  assert.equal(part2.payments.at(-1)?.transactionNo, '412345678901', 'UPI transaction number saved (spaces removed)');
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 100, mode: 'UPI', upiRef: '412345678901' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'DUPLICATE_UPI');
  const full = await recordCentrePayment(store, b.id, { amount: balanceDue(part2), mode: 'UPI', upiRef: 'T2611261234ABC' }, 'desk', MONDAY_9AM);
  assert.equal(balanceDue(full), 0);
  assert.equal(displayStatus(full), 'CONFIRMED', 'fully paid → shows Confirmed');
  await assert.rejects(recordCentrePayment(store, b.id, { amount: 1, mode: 'CASH' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'ALREADY_PAID');

  // An online booking: the advance counts as paid online, the centre takes only the rest.
  const online = await confirmed(store, '11:00', 'Rita Sen', '98765 00001');
  const due = balanceDue(online);
  assert.equal(due, online.consultationFee - paidOnline(online));
  assert.equal(displayStatus(online), 'ONLINE', 'paid the advance online → shows Online');
  const after = await recordCentrePayment(store, online.id, { amount: due, mode: 'CASH' }, 'desk', MONDAY_9AM);
  assert.equal(paidOnline(after), paidOnline(online), 'centre money is not counted as online');
  assert.equal(balanceDue(after), 0);
  assert.equal(displayStatus(after), 'CONFIRMED');
  assert.equal(after.status, 'CONFIRMED', 'stored status is unchanged');

  // A future date: Add appointment is allowed, but nothing else (no payment) until the day.
  const later = await createStaffBooking(store, { date: '2026-11-17', slot: '10:30', ...patient, contactNumber: '9876500055' }, 'desk', MONDAY_9AM);
  await assert.rejects(recordCentrePayment(store, later.id, { amount: 100, mode: 'CASH' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'FUTURE_DATE');
  assert.equal(paidAtCentre((await store.findById(later.id))!), 0);
  // …except Admin, who may take the payment ahead of the visit day (and then print the slip).
  const { canPrintSlip, paysAhead } = await import('./roles');
  assert.equal(paysAhead('ADMIN'), true);
  assert.equal(paysAhead('STAFF'), false);
  const ahead = await recordCentrePayment(store, later.id, { amount: balanceDue(later), mode: 'CASH' }, 'admin', MONDAY_9AM, { allowFuture: paysAhead('ADMIN') });
  assert.equal(balanceDue(ahead), 0, 'Admin took the payment for tomorrow');
  assert.equal(canPrintSlip('ADMIN', ahead, '2026-11-16'), true, 'Admin can print the slip for tomorrow once paid');
  assert.equal(canPrintSlip('STAFF', ahead, '2026-11-16'), false, 'front desk still waits for the day');

  // Only Confirmed bookings take a payment.
  await store.updateStatus(online.id, 'CANCELLED', 'desk');
  await assert.rejects(recordCentrePayment(store, online.id, { amount: 1, mode: 'CASH' }, 'desk', MONDAY_9AM), (e) => e instanceof BookingError && e.code === 'INVALID_STATUS');
});

test('Thursday fee: a Thursday costs more, other days use the normal fee', async () => {
  const { consultationFeeOn } = await import('../booking/pricing');
  const thursdaySeed = structuredClone(seed);
  thursdaySeed.settings.rules.consultationFeeByWeekday = { 4: 75000 };
  const store = new MemoryStore(thursdaySeed);
  const a = await confirmed(store, '10:00', 'Rita Sen', '98765 00001'); // Monday 16 Nov
  assert.equal(a.consultationFee, thursdaySeed.settings.rules.consultationFee);
  assert.equal(consultationFeeOn(thursdaySeed.settings.rules, '2026-11-19'), 75000); // Thursday
  assert.equal(consultationFeeOn(thursdaySeed.settings.rules, '2026-11-20'), thursdaySeed.settings.rules.consultationFee); // Friday
});

test('staff closures, blocked times, messages and CSV export', async () => {
  const { computeDayAvailability } = await import('../booking/slots');
  const { bookingsCsv, exceptionSchema, toException } = await import('./reports');
  const store = new MemoryStore(seed);

  // Close a day → it shows as a holiday in the settings everyone reads.
  const ex = exceptionSchema.parse({ date: '2026-11-18', type: 'HOLIDAY', label: 'Puja' });
  await store.saveStaffException(toException(ex));
  assert.equal((await store.getSettings()).exceptions.find((e) => e.date === '2026-11-18')?.type, 'HOLIDAY');
  await store.deleteStaffException('2026-11-18');
  assert.equal((await store.getSettings()).exceptions.some((e) => e.date === '2026-11-18'), false);
  assert.equal(exceptionSchema.safeParse({ date: '2026-11-18', type: 'SPECIAL_HOURS', label: 'Short', start: '13:00', end: '11:00' }).success, false);

  // Block a time → patients cannot book it.
  await store.setSlotBlocked('STANDARD', '2026-11-16', '10:30', true);
  assert.deepEqual(await store.listSlotBlocks('STANDARD', '2026-11-16'), [{ start: '10:30', disabled: true }]);
  const day = computeDayAvailability({ date: '2026-11-16', type: 'CONSULTATION', settings: await store.getSettings(), occupancy: await store.getOccupancy('2026-11-16', 'STANDARD', MONDAY_9AM), now: MONDAY_9AM });
  assert.equal(day.slots.find((s) => s.start === '10:30')?.status, 'UNAVAILABLE');
  await store.setSlotBlocked('STANDARD', '2026-11-16', '10:30', false);
  assert.deepEqual(await store.listSlotBlocks('STANDARD', '2026-11-16'), []);

  // Messages can be marked done and back.
  const { id } = await store.createContactMessage({ name: 'Asha', email: 'a@x.test', subject: 'Timing', message: 'Open on Sunday?', ipHash: 'h' });
  const done = await store.setContactMessageHandled(id, true, 'desk@x.test');
  assert.equal(done?.handled, true);
  assert.equal(done?.handledBy, 'desk@x.test');
  assert.equal('ipHash' in (done ?? {}), false, 'IP hash never leaves the store');
  assert.equal((await store.setContactMessageHandled(id, false, 'desk'))?.handled, false);

  // CSV: header, one row per booking, formula injection neutralised.
  const a = await confirmed(store, '11:00', 'Asha Roy', '98765 00009');
  const csv = bookingsCsv([{ ...a, patient: { ...a.patient, patientName: '=HYPERLINK("x")' } }]);
  assert.match(csv, /^﻿"Booking ID"/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.equal(csv.trim().split('\r\n').length, 2);
});

test('prescriptions: nurse part and doctor part are saved separately, with who/when, and recorded in history', async () => {
  const { rxVitalsSchema, rxDoctorSchema } = await import('./service');
  const store = new MemoryStore(seed);
  const a = await confirmed(store, '12:00', 'Rita Sen', '98765 00011');

  // Validation
  assert.equal(rxVitalsSchema.safeParse({ part: 'vitals', vitals: { weight: '', bp: '', lmp: '' } }).success, false, 'empty vitals part is refused');
  assert.equal(rxDoctorSchema.safeParse({ part: 'doctor', medicines: [{ name: '' }] }).success, false, 'empty doctor part is refused');
  const vitals = rxVitalsSchema.parse({ part: 'vitals', vitals: { weight: '58', bp: '', lmp: '' }, complaints: 'Irregular cycles', diagnosis: 'PCOS' });
  assert.deepEqual(vitals.vitals, { weight: '58', bp: undefined, lmp: undefined });
  const doctor = rxDoctorSchema.parse({
    part: 'doctor',
    medicines: [{ name: 'Tab. Folic acid 5 mg', dose: '1-0-0', when: 'After food', duration: '30 days' }, { name: '  ' }],
    followUp: '2026-12-16',
  });
  assert.equal(doctor.medicines.length, 1, 'blank rows dropped');

  // Nurse records vitals: saved, but the visit is not completed yet.
  const v1 = await store.savePrescription(a.id, { ...vitals, recordedBy: { name: 'Nurse Mitra', role: 'JUNIOR_DOCTOR' } }, 'nurse@x.test');
  assert.equal(v1.prescription?.diagnosis, 'PCOS');
  assert.equal(v1.prescription?.recordedBy?.name, 'Nurse Mitra');
  assert.equal(v1.prescription?.medicines.length, 0);
  assert.equal(v1.status, 'CONFIRMED', 'vitals alone do not complete the visit');
  assert.equal(v1.history?.at(-1)?.note, 'Vitals recorded');

  // Doctor writes the prescription: vitals are kept, the visit is completed.
  const d1 = await store.savePrescription(a.id, { ...doctor, signedBy: { name: 'Dr Roy', role: 'DOCTOR' } }, 'doctor@x.test');
  assert.equal(d1.prescription?.diagnosis, 'PCOS', "nurse's part kept");
  assert.equal(d1.prescription?.medicines[0]?.name, 'Tab. Folic acid 5 mg');
  assert.equal(d1.prescription?.createdAt, v1.prescription?.createdAt, 'created time kept');
  assert.equal(d1.status, 'COMPLETED', 'the doctor’s prescription marks the visit completed');
  assert.deepEqual(d1.history?.slice(-2).map((h) => h.note), ['Prescription written', 'CONFIRMED → COMPLETED · Prescription written']);

  // Nurse updates vitals later: the doctor's part is kept, no second status change.
  const v2 = await store.savePrescription(a.id, { part: 'vitals', vitals: { bp: '110/70' } }, 'nurse@x.test');
  assert.equal(v2.prescription?.medicines.length, 1, "doctor's part kept");
  assert.equal(v2.prescription?.signedBy?.name, 'Dr Roy');
  assert.equal(v2.prescription?.diagnosis, undefined, 'a part replaces its own fields');
  assert.equal(v2.history?.at(-1)?.note, 'Vitals updated');

  const d2 = await store.savePrescription(a.id, { ...doctor, advice: 'Walk daily' }, 'doctor@x.test');
  assert.equal(d2.history?.at(-1)?.note, 'Prescription updated');

  // A cancelled booking keeps its status.
  const b = await confirmed(store, '12:30', 'Mita Roy', '98765 00012');
  await store.updateStatus(b.id, 'CANCELLED', 'staff@x.test');
  assert.equal((await store.savePrescription(b.id, doctor, 'doctor@x.test')).status, 'CANCELLED');
});

test('roles: doctors and nurses see only confirmed / completed bookings, view-only', async () => {
  const { can, canSeeStatus, limitStatuses } = await import('./roles');
  for (const r of ['DOCTOR', 'JUNIOR_DOCTOR'] as const) {
    assert.equal(can(r, 'bookings.view'), true, `${r} can open bookings and print the slip`);
    assert.equal(can(r, 'bookings.edit'), false, `${r} cannot edit patient details`);
    for (const s of ['CONFIRMED', 'COMPLETED'] as const) assert.equal(canSeeStatus(r, s), true, `${r} sees ${s}`);
    for (const s of ['PENDING', 'PAYMENT_PENDING', 'RESCHEDULED', 'CANCELLED', 'NO_SHOW', 'REFUND_PENDING', 'REFUNDED'] as const)
      assert.equal(canSeeStatus(r, s), false, `${r} does not see ${s}`);
    assert.deepEqual(limitStatuses(r, []), ['CONFIRMED', 'COMPLETED'], 'no filter → only their statuses');
    assert.deepEqual(limitStatuses(r, ['COMPLETED', 'CANCELLED']), ['COMPLETED']);
    assert.equal(limitStatuses(r, ['CANCELLED', 'NO_SHOW']), null, 'asking only for hidden statuses → nothing');
  }
  for (const r of ['ADMIN', 'STAFF'] as const) {
    assert.equal(can(r, 'bookings.edit'), true);
    assert.equal(canSeeStatus(r, 'CANCELLED'), true);
    assert.deepEqual(limitStatuses(r, []), []);
  }
});

test('Doctor / Jr. Doctor see nothing on future dates; other roles do', async () => {
  const { canSeeBooking } = await import('./roles');
  const today = '2026-11-26';
  for (const r of ['DOCTOR', 'JUNIOR_DOCTOR'] as const) {
    assert.equal(canSeeBooking(r, { status: 'CONFIRMED', date: today }, today), true);
    assert.equal(canSeeBooking(r, { status: 'COMPLETED', date: '2026-11-20' }, today), true);
    assert.equal(canSeeBooking(r, { status: 'CONFIRMED', date: '2026-11-27' }, today), false, `${r} does not see tomorrow`);
  }
  for (const r of ['ADMIN', 'STAFF'] as const) assert.equal(canSeeBooking(r, { status: 'CONFIRMED', date: '2026-11-27' }, today), true);
});

test('completed visits are locked for everyone but Admin; vitals / Rx only while Confirmed', async () => {
  const { isLockedFor, canEditClinical } = await import('./roles');
  for (const r of ['DOCTOR', 'JUNIOR_DOCTOR', 'STAFF'] as const) {
    assert.equal(isLockedFor(r, 'COMPLETED'), true, `${r} cannot change a completed visit`);
    assert.equal(isLockedFor(r, 'CONFIRMED'), false);
    assert.equal(canEditClinical(r, 'CONFIRMED'), true);
    assert.equal(canEditClinical(r, 'COMPLETED'), false);
  }
  assert.equal(isLockedFor('ADMIN', 'COMPLETED'), false);
  assert.equal(canEditClinical('ADMIN', 'COMPLETED'), true);
  for (const s of ['PENDING', 'RESCHEDULED', 'CANCELLED', 'NO_SHOW', 'REFUNDED'] as const) {
    assert.equal(canEditClinical('ADMIN', s), false, `no Rx on ${s}`);
    assert.equal(canEditClinical('DOCTOR', s), false);
  }
});

test('roles: each role gets the right permissions, and the last admin cannot be demoted to another role', async () => {
  const { can, ROLE_PERMISSIONS } = await import('./roles');
  const { ADMIN_ROLES } = await import('../domain');
  for (const r of ADMIN_ROLES) assert.ok(ROLE_PERMISSIONS[r], `${r} has a permission list`);
  assert.equal(can('ADMIN', 'staff.manage'), true);
  assert.equal(can('DOCTOR', 'staff.manage'), false);
  assert.equal(can('DOCTOR', 'rx.write'), true);
  assert.equal(can('DOCTOR', 'rx.vitals'), true);
  assert.equal(can('DOCTOR', 'schedule.edit'), false, 'Schedule is not shown to doctors');
  for (const r of ['STAFF', 'DOCTOR', 'JUNIOR_DOCTOR'] as const) assert.equal(can(r, 'schedule.edit') || can(r, 'payments.view'), false, 'Schedule, Payments and Reports are Admin only');
  assert.equal(can('ADMIN', 'schedule.edit'), true);
  // Patient details: Admin and Front desk only.
  assert.equal(can('ADMIN', 'bookings.edit') && can('STAFF', 'bookings.edit'), true);
  assert.equal(can('DOCTOR', 'bookings.edit') || can('JUNIOR_DOCTOR', 'bookings.edit'), false, 'doctors cannot change patient details');
  assert.equal(can('JUNIOR_DOCTOR', 'rx.vitals'), true, 'nurse records vitals, complaints, diagnosis');
  assert.equal(can('JUNIOR_DOCTOR', 'rx.write'), false, "only the doctor writes medicines / tests / advice");
  assert.equal(can('STAFF', 'rx.vitals'), false);
  assert.equal(can('JUNIOR_DOCTOR', 'payments.view'), false);
  assert.equal(can('JUNIOR_DOCTOR', 'rx.view'), true);
  assert.equal(can('STAFF', 'rx.view'), true);
  assert.equal(can('STAFF', 'rx.write'), false);
  // Payments & Reports are Admin only.
  assert.equal(can('ADMIN', 'payments.view'), true);
  assert.equal(can('STAFF', 'payments.view'), false);
  assert.equal(can('DOCTOR', 'payments.view'), false);
  // Printing the booking slip: Admin and Front desk, not Doctor / Jr. Doctor.
  assert.equal(can('ADMIN', 'slip.print'), true);
  assert.equal(can('STAFF', 'slip.print'), true);
  assert.equal(can('DOCTOR', 'slip.print'), false);
  assert.equal(can('JUNIOR_DOCTOR', 'rx.print'), false, 'Jr. Doctor cannot print anything');
  assert.equal(can('JUNIOR_DOCTOR', 'slip.print'), false);
  for (const r of ['ADMIN', 'DOCTOR', 'STAFF'] as const) assert.equal(can(r, 'rx.print'), true, `${r} prints Rx`);
  assert.equal(can('JUNIOR_DOCTOR', 'slip.print'), false);
  assert.equal(can('STAFF', 'rx.write'), false);

  const store = new MemoryStore(seed);
  const owner = await createStaffAccount(store, { name: 'Owner', email: 'own@x.test', role: 'ADMIN', password: 'owner-pass-123' });
  const doc = await createStaffAccount(store, { name: 'Dr Sen', email: 'sen@x.test', role: 'DOCTOR', password: 'doctor-pass-1' });
  assert.equal(doc.role, 'DOCTOR');
  await assert.rejects(updateStaffAccount(store, owner.id, { role: 'DOCTOR' }, doc.id), (e) => e instanceof BookingError && e.code === 'LAST_ADMIN');
});

test('new staff get a generated password and mobile; reset makes a new one and signs them out', async () => {
  const store = new MemoryStore(seed);
  const { user, password } = await createStaffAccountWithPassword(store, { name: 'Rina Das', mobile: '098765 43210', email: 'Rina@x.test', role: 'JUNIOR_DOCTOR' });
  assert.match(password, /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
  assert.equal(user.mobile, '9876543210');
  assert.equal(user.email, 'rina@x.test');
  assert.ok(await login(store, 'rina@x.test', password));

  const reset = await resetStaffPassword(store, user.id);
  assert.notEqual(reset.password, password);
  assert.equal(await login(store, 'rina@x.test', password), null);
  assert.ok(await login(store, 'rina@x.test', reset.password));

  await assert.rejects(
    createStaffAccountWithPassword(store, { name: 'Bad', mobile: '12345', email: 'b@x.test', role: 'STAFF' }),
    (e) => e instanceof BookingError && e.code === 'VALIDATION',
  );
});

test('staff website notices: validated, saved, shown only on their dates', async () => {
  const { noticeSchema } = await import('./reports');
  const { activeNotices } = await import('../../lib/notices');
  const store = new MemoryStore(seed);
  assert.equal(noticeSchema.safeParse({ message: 'Hi', startsOn: '2026-12-01' }).success, false);
  assert.equal(noticeSchema.safeParse({ message: 'Doctor on leave', startsOn: '2026-12-05', endsOn: '2026-12-01' }).success, false);
  const ok = noticeSchema.parse({ message: 'Doctor on leave 2–4 Dec', tone: 'alert', startsOn: '2026-12-01', endsOn: '2026-12-04' });
  await store.saveStaffNotice({ id: 'n1', ...ok, isActive: true, sortOrder: 0 });
  const staff = await store.listStaffNotices();
  const settings = await store.getSettings();
  const shown = (iso: string) => activeNotices(settings, staff, new Date(`${iso}T06:00:00Z`)).some((n) => n.id === 'n1');
  assert.equal(shown('2026-11-30'), false);
  assert.equal(shown('2026-12-02'), true);
  assert.equal(shown('2026-12-05'), false);
  await store.deleteStaffNotice('n1');
  assert.equal((await store.listStaffNotices()).length, 0);
});

test('previous visits: same mobile and same person by name', async () => {
  const { samePatient, mobileKey, nameKey } = await import('./visits');
  const p = (patientName: string, contactNumber: string) => ({ patient: { patientName, contactNumber } }) as Parameters<typeof samePatient>[0];
  assert.equal(mobileKey('+91 98765-43210'), '9876543210');
  assert.equal(nameKey('Mrs. Rita  Sen'), 'rita sen');
  assert.ok(samePatient(p('Rita Sen', '+919876543210'), p('rita sen', '9876543210')));
  assert.ok(samePatient(p('Rita', '9876543210'), p('Mrs Rita Sen', '09876543210')));
  assert.ok(samePatient(p('Rita Das', '9876543210'), p('Rita Sen', '9876543210')), 'same first name, surname changed');
  assert.ok(!samePatient(p('Rita Sen', '9876543210'), p('Mita Sen', '9876543210')), 'family member on the same phone');
  assert.ok(!samePatient(p('Rita Sen', '9876543210'), p('Rita Sen', '9876543211')), 'different mobile');
});

test('changing your own password needs the current one and signs you out', async () => {
  const store = new MemoryStore(seed);
  const me = await createStaffAccount(store, { name: 'Desk', email: 'desk2@x.test', role: 'STAFF', password: 'desk-pass-123' });
  const s = await login(store, 'desk2@x.test', 'desk-pass-123');
  assert.ok(s);

  const bad = (body: unknown, code: string, field?: string) =>
    assert.rejects(changeOwnPassword(store, me.id, body), (e) => e instanceof BookingError && e.code === code && (!field || !!e.fields?.[field]));
  await bad({ currentPassword: 'wrong-pass-999', password: 'brand-new-pass-1' }, 'BAD_PASSWORD', 'currentPassword');
  await bad({ currentPassword: 'desk-pass-123', password: 'short' }, 'VALIDATION', 'password');
  await bad({ currentPassword: 'desk-pass-123', password: 'desk-pass-123' }, 'VALIDATION', 'password');
  await bad({ password: 'brand-new-pass-1' }, 'VALIDATION', 'currentPassword');
  assert.ok(await identify(store, s.token), 'failed attempts keep the session');

  await changeOwnPassword(store, me.id, { currentPassword: 'desk-pass-123', password: 'brand-new-pass-1' });
  assert.equal(await identify(store, s.token), null, 'signed out everywhere');
  assert.equal(await login(store, 'desk2@x.test', 'desk-pass-123'), null);
  assert.ok(await login(store, 'desk2@x.test', 'brand-new-pass-1'));
});

test('mobile number fields keep digits only', async () => {
  const { cleanPhone } = await import('../../lib/phone');
  assert.equal(cleanPhone('asdf98abc765-43210xyz99'), '9876543210');
  assert.equal(cleanPhone('+91 98765-43210'), '9876543210');
  assert.equal(cleanPhone('098765 43210'), '9876543210');
  assert.equal(cleanPhone('abc'), '');
});
