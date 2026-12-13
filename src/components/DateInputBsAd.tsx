import React from 'react';
import type { CalendarSystem, Language } from '../types';
import {
  adToBs,
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  bsToAd,
  formatDisplayDate,
  getBsMonthDays,
  getSupportedBsYears,
  toDevanagariDigits,
} from '../utils/bsDate';

interface DateInputBsAdProps {
  id: string;
  label: string;
  valueAd: string; // canonical YYYY-MM-DD
  onChangeAd: (nextAd: string) => void;
  calendarSystem: CalendarSystem;
  lang: Language;
  required?: boolean;
}

export const DateInputBsAd: React.FC<DateInputBsAdProps> = ({
  id,
  label,
  valueAd,
  onChangeAd,
  calendarSystem,
  lang,
  required = false,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const bs = adToBs(valueAd || todayIso);
  const bsYears = getSupportedBsYears();
  const maxDays = getBsMonthDays(bs.year, bs.month);

  const handleBsChange = (y: number, m: number, d: number) => {
    const safeDay = Math.min(d, getBsMonthDays(y, m));
    onChangeAd(bsToAd(y, m, safeDay));
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-red-600">*</span>}
        </label>
        <span className="text-[11px] font-mono text-slate-500">
          {calendarSystem === 'BS'
            ? formatDisplayDate(valueAd, 'AD', lang)
            : formatDisplayDate(valueAd, 'BS', lang)}
        </span>
      </div>

      {calendarSystem === 'AD' ? (
        <input
          id={id}
          type="date"
          required={required}
          value={valueAd}
          onChange={(e) => onChangeAd(e.target.value)}
          className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
        />
      ) : (
        <div id={id} className="grid grid-cols-3 gap-2">
          <select
            aria-label={`${label} BS Year`}
            value={bs.year}
            onChange={(e) => handleBsChange(Number(e.target.value), bs.month, bs.day)}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
          >
            {bsYears.map((y) => (
              <option key={y} value={y}>
                {lang === 'ne' ? toDevanagariDigits(y) : y}
              </option>
            ))}
          </select>

          <select
            aria-label={`${label} BS Month`}
            value={bs.month}
            onChange={(e) => handleBsChange(bs.year, Number(e.target.value), bs.day)}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
          >
            {(lang === 'ne' ? BS_MONTHS_NE : BS_MONTHS_EN).map((mName, idx) => (
              <option key={mName} value={idx + 1}>
                {mName}
              </option>
            ))}
          </select>

          <select
            aria-label={`${label} BS Day`}
            value={bs.day}
            onChange={(e) => handleBsChange(bs.year, bs.month, Number(e.target.value))}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
          >
            {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((d) => (
              <option key={d} value={d}>
                {lang === 'ne' ? toDevanagariDigits(d) : d}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};
