import type { CalendarSystem, Language } from '../types';

/**
 * Bikram Sambat (BS) month day lookup table from 2070 BS to 2090 BS.
 * Anchor: 2070-01-01 BS == 2013-04-14 AD.
 */
const BS_MONTH_DAYS: Record<number, number[]> = {
  2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2071: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2072: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2074: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2085: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2089: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30],
  2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
};

// Reference anchor: 2070-01-01 BS == 2013-04-14 AD (UTC midnight)
const ANCHOR_AD_MS = Date.UTC(2013, 3, 14);
const ANCHOR_BS_YEAR = 2070;
const MS_PER_DAY = 86_400_000;

export const BS_MONTHS_EN = [
  'Baisakh',
  'Jestha',
  'Ashadh',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
];

export const BS_MONTHS_NE = [
  'वैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कार्तिक',
  'मंसिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
];

const AD_MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toDevanagariDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
}

export interface BsDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-32
}

export function getBsMonthDays(year: number, month: number): number {
  const row = BS_MONTH_DAYS[year];
  if (!row || month < 1 || month > 12) return 30;
  return row[month - 1];
}

export function adToBs(adIso: string): BsDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(adIso.trim());
  if (!match) {
    return { year: 2083, month: 8, day: 1 };
  }
  const adYear = Number(match[1]);
  const adMonth = Number(match[2]);
  const adDay = Number(match[3]);
  const targetMs = Date.UTC(adYear, adMonth - 1, adDay);

  let diffDays = Math.round((targetMs - ANCHOR_AD_MS) / MS_PER_DAY);
  if (diffDays < 0) {
    return { year: ANCHOR_BS_YEAR, month: 1, day: 1 };
  }

  let bsYear = ANCHOR_BS_YEAR;
  let bsMonth = 1;
  let bsDay = 1;

  while (diffDays > 0 && BS_MONTH_DAYS[bsYear]) {
    const daysInCurrentMonth = getBsMonthDays(bsYear, bsMonth);
    const remainingInMonth = daysInCurrentMonth - bsDay;
    if (diffDays <= remainingInMonth) {
      bsDay += diffDays;
      diffDays = 0;
    } else {
      diffDays -= remainingInMonth + 1;
      bsDay = 1;
      bsMonth += 1;
      if (bsMonth > 12) {
        bsMonth = 1;
        bsYear += 1;
      }
    }
  }

  return { year: bsYear, month: bsMonth, day: bsDay };
}

export function bsToAd(bsYear: number, bsMonth: number, bsDay: number): string {
  if (!BS_MONTH_DAYS[bsYear] || bsMonth < 1 || bsMonth > 12) {
    return '2026-11-17';
  }
  const maxDay = getBsMonthDays(bsYear, bsMonth);
  const clampedDay = Math.max(1, Math.min(bsDay, maxDay));

  let totalDays = 0;
  for (let y = ANCHOR_BS_YEAR; y < bsYear; y++) {
    const months = BS_MONTH_DAYS[y];
    if (!months) break;
    totalDays += months.reduce((acc, d) => acc + d, 0);
  }
  for (let m = 1; m < bsMonth; m++) {
    totalDays += getBsMonthDays(bsYear, m);
  }
  totalDays += clampedDay - 1;

  const adDate = new Date(ANCHOR_AD_MS + totalDays * MS_PER_DAY);
  const y = adDate.getUTCFullYear();
  const m = String(adDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(adDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatBsIso(bs: BsDate): string {
  const m = String(bs.month).padStart(2, '0');
  const d = String(bs.day).padStart(2, '0');
  return `${bs.year}-${m}-${d}`;
}

export function formatDisplayDate(
  adIso: string,
  calendarSystem: CalendarSystem,
  lang: Language
): string {
  if (!adIso || !/^\d{4}-\d{2}-\d{2}$/.test(adIso)) {
    return adIso || '—';
  }
  if (calendarSystem === 'BS') {
    const bs = adToBs(adIso);
    const monthName =
      lang === 'ne' ? BS_MONTHS_NE[bs.month - 1] : BS_MONTHS_EN[bs.month - 1];
    const dayStr = String(bs.day).padStart(2, '0');
    if (lang === 'ne') {
      return `${toDevanagariDigits(bs.year)} ${monthName} ${toDevanagariDigits(dayStr)} (वि.सं.)`;
    }
    return `${bs.year} ${monthName} ${dayStr} BS`;
  }

  const [y, m, d] = adIso.split('-').map(Number);
  const monthLabel = AD_MONTHS_EN[(m || 1) - 1] ?? 'Jan';
  const formatted = `${y} ${monthLabel} ${String(d).padStart(2, '0')} AD`;
  return lang === 'ne' ? toDevanagariDigits(formatted) : formatted;
}

export function formatCompactDate(
  adIso: string,
  calendarSystem: CalendarSystem,
  lang: Language
): string {
  if (!adIso || !/^\d{4}-\d{2}-\d{2}$/.test(adIso)) {
    return adIso || '—';
  }
  if (calendarSystem === 'BS') {
    const bs = adToBs(adIso);
    const iso = `${bs.year}-${String(bs.month).padStart(2, '0')}-${String(bs.day).padStart(2, '0')}`;
    return lang === 'ne' ? `${toDevanagariDigits(iso)} वि.सं.` : `${iso} BS`;
  }
  return lang === 'ne' ? `${toDevanagariDigits(adIso)} ई.सं.` : `${adIso} AD`;
}

export function getSupportedBsYears(): number[] {
  return Object.keys(BS_MONTH_DAYS).map(Number);
}
