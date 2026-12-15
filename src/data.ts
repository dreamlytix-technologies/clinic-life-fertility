/**
 * ALL STATIC CONTENT OF THE SITE AND STAFF PANEL, IN ONE PLACE.
 *
 * Clinic and doctor facts, photos, treatments, FAQs, team, press, notices, menus,
 * fixed lists shown on pages, booking help text, prescription presets and slip notes.
 * Components and pages import what they need from '@/data'; nothing here talks to a server,
 * so client components can import it too.
 *
 * Business settings (hours, fee, closures) start from src/core/content/base-seed.ts; changes made in
 * the staff panel are kept in the browser (see src/demo/store.ts).
 */
import type { GalleryCategory, VisitReason } from '@/core/domain';
import type { IconName } from '@/components/ui/Icon';

/* ======================================================================
 * Clinic, doctor, links and legal text
 * ====================================================================== */

/**
 * Public facts about the practice, gathered from public listings (Nov 2026).
 * Every item here is listed in content-to-verify-2026-11-14.md and must be
 * confirmed by Dr. Roy before launch. Do not add claims that are not here.
 */

export const DOCTOR = {
  honorific: 'Dr.',
  name: 'Debchandan Roy',
  /** Shown on the site. Listings disagree; see the verify file for every variant. */
  qualificationsLine: 'MBBS (Calcutta) · MD (Obstetrics & Gynaecology) · Diploma in Gynaecological Endoscopy (Germany)',
  qualifications: ['MBBS (Calcutta University)', 'MD (Obstetrics & Gynaecology)', 'Diploma in Gynaecological Endoscopy (Germany)'],
  role: 'Obstetrician & gynaecologist · Fertility (IVF) specialist · Laparoscopic gynae surgeon',
  /** Listings say 18+, 20+ and 22 years. "20+" is used everywhere on the site. */
  experienceLabel: '20+ years',
  /** Practo: MBBS, Calcutta University, 2004. Used only for the data model, never displayed as a count. */
  experienceSince: 2004,
  workedIn: ['Kolkata', 'Mumbai', 'Malda'],
  languages: ['Bengali', 'English', 'Hindi'],
  pronoun: { subject: 'he', object: 'him', possessive: 'his' },
} as const;

export const CLINIC = {
  name: 'Life Fertility Centre',
  shortName: 'Life Fertility Centre',
  line1: 'Thakurdas Babu Lane, near Employment Exchange Office',
  /** Short street line used in the footer (no landmark). */
  street: 'Thakurdas Babu Lane',
  line2: 'Singatala, Mokdumpur',
  city: 'Malda',
  district: 'Malda (English Bazar)',
  state: 'West Bengal',
  postalCode: '732103',
  /** Approximate (Mokdumpur, English Bazar). Replace with the exact pin from Google Maps. */
  geo: { lat: 25.0057, lng: 88.1413 },
  phone: '+918759835989',
  phoneDisplay: '+91 87598 35989',
  whatsapp: '917586963412',
  whatsappDisplay: '+91 75869 63412',
  email: 'debchandanroy@gmail.com',
  hoursLabel: 'Mon–Sat · 10:00 AM – 2:00 PM',
  hoursShort: 'Mon–Sat 10–2',
  /** Total visit fee: ₹210 online advance + ₹400 at the centre. */
  /** Staff panel only: never shown on the public website (it shows only the advance). */
  consultationFeeRupees: 610,
  /** Thursday is a half day (10:00 AM – 2:00 PM) and the visit costs ₹710 in total (₹210 online + ₹500 at the centre). */
  thursdayFeeRupees: 710,
  /** Paid online to hold the time; adjusted against the visit fee. */
  advanceRupees: 210,
} as const;

export const LINKS = {
  facebook: 'https://www.facebook.com/debchandan.roy/',
  youtubeVideo: 'https://www.youtube.com/watch?v=6PdMqzMBmdE',
  youtubeId: '6PdMqzMBmdE',
  youtubeChannelName: 'IVF India',
  googleMaps: 'https://www.google.com/maps/search/?api=1&query=Life+Fertility+Centre+Mokdumpur+Malda',
  googleReviews: 'https://www.google.com/maps/search/?api=1&query=Life+Fertility+Centre+Mokdumpur+Malda',
  mapEmbed: 'https://www.google.com/maps?q=Life+Fertility+Centre+Mokdumpur+Malda&output=embed',
  /**
   * "Also listed on" links. Paste the exact listing URLs (not known at build time);
   * a link is rendered only when its URL is set.
   */
  justdial: null as string | null,
  justopd: null as string | null,
} as const;

/** Public reputation figures as shown on Google / Facebook (Nov 2026). Update before launch. */
export const REPUTATION = {
  googleRating: 4.9,
  googleReviewCount: 1233,
  googleReviewCountLabel: '1,233',
  facebookFollowersLabel: '13.8K',
  asOf: 'November 2026',
} as const;

/** Who built the site: shown in the site footer and on the staff panel. */
export const DEVELOPER = {
  name: 'Dreamlytix',
  url: 'https://dreamlytix.com/',
} as const;

/** Statutory notices for an Indian fertility / obstetric practice. */
export const LEGAL = {
  pcpndt: 'Sex determination of the foetus is not done at this centre. It is a punishable offence under the PCPNDT Act, 1994.',
  /** ART (Regulation) Act, 2021: display the National Registry registration number. */
  artRegistration: 'ART clinic registration no.: [to be added]',
  /** Placeholder until the doctor confirms; never invent a number. */
  medicalRegistration: 'Medical registration no.: [to be added]',
} as const;

export const whatsappLink = (text?: string) =>
  `https://wa.me/${CLINIC.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/* ======================================================================
 * Photos
 * ====================================================================== */

/**
 * Photo registry. Files live in /public/photos. Intrinsic sizes must be exact so
 * next/image reserves space; alt text must describe what is actually in the frame.
 *
 * STATUS (2026-11-14): only Dr. Roy's portrait (supplied by the user). The Unsplash step could not run (the
 * Unsplash search endpoint answered "Authorization required" to the build
 * machine), so no stock photography ships. Every component that would show a
 * photo renders an art-directed, clearly non-photographic placeholder instead.
 *
 * To add photos:
 *   1. Put the JPG in /public/photos (≈1600px wide, q≈80) and credit it in CREDITS.md.
 *   2. Add an entry below, e.g.
 *        ultrasound: p('ultrasound-scan', 1600, 1067, 'A sonographer moves an ultrasound probe …'),
 *   3. Reference it from the gallery list (GALLERY) or a page.
 *
 * NEVER caption a stock image as Dr. Roy or as this centre.
 */

export type PhotoAsset = { src: string; w: number; h: number; alt: string };

const p = (file: string, w: number, h: number, alt: string): PhotoAsset => ({ src: `/photos/${file}.jpg`, w, h, alt });

void p;

/**
 * Dr. Debchandan Roy's portrait.
 *
 * ONE-LINE SWAP: when his real photograph is supplied, save it as
 * /public/photos/dr-debchandan-roy.jpg and replace `null` below with:
 *   p('dr-debchandan-roy', 1200, 1500, 'Dr. Debchandan Roy, gynaecologist and fertility specialist, at Life Fertility Centre in Malda')
 * (use the file's real pixel size). Until then a monogram frame is shown.
 * Do not use a stock photograph here.
 */
export const DOCTOR_PORTRAIT: PhotoAsset | null = {
  src: '/photos/dr-debchandan-roy-desk.png',
  w: 407,
  h: 508,
  alt: 'Dr. Debchandan Roy in a pale pink shirt and dark tie, seated at his desk with hands folded, in front of shelves of books and framed certificates',
};

/** Gallery entries (real photos of the centre only, once supplied). */
export const GALLERY: { id: string; photo: PhotoAsset; category: GalleryCategory; caption?: string }[] = [];

/** Wider crop of the same photograph, used in the home hero's round frame. */
export const DOCTOR_PORTRAIT_WIDE: PhotoAsset | null = {
  src: '/photos/dr-debchandan-roy-office.png',
  w: 587,
  h: 650,
  alt: 'Dr. Debchandan Roy smiling, in a pale pink shirt and dark tie, seated in his office in front of books and framed certificates',
};

/* ======================================================================
 * Treatments
 * ====================================================================== */

/**
 * Treatment pages. Copy is written fresh for this site, in plain language, and
 * deliberately makes no promise of outcome: no success rates, guarantees or
 * "best" claims (NMC professional conduct rules). Every service here appears in
 * Dr. Roy's public listings; IUI is common practice but must be confirmed.
 */
export type TreatmentCategory = 'Fertility' | 'Gynaecology' | 'Pregnancy';

export interface Treatment {
  slug: string;
  title: string;
  /** Short label for chips and the bento grid. */
  short: string;
  category: TreatmentCategory;
  icon: 'seed' | 'cell' | 'flask' | 'snow' | 'helix' | 'cycle' | 'leaf' | 'scope' | 'drop' | 'shield' | 'bump' | 'cradle' | 'heart';
  summary: string;
  overview: string[];
  whoFor: string[];
  expect: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  /** Statutory notices to show on the page. */
  notices?: ('ART' | 'PCPNDT')[];
  /** Visit reason preselected when booking from this page. */
  visitReason: 'GYNAE' | 'FERTILITY' | 'PREGNANCY';
  /** true = mentioned for completeness, confirm with the doctor before launch. */
  needsConfirmation?: boolean;
}

export const TREATMENTS: Treatment[] = [
  {
    slug: 'infertility-evaluation',
    title: 'Infertility evaluation & treatment',
    short: 'Infertility care',
    category: 'Fertility',
    icon: 'seed',
    summary: 'A structured look at both partners’ health to understand why pregnancy has not happened yet, and what the options are.',
    overview: [
      'When a couple has been trying to conceive for a year (or six months if the woman is over 35) without a pregnancy, a fertility evaluation can help find the reason. Both partners are assessed, because factors in either can contribute.',
      'The evaluation usually brings together your history, an examination, an ultrasound scan, hormone tests and a semen analysis. Dr. Roy then explains the findings and talks through the treatment options that fit your situation, from simple measures to assisted reproduction.',
    ],
    whoFor: [
      'Couples who have not conceived after 12 months of trying (6 months if over 35)',
      'Women with irregular or absent periods',
      'Anyone with a history of pelvic infection, endometriosis or surgery',
      'Couples who have had more than one miscarriage',
    ],
    expect: [
      { title: 'First consultation', body: 'A private conversation about your history, cycles and any previous tests. Bring earlier reports if you have them.' },
      { title: 'Tests for both partners', body: 'Typically a pelvic ultrasound, blood tests for hormones and a semen analysis. Some tests are timed to the menstrual cycle.' },
      { title: 'Review of results', body: 'The findings are explained in plain words, with time for questions.' },
      { title: 'A treatment plan', body: 'Options are discussed openly, including cost, time and what each step involves, so you can decide together.' },
    ],
    faqs: [
      { q: 'Do both partners need to come?', a: 'It helps if both can attend the first visit, as tests for both partners are usually advised. If that is not possible, one partner can start and the other can follow.' },
      { q: 'Will I need IVF?', a: 'Not necessarily. Many couples are helped by simpler treatment such as ovulation support. The right option depends on the cause, which the evaluation looks for.' },
      { q: 'What should I bring?', a: 'Previous prescriptions, test reports, ultrasound reports and a note of your recent period dates.' },
    ],
    notices: ['ART'],
    visitReason: 'FERTILITY',
  },
  {
    slug: 'ivf-icsi',
    title: 'IVF & ICSI',
    short: 'IVF / ICSI',
    category: 'Fertility',
    icon: 'cell',
    summary: 'In vitro fertilisation, with ICSI where needed, including blastocyst culture, explained step by step.',
    overview: [
      'In IVF, eggs are collected from the ovaries after a course of hormone injections and fertilised with sperm in the laboratory. The resulting embryos are grown for a few days and one is placed in the uterus. ICSI (intracytoplasmic sperm injection) is a technique in which a single sperm is injected into each egg; it is often used when sperm count or movement is low.',
      'Embryos may be grown to the blastocyst stage (day 5 or 6) before transfer. Dr. Roy will explain which approach is suitable for you, what each stage involves and the realistic chances in your circumstances, which depend on age and the cause of infertility.',
    ],
    whoFor: [
      'Blocked or damaged fallopian tubes',
      'Low sperm count or movement (ICSI)',
      'Unexplained infertility after other treatment',
      'Endometriosis, or reduced ovarian reserve',
    ],
    expect: [
      { title: 'Planning', body: 'Baseline scan and blood tests, a written plan for your cycle and a clear breakdown of costs.' },
      { title: 'Stimulation & monitoring', body: 'About 10–12 days of injections, with scans to follow the growth of the follicles.' },
      { title: 'Egg collection & fertilisation', body: 'A short procedure under anaesthesia to collect eggs, followed by IVF or ICSI in the laboratory.' },
      { title: 'Embryo transfer & follow-up', body: 'One embryo is placed in the uterus. A pregnancy test follows about two weeks later.' },
    ],
    faqs: [
      { q: 'Is IVF painful?', a: 'The injections cause mild discomfort for most people. Egg collection is done under anaesthesia, and embryo transfer usually feels similar to a smear test.' },
      { q: 'How many embryos are transferred?', a: 'The number is decided with you, based on your age and embryo quality. Transferring more than one raises the chance of twins or triplets, which carries extra risks for mother and babies, and the ART (Regulation) Act sets an upper limit.' },
      { q: 'Can the centre tell me my chances?', a: 'Dr. Roy will discuss what is realistic for you based on your age and test results. No clinic can guarantee a pregnancy.' },
    ],
    notices: ['ART', 'PCPNDT'],
    visitReason: 'FERTILITY',
  },
  {
    slug: 'iui',
    title: 'Intrauterine insemination (IUI)',
    short: 'IUI',
    category: 'Fertility',
    icon: 'drop',
    summary: 'A simple procedure that places prepared sperm in the uterus around the time of ovulation.',
    overview: [
      'In IUI, a semen sample is washed and concentrated in the laboratory and then placed directly into the uterus through a thin, soft catheter, timed to ovulation. It is often combined with medicine to support ovulation.',
      'IUI is less invasive than IVF and is sometimes tried first, depending on the cause of infertility, the woman’s age and whether the tubes are open.',
    ],
    whoFor: [
      'Mild problems with sperm count or movement',
      'Irregular ovulation, together with ovulation medicine',
      'Unexplained infertility with open tubes',
      'Difficulty with intercourse',
    ],
    expect: [
      { title: 'Cycle tracking', body: 'Scans follow the growing follicle, sometimes with tablets or injections to support ovulation.' },
      { title: 'Trigger & timing', body: 'An injection may be given to time ovulation, and the IUI is planned for about a day later.' },
      { title: 'The procedure', body: 'It takes a few minutes, needs no anaesthesia and you can go home soon after.' },
      { title: 'Pregnancy test', body: 'A test about two weeks later. If it is negative, the next step is discussed together.' },
    ],
    faqs: [
      { q: 'Does IUI hurt?', a: 'Most people feel only mild cramping, similar to a smear test.' },
      { q: 'How many cycles are usually tried?', a: 'This varies. Dr. Roy will discuss when it makes sense to continue and when another option may be better.' },
      { q: 'Do my tubes need to be open?', a: 'Yes. At least one open fallopian tube is needed, so tubal testing is usually done first.' },
    ],
    notices: ['ART'],
    visitReason: 'FERTILITY',
    needsConfirmation: true,
  },
  {
    slug: 'fertility-preservation',
    title: 'Egg, sperm & embryo freezing',
    short: 'Freezing (cryopreservation)',
    category: 'Fertility',
    icon: 'snow',
    summary: 'Cryopreservation of eggs, sperm or embryos, to store them for future use.',
    overview: [
      'Eggs, sperm and embryos can be frozen and stored at very low temperatures for later use. Embryos left over after an IVF cycle can be frozen for a future transfer, which avoids repeating the whole stimulation.',
      'Freezing may also be considered before medical treatment that can affect fertility, such as chemotherapy. Storage, consent and disposal are governed by the ART (Regulation) Act, 2021, and these are explained before anything is stored.',
    ],
    whoFor: [
      'Couples with good-quality embryos left after IVF',
      'Men and women facing treatment that may affect fertility',
      'Men who cannot be present on the day of egg collection',
      'Anyone wanting to discuss their options in detail',
    ],
    expect: [
      { title: 'Counselling', body: 'What can be frozen, how long it can be stored, the costs and the written consent required by law.' },
      { title: 'Collection', body: 'A semen sample, an egg collection after stimulation, or embryos from an IVF cycle.' },
      { title: 'Freezing & storage', body: 'Samples are frozen in the laboratory and stored with records kept as the ART Act requires.' },
      { title: 'Future use', body: 'When you are ready, samples are thawed for treatment. Consent can be reviewed at any time.' },
    ],
    faqs: [
      { q: 'How long can samples be stored?', a: 'Storage periods are set by the ART (Regulation) Act and the consent you sign. Dr. Roy will explain the current rules.' },
      { q: 'Do all frozen samples survive thawing?', a: 'Not always. Survival depends on the type and quality of the sample. This is discussed before freezing.' },
      { q: 'Is there a yearly charge?', a: 'Storage is usually charged separately. Ask for the current fees at your consultation.' },
    ],
    notices: ['ART'],
    visitReason: 'FERTILITY',
  },
  {
    slug: 'pgt',
    title: 'Preimplantation genetic testing (PGT)',
    short: 'PGT / PGD',
    category: 'Fertility',
    icon: 'helix',
    summary: 'Testing embryos for specific genetic conditions before transfer, as part of IVF, where it is medically indicated.',
    overview: [
      'Preimplantation genetic testing (PGT, earlier called PGD) checks a few cells from an embryo created by IVF for a specific genetic or chromosomal condition, so that an unaffected embryo can be chosen for transfer.',
      'PGT is used only for medical reasons, such as a known inherited condition in the family. By law, it is never used to select the sex of an embryo.',
    ],
    whoFor: [
      'Couples who carry a known inherited genetic condition',
      'A chromosomal rearrangement in either partner',
      'Repeated miscarriage, after other causes have been checked',
      'Couples advised to consider it by a genetic specialist',
    ],
    expect: [
      { title: 'Genetic counselling', body: 'Whether PGT is suitable, what it can and cannot detect, and the limits of the test.' },
      { title: 'IVF cycle', body: 'Embryos are created by IVF and grown to the blastocyst stage.' },
      { title: 'Biopsy & testing', body: 'A few cells are taken from each embryo and sent to an accredited genetics laboratory; the embryos are frozen meanwhile.' },
      { title: 'Results & transfer', body: 'An unaffected embryo is chosen for a later frozen transfer.' },
    ],
    faqs: [
      { q: 'Can PGT be used to choose a boy or a girl?', a: 'No. Sex selection is illegal under the PCPNDT Act, 1994, and is never done at this centre.' },
      { q: 'Does PGT guarantee a healthy baby?', a: 'No test is perfect. PGT reduces the chance of the specific condition tested for; routine pregnancy screening is still advised.' },
      { q: 'Is PGT done on site?', a: 'The embryo biopsy is part of the IVF process; the genetic analysis is done by a specialised laboratory. Details are explained at consultation.' },
    ],
    notices: ['ART', 'PCPNDT'],
    visitReason: 'FERTILITY',
  },
  {
    slug: 'pcos-pcod',
    title: 'PCOS / PCOD management',
    short: 'PCOS / PCOD',
    category: 'Gynaecology',
    icon: 'cycle',
    summary: 'Help with irregular periods, weight, acne, excess hair and fertility linked to polycystic ovaries.',
    overview: [
      'Polycystic ovary syndrome (PCOS, often called PCOD) is a common hormonal condition. It can cause irregular or missed periods, acne, extra facial or body hair, weight gain and difficulty getting pregnant. It is also linked to a higher risk of diabetes later in life.',
      'Care is tailored to what matters most to you at the moment: regular cycles, symptom relief or pregnancy. It usually combines lifestyle advice with medicine, and ovulation support when you are trying to conceive.',
    ],
    whoFor: [
      'Irregular, infrequent or absent periods',
      'Acne or extra hair growth',
      'Weight gain that is hard to manage',
      'Difficulty conceiving because of irregular ovulation',
    ],
    expect: [
      { title: 'Assessment', body: 'History, examination, a pelvic ultrasound and blood tests for hormones, sugar and thyroid.' },
      { title: 'Diagnosis explained', body: 'What PCOS is, what it is not, and what it means for your health and fertility.' },
      { title: 'Personal plan', body: 'Lifestyle steps, medicine for cycles or symptoms, and ovulation support if you are planning a pregnancy.' },
      { title: 'Follow-up', body: 'Regular reviews to see how you are doing and adjust the plan.' },
    ],
    faqs: [
      { q: 'Can I get pregnant with PCOS?', a: 'Many women with PCOS conceive, sometimes with help to ovulate. Dr. Roy will discuss options suited to you.' },
      { q: 'Is PCOS curable?', a: 'It is a long-term condition, but symptoms can usually be managed well with the right care.' },
      { q: 'Do cysts need surgery?', a: 'Usually not. The “cysts” in PCOS are small follicles and rarely need an operation.' },
    ],
    visitReason: 'GYNAE',
  },
  {
    slug: 'fibroids',
    title: 'Fibroid treatment',
    short: 'Fibroids',
    category: 'Gynaecology',
    icon: 'leaf',
    summary: 'Assessment and treatment of uterine fibroids, from watchful waiting and medicine to keyhole surgery.',
    overview: [
      'Fibroids are non-cancerous growths of the muscle of the uterus. Many cause no symptoms. Others lead to heavy or painful periods, pressure on the bladder, or problems with fertility, depending on their size and position.',
      'Treatment depends on your symptoms, the fibroids’ size and location, and whether you want to become pregnant. Options range from monitoring and medicine to removal of the fibroids, often by laparoscopic (keyhole) or hysteroscopic surgery.',
    ],
    whoFor: [
      'Heavy or prolonged periods',
      'Pelvic pain or pressure, or frequent urination',
      'Fibroids found on a scan',
      'Fibroids that may affect fertility',
    ],
    expect: [
      { title: 'Consultation & scan', body: 'A pelvic ultrasound shows the number, size and position of fibroids.' },
      { title: 'Options discussed', body: 'Watchful waiting, medicine or surgery, with the benefits and risks of each.' },
      { title: 'Treatment', body: 'If surgery is chosen, a minimally invasive approach is used where suitable.' },
      { title: 'Recovery & review', body: 'Clear advice for recovery and a follow-up visit.' },
    ],
    faqs: [
      { q: 'Are fibroids cancer?', a: 'Fibroids are almost always benign. Your scan and examination help confirm this.' },
      { q: 'Do all fibroids need treatment?', a: 'No. Small fibroids without symptoms often only need monitoring.' },
      { q: 'Will I need my uterus removed?', a: 'Not usually. Fibroids can often be removed while keeping the uterus. The right option is discussed with you.' },
    ],
    visitReason: 'GYNAE',
  },
  {
    slug: 'laparoscopy-hysteroscopy',
    title: 'Laparoscopic & hysteroscopic surgery',
    short: 'Keyhole gynae surgery',
    category: 'Gynaecology',
    icon: 'scope',
    summary: 'Minimally invasive (endoscopic) gynaecological surgery for diagnosis and treatment.',
    overview: [
      'Laparoscopy uses a thin camera passed through a small cut near the navel to look at and operate on the uterus, tubes and ovaries. Hysteroscopy passes a fine camera through the cervix to look inside the uterus, with no cuts on the abdomen.',
      'These approaches can be used to diagnose and treat problems such as fibroids, polyps, ovarian cysts, endometriosis, blocked tubes and a septum in the uterus. Smaller incisions usually mean less pain and a quicker return to daily life than open surgery.',
    ],
    whoFor: [
      'Ovarian cysts or endometriosis',
      'Fibroids or polyps',
      'Checking or treating the fallopian tubes',
      'Abnormalities inside the uterus',
    ],
    expect: [
      { title: 'Pre-operative visit', body: 'The procedure, its risks and alternatives are explained; tests and anaesthetic assessment are arranged.' },
      { title: 'Day of surgery', body: 'Most procedures are done under anaesthesia; many patients go home the same day or the next.' },
      { title: 'Recovery', body: 'Written advice on pain relief, wound care and when to resume work and exercise.' },
      { title: 'Follow-up', body: 'A review visit to go through what was found and the next steps.' },
    ],
    faqs: [
      { q: 'Where is the surgery done?', a: 'Dr. Roy will tell you where your procedure is scheduled and how to prepare.' },
      { q: 'How big are the cuts?', a: 'Laparoscopy uses a few small cuts, usually 5–10 mm. Hysteroscopy needs no abdominal cuts.' },
      { q: 'Is it safe?', a: 'Every operation carries some risk. These are discussed with you in detail before you decide.' },
    ],
    visitReason: 'GYNAE',
  },
  {
    slug: 'abnormal-uterine-bleeding',
    title: 'Abnormal uterine bleeding',
    short: 'Heavy / irregular periods',
    category: 'Gynaecology',
    icon: 'drop',
    summary: 'Investigation and treatment of heavy, irregular or unexpected bleeding.',
    overview: [
      'Periods that are very heavy, last longer than usual, come too often or at irregular times, or bleeding between periods or after menopause, should be checked. Causes include hormonal changes, fibroids, polyps, thyroid problems and, less commonly, more serious conditions.',
      'Finding the cause allows treatment to be matched to it, from medicine to a minor procedure.',
    ],
    whoFor: [
      'Very heavy periods or passing large clots',
      'Bleeding between periods or after intercourse',
      'Irregular cycles',
      'Any bleeding after menopause',
    ],
    expect: [
      { title: 'History & examination', body: 'Questions about your cycle, and an examination where appropriate.' },
      { title: 'Tests', body: 'Usually an ultrasound and blood tests; sometimes a hysteroscopy or a small sample of the lining.' },
      { title: 'Treatment', body: 'Hormonal or non-hormonal medicine, or a procedure, depending on the cause.' },
      { title: 'Review', body: 'A follow-up to check that the treatment is working for you.' },
    ],
    faqs: [
      { q: 'When is bleeding urgent?', a: 'Very heavy bleeding with dizziness or fainting, or any heavy bleeding in pregnancy, needs urgent care at the nearest hospital.' },
      { q: 'Is bleeding after menopause serious?', a: 'It should always be checked promptly, even if it is light.' },
      { q: 'Will I need surgery?', a: 'Most women are treated with medicine. A procedure is advised only when it is needed.' },
    ],
    visitReason: 'GYNAE',
  },
  {
    slug: 'vaginal-infections',
    title: 'Vaginal discharge & infections',
    short: 'Discharge & infections',
    category: 'Gynaecology',
    icon: 'shield',
    summary: 'Confidential assessment and treatment of discharge, itching, irritation and pelvic infections.',
    overview: [
      'A change in vaginal discharge, itching, burning or odour is common and often due to an infection that is easy to treat. Some infections can affect fertility or pregnancy if left untreated.',
      'A short, private consultation, sometimes with a simple swab test, finds the cause so that the right treatment is given.',
    ],
    whoFor: [
      'Unusual discharge, itching or odour',
      'Burning when passing urine',
      'Pain during intercourse',
      'Recurring infections',
    ],
    expect: [
      { title: 'Private consultation', body: 'A confidential talk about your symptoms.' },
      { title: 'Examination & tests', body: 'An examination and, if needed, a swab or urine test.' },
      { title: 'Treatment', body: 'Medicine matched to the cause, with advice to prevent recurrence.' },
      { title: 'Partner advice', body: 'When an infection can pass between partners, treatment for both is explained.' },
    ],
    faqs: [
      { q: 'Is every discharge an infection?', a: 'No. Some discharge is normal and changes during the cycle. A check helps tell the difference.' },
      { q: 'Is it treated in pregnancy?', a: 'Yes, with medicine that is safe in pregnancy. Please mention if you are pregnant.' },
      { q: 'Is the consultation confidential?', a: 'Yes. Your information is kept private.' },
    ],
    visitReason: 'GYNAE',
  },
  {
    slug: 'pregnancy-care',
    title: 'Antenatal & high-risk pregnancy care',
    short: 'Pregnancy care',
    category: 'Pregnancy',
    icon: 'bump',
    summary: 'Regular check-ups through pregnancy, with closer monitoring when a pregnancy needs extra care.',
    overview: [
      'Antenatal care is a series of check-ups that follow the health of mother and baby through pregnancy: blood pressure, weight, blood and urine tests, scans at the recommended stages, and advice on diet, supplements and warning signs.',
      'Some pregnancies need closer monitoring, for example with high blood pressure, diabetes, thyroid disease, twins, a previous caesarean or complications in an earlier pregnancy, and pregnancies after fertility treatment. Visits and tests are then planned more often.',
    ],
    whoFor: [
      'Anyone who is pregnant or has a positive pregnancy test',
      'Pregnancies after fertility treatment',
      'High blood pressure, diabetes or thyroid conditions',
      'Twins, a previous caesarean or a difficult earlier pregnancy',
    ],
    expect: [
      { title: 'First visit', body: 'Confirming the pregnancy, dating it, a full history and the first set of tests.' },
      { title: 'Regular check-ups', body: 'Visits that become more frequent later in pregnancy, with scans at the recommended times.' },
      { title: 'Planning the birth', body: 'Talking through the options for delivery and preparing for labour.' },
      { title: 'After the birth', body: 'A postnatal check for the mother, and advice on recovery and contraception.' },
    ],
    faqs: [
      { q: 'When should I book my first visit?', a: 'As soon as you have a positive test, ideally before 10 weeks.' },
      { q: 'Can you tell me if it is a boy or a girl?', a: 'No. Sex determination of the foetus is not done at this centre. It is a punishable offence under the PCPNDT Act, 1994.' },
      { q: 'What if I have bleeding or pain?', a: 'Bleeding, severe pain, leaking fluid or reduced baby movements need urgent attention. Call the centre and, if it is severe, go to the nearest hospital straight away.' },
    ],
    notices: ['PCPNDT'],
    visitReason: 'PREGNANCY',
  },
  {
    slug: 'delivery',
    title: 'Normal & assisted vaginal delivery',
    short: 'Delivery',
    category: 'Pregnancy',
    icon: 'cradle',
    summary: 'Care through labour and birth, including assisted vaginal delivery when it is needed.',
    overview: [
      'Most babies are born by normal vaginal delivery. During labour, the progress of labour and the baby’s wellbeing are monitored closely, with pain relief options discussed in advance.',
      'Sometimes help is needed in the final stage of labour, for example with a vacuum (ventouse) or forceps. This is called assisted vaginal delivery and is used only when it is safer for mother or baby. A caesarean section is advised when it is the safer route.',
    ],
    whoFor: [
      'Women planning their birth with Dr. Roy',
      'Those who want to understand their delivery options',
      'Anyone with questions after a previous difficult birth',
      'Mothers who had a previous caesarean and wish to discuss options',
    ],
    expect: [
      { title: 'Birth planning', body: 'Discussing your wishes, pain relief and what happens if plans need to change.' },
      { title: 'Labour', body: 'Monitoring of mother and baby, with decisions explained as they arise.' },
      { title: 'Birth', body: 'Normal delivery where possible; assisted delivery or caesarean only when advised for safety.' },
      { title: 'Postnatal care', body: 'Checks for mother and baby, help with feeding and a follow-up visit.' },
    ],
    faqs: [
      { q: 'Where will I deliver?', a: 'Dr. Roy will discuss the hospital arrangements for your delivery during your antenatal visits.' },
      { q: 'What is assisted vaginal delivery?', a: 'Help with a vacuum cup or forceps in the final stage of labour, used only when it is safer than waiting.' },
      { q: 'Can I have a normal delivery after a caesarean?', a: 'Sometimes. It depends on the reason for the earlier caesarean and other factors, discussed at your visits.' },
    ],
    notices: ['PCPNDT'],
    visitReason: 'PREGNANCY',
  },
  {
    slug: 'general-gynaecology',
    title: 'General gynaecology',
    short: 'General gynaecology',
    category: 'Gynaecology',
    icon: 'heart',
    summary: 'Everyday women’s health, from period problems and pelvic pain to menopause and contraception advice.',
    overview: [
      'A general gynaecology consultation covers the wide range of questions women have about their health: period problems, pelvic pain, ovarian cysts, ovulatory problems, contraception, menopause symptoms and routine check-ups.',
      'You will have unhurried time to explain what is going on, and a clear explanation of any tests and treatment.',
    ],
    whoFor: [
      'Period pain or irregular cycles',
      'Pelvic pain or ovarian cysts',
      'Contraception and pre-pregnancy advice',
      'Menopause symptoms',
    ],
    expect: [
      { title: 'Consultation', body: 'Time to talk about your concern in private.' },
      { title: 'Examination', body: 'Only when needed, explained beforehand and with your consent.' },
      { title: 'Tests if needed', body: 'Ultrasound or blood tests are arranged when they will help.' },
      { title: 'Plan', body: 'A clear plan with follow-up as required.' },
    ],
    faqs: [
      { q: 'Can I bring someone with me?', a: 'Yes. You are welcome to bring a family member or friend.' },
      { q: 'Do I need a referral?', a: 'No referral is needed. You can book directly online or by phone.' },
      { q: 'Which languages does Dr. Roy speak?', a: 'Bengali, English and Hindi.' },
    ],
    visitReason: 'GYNAE',
  },
];

export const treatmentBySlug = (slug: string) => TREATMENTS.find((t) => t.slug === slug);
export const treatmentsIn = (cat: TreatmentCategory) => TREATMENTS.filter((t) => t.category === cat);

/* ======================================================================
 * FAQs
 * ====================================================================== */

/** General questions. Answers are factual and avoid any promise of outcome. */

export interface Faq {
  q: string;
  a: string;
}

export const FAQ_GROUPS: { id: string; title: string; items: Faq[] }[] = [
  {
    id: 'booking',
    title: 'Booking & visits',
    items: [
      {
        q: 'How do I book a consultation?',
        a: `Choose a date and time on the Book consultation page and pay a ₹${CLINIC.advanceRupees} advance online to hold it. You can also call ${CLINIC.phoneDisplay} during clinic hours.`,
      },
      {
        q: 'What are the consultation hours?',
        a: `${CLINIC.hoursLabel}. The centre is closed on Sundays and listed holidays.`,
      },
      {
        q: 'How much do I pay to book?',
        a: `Pay an advance of ₹${CLINIC.advanceRupees} online to hold your time. Tests and procedures are charged separately.`,
      },
      {
        q: 'What should I bring?',
        a: 'Previous prescriptions, blood test and ultrasound reports, any discharge summaries, and the dates of your last few periods. For fertility visits, both partners’ reports if you have them.',
      },
      {
        q: 'Can I change or cancel my booking?',
        a: 'You can reschedule by calling the centre as early as possible. The advance is non-refundable if you cancel, but it is returned if the centre cancels or a payment goes wrong.',
      },
    ],
  },
  {
    id: 'fertility',
    title: 'Fertility treatment',
    items: [
      {
        q: 'When should we see a fertility specialist?',
        a: 'If you have been trying for a year without a pregnancy, or six months if the woman is 35 or older. Sooner if periods are very irregular or there is a known problem.',
      },
      {
        q: 'Does every couple need IVF?',
        a: 'No. Treatment depends on the cause. Many couples are helped by simpler treatment. Dr. Roy will explain the options that fit your situation.',
      },
      {
        q: 'Can you tell us our chances of success?',
        a: 'Your chances depend on many factors, mainly age and the cause of infertility. Dr. Roy will discuss what is realistic for you. No clinic can guarantee a pregnancy.',
      },
      {
        q: 'Is the centre registered under the ART Act?',
        a: 'Assisted reproduction in India is regulated by the ART (Regulation) Act, 2021. The centre’s registration number will be displayed on this site.',
      },
    ],
  },
  {
    id: 'pregnancy',
    title: 'Pregnancy',
    items: [
      {
        q: 'When should I book my first pregnancy visit?',
        a: 'As soon as you have a positive pregnancy test, ideally before 10 weeks.',
      },
      {
        q: 'Can I find out if my baby is a boy or a girl?',
        a: 'No. Sex determination of the foetus is not done at this centre. It is a punishable offence under the PCPNDT Act, 1994.',
      },
      {
        q: 'What should I do if I have bleeding or severe pain in pregnancy?',
        a: 'Do not wait for an appointment. Call the centre, and if the bleeding is heavy, the pain is severe, or you feel faint, go to the nearest hospital emergency department straight away.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    items: [
      {
        q: 'What information do you collect when I book?',
        a: 'Only the patient’s name, age, gender, phone number, an optional email, the reason for the visit, an optional partner name and an optional short note. No medical history or reports are uploaded online.',
      },
      {
        q: 'Who can see my booking?',
        a: 'Only the centre’s staff. Your confirmation page is protected by a private link that only you receive.',
      },
    ],
  },
];

/* ======================================================================
 * Team (only real people; an empty group shows "details to be added")
 * ====================================================================== */

/**
 * "Our team" page content.
 *
 * RULES
 * - Only real people who work at the centre, with their consent to be shown.
 * - Never use stock photographs of people here. Leave `photo` out and initials are shown.
 * - Qualifications exactly as on their registration; no superlatives.
 * - A group with no members shows a "details to be added" card instead.
 */
export interface TeamMember {
  id: string;
  name: string;
  role: string;
  qualifications?: string;
  /** One or two plain sentences. */
  bio?: string;
  languages?: readonly string[];
  photo?: PhotoAsset | null;
}

export interface TeamGroup {
  id: 'doctors' | 'nursing' | 'support';
  title: string;
  intro: string;
  members: TeamMember[];
}

export const LEAD: TeamMember = {
  id: 'debchandan-roy',
  name: `${DOCTOR.honorific} ${DOCTOR.name}`,
  role: 'Obstetrician, gynaecologist & fertility specialist',
  qualifications: DOCTOR.qualificationsLine,
  bio: 'Sees every patient at the centre himself and leads each treatment plan, from the first fertility consultation to care through pregnancy.',
  languages: DOCTOR.languages,
  photo: DOCTOR_PORTRAIT,
};

export const TEAM_GROUPS: TeamGroup[] = [
  {
    id: 'doctors',
    title: 'Supporting doctors',
    intro: 'Consultants who work alongside Dr. Roy, such as anaesthesia, sonography, embryology and paediatrics.',
    members: [],
  },
  {
    id: 'nursing',
    title: 'Nursing team',
    intro: 'The nurses who prepare you for procedures, look after you on the day and answer your questions afterwards.',
    members: [],
  },
  {
    id: 'support',
    title: 'Clinic & support staff',
    intro: 'Reception, appointments, laboratory and billing: the people you speak to before and after your consultation.',
    members: [],
  },
];

export const initials = (name: string) =>
  name
    .replace(/^(Dr|Mr|Mrs|Ms|Sr)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .slice(0, 2)
    .join('');

/* ======================================================================
 * In the news
 * ====================================================================== */

/**
 * "In the news" — press coverage of Dr. Debchandan Roy.
 *
 * RULES
 * - Only add stories you can link to. Summaries are written in our own words (no copying the article).
 * - Do not name patients, even if the article does.
 * - `date` is YYYY-MM (or YYYY-MM-DD) of publication; `language` is the article's language.
 *
 * Verified 2026-11-14: the toto delivery (Uttarbanga Sambad). The user mentioned 4–5 more stories;
 * add them here once their links are supplied — the home section adapts to any number of items.
 */
export interface PressItem {
  id: string;
  outlet: string;
  date: string;
  language: 'Bengali' | 'English' | 'Hindi';
  /** Our English headline (a translation/paraphrase, not a quote). */
  headline: string;
  /** The outlet's own headline, word for word, in the article's language. Shown in place of `headline` when set. */
  originalHeadline?: string;
  summary: string;
  url: string;
  /** Optional step-by-step account shown on the featured story. */
  moments?: string[];
}

export const PRESS: PressItem[] = [
  {
    id: 'toto-delivery-2025',
    outlet: 'Uttarbanga Sambad',
    date: '2025-11',
    language: 'Bengali',
    headline: 'Malda doctor delivers a baby girl inside a toto stuck in traffic',
    // Headline as published on uttarbangasambad.com (checked 19 Nov 2026).
    originalHeadline: 'টোটোয় প্রসব, নাড়ি কাটলেন ডাক্তার',
    summary:
      'A young woman went into labour in a toto caught in a crowded road near Mokdumpur bazar. Dr. Roy left his patients, went out with his staff and delivered the baby in the vehicle, then sent mother and newborn on for hospital care. Both were reported to be doing well.',
    url: 'https://uttarbangasambad.com/malda-delivery-in-toto/',
    moments: [
      'Hears a commotion outside his chamber during consultations',
      'Finds a woman in labour in a toto stuck in traffic',
      'Delivers the baby in the vehicle with his staff and clinic instruments',
      'Mother and baby girl sent on for hospital care, both doing well',
    ],
  },
];

export function formatPressDate(date: string) {
  const [y, m] = date.split('-').map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/* ======================================================================
 * Notice ticker
 * ====================================================================== */

/**
 * Notice marquee content — admin/CMS-editable (one row per notice).
 *
 * Holiday closures and short days are added automatically from the clinic
 * schedule (settings.exceptions), so they don't need to be typed here.
 *
 * - startsOn / endsOn: YYYY-MM-DD in the clinic timezone (inclusive). Omit for "always".
 * - tone: 'info' (default), 'alert' (important), 'celebrate' (good news).
 * - Keep each message under ~90 characters so it reads well while moving.
 * - No offers, discounts or outcome claims (medical advertising rules).
 */
export type NoticeTone = 'info' | 'alert' | 'celebrate';

export interface NoticeRecord {
  id: string;
  message: string;
  href?: string;
  linkLabel?: string;
  tone?: NoticeTone;
  startsOn?: string;
  endsOn?: string;
  isActive: boolean;
  sortOrder: number;
}

export const notices: NoticeRecord[] = [
  {
    id: 'online-booking',
    message: 'Consultations can now be booked online. Mon–Sat, 10:00 AM – 2:00 PM.',
    href: '/appointment',
    linkLabel: 'Book a time',
    tone: 'celebrate',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'bring-reports',
    message: 'Please bring previous prescriptions, test reports and ultrasound films to your visit.',
    tone: 'info',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'urgent',
    message: 'Heavy bleeding or severe pain in pregnancy? Do not wait: go to the nearest hospital.',
    href: '/urgent',
    linkLabel: 'Urgent help',
    tone: 'alert',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'fertility-couples',
    message: 'Fertility consultations: both partners are welcome to attend the first visit.',
    href: '/fertility',
    linkLabel: 'The journey',
    tone: 'info',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'pcpndt',
    message: 'Sex determination of the foetus is not done at this centre (PCPNDT Act, 1994).',
    tone: 'info',
    isActive: true,
    sortOrder: 5,
  },
];

/* ======================================================================
 * Menus and links
 * ====================================================================== */

export const NAV_LEFT = [
  { href: '/about', label: 'About' },
  { href: '/treatments', label: 'Treatments' },
  { href: '/fertility', label: 'Fertility' },
] as const;

export const NAV_RIGHT = [
  { href: '/pregnancy', label: 'Pregnancy' },
  { href: '/team', label: 'Team' },
  { href: '/contact', label: 'Contact' },
] as const;

export const NAV_ALL = [...NAV_LEFT, ...NAV_RIGHT, { href: '/urgent', label: 'Urgent help' }] as const;

export const FOOTER_LINKS: [string, string][] = [
  ['/about', 'About Dr. Roy'],
  ['/team', 'Our team'],
  ['/treatments', 'Treatments'],
  ['/fertility', 'Fertility & IVF'],
  ['/pregnancy', 'Pregnancy care'],
  ['/urgent', 'Urgent help'],
  ['/faq', 'FAQ'],
];

export const SOCIAL_LINKS: { href: string; icon: IconName; label: string }[] = [
  { href: LINKS.facebook, icon: 'facebook', label: 'Facebook' },
  { href: LINKS.youtubeVideo, icon: 'youtube', label: 'YouTube' },
  { href: LINKS.googleMaps, icon: 'pin', label: 'Google Maps' },
];

export const POLICY_LINKS = [
  { href: '/privacy-policy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms of use' },
  { href: '/cancellation-refund', label: 'Cancellation & refunds' },
];

/* ======================================================================
 * Home page
 * ====================================================================== */

export type TreatmentTile = { slug: string; span: string; tone: 'deep' | 'blush' | 'paper' | 'gold' };

/** Asymmetric bento: one tall feature tile, a wide tile and smaller ones. */
export const HOME_TREATMENT_TILES: TreatmentTile[] = [
  { slug: 'ivf-icsi', span: 'md:col-span-2 lg:row-span-2', tone: 'deep' },
  { slug: 'infertility-evaluation', span: 'md:col-span-2', tone: 'blush' },
  { slug: 'pcos-pcod', span: '', tone: 'paper' },
  { slug: 'laparoscopy-hysteroscopy', span: '', tone: 'gold' },
  { slug: 'pregnancy-care', span: 'md:col-span-2', tone: 'paper' },
  { slug: 'fibroids', span: '', tone: 'blush' },
  { slug: 'fertility-preservation', span: '', tone: 'paper' },
];

export const JOURNEY_STEPS = [
  {
    title: 'Consultation',
    body: 'A private first conversation with Dr. Roy about your history, cycles and any previous treatment. Both partners are welcome.',
    note: 'Bring earlier reports and prescriptions',
  },
  {
    title: 'Tests',
    body: 'Usually an ultrasound scan, hormone blood tests and a semen analysis, some timed to the menstrual cycle.',
    note: 'For both partners',
  },
  {
    title: 'Treatment plan',
    body: 'Results explained in plain words, and the options that suit you, from ovulation support or IUI to IVF / ICSI, with costs set out.',
    note: 'Decided together',
  },
  {
    title: 'Procedure',
    body: 'The treatment you choose, with monitoring scans along the way and clear instructions at every step.',
    note: 'Medicines, monitoring, procedure',
  },
  {
    title: 'Follow-up',
    body: 'A pregnancy test and review. If pregnant, early pregnancy care; if not, an honest talk about what next.',
    note: 'Support whatever the result',
  },
] as const;

/* ======================================================================
 * Pages: treatments, pregnancy, urgent help
 * ====================================================================== */

export const TREATMENT_GROUPS: { cat: TreatmentCategory; blurb: string }[] = [
  { cat: 'Fertility', blurb: 'Evaluation and assisted reproduction for couples trying to conceive.' },
  { cat: 'Gynaecology', blurb: 'Everyday and specialist women’s health, including keyhole surgery.' },
  { cat: 'Pregnancy', blurb: 'Antenatal check-ups, high-risk care and delivery.' },
];

export const TRIMESTERS = [
  {
    label: 'First trimester',
    weeks: 'Weeks 1–13',
    items: ['Confirming and dating the pregnancy', 'First blood and urine tests', 'Early scan, and the first-trimester screening scan', 'Folic acid, diet and what to avoid'],
  },
  {
    label: 'Second trimester',
    weeks: 'Weeks 14–27',
    items: ['Monthly check-ups: blood pressure, weight, growth', 'Anomaly scan around 18–20 weeks', 'Screening for diabetes in pregnancy', 'Iron, calcium and vaccination advice'],
  },
  {
    label: 'Third trimester',
    weeks: 'Week 28 to birth',
    items: ['More frequent visits', 'Growth and wellbeing scans when needed', 'Counting baby movements', 'Planning the birth and signs of labour'],
  },
];

export const URGENT_NOW = [
  'Heavy vaginal bleeding (soaking a pad in an hour), or passing large clots',
  'Severe abdominal or shoulder-tip pain, especially in early pregnancy',
  'Fainting, dizziness, a racing heart or breathlessness',
  'A fit, or a severe headache with blurred vision in pregnancy',
  'Fluid gushing from the vagina, or the baby not moving',
  'Severe pain, swelling or breathlessness after egg collection or surgery',
];

export const URGENT_SOON = [
  'Light spotting in pregnancy',
  'Fever or burning when passing urine',
  'Vomiting that stops you keeping fluids down',
  'Mild abdominal bloating after fertility medicines',
];

/* ======================================================================
 * Booking
 * ====================================================================== */

export const VISIT_REASON_HELP: Record<VisitReason, string> = {
  GYNAE: 'Periods, PCOS, fibroids, pelvic pain, menopause',
  FERTILITY: 'Trying to conceive, IVF / IUI; couples welcome',
  PREGNANCY: 'Antenatal check-up, early pregnancy, high-risk care',
  FOLLOW_UP: 'Review after a visit, test results or treatment',
  SECOND_OPINION: 'A view on a diagnosis or plan from elsewhere',
};

/* ======================================================================
 * Staff panel: login, prescription presets, patient slip
 * ====================================================================== */

export const LOGIN_POINTS = [
  { icon: 'calendar', text: "Today's queue, bookings and schedule" },
  { icon: 'scope', text: 'Vitals, prescriptions and past visits' },
  { icon: 'wallet', text: 'Payments and daily reports' },
] as const;

/** Suggestions only (typed names are fine): common in a gynae / fertility OPD. */
export const RX_COMMON_MEDICINES = [
  "Tab. Folic acid 5 mg",
  "Tab. Iron + Folic acid",
  "Tab. Calcium + Vitamin D3",
  "Tab. Letrozole 2.5 mg",
  "Tab. Clomiphene citrate 50 mg",
  "Tab. Metformin 500 mg",
  "Tab. Myo-inositol + D-chiro-inositol",
  "Tab. Dydrogesterone 10 mg",
  "Cap. Progesterone (micronised) 200 mg",
  "Tab. Thyroxine 25 mcg",
  "Tab. Tranexamic acid 500 mg",
  "Tab. Mefenamic acid 500 mg",
  "Tab. Doxylamine + Pyridoxine",
  "Tab. Aspirin 75 mg",
  "Cap. Vitamin E 400 IU",
  "Tab. Coenzyme Q10",
];

export const RX_DOSES = ["1-0-0", "0-0-1", "1-0-1", "1-1-1", "0-1-0"];

export const RX_WHEN = [
  "After food",
  "Before food",
  "At bedtime",
  "Empty stomach",
  "As directed",
];

/** "Please note" on the printed patient slip. `strong` is printed in bold after the text. */
export const SLIP_NOTES: { text: string; strong?: string }[] = [
  { text: 'Registration fee is not refundable.' },
  { text: 'Bring this slip to your consultation and for any follow-up.' },
  { text: 'Please arrive on time.', strong: 'A doctor’s emergency may delay it by up to 1 hour.' },
];
