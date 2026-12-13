import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Landmark,
  Plus,
  ShieldAlert,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  CaseDocument,
  CaseStage,
  CoercedInstrument,
  CollateralAssetType,
  CollateralRecord,
  DocumentCategory,
  EncumbranceStatus,
  InvestigationNote,
  Language,
  LenderRecord,
  LenderType,
  LoanTransaction,
  StaffUser,
  TransactionType,
  VictimCase,
} from '../types';
import {
  ASSET_TYPE_LABELS,
  DOC_CATEGORY_LABELS,
  ENCUMBRANCE_LABELS,
  INSTRUMENT_LABELS,
  LENDER_TYPE_LABELS,
  RISK_LABELS,
  STAGE_LABELS,
  TX_TYPE_LABELS,
  t,
} from '../i18n/translations';
import { formatCompactDate, formatDisplayDate, toDevanagariDigits } from '../utils/bsDate';
import {
  calculateCaseFinancials,
  calculateCollateralSummary,
  formatNpr,
} from '../utils/finance';
import { hasPermission } from '../utils/rbac';
import { DateInputBsAd } from './DateInputBsAd';

interface CaseDetailViewProps {
  victimCase: VictimCase;
  state: AppStateSnapshot;
  currentUser: StaffUser | null;
  lang: Language;
  calendarSystem: CalendarSystem;
  onBack: () => void;
  onUpdateStage: (caseId: string, nextStage: CaseStage) => void;
  onAddLender: (
    lender: Omit<LenderRecord, 'id' | 'createdAt' | 'syncStatus'>
  ) => void;
  onAddTransaction: (
    tx: Omit<LoanTransaction, 'id' | 'createdAt' | 'syncStatus'>
  ) => void;
  onAddCollateral: (
    col: Omit<CollateralRecord, 'id' | 'createdAt' | 'syncStatus'>
  ) => void;
  onUpdateCollateralStatus: (
    colId: string,
    status: EncumbranceStatus,
    deedTransferred: boolean
  ) => void;
  onAddDocument: (
    doc: Omit<CaseDocument, 'id' | 'syncStatus'>
  ) => void;
  onToggleVerifyDocument: (docId: string) => void;
  onAddInvestigation: (
    note: Omit<InvestigationNote, 'id' | 'syncStatus'>
  ) => void;
}

type CaseTab = 'overview' | 'lenders' | 'collateral' | 'documents' | 'audit';

export const CaseDetailView: React.FC<CaseDetailViewProps> = ({
  victimCase,
  state,
  currentUser,
  lang,
  calendarSystem,
  onBack,
  onUpdateStage,
  onAddLender,
  onAddTransaction,
  onAddCollateral,
  onUpdateCollateralStatus,
  onAddDocument,
  onToggleVerifyDocument,
  onAddInvestigation,
}) => {
  const copy = t(lang);
  const [activeTab, setActiveTab] = useState<CaseTab>('overview');
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);

  const lenders = state.lenders.filter((l) => l.caseId === victimCase.id);
  const transactions = state.transactions.filter(
    (tx) => tx.caseId === victimCase.id
  );
  const collaterals = state.collaterals.filter(
    (c) => c.caseId === victimCase.id
  );
  const documents = state.documents.filter((d) => d.caseId === victimCase.id);
  const investigations = state.investigations.filter(
    (inv) => inv.caseId === victimCase.id
  );
  const caseAudits = state.auditLogs.filter(
    (a) =>
      a.entityId === victimCase.id ||
      a.summary.includes(victimCase.caseNumber) ||
      lenders.some((l) => l.id === a.entityId)
  );

  const financials = calculateCaseFinancials(transactions);
  const colSummary = calculateCollateralSummary(collaterals);

  const canEdit = hasPermission(currentUser, 'canEditCases');
  const canManageLenders = hasPermission(currentUser, 'canManageLenders');
  const canRecordTx = hasPermission(currentUser, 'canRecordTransactions');
  const canManageCol = hasPermission(currentUser, 'canManageCollateral');
  const canUploadDocs = hasPermission(currentUser, 'canUploadDocuments');
  const canVerifyDocs = hasPermission(currentUser, 'canVerifyFinancialDocs');
  const canInvestigate = hasPermission(currentUser, 'canUpdateInvestigation');
  const canViewAudits = hasPermission(currentUser, 'canViewAuditLogs');

  // Lender Form State
  const [showLenderForm, setShowLenderForm] = useState(false);
  const [lenderName, setLenderName] = useState('');
  const [lenderNameNe, setLenderNameNe] = useState('');
  const [lenderType, setLenderType] = useState<LenderType>('individual');
  const [lenderInstrument, setLenderInstrument] =
    useState<CoercedInstrument>('tamasuk');
  const [lenderContact, setLenderContact] = useState('');
  const [lenderNotes, setLenderNotes] = useState('');

  const todayAd = new Date().toISOString().slice(0, 10);

  // Transaction Form State
  const [showTxForm, setShowTxForm] = useState(false);
  const [txLenderId, setTxLenderId] = useState(lenders[0]?.id ?? '');
  const [txType, setTxType] = useState<TransactionType>('loan_disbursement');
  const [txPrincipal, setTxPrincipal] = useState('');
  const [txClaimed, setTxClaimed] = useState('');
  const [txRate, setTxRate] = useState('36');
  const [txPaid, setTxPaid] = useState('');
  const [txDateAd, setTxDateAd] = useState(todayAd);
  const [txReceiptRef, setTxReceiptRef] = useState('');
  const [txNotes, setTxNotes] = useState('');

  // Collateral Form State
  const [showColForm, setShowColForm] = useState(false);
  const [colLenderId, setColLenderId] = useState(lenders[0]?.id ?? '');
  const [colAssetType, setColAssetType] =
    useState<CollateralAssetType>('agricultural_land');
  const [colKitta, setColKitta] = useState('');
  const [colArea, setColArea] = useState('');
  const [colAreaUnit, setColAreaUnit] = useState<
    'bigha_kattha_dhur' | 'ropani_aana_paisa' | 'sq_m'
  >('bigha_kattha_dhur');
  const [colValue, setColValue] = useState('');
  const [colStatus, setColStatus] =
    useState<EncumbranceStatus>('under_dispute');
  const [colDeedTransferred, setColDeedTransferred] = useState(false);
  const [colNotes, setColNotes] = useState('');

  // Document Form State
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] =
    useState<DocumentCategory>('tamasuk_deed');
  const [docFile, setDocFile] = useState<{
    fileName: string;
    mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
    sizeBytes: number;
    previewDataUrl?: string;
  } | null>(null);
  const [docError, setDocError] = useState('');

  // Investigation Form State
  const [invStage, setInvStage] = useState<CaseStage>(victimCase.stage);
  const [invTitle, setInvTitle] = useState('');
  const [invDetails, setInvDetails] = useState('');
  const [invDateAd, setInvDateAd] = useState(todayAd);
  const [invNextHearing, setInvNextHearing] = useState('');

  React.useEffect(() => {
    if (lenders.length === 0) return;
    setTxLenderId((prev) =>
      prev && lenders.some((l) => l.id === prev) ? prev : lenders[0].id
    );
    setColLenderId((prev) =>
      prev && lenders.some((l) => l.id === prev) ? prev : lenders[0].id
    );
  }, [lenders]);

  const formatNum = (n: number) =>
    lang === 'ne' ? toDevanagariDigits(n) : String(n);

  const handleLenderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lenderName.trim()) return;
    onAddLender({
      caseId: victimCase.id,
      lenderName: lenderName.trim(),
      lenderNameNe: lenderNameNe.trim() || lenderName.trim(),
      lenderType,
      district: victimCase.district,
      contactMasked: lenderContact.trim() || '980**-*****',
      coercedInstrument: lenderInstrument,
      notes: lenderNotes.trim(),
    });
    setLenderName('');
    setLenderNameNe('');
    setLenderContact('');
    setLenderNotes('');
    setShowLenderForm(false);
  };

  const handleTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetLender = txLenderId || lenders[0]?.id;
    if (!targetLender) return;
    onAddTransaction({
      caseId: victimCase.id,
      lenderId: targetLender,
      transactionType: txType,
      principalNpr: Number(txPrincipal) || 0,
      claimedAmountNpr: Number(txClaimed) || 0,
      claimedAnnualRatePct: Number(txRate) || 0,
      statutoryAnnualRatePct: 10,
      paidAmountNpr: Number(txPaid) || 0,
      transactionDateAd: txDateAd,
      receiptRef: txReceiptRef.trim() || 'REF-LOCAL',
      notes: txNotes.trim(),
    });
    setTxPrincipal('');
    setTxClaimed('');
    setTxPaid('');
    setTxReceiptRef('');
    setTxNotes('');
    setShowTxForm(false);
  };

  const handleColSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colKitta.trim() || !colArea.trim()) return;
    onAddCollateral({
      caseId: victimCase.id,
      lenderId: colLenderId || lenders[0]?.id || 'unassigned',
      assetType: colAssetType,
      provinceDistrict: victimCase.district,
      parcelKittaNo: colKitta.trim(),
      areaDisplay: colArea.trim(),
      areaUnit: colAreaUnit,
      estimatedValueNpr: Number(colValue) || 0,
      encumbranceStatus: colStatus,
      deedTransferred: colDeedTransferred,
      notes: colNotes.trim(),
    });
    setColKitta('');
    setColArea('');
    setColValue('');
    setColNotes('');
    setColDeedTransferred(false);
    setShowColForm(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setDocError('');
    if (!file) return;
    const validTypes = ['application/pdf', 'image/png', 'image/jpeg'];
    if (!validTypes.includes(file.type)) {
      setDocError(
        lang === 'ne'
          ? 'केवल PDF, PNG वा JPG फाइल मात्र स्वीकार्य छ।'
          : 'Only PDF, PNG, or JPEG files are supported.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setDocError(
        lang === 'ne'
          ? 'फाइल साइज २ MB भन्दा कम हुनुपर्छ।'
          : 'File size must be under 2 MB for safe offline caching.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocFile({
        fileName: file.name,
        mimeType: file.type as 'application/pdf' | 'image/jpeg' | 'image/png',
        sizeBytes: file.size,
        previewDataUrl:
          typeof reader.result === 'string' ? reader.result : undefined,
      });
    };
    reader.onerror = () => {
      setDocError(
        lang === 'ne'
          ? 'फाइल पढ्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
          : 'Could not read the selected file. Please try again.'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleDocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    const fileMeta = docFile ?? {
      fileName: `${docTitle.trim().toLowerCase().replace(/\s+/g, '-')}.pdf`,
      mimeType: 'application/pdf' as const,
      sizeBytes: 128000,
    };
    onAddDocument({
      caseId: victimCase.id,
      title: docTitle.trim(),
      category: docCategory,
      fileName: fileMeta.fileName,
      mimeType: fileMeta.mimeType,
      sizeBytes: fileMeta.sizeBytes,
      uploadedDateAd: new Date().toISOString().slice(0, 10),
      uploadedBy: currentUser?.name || 'Staff Operator',
      previewDataUrl: fileMeta.previewDataUrl,
      verified: false,
    });
    setDocTitle('');
    setDocFile(null);
  };

  const handleInvSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invTitle.trim() || !invDetails.trim()) return;
    onAddInvestigation({
      caseId: victimCase.id,
      milestoneStage: invStage,
      actionTitle: invTitle.trim(),
      actionTitleNe: invTitle.trim(),
      details: invDetails.trim(),
      officerName: currentUser?.name || 'Investigation Officer',
      entryDateAd: invDateAd,
      nextHearingDateAd: invNextHearing || undefined,
    });
    setInvTitle('');
    setInvDetails('');
    setInvNextHearing('');
  };

  const tabs: { id: CaseTab; label: string; count?: number }[] = [
    { id: 'overview', label: copy.overviewTab },
    { id: 'lenders', label: copy.lendersTab, count: lenders.length },
    { id: 'collateral', label: copy.collateralTab, count: collaterals.length },
    { id: 'documents', label: copy.documentsTab, count: documents.length },
    { id: 'audit', label: copy.auditTab, count: caseAudits.length },
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Case Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#1e3a5f] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{copy.backToCases}</span>
          </button>
          <span className="font-mono text-[11px] font-medium text-slate-500">
            {copy.syntheticNotice}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
              <span className="font-semibold text-[#1e3a5f]">
                {victimCase.caseNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{victimCase.pseudonymCode}</span>
              <span aria-hidden="true">·</span>
              <span>{victimCase.citizenshipRefMasked}</span>
              <span aria-hidden="true">·</span>
              <span>
                {formatDisplayDate(
                  victimCase.registeredDateAd,
                  calendarSystem,
                  lang
                )}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {lang === 'ne' ? victimCase.fullNameNe : victimCase.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {victimCase.district} · {victimCase.municipality} -{' '}
              {lang === 'ne' ? 'वडा' : 'Ward'} {victimCase.wardNo} ·{' '}
              {lang === 'ne' ? 'उमेर' : 'Age'} {formatNum(victimCase.age)}
            </p>
          </div>

          {/* Stage Selector */}
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label
                htmlFor="case-stage-select"
                className="block text-[11px] font-medium text-slate-500 mb-1"
              >
                {lang === 'ne' ? 'मुद्दा अवस्था' : 'Case Stage'}
              </label>
              <select
                id="case-stage-select"
                disabled={!canEdit}
                value={victimCase.stage}
                onChange={(e) =>
                  onUpdateStage(victimCase.id, e.target.value as CaseStage)
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
              >
                {(Object.keys(STAGE_LABELS) as CaseStage[]).map((st) => (
                  <option key={st} value={st}>
                    {STAGE_LABELS[st][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
              <span className="block text-[11px] text-slate-500">
                {lang === 'ne' ? 'जोखिम स्तर' : 'Risk Triage'}
              </span>
              <span
                className={`text-xs font-semibold ${
                  victimCase.riskLevel === 'critical'
                    ? 'text-red-700'
                    : victimCase.riskLevel === 'high'
                    ? 'text-amber-700'
                    : 'text-slate-800'
                }`}
              >
                {RISK_LABELS[victimCase.riskLevel][lang]}
              </span>
            </div>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <span className="text-[11px] text-slate-500">
              {lang === 'ne' ? 'मूल साँवा' : 'Original Principal'}
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatNpr(financials.totalPrincipalNpr, lang)}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-500">
              {lang === 'ne' ? 'साहुको कुल दाबी' : 'Total Lender Claim'}
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-red-700">
              {formatNpr(financials.totalClaimedNpr, lang)}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-500">
              {lang === 'ne' ? 'अवैध ब्याज अतिरिक्त' : 'Predatory Excess'}
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-amber-700">
              {formatNpr(financials.predatoryExcessNpr, lang)}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-slate-500">
              {lang === 'ne' ? 'धितो मूल्याङ्कन' : 'Collateral Value'}
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatNpr(colSummary.totalEstimatedValueNpr, lang)}
            </p>
          </div>
        </div>
      </div>

      {/* Case Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Case profile sections"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#1e3a5f] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`font-mono text-[11px] ${
                    isActive ? 'text-slate-200' : 'text-slate-400'
                  }`}
                >
                  ({formatNum(tab.count)})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & INVESTIGATION PROGRESS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne' ? 'मुख्य उजुरी सारांश' : 'Primary Complaint Summary'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {lang === 'ne'
                  ? victimCase.primaryIssueSummaryNe
                  : victimCase.primaryIssueSummary}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">
                    {lang === 'ne' ? 'जिम्मेवार अधिकृत' : 'Assigned Officer'}
                  </span>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {victimCase.assignedOfficerName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">
                    {lang === 'ne' ? 'सुरक्षित सम्पर्क' : 'Masked Contact'}
                  </span>
                  <p className="mt-0.5 font-mono text-slate-900">
                    {victimCase.phoneMasked}
                  </p>
                </div>
              </div>
            </section>

            {/* Investigation Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  {lang === 'ne'
                    ? 'अनुसन्धान तथा कारबाही प्रगति विवरण'
                    : 'Investigation & Legal Progress Timeline'}
                </h2>
              </div>
              {investigations.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">
                  {lang === 'ne'
                    ? 'हालसम्म कुनै प्रगति विवरण दर्ता छैन।'
                    : 'No investigation steps logged yet.'}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {investigations.map((inv) => (
                    <li key={inv.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#1e3a5f]">
                          {STAGE_LABELS[inv.milestoneStage][lang]}
                        </span>
                        <span className="font-mono text-slate-500">
                          {formatCompactDate(
                            inv.entryDateAd,
                            calendarSystem,
                            lang
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {lang === 'ne' ? inv.actionTitleNe : inv.actionTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {inv.details}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span>{inv.officerName}</span>
                        {inv.nextHearingDateAd && (
                          <span className="font-mono font-medium text-amber-700">
                            {lang === 'ne' ? 'आगामी तारिख: ' : 'Next Hearing: '}
                            {formatCompactDate(
                              inv.nextHearingDateAd,
                              calendarSystem,
                              lang
                            )}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Log New Investigation Milestone */}
          <div className="lg:col-span-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                {copy.addInvestigationStep}
              </h2>
              {!canInvestigate ? (
                <p className="mt-2 text-xs text-amber-700">
                  {copy.permissionDenied}
                </p>
              ) : (
                <form onSubmit={handleInvSubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="inv-stage"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne' ? 'प्रगति चरण' : 'Milestone Stage'}
                    </label>
                    <select
                      id="inv-stage"
                      value={invStage}
                      onChange={(e) => setInvStage(e.target.value as CaseStage)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      {(Object.keys(STAGE_LABELS) as CaseStage[]).map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st][lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="inv-title"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne' ? 'कारबाही शीर्षक' : 'Action Title'} *
                    </label>
                    <input
                      id="inv-title"
                      type="text"
                      required
                      value={invTitle}
                      onChange={(e) => setInvTitle(e.target.value)}
                      placeholder="e.g., Summons served to lender"
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-details"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne' ? 'विवरण' : 'Field / Legal Notes'} *
                    </label>
                    <textarea
                      id="inv-details"
                      required
                      rows={3}
                      value={invDetails}
                      onChange={(e) => setInvDetails(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <DateInputBsAd
                    id="inv-date"
                    label={lang === 'ne' ? 'मिति' : 'Entry Date'}
                    valueAd={invDateAd}
                    onChangeAd={setInvDateAd}
                    calendarSystem={calendarSystem}
                    lang={lang}
                  />
                  <div>
                    <label
                      htmlFor="inv-next"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne'
                        ? 'आगामी सुनुवाइ मिति (ऐच्छिक AD)'
                        : 'Next Hearing Date (Optional)'}
                    </label>
                    <input
                      id="inv-next"
                      type="date"
                      value={invNextHearing}
                      onChange={(e) => setInvNextHearing(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded-lg bg-[#1e3a5f] py-2 text-xs font-medium text-white hover:bg-[#162d4a]"
                  >
                    {copy.addInvestigationStep}
                  </button>
                </form>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: MULTIPLE LENDERS & FINANCIAL LEDGER */}
      {activeTab === 'lenders' && (
        <div className="space-y-6">
          {/* Multiple Lenders Section */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-900">
                  {lang === 'ne'
                    ? 'साहु / ऋणदाता विवरण (बहु-साहु समर्थन)'
                    : 'Registered Lenders Linked to Case'}
                </h2>
              </div>
              {canManageLenders && (
                <button
                  type="button"
                  onClick={() => setShowLenderForm((prev) => !prev)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.addLender}</span>
                </button>
              )}
            </div>

            {showLenderForm && canManageLenders && (
              <form
                onSubmit={handleLenderSubmit}
                className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
              >
                <div>
                  <label
                    htmlFor="lnd-name"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'साहुको नाम / कोड' : 'Lender Name / Code'} *
                  </label>
                  <input
                    id="lnd-name"
                    type="text"
                    required
                    value={lenderName}
                    onChange={(e) => setLenderName(e.target.value)}
                    placeholder="e.g., Sample Lender 6"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lnd-type"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'प्रकार' : 'Lender Type'}
                  </label>
                  <select
                    id="lnd-type"
                    value={lenderType}
                    onChange={(e) => setLenderType(e.target.value as LenderType)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {(Object.keys(LENDER_TYPE_LABELS) as LenderType[]).map((lt) => (
                      <option key={lt} value={lt}>
                        {LENDER_TYPE_LABELS[lt][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="lnd-inst"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'जबरजस्ती कागजात' : 'Coerced Instrument'}
                  </label>
                  <select
                    id="lnd-inst"
                    value={lenderInstrument}
                    onChange={(e) =>
                      setLenderInstrument(e.target.value as CoercedInstrument)
                    }
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {(Object.keys(INSTRUMENT_LABELS) as CoercedInstrument[]).map(
                      (ci) => (
                        <option key={ci} value={ci}>
                          {INSTRUMENT_LABELS[ci][lang]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="lnd-contact"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'सम्पर्क (सुरक्षित)' : 'Masked Contact'}
                  </label>
                  <input
                    id="lnd-contact"
                    type="text"
                    value={lenderContact}
                    onChange={(e) => setLenderContact(e.target.value)}
                    placeholder="980**-***00"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="lnd-notes"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'टिप्पणी' : 'Notes'}
                  </label>
                  <input
                    id="lnd-notes"
                    type="text"
                    value={lenderNotes}
                    onChange={(e) => setLenderNotes(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLenderForm(false)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'रद्द' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white"
                  >
                    {copy.addLender}
                  </button>
                </div>
              </form>
            )}

            {lenders.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === 'ne'
                  ? 'कुनै साहु दर्ता गरिएको छैन।'
                  : 'No lenders linked yet. Add the first lender above.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {lenders.map((lnd) => {
                  const lndTxs = transactions.filter((t) => t.lenderId === lnd.id);
                  const lndFin = calculateCaseFinancials(lndTxs);
                  return (
                    <li key={lnd.id} className="py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {lang === 'ne' ? lnd.lenderNameNe : lnd.lenderName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {LENDER_TYPE_LABELS[lnd.lenderType][lang]} ·{' '}
                            {INSTRUMENT_LABELS[lnd.coercedInstrument][lang]}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                          {formatNpr(lndFin.totalClaimedNpr, lang)}
                        </span>
                      </div>
                      {lnd.notes && (
                        <p className="mt-1.5 text-xs text-slate-600">{lnd.notes}</p>
                      )}
                      <div className="mt-2 flex items-center gap-3 text-[11px] font-mono text-slate-500">
                        <span>
                          {lang === 'ne' ? 'साँवा: ' : 'Principal: '}
                          {formatNpr(lndFin.totalPrincipalNpr, lang)}
                        </span>
                        <span>·</span>
                        <span>
                          {lang === 'ne' ? 'भुक्तानी: ' : 'Repaid: '}
                          {formatNpr(lndFin.totalRepaidNpr, lang)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Financial Transactions Ledger */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {lang === 'ne'
                    ? 'ऋण तथा भुक्तानी कारोबार खाता'
                    : 'Financial Transactions & Statutory Rate Ledger'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'ne'
                    ? 'मुलुकी देवानी संहिता १०% वैधानिक ब्याज सीमासँग तुलना'
                    : 'Benchmarked against Nepal 10% p.a. statutory interest cap'}
                </p>
              </div>
              {canRecordTx && lenders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!txLenderId && lenders[0]) setTxLenderId(lenders[0].id);
                    setShowTxForm((prev) => !prev);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.addTransaction}</span>
                </button>
              )}
            </div>

            {showTxForm && canRecordTx && (
              <form
                onSubmit={handleTxSubmit}
                className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
              >
                <div>
                  <label
                    htmlFor="tx-lender"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'साहु छान्नुहोस्' : 'Lender'}
                  </label>
                  <select
                    id="tx-lender"
                    value={txLenderId || lenders[0]?.id || ''}
                    onChange={(e) => setTxLenderId(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {lenders.map((l) => (
                      <option key={l.id} value={l.id}>
                        {lang === 'ne' ? l.lenderNameNe : l.lenderName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tx-type"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'कारोबार प्रकार' : 'Transaction Type'}
                  </label>
                  <select
                    id="tx-type"
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as TransactionType)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {(Object.keys(TX_TYPE_LABELS) as TransactionType[]).map((tt) => (
                      <option key={tt} value={tt}>
                        {TX_TYPE_LABELS[tt][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <DateInputBsAd
                  id="tx-date"
                  label={lang === 'ne' ? 'कारोबार मिति' : 'Transaction Date'}
                  valueAd={txDateAd}
                  onChangeAd={setTxDateAd}
                  calendarSystem={calendarSystem}
                  lang={lang}
                />

                <div>
                  <label
                    htmlFor="tx-principal"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'साँवा रकम (NPR)' : 'Principal (NPR)'}
                  </label>
                  <input
                    id="tx-principal"
                    type="number"
                    min={0}
                    value={txPrincipal}
                    onChange={(e) => setTxPrincipal(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-claimed"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'साहुको दाबी (NPR)' : 'Lender Claim (NPR)'}
                  </label>
                  <input
                    id="tx-claimed"
                    type="number"
                    min={0}
                    value={txClaimed}
                    onChange={(e) => setTxClaimed(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-paid"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'तिरेको रकम (NPR)' : 'Amount Repaid (NPR)'}
                  </label>
                  <input
                    id="tx-paid"
                    type="number"
                    min={0}
                    value={txPaid}
                    onChange={(e) => setTxPaid(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-rate"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'ब्याज दर (% वार्षिक)' : 'Claimed Rate (% p.a.)'}
                  </label>
                  <input
                    id="tx-rate"
                    type="number"
                    min={0}
                    max={300}
                    value={txRate}
                    onChange={(e) => setTxRate(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-ref"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'रसिद / तमसुक नं.' : 'Receipt / Deed Ref'}
                  </label>
                  <input
                    id="tx-ref"
                    type="text"
                    value={txReceiptRef}
                    onChange={(e) => setTxReceiptRef(e.target.value)}
                    placeholder="e.g., RCPT-2083-12"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-notes"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'टिप्पणी' : 'Notes'}
                  </label>
                  <input
                    id="tx-notes"
                    type="text"
                    value={txNotes}
                    onChange={(e) => setTxNotes(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>

                <div className="sm:col-span-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTxForm(false)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700"
                  >
                    {lang === 'ne' ? 'रद्द' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white"
                  >
                    {copy.addTransaction}
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-3 py-2.5">{lang === 'ne' ? 'मिति' : 'Date'}</th>
                    <th className="px-3 py-2.5">
                      {lang === 'ne' ? 'साहु / प्रकार' : 'Lender & Type'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {lang === 'ne' ? 'साँवा' : 'Principal'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {lang === 'ne' ? 'दाबी' : 'Claimed'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {lang === 'ne' ? 'भुक्तानी' : 'Repaid'}
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      {lang === 'ne' ? 'दर %' : 'Rate %'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => {
                    const lender = lenders.find((l) => l.id === tx.lenderId);
                    return (
                      <tr key={tx.id}>
                        <td className="px-3 py-3 font-mono text-slate-600 whitespace-nowrap">
                          {formatCompactDate(
                            tx.transactionDateAd,
                            calendarSystem,
                            lang
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-900">
                            {TX_TYPE_LABELS[tx.transactionType][lang]}
                          </p>
                          <p className="text-slate-500">
                            {lender
                              ? lang === 'ne'
                                ? lender.lenderNameNe
                                : lender.lenderName
                              : tx.lenderId}{' '}
                            · <span className="font-mono">{tx.receiptRef}</span>
                          </p>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900">
                          {tx.principalNpr > 0
                            ? formatNpr(tx.principalNpr, lang)
                            : '—'}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-red-700">
                          {tx.claimedAmountNpr > 0
                            ? formatNpr(tx.claimedAmountNpr, lang)
                            : '—'}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {tx.paidAmountNpr > 0
                            ? formatNpr(tx.paidAmountNpr, lang)
                            : '—'}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                          {tx.claimedAnnualRatePct > 0
                            ? `${formatNum(tx.claimedAnnualRatePct)}%`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: LAND & PROPERTY COLLATERAL */}
      {activeTab === 'collateral' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne'
                  ? 'जग्गा तथा सम्पत्ति धितो अभिलेख'
                  : 'Land & Property Collateral Records'}
              </h2>
            </div>
            {canManageCol && (
              <button
                type="button"
                onClick={() => setShowColForm((prev) => !prev)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162d4a]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.addCollateral}</span>
              </button>
            )}
          </div>

          {showColForm && canManageCol && (
            <form
              onSubmit={handleColSubmit}
              className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
            >
              <div>
                <label
                  htmlFor="col-type"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'सम्पत्ति प्रकार' : 'Asset Type'}
                </label>
                <select
                  id="col-type"
                  value={colAssetType}
                  onChange={(e) =>
                    setColAssetType(e.target.value as CollateralAssetType)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {(Object.keys(ASSET_TYPE_LABELS) as CollateralAssetType[]).map(
                    (at) => (
                      <option key={at} value={at}>
                        {ASSET_TYPE_LABELS[at][lang]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label
                  htmlFor="col-kitta"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'कित्ता नं.' : 'Parcel / Kitta No.'} *
                </label>
                <input
                  id="col-kitta"
                  type="text"
                  required
                  value={colKitta}
                  onChange={(e) => setColKitta(e.target.value)}
                  placeholder="e.g., Kitta-512"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="col-area"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'क्षेत्रफल (B-K-D / R-A-P)' : 'Area'} *
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="col-area"
                    type="text"
                    required
                    value={colArea}
                    onChange={(e) => setColArea(e.target.value)}
                    placeholder="0-3-10"
                    className="w-1/2 min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono"
                  />
                  <select
                    aria-label="Area unit"
                    value={colAreaUnit}
                    onChange={(e) =>
                      setColAreaUnit(
                        e.target.value as
                          | 'bigha_kattha_dhur'
                          | 'ropani_aana_paisa'
                          | 'sq_m'
                      )
                    }
                    className="w-1/2 min-h-[40px] rounded-lg border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="bigha_kattha_dhur">Bigha-Kattha</option>
                    <option value="ropani_aana_paisa">Ropani-Aana</option>
                    <option value="sq_m">Sq. Meters</option>
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="col-val"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'अनुमानित मूल्य (NPR)' : 'Estimated Value (NPR)'}
                </label>
                <input
                  id="col-val"
                  type="number"
                  min={0}
                  value={colValue}
                  onChange={(e) => setColValue(e.target.value)}
                  placeholder="1200000"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="col-status"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'अवस्था' : 'Encumbrance Status'}
                </label>
                <select
                  id="col-status"
                  value={colStatus}
                  onChange={(e) =>
                    setColStatus(e.target.value as EncumbranceStatus)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {(Object.keys(ENCUMBRANCE_LABELS) as EncumbranceStatus[]).map(
                    (es) => (
                      <option key={es} value={es}>
                        {ENCUMBRANCE_LABELS[es][lang]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label
                  htmlFor="col-lender"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'सम्बन्धित साहु' : 'Linked Lender'}
                </label>
                <select
                  id="col-lender"
                  value={colLenderId || lenders[0]?.id || ''}
                  onChange={(e) => setColLenderId(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {lenders.length === 0 ? (
                    <option value="unassigned">Unassigned</option>
                  ) : (
                    lenders.map((l) => (
                      <option key={l.id} value={l.id}>
                        {lang === 'ne' ? l.lenderNameNe : l.lenderName}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="col-notes"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'टिप्पणी' : 'Notes'}
                </label>
                <input
                  id="col-notes"
                  type="text"
                  value={colNotes}
                  onChange={(e) => setColNotes(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div className="flex items-end">
                <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={colDeedTransferred}
                    onChange={(e) => setColDeedTransferred(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1e3a5f]"
                  />
                  <span>
                    {lang === 'ne'
                      ? 'राजीनामा पास भइसकेको'
                      : 'Deed already transferred'}
                  </span>
                </label>
              </div>
              <div className="sm:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowColForm(false)}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'रद्द' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white"
                >
                  {copy.addCollateral}
                </button>
              </div>
            </form>
          )}

          {collaterals.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'ne'
                ? 'कुनै जग्गा वा सम्पत्ति धितो दर्ता छैन।'
                : 'No land or property collateral records linked to this case.'}
            </p>
          ) : (
            <div className="space-y-3">
              {collaterals.map((col) => (
                <div
                  key={col.id}
                  className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {ASSET_TYPE_LABELS[col.assetType][lang]}
                      </span>
                      <span className="font-mono text-xs text-[#1e3a5f] font-semibold">
                        {col.parcelKittaNo}
                      </span>
                      {col.deedTransferred && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'ne' ? 'राजीनामा पास भएको' : 'Deed Transferred'}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 font-mono">
                      {col.provinceDistrict} ·{' '}
                      {lang === 'ne' ? 'क्षेत्रफल: ' : 'Area: '}
                      {col.areaDisplay} ({col.areaUnit.replace(/_/g, '-')}) ·{' '}
                      {formatNpr(col.estimatedValueNpr, lang)}
                    </p>
                    {col.notes && (
                      <p className="mt-1 text-xs text-slate-500">{col.notes}</p>
                    )}
                  </div>

                  <div className="shrink-0">
                    <label className="sr-only" htmlFor={`col-status-${col.id}`}>
                      Collateral status
                    </label>
                    <select
                      id={`col-status-${col.id}`}
                      disabled={!canManageCol}
                      value={col.encumbranceStatus}
                      onChange={(e) =>
                        onUpdateCollateralStatus(
                          col.id,
                          e.target.value as EncumbranceStatus,
                          col.deedTransferred
                        )
                      }
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 disabled:bg-slate-100"
                    >
                      {(Object.keys(ENCUMBRANCE_LABELS) as EncumbranceStatus[]).map(
                        (es) => (
                          <option key={es} value={es}>
                            {ENCUMBRANCE_LABELS[es][lang]}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: PDF & IMAGE DOCUMENTS */}
      {activeTab === 'documents' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  {lang === 'ne'
                    ? 'संलग्न PDF तथा तस्बिर प्रमाणहरू'
                    : 'Case Evidence Repository (PDF & Images)'}
                </h2>
              </div>
              {documents.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">
                  {lang === 'ne'
                    ? 'कुनै कागजात अपलोड गरिएको छैन।'
                    : 'No documents attached yet.'}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#1e3a5f]">
                          {doc.mimeType === 'application/pdf' ? (
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            <ImageIcon className="h-5 w-5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {doc.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {DOC_CATEGORY_LABELS[doc.category][lang]} ·{' '}
                            <span className="font-mono">{doc.fileName}</span> ·{' '}
                            <span className="font-mono">
                              {Math.round(doc.sizeBytes / 1024)} KB
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formatCompactDate(
                              doc.uploadedDateAd,
                              calendarSystem,
                              lang
                            )}{' '}
                            · {doc.uploadedBy}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{lang === 'ne' ? 'हेर्नुहोस्' : 'Preview'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canVerifyDocs}
                          onClick={() => onToggleVerifyDocument(doc.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium border ${
                            doc.verified
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          } disabled:opacity-60`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {doc.verified
                              ? lang === 'ne'
                                ? 'प्रमाणित'
                                : 'Verified'
                              : lang === 'ne'
                              ? 'प्रमाणित गर्नुहोस्'
                              : 'Verify'}
                          </span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="lg:col-span-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                {copy.uploadDocument}
              </h2>
              {!canUploadDocs ? (
                <p className="mt-2 text-xs text-amber-700">
                  {copy.permissionDenied}
                </p>
              ) : (
                <form onSubmit={handleDocSubmit} className="mt-4 space-y-3">
                  {docError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                    >
                      {docError}
                    </p>
                  )}
                  <div>
                    <label
                      htmlFor="doc-title"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne' ? 'कागजात शीर्षक' : 'Document Title'} *
                    </label>
                    <input
                      id="doc-title"
                      type="text"
                      required
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="e.g., Bank Deposit Slip Scan"
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="doc-cat"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne' ? 'वर्ग' : 'Document Category'}
                    </label>
                    <select
                      id="doc-cat"
                      value={docCategory}
                      onChange={(e) =>
                        setDocCategory(e.target.value as DocumentCategory)
                      }
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      {(Object.keys(DOC_CATEGORY_LABELS) as DocumentCategory[]).map(
                        (dc) => (
                          <option key={dc} value={dc}>
                            {DOC_CATEGORY_LABELS[dc][lang]}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="doc-file"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      {lang === 'ne'
                        ? 'PDF वा Image फाइल छान्नुहोस्'
                        : 'Select PDF or Image (JPG/PNG)'}
                    </label>
                    <label
                      htmlFor="doc-file"
                      className="flex min-h-[84px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-center hover:bg-slate-100"
                    >
                      <Upload className="h-5 w-5 text-slate-400" aria-hidden="true" />
                      <span className="mt-1 text-xs font-medium text-slate-700">
                        {docFile
                          ? `${docFile.fileName} (${Math.round(docFile.sizeBytes / 1024)} KB)`
                          : lang === 'ne'
                          ? 'फाइल छान्न क्लिक गर्नुहोस् (अधिकतम २ MB)'
                          : 'Click to attach PDF or Image (max 2 MB)'}
                      </span>
                      <input
                        id="doc-file"
                        type="file"
                        accept=".pdf,image/png,image/jpeg"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded-lg bg-[#1e3a5f] py-2 text-xs font-medium text-white hover:bg-[#162d4a]"
                  >
                    {copy.uploadDocument}
                  </button>
                </form>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 5: CASE AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              {copy.auditTab}
            </h2>
          </div>
          {!canViewAudits ? (
            <p className="p-5 text-xs text-amber-700">{copy.permissionDenied}</p>
          ) : caseAudits.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">
              {lang === 'ne'
                ? 'यस मुद्दाका लागि हालसम्म अडिट विवरण छैन।'
                : 'No audit events recorded for this case yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {caseAudits.map((entry) => (
                <li key={entry.id} className="px-5 py-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#1e3a5f]">
                      {entry.action}
                    </span>
                    <span className="font-mono text-slate-500">
                      {formatCompactDate(
                        entry.timestampIso.slice(0, 10),
                        calendarSystem,
                        lang
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{entry.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {entry.actorName} ({entry.actorRole})
                    {entry.offlineOrigin ? ' · Offline Queue Origin' : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="doc-preview-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {previewDoc.title}
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {previewDoc.fileName} · {previewDoc.mimeType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              {previewDoc.previewDataUrl &&
              previewDoc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.previewDataUrl}
                  alt={previewDoc.title}
                  className="mx-auto max-h-80 rounded-lg object-contain"
                />
              ) : previewDoc.previewDataUrl &&
                previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.previewDataUrl}
                  title={previewDoc.title}
                  className="h-80 w-full rounded-lg border-0"
                />
              ) : (
                <div className="py-10">
                  <FileText
                    className="mx-auto h-10 w-10 text-slate-400"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs font-medium text-slate-700">
                    {lang === 'ne'
                      ? 'नमुना मेटाडेटा कागजात — वास्तविक अपलोड गरिएको फाइल यहीँ देखिनेछ।'
                      : 'Template metadata entry — uploaded PDF or image files render directly here.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
