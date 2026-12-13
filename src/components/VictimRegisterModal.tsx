import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { CalendarSystem, CaseStage, Language, RiskLevel, VictimCase } from '../types';
import { NEPAL_DISTRICTS, RISK_LABELS, STAGE_LABELS, t } from '../i18n/translations';
import { DateInputBsAd } from './DateInputBsAd';

interface VictimRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    data: Omit<
      VictimCase,
      'id' | 'caseNumber' | 'createdAt' | 'updatedAt' | 'syncStatus'
    >
  ) => void;
  lang: Language;
  calendarSystem: CalendarSystem;
  defaultOfficerId: string;
  defaultOfficerName: string;
  allowedDistricts?: string[];
}

export const VictimRegisterModal: React.FC<VictimRegisterModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  lang,
  calendarSystem,
  defaultOfficerId,
  defaultOfficerName,
  allowedDistricts,
}) => {
  const selectableDistricts =
    allowedDistricts && allowedDistricts.length > 0
      ? NEPAL_DISTRICTS.filter((d) => allowedDistricts.includes(d))
      : NEPAL_DISTRICTS;
  const copy = t(lang);
  const [fullName, setFullName] = useState('');
  const [fullNameNe, setFullNameNe] = useState('');
  const [pseudonymCode, setPseudonymCode] = useState('');
  const [citizenshipRefMasked, setCitizenshipRefMasked] = useState('');
  const [phoneMasked, setPhoneMasked] = useState('');
  const [district, setDistrict] = useState(selectableDistricts[0] || 'Sarlahi');
  const [municipality, setMunicipality] = useState('');
  const [wardNo, setWardNo] = useState('1');
  const [age, setAge] = useState('35');
  const [gender, setGender] = useState<'female' | 'male' | 'other'>('female');
  const [registeredDateAd, setRegisteredDateAd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [stage, setStage] = useState<CaseStage>('intake');
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('high');
  const [primaryIssueSummary, setPrimaryIssueSummary] = useState('');
  const [primaryIssueSummaryNe, setPrimaryIssueSummaryNe] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const activeDistrict = selectableDistricts.includes(district)
    ? district
    : selectableDistricts[0] || 'Sarlahi';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !municipality.trim() ||
      !primaryIssueSummary.trim() ||
      !citizenshipRefMasked.trim()
    ) {
      setErrorMsg(
        lang === 'ne'
          ? 'कृपया सबै आवश्यक (*) विवरणहरू भर्नुहोस्।'
          : 'Please complete all required (*) fields before registering.'
      );
      return;
    }

    const parsedAge = Math.max(18, Math.min(110, Number(age) || 35));
    onSubmit({
      pseudonymCode:
        pseudonymCode.trim() ||
        `CASE-${activeDistrict.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`,
      fullName: fullName.trim(),
      fullNameNe: fullNameNe.trim() || fullName.trim(),
      citizenshipRefMasked: citizenshipRefMasked.trim(),
      phoneMasked: phoneMasked.trim() || '+977-98000-*****',
      district: activeDistrict,
      municipality: municipality.trim(),
      wardNo: wardNo.trim() || '1',
      age: parsedAge,
      gender,
      registeredDateAd,
      stage,
      riskLevel,
      primaryIssueSummary: primaryIssueSummary.trim(),
      primaryIssueSummaryNe:
        primaryIssueSummaryNe.trim() || primaryIssueSummary.trim(),
      assignedOfficerId: defaultOfficerId,
      assignedOfficerName: defaultOfficerName,
    });

    // Reset form
    setFullName('');
    setFullNameNe('');
    setPseudonymCode('');
    setCitizenshipRefMasked('');
    setPhoneMasked('');
    setMunicipality('');
    setPrimaryIssueSummary('');
    setPrimaryIssueSummaryNe('');
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-victim-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2
              id="register-victim-title"
              className="text-base font-semibold text-slate-900"
            >
              {copy.registerVictim}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'ne'
                ? 'संवेदनशील परिचय सुरक्षित वा छद्म कोड प्रयोग गरी दर्ता गर्नुहोस्'
                : 'Use masked reference IDs or pseudonym codes for victim privacy'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close registration dialog'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-fullname"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'निवेदकको नाम / कोड (EN)' : 'Applicant Name / Alias'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Sample Applicant E"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-fullname-ne"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'नाम (नेपालीमा)' : 'Applicant Name (Nepali)'}
              </label>
              <input
                id="reg-fullname-ne"
                type="text"
                value={fullNameNe}
                onChange={(e) => setFullNameNe(e.target.value)}
                placeholder="उदा: नमुना निवेदक"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-citizenship"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'नागरिकता सन्दर्भ (सुरक्षित)' : 'Masked Citizenship Ref'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-citizenship"
                type="text"
                required
                value={citizenshipRefMasked}
                onChange={(e) => setCitizenshipRefMasked(e.target.value)}
                placeholder="e.g., CIT-19-****-08"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'सम्पर्क नम्बर (सुरक्षित)' : 'Masked Contact Phone'}
              </label>
              <input
                id="reg-phone"
                type="text"
                value={phoneMasked}
                onChange={(e) => setPhoneMasked(e.target.value)}
                placeholder="+977-98000-***08"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-district"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'जिल्ला' : 'District'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <select
                id="reg-district"
                value={selectableDistricts.includes(district) ? district : selectableDistricts[0] || ''}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              >
                {selectableDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label
                  htmlFor="reg-muni"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'पालिका' : 'Municipality'}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-muni"
                  type="text"
                  required
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  placeholder="e.g., Lalbandi"
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-ward"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'वडा' : 'Ward'}
                </label>
                <input
                  id="reg-ward"
                  type="text"
                  value={wardNo}
                  onChange={(e) => setWardNo(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="reg-age"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'उमेर' : 'Age'}
                </label>
                <input
                  id="reg-age"
                  type="number"
                  min={18}
                  max={110}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-gender"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'लिङ्ग' : 'Gender'}
                </label>
                <select
                  id="reg-gender"
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as 'female' | 'male' | 'other')
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                >
                  <option value="female">{lang === 'ne' ? 'महिला' : 'Female'}</option>
                  <option value="male">{lang === 'ne' ? 'पुरुष' : 'Male'}</option>
                  <option value="other">{lang === 'ne' ? 'अन्य' : 'Other'}</option>
                </select>
              </div>
            </div>

            <DateInputBsAd
              id="reg-date"
              label={lang === 'ne' ? 'दर्ता मिति' : 'Registration Date'}
              valueAd={registeredDateAd}
              onChangeAd={setRegisteredDateAd}
              calendarSystem={calendarSystem}
              lang={lang}
              required
            />

            <div>
              <label
                htmlFor="reg-stage"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'मुद्दाको चरण' : 'Initial Case Stage'}
              </label>
              <select
                id="reg-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as CaseStage)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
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
                htmlFor="reg-risk"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                {lang === 'ne' ? 'जोखिम स्तर' : 'Risk Priority'}
              </label>
              <select
                id="reg-risk"
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value as RiskLevel)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              >
                {(Object.keys(RISK_LABELS) as RiskLevel[]).map((rk) => (
                  <option key={rk} value={rk}>
                    {RISK_LABELS[rk][lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-summary"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              {lang === 'ne'
                ? 'समस्याको संक्षिप्त विवरण (EN)'
                : 'Primary Usury Complaint Summary'}{' '}
              <span className="text-red-600">*</span>
            </label>
            <textarea
              id="reg-summary"
              required
              rows={2}
              value={primaryIssueSummary}
              onChange={(e) => setPrimaryIssueSummary(e.target.value)}
              placeholder="Summarize loan amount, interest coercion, or land seizure risk..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
            />
          </div>

          <div>
            <label
              htmlFor="reg-summary-ne"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              {lang === 'ne' ? 'विवरण (नेपालीमा)' : 'Complaint Summary (Nepali)'}
            </label>
            <textarea
              id="reg-summary-ne"
              rows={2}
              value={primaryIssueSummaryNe}
              onChange={(e) => setPrimaryIssueSummaryNe(e.target.value)}
              placeholder="ऐच्छिक नेपाली विवरण..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {lang === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#1e3a5f] px-5 py-2 text-sm font-medium text-white hover:bg-[#162d4a]"
            >
              {lang === 'ne' ? 'मुद्दा दर्ता गर्नुहोस्' : 'Save & Register Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
