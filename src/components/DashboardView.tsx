import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  CaseStage,
  Language,
} from '../types';
import { RISK_LABELS, STAGE_LABELS, t } from '../i18n/translations';
import { formatCompactDate, toDevanagariDigits } from '../utils/bsDate';
import {
  formatNpr,
  getCaseSummaryCollateral,
  getCaseSummaryFinancials,
} from '../utils/finance';

interface DashboardViewProps {
  state: AppStateSnapshot;
  lang: Language;
  calendarSystem: CalendarSystem;
  isOnline: boolean;
  isSyncing: boolean;
  firebaseUserEmail: string | null;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onSelectCase: (caseId: string) => void;
  onNavigateCases: () => void;
  onOpenRegister: () => void;
  canRegister: boolean;
}

const STAGES_ORDER: CaseStage[] = [
  'intake',
  'investigation',
  'mediation',
  'legal_action',
  'resolved',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  lang,
  calendarSystem,
  isOnline,
  isSyncing,
  firebaseUserEmail,
  onSignInGoogle,
  onSignOut,
  onSyncNow,
  onSelectCase,
  onNavigateCases,
  onOpenRegister,
  canRegister,
}) => {
  const copy = t(lang);

  const financials = state.cases.reduce(
    (acc, vc) => {
      const caseFin = getCaseSummaryFinancials(
        vc,
        state.transactions.filter((tx) => tx.caseId === vc.id)
      );
      return {
        totalPrincipalNpr: acc.totalPrincipalNpr + caseFin.totalPrincipalNpr,
        totalClaimedNpr: acc.totalClaimedNpr + caseFin.totalClaimedNpr,
        totalRepaidNpr: acc.totalRepaidNpr + caseFin.totalRepaidNpr,
      };
    },
    { totalPrincipalNpr: 0, totalClaimedNpr: 0, totalRepaidNpr: 0 }
  );

  const collateralSummary = state.cases.reduce(
    (acc, vc) => {
      const caseCol = getCaseSummaryCollateral(
        vc,
        state.collaterals.filter((col) => col.caseId === vc.id)
      );
      return {
        totalEstimatedValueNpr:
          acc.totalEstimatedValueNpr + caseCol.totalEstimatedValueNpr,
        seizedCount: acc.seizedCount + caseCol.seizedCount,
        deedTransferredCount:
          acc.deedTransferredCount + caseCol.deedTransferredCount,
      };
    },
    { totalEstimatedValueNpr: 0, seizedCount: 0, deedTransferredCount: 0 }
  );

  const activeCasesCount = state.cases.filter((c) => c.stage !== 'resolved').length;
  const criticalCases = state.cases.filter(
    (c) =>
      (c.riskLevel === 'critical' || c.riskLevel === 'high') &&
      c.stage !== 'resolved'
  );

  const upcomingHearings = state.investigations
    .filter((inv) => Boolean(inv.nextHearingDateAd))
    .slice(0, 4);

  const stageCounts = STAGES_ORDER.map((stage) => ({
    stage,
    count: state.cases.filter((c) => c.stage === stage).length,
  }));
  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const formatNum = (n: number) =>
    lang === 'ne' ? toDevanagariDigits(n) : String(n);

  return (
    <div className="space-y-6">
      {/* Cloud Firestore & Sync Status Strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-[#1e3a5f]">
              {firebaseUserEmail ? copy.cloudLive : copy.firebaseBannerTitle}
            </span>
            {firebaseUserEmail && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500">{firebaseUserEmail}</span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            {firebaseUserEmail
              ? lang === 'ne'
                ? 'प्रत्येक परिवर्तन भूमिका-आधारित सुरक्षा नियमसहित Cloud Firestore मा सुरक्षित भइरहेको छ।'
                : 'Changes synchronize to Cloud Firestore under strict role-based security rules and audit logging.'
              : copy.firebaseBannerDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {state.syncQueue.length > 0 ? (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={!isOnline || isSyncing}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-amber-700 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isSyncing
                  ? copy.syncing
                  : `${copy.syncNow} (${formatNum(state.syncQueue.length)})`}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{copy.allSynced}</span>
            </span>
          )}

          {firebaseUserEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copy.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex min-h-[40px] items-center rounded-lg bg-[#1e3a5f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
            >
              {copy.signInGoogle}
            </button>
          )}
        </div>
      </div>

      {/* 4-Column KPI Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">{copy.kpiTotalCases}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatNum(activeCasesCount)}
            <span className="ml-2 text-xs font-normal text-slate-500">
              / {formatNum(state.cases.length)} {lang === 'ne' ? 'कुल' : 'total'}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {formatNum(criticalCases.length)}{' '}
            {lang === 'ne'
              ? 'अति संवेदनशील / उच्च जोखिम'
              : 'high or critical priority'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {copy.kpiPredatoryClaimed}
          </p>
          <p className="mt-2 text-2xl font-bold text-red-700 font-mono tabular-nums">
            {formatNpr(financials.totalClaimedNpr, lang)}
          </p>
          <p className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
            {lang === 'ne' ? 'साँवा: ' : 'Principal: '}
            {formatNpr(financials.totalPrincipalNpr, lang)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {copy.kpiCollateralAtRisk}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatNpr(collateralSummary.totalEstimatedValueNpr, lang)}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {formatNum(collateralSummary.seizedCount)}{' '}
            {lang === 'ne' ? 'कब्जामा' : 'seized'} ·{' '}
            {formatNum(collateralSummary.deedTransferredCount)}{' '}
            {lang === 'ne' ? 'पास भएको' : 'deed transferred'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">{copy.kpiPendingSync}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatNum(state.syncQueue.length)}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {isOnline
              ? lang === 'ne'
                ? 'नेटवर्क जडित · सुरक्षित'
                : 'Network ready · Local cache active'
              : lang === 'ne'
              ? 'अफलाइन भण्डारण सक्रिय'
              : 'Offline queue capturing entries'}
          </p>
        </div>
      </div>

      {/* Main Split: Critical Alerts + Stage Distribution | Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Critical Alerts & Stage Progress */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-600" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-900">
                  {copy.criticalAlertsTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onNavigateCases}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#1e3a5f] hover:underline whitespace-nowrap"
              >
                <span>{lang === 'ne' ? 'सबै हेर्नुहोस्' : 'View All Cases'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {criticalCases.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {lang === 'ne'
                  ? 'तत्काल जोखिमयुक्त सक्रिय मुद्दा छैनन्।'
                  : 'No unresolved critical alerts at this time.'}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {criticalCases.map((vc) => {
                  const caseLenders = state.lenders.filter((l) => l.caseId === vc.id);
                  const lenderCount =
                    caseLenders.length > 0 ? caseLenders.length : (vc.lenderCount ?? 0);
                  const caseTxs = state.transactions.filter((tx) => tx.caseId === vc.id);
                  const caseFin = getCaseSummaryFinancials(vc, caseTxs);
                  return (
                    <li key={vc.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCase(vc.id)}
                        className="w-full px-5 py-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1e3a5f]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#1e3a5f]">
                              {vc.caseNumber}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                              {lang === 'ne' ? vc.fullNameNe : vc.fullName}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              vc.riskLevel === 'critical'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{RISK_LABELS[vc.riskLevel][lang]}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                          {lang === 'ne' ? vc.primaryIssueSummaryNe : vc.primaryIssueSummary}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                          <span>{vc.district}</span>
                          <span aria-hidden="true">·</span>
                          <span>{STAGE_LABELS[vc.stage][lang]}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatNum(lenderCount)}{' '}
                            {lang === 'ne'
                              ? 'साहु'
                              : lenderCount === 1
                              ? 'lender'
                              : 'lenders'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-700">
                            {lang === 'ne' ? 'दाबी ' : 'Claimed '}
                            {formatNpr(caseFin.totalClaimedNpr, lang)}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Case Pipeline Distribution */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne'
                  ? 'मुद्दा प्रगति चरण विवरण'
                  : 'Investigation & Resolution Pipeline'}
              </h2>
              {canRegister && (
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="text-xs font-medium text-[#1e3a5f] hover:underline whitespace-nowrap"
                >
                  + {copy.registerVictim}
                </button>
              )}
            </div>
            <div className="space-y-3">
              {stageCounts.map(({ stage, count }) => {
                const pct = Math.round((count / maxStageCount) * 100);
                return (
                  <div key={stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {STAGE_LABELS[stage][lang]}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatNum(count)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stage === 'resolved'
                            ? 'bg-emerald-600'
                            : stage === 'legal_action'
                            ? 'bg-red-600'
                            : 'bg-[#1e3a5f]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 cols: Upcoming Hearings + Recent Audit Activity */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <Clock className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne'
                  ? 'आगामी सुनुवाइ तथा म्यादहरू'
                  : 'Upcoming Hearings & Deadlines'}
              </h2>
            </div>
            {upcomingHearings.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                {lang === 'ne' ? 'कुनै म्याद तय छैन।' : 'No upcoming hearings logged.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcomingHearings.map((inv) => {
                  const linkedCase = state.cases.find((c) => c.id === inv.caseId);
                  return (
                    <li key={inv.id} className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => linkedCase && onSelectCase(linkedCase.id)}
                        className="w-full text-left hover:opacity-80"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#1e3a5f]">
                            {linkedCase?.caseNumber ?? inv.caseId}
                          </span>
                          <span className="font-mono text-amber-700 font-medium">
                            {formatCompactDate(
                              inv.nextHearingDateAd!,
                              calendarSystem,
                              lang
                            )}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-800">
                          {lang === 'ne' ? inv.actionTitleNe : inv.actionTitle}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">
                {copy.recentActivityTitle}
              </h2>
            </div>
            <ul className="divide-y divide-slate-100">
              {state.auditLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-800">{log.actorName}</span>
                    <span className="font-mono tabular-nums">
                      {formatCompactDate(
                        log.timestampIso.slice(0, 10),
                        calendarSystem,
                        lang
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{log.summary}</p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] font-mono text-slate-400">
                    <span>{log.action}</span>
                    {log.offlineOrigin && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700">
                          {lang === 'ne' ? 'अफलाइन सिर्जना' : 'Recorded Offline'}
                        </span>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
