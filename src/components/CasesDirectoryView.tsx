import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  CaseStage,
  Language,
  RiskLevel,
} from '../types';
import {
  NEPAL_DISTRICTS,
  RISK_LABELS,
  STAGE_LABELS,
  t,
} from '../i18n/translations';
import { formatCompactDate, toDevanagariDigits } from '../utils/bsDate';
import { formatNpr, getCaseSummaryFinancials } from '../utils/finance';

interface CasesDirectoryViewProps {
  state: AppStateSnapshot;
  lang: Language;
  calendarSystem: CalendarSystem;
  onSelectCase: (caseId: string) => void;
  onOpenRegister: () => void;
  canRegister: boolean;
  hasMoreCases?: boolean;
  loadingMoreCases?: boolean;
  onLoadMoreCases?: () => void;
}

export const CasesDirectoryView: React.FC<CasesDirectoryViewProps> = ({
  state,
  lang,
  calendarSystem,
  onSelectCase,
  onOpenRegister,
  canRegister,
  hasMoreCases = false,
  loadingMoreCases = false,
  onLoadMoreCases,
}) => {
  const copy = t(lang);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<CaseStage | 'all'>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.cases.filter((vc) => {
      if (stageFilter !== 'all' && vc.stage !== stageFilter) return false;
      if (districtFilter !== 'all' && vc.district !== districtFilter) return false;
      if (riskFilter !== 'all' && vc.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        vc.caseNumber.toLowerCase().includes(q) ||
        vc.pseudonymCode.toLowerCase().includes(q) ||
        vc.fullName.toLowerCase().includes(q) ||
        vc.fullNameNe.toLowerCase().includes(q) ||
        vc.district.toLowerCase().includes(q) ||
        vc.municipality.toLowerCase().includes(q)
      );
    });
  }, [state.cases, searchQuery, stageFilter, districtFilter, riskFilter]);

  const formatNum = (n: number) =>
    lang === 'ne' ? toDevanagariDigits(n) : String(n);

  return (
    <div className="space-y-4">
      {/* Search and Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={copy.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label={copy.allStages}
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as CaseStage | 'all')}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#1e3a5f] focus:outline-none"
            >
              <option value="all">{copy.allStages}</option>
              {(Object.keys(STAGE_LABELS) as CaseStage[]).map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABELS[st][lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label={copy.allDistricts}
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#1e3a5f] focus:outline-none"
            >
              <option value="all">{copy.allDistricts}</option>
              {NEPAL_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label={copy.allRisks}
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as RiskLevel | 'all')}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#1e3a5f] focus:outline-none"
            >
              <option value="all">{copy.allRisks}</option>
              {(Object.keys(RISK_LABELS) as RiskLevel[]).map((rk) => (
                <option key={rk} value={rk}>
                  {RISK_LABELS[rk][lang]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-medium text-slate-600 font-mono tabular-nums">
          {formatNum(filteredCases.length)}{' '}
          {lang === 'ne' ? 'अभिलेख देखाइएको' : 'records shown'}
        </p>
        {canRegister && (
          <button
            type="button"
            onClick={onOpenRegister}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{copy.registerVictim}</span>
          </button>
        )}
      </div>

      {filteredCases.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="text-sm font-semibold text-slate-900">
            {copy.noCasesTitle}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{copy.noCasesDesc}</p>
          {canRegister && (
            <button
              type="button"
              onClick={onOpenRegister}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1e3a5f] px-4 py-2 text-xs font-medium text-white hover:bg-[#162d4a]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{copy.registerVictim}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">
                      {lang === 'ne' ? 'मुद्दा नं. / आवेदक' : 'Case No. & Applicant'}
                    </th>
                    <th className="px-4 py-3">
                      {lang === 'ne' ? 'जिल्ला / पालिका' : 'Location'}
                    </th>
                    <th className="px-4 py-3">
                      {lang === 'ne' ? 'दर्ता मिति' : 'Registered'}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {lang === 'ne' ? 'साहु' : 'Lenders'}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {lang === 'ne' ? 'दाबी रकम' : 'Claimed (NPR)'}
                    </th>
                    <th className="px-4 py-3">
                      {lang === 'ne' ? 'चरण / जोखिम' : 'Stage & Risk'}
                    </th>
                    <th className="px-4 py-3 text-right">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCases.map((vc) => {
                    const loadedLenders = state.lenders.filter(
                      (l) => l.caseId === vc.id
                    ).length;
                    const lenderCount =
                      loadedLenders > 0 ? loadedLenders : (vc.lenderCount ?? 0);
                    const fin = getCaseSummaryFinancials(
                      vc,
                      state.transactions.filter((tx) => tx.caseId === vc.id)
                    );
                    return (
                      <tr
                        key={vc.id}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => onSelectCase(vc.id)}
                            className="group text-left focus:outline-none focus:underline"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[#1e3a5f] group-hover:underline">
                                {vc.caseNumber}
                              </span>
                              {vc.syncStatus === 'pending_offline' && (
                                <span className="text-[11px] font-medium text-amber-700">
                                  · {copy.pendingSync}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-medium text-slate-900 group-hover:text-[#1e3a5f]">
                              {lang === 'ne' ? vc.fullNameNe : vc.fullName}
                            </p>
                            <p className="text-xs font-mono text-slate-400">
                              {vc.pseudonymCode} · {vc.citizenshipRefMasked}
                            </p>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          <p className="font-medium text-slate-900">{vc.district}</p>
                          <p className="text-slate-500">
                            {vc.municipality} - {vc.wardNo}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {formatCompactDate(
                            vc.registeredDateAd,
                            calendarSystem,
                            lang
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs font-medium text-slate-800">
                          {formatNum(lenderCount)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs font-semibold text-red-700 whitespace-nowrap">
                          {formatNpr(fin.totalClaimedNpr, lang)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-medium text-slate-800">
                            {STAGE_LABELS[vc.stage][lang]}
                          </p>
                          <p
                            className={`mt-0.5 font-medium ${
                              vc.riskLevel === 'critical'
                                ? 'text-red-700'
                                : vc.riskLevel === 'high'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {RISK_LABELS[vc.riskLevel][lang]}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectCase(vc.id)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                          >
                            <span>{lang === 'ne' ? 'खोल्नुहोस्' : 'Open'}</span>
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Touch Card List */}
          <ul className="space-y-3 md:hidden">
            {filteredCases.map((vc) => {
              const loadedLenders = state.lenders.filter(
                (l) => l.caseId === vc.id
              ).length;
              const lenderCount =
                loadedLenders > 0 ? loadedLenders : (vc.lenderCount ?? 0);
              const fin = getCaseSummaryFinancials(
                vc,
                state.transactions.filter((tx) => tx.caseId === vc.id)
              );
              return (
                <li key={vc.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCase(vc.id)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors active:bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1e3a5f]">
                        {vc.caseNumber}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          vc.riskLevel === 'critical'
                            ? 'text-red-700'
                            : vc.riskLevel === 'high'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {RISK_LABELS[vc.riskLevel][lang]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {lang === 'ne' ? vc.fullNameNe : vc.fullName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {vc.district} · {vc.municipality} - {vc.wardNo}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs font-mono tabular-nums">
                      <span className="text-slate-600">
                        {STAGE_LABELS[vc.stage][lang]} · {formatNum(lenderCount)}{' '}
                        {lang === 'ne' ? 'साहु' : 'lenders'}
                      </span>
                      <span className="font-semibold text-red-700">
                        {formatNpr(fin.totalClaimedNpr, lang)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {hasMoreCases && onLoadMoreCases && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMoreCases}
                onClick={onLoadMoreCases}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingMoreCases
                  ? lang === 'ne'
                    ? 'लोड हुँदै...'
                    : 'Loading more...'
                  : lang === 'ne'
                  ? 'थप मुद्दाहरू लोड गर्नुहोस्'
                  : 'Load More Cases'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
