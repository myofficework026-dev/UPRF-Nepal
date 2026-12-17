import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  CaseStage,
  Language,
  StaffUser,
} from '../types';
import { NEPAL_DISTRICTS, STAGE_LABELS, t } from '../i18n/translations';
import { formatCompactDate, toDevanagariDigits } from '../utils/bsDate';
import {
  formatNpr,
  getCaseSummaryCollateral,
  getCaseSummaryFinancials,
} from '../utils/finance';
import { filterCasesForUser, hasPermission } from '../utils/rbac';

interface ReportsViewProps {
  state: AppStateSnapshot;
  currentUser: StaffUser | null;
  lang: Language;
  calendarSystem: CalendarSystem;
  onExportAudit: (summary: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  state,
  currentUser,
  lang,
  calendarSystem,
  onExportAudit,
}) => {
  const copy = t(lang);
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<CaseStage | 'all'>('all');

  const canExport = hasPermission(currentUser, 'canExportReports');

  const scopedCases = useMemo(() => {
    const baseCases = currentUser
      ? filterCasesForUser(currentUser, state.cases)
      : state.cases;
    return baseCases.filter((c) => {
      if (districtFilter !== 'all' && c.district !== districtFilter) return false;
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      return true;
    });
  }, [currentUser, state.cases, districtFilter, stageFilter]);

  const districtRows = useMemo(() => {
    const map = new Map<
      string,
      {
        district: string;
        cases: number;
        lenders: number;
        principal: number;
        claimed: number;
        excess: number;
        repaid: number;
        collateralValue: number;
      }
    >();

    for (const vc of scopedCases) {
      const existing = map.get(vc.district) ?? {
        district: vc.district,
        cases: 0,
        lenders: 0,
        principal: 0,
        claimed: 0,
        excess: 0,
        repaid: 0,
        collateralValue: 0,
      };
      const cTxs = state.transactions.filter((tx) => tx.caseId === vc.id);
      const fin = getCaseSummaryFinancials(vc, cTxs);
      const loadedLenders = state.lenders.filter((l) => l.caseId === vc.id).length;
      const cLenders = loadedLenders > 0 ? loadedLenders : (vc.lenderCount ?? 0);
      const cColSum = getCaseSummaryCollateral(
        vc,
        state.collaterals.filter((col) => col.caseId === vc.id)
      );

      existing.cases += 1;
      existing.lenders += cLenders;
      existing.principal += fin.totalPrincipalNpr;
      existing.claimed += fin.totalClaimedNpr;
      existing.excess += fin.predatoryExcessNpr;
      existing.repaid += fin.totalRepaidNpr;
      existing.collateralValue += cColSum.totalEstimatedValueNpr;
      map.set(vc.district, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.claimed - a.claimed);
  }, [scopedCases, state.transactions, state.lenders, state.collaterals]);

  const handleExportCsv = () => {
    if (!canExport) return;
    const headers = [
      'CaseNumber',
      'PseudonymCode',
      'District',
      'Municipality',
      'RegisteredDate',
      'Stage',
      'RiskLevel',
      'LenderCount',
      'PrincipalNPR',
      'ClaimedNPR',
      'PredatoryExcessNPR',
      'RepaidNPR',
    ];
    const rows = scopedCases.map((vc) => {
      const fin = getCaseSummaryFinancials(
        vc,
        state.transactions.filter((tx) => tx.caseId === vc.id)
      );
      const loadedLenders = state.lenders.filter((l) => l.caseId === vc.id).length;
      const lenderCount = loadedLenders > 0 ? loadedLenders : (vc.lenderCount ?? 0);
      return [
        vc.caseNumber,
        vc.pseudonymCode,
        vc.district,
        vc.municipality,
        formatCompactDate(vc.registeredDateAd, calendarSystem, 'en'),
        vc.stage,
        vc.riskLevel,
        String(lenderCount),
        String(fin.totalPrincipalNpr),
        String(fin.totalClaimedNpr),
        String(fin.predatoryExcessNpr),
        String(fin.totalRepaidNpr),
      ]
        .map((cell) => `"${cell.replace(/"/g, '""')}"`)
        .join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `uprf-report-${calendarSystem.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onExportAudit(
      `Exported anonymized CSV report (${scopedCases.length} cases, filter: ${districtFilter}/${stageFilter}).`
    );
  };

  const formatNum = (n: number) =>
    lang === 'ne' ? toDevanagariDigits(n) : String(n);

  const totals = districtRows.reduce(
    (acc, r) => ({
      cases: acc.cases + r.cases,
      principal: acc.principal + r.principal,
      claimed: acc.claimed + r.claimed,
      excess: acc.excess + r.excess,
      collateralValue: acc.collateralValue + r.collateralValue,
    }),
    { cases: 0, principal: 0, claimed: 0, excess: 0, collateralValue: 0 }
  );

  return (
    <div className="space-y-6">
      {/* Filter & Export Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={copy.allDistricts}
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="all">{copy.allDistricts}</option>
            {NEPAL_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label={copy.allStages}
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as CaseStage | 'all')}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="all">{copy.allStages}</option>
            {(Object.keys(STAGE_LABELS) as CaseStage[]).map((st) => (
              <option key={st} value={st}>
                {STAGE_LABELS[st][lang]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canExport}
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.printSummary}</span>
          </button>
          <button
            type="button"
            disabled={!canExport}
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white hover:bg-[#162d4a] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.exportCsv}</span>
          </button>
        </div>
      </div>

      {!canExport && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          {copy.permissionDenied}
        </div>
      )}

      {/* Aggregate Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'ne' ? 'छानिएका मुद्दा' : 'Filtered Cases'}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatNum(totals.cases)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'ne' ? 'कुल साँवा रकम' : 'Total Original Principal'}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatNpr(totals.principal, lang)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'ne' ? 'गैरकानुनी अतिरिक्त दाबी' : 'Predatory Excess Claimed'}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
            {formatNpr(totals.excess, lang)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'ne' ? 'संलग्न धितो मूल्य' : 'Collateral Value Exposed'}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatNpr(totals.collateralValue, lang)}
          </p>
        </div>
      </div>

      {/* District Breakdown Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            {lang === 'ne'
              ? 'जिल्लागत मिटरब्याज प्रभाव तथा क्षति विवरण'
              : 'District-Wise Financial Exposure Breakdown'}
          </h2>
        </div>

        {districtRows.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            {copy.noCasesTitle}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="px-4 py-3">{lang === 'ne' ? 'जिल्ला' : 'District'}</th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'मुद्दा' : 'Cases'}
                  </th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'साहु' : 'Lenders'}
                  </th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'साँवा' : 'Principal'}
                  </th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'कुल दाबी' : 'Claimed'}
                  </th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'अवैध अतिरिक्त' : 'Excess'}
                  </th>
                  <th className="px-4 py-3 text-right">
                    {lang === 'ne' ? 'भुक्तानी' : 'Repaid'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {districtRows.map((row) => (
                  <tr key={row.district} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.district}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatNum(row.cases)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatNum(row.lenders)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatNpr(row.principal, lang)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-red-700">
                      {formatNpr(row.claimed, lang)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                      {formatNpr(row.excess, lang)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700">
                      {formatNpr(row.repaid, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
