import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Search,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  PROVINCE_ORDER,
  type LeaderProfile,
  type NepalProvince,
} from '../../data/publicContent';
import {
  extractCmsMediaId,
  sanitizeSafeUrl,
  type CmsMediaItem,
} from '../../services/cmsMedia';
import { CmsImagePicker } from './CmsImagePicker';

interface LeadershipEditorProps {
  leaders: LeaderProfile[];
  onChange: (next: LeaderProfile[]) => void;
  creatorUid: string;
  mediaLibrary: CmsMediaItem[];
  onMediaAdded: (item: CmsMediaItem) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

function resolveLeaderThumb(rawUrl: string, mediaLibrary: CmsMediaItem[]): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const id = extractCmsMediaId(trimmed);
  if (id) {
    return mediaLibrary.find((item) => item.id === id)?.dataUrl ?? '';
  }
  return sanitizeSafeUrl(trimmed, '');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'UP';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`;
}

export const LeadershipEditor: React.FC<LeadershipEditorProps> = ({
  leaders,
  onChange,
  creatorUid,
  mediaLibrary,
  onMediaAdded,
  onNotify,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [role, setRole] = useState('');
  const [committee, setCommittee] = useState('केन्द्रीय समिति');
  const [district, setDistrict] = useState('');
  const [province, setProvince] = useState<NepalProvince | ''>('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [featured, setFeatured] = useState(false);

  const [filterQuery, setFilterQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setNameEn('');
    setRole('');
    setCommittee('केन्द्रीय समिति');
    setDistrict('');
    setProvince('');
    setBio('');
    setPhotoUrl('');
    setPhone('');
    setEmail('');
    setSocialUrl('');
    setFeatured(false);
  };

  const handleSave = () => {
    const cleanName = name.trim();
    const cleanRole = role.trim();
    if (!cleanName || !cleanRole) {
      onNotify('नेताको पूरा नाम र पद/जिम्मेवारी अनिवार्य छन्।', 'error');
      return;
    }

    const safePhoto = photoUrl.trim() ? sanitizeSafeUrl(photoUrl.trim(), '') : '';
    const safeSocial = socialUrl.trim() ? sanitizeSafeUrl(socialUrl.trim(), '') : '';
    const existing = editingId ? leaders.find((l) => l.id === editingId) : undefined;

    const record: LeaderProfile = {
      id: editingId ?? `ldr-${Date.now()}`,
      name: cleanName,
      nameEn: nameEn.trim(),
      role: cleanRole,
      committee: committee.trim() || 'केन्द्रीय समिति',
      district: district.trim(),
      province,
      bio: bio.trim(),
      photoUrl: safePhoto,
      phone: phone.trim(),
      email: email.trim(),
      socialUrl: safeSocial,
      featured,
      order: existing?.order ?? leaders.length + 1,
    };

    const nextList = editingId
      ? leaders.map((l) => (l.id === editingId ? record : l))
      : [...leaders, record];

    onChange(nextList.map((item, idx) => ({ ...item, order: idx + 1 })));
    resetForm();
    onNotify(
      editingId
        ? 'नेताको विवरण अद्यावधिक भयो। वेबसाइटमा लाइभ गर्न Publish Website थिच्नुहोस्।'
        : 'नयाँ नेता सूचीमा थपियो। वेबसाइटमा लाइभ गर्न Publish Website थिच्नुहोस्।',
      'success'
    );
  };

  const handleEdit = (leader: LeaderProfile) => {
    setEditingId(leader.id);
    setName(leader.name);
    setNameEn(leader.nameEn);
    setRole(leader.role);
    setCommittee(leader.committee);
    setDistrict(leader.district);
    setProvince(leader.province);
    setBio(leader.bio);
    setPhotoUrl(leader.photoUrl);
    setPhone(leader.phone);
    setEmail(leader.email);
    setSocialUrl(leader.socialUrl);
    setFeatured(leader.featured);
    setConfirmDeleteId(null);
  };

  const handleDelete = (id: string) => {
    const next = leaders
      .filter((l) => l.id !== id)
      .map((item, idx) => ({ ...item, order: idx + 1 }));
    onChange(next);
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
    onNotify('नेताको विवरण सूचीबाट हटाइयो। सुरक्षित गर्न Publish Website थिच्नुहोस्।', 'info');
  };

  const handleMove = (id: string, delta: -1 | 1) => {
    const idx = leaders.findIndex((l) => l.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= leaders.length) return;
    const copy = [...leaders];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((item, index) => ({ ...item, order: index + 1 })));
  };

  const filteredLeaders = useMemo(() => {
    const q = filterQuery.trim().toLocaleLowerCase();
    if (!q) return leaders;
    return leaders.filter((leader) =>
      [
        leader.name,
        leader.nameEn,
        leader.role,
        leader.committee,
        leader.district,
        leader.province,
        leader.bio,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLocaleLowerCase().includes(q))
    );
  }, [leaders, filterQuery]);

  const previewThumb = resolveLeaderThumb(photoUrl, mediaLibrary);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck className="h-4 w-4 text-[#B3140A]" aria-hidden="true" />
              <span>
                {editingId
                  ? 'नेतृत्व विवरण सम्पादन (Edit Leader)'
                  : 'नयाँ नेता / पदाधिकारी थप्नुहोस् (Add Leader)'}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              नेपाली र अङ्ग्रेजी दुवै नाम, पद, कमिटी र जिल्ला राख्दा सर्वसाधारणले वेबसाइटमा नेताहरू सजिलै खोज्न सक्छन्।
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              नयाँ थप्ने मोडमा जानुहोस्
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            पूरा नाम (नेपाली / मुख्य) *
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="जस्तै: रामबहादुर थारु"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            English Name (खोजीको लागि)
            <input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Ram Bahadur Tharu"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            पद / जिम्मेवारी (Role / Position) *
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="जस्तै: केन्द्रीय संयोजक / महासचिव / प्रवक्ता"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            समिति / विभाग / मोर्चा
            <input
              value={committee}
              onChange={(e) => setCommittee(e.target.value)}
              placeholder="जस्तै: केन्द्रीय समिति / प्रदेश समिति"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            प्रदेश (Province)
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value as NepalProvince | '')}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
            >
              <option value="">केन्द्रीय / उल्लेख नभएको</option>
              {PROVINCE_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            जिल्ला / कार्यक्षेत्र (District / Area)
            <input
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="जस्तै: सर्लाही / काठमाडौं"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            सार्वजनिक सम्पर्क फोन (वैकल्पिक)
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+977-98XXXXXXXX"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            इमेल (वैकल्पिक)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="leader@uprfnepal.org"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            सामाजिक सञ्जाल / Facebook लिंक
            <input
              value={socialUrl}
              onChange={(e) => setSocialUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-semibold text-slate-700">
          संक्षिप्त परिचय र योगदान (Bio / Leadership Summary)
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="नेताको राजनीतिक पृष्ठभूमि, जिम्मेवारी र जनसम्पर्कसम्बन्धी छोटो विवरण..."
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>

        <CmsImagePicker
          label="नेताको तस्बिर (Portrait Photo — अपलोड वा लाइब्रेरीबाट छान्नुहोस्)"
          value={photoUrl}
          onChange={setPhotoUrl}
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={onMediaAdded}
          helperText="वर्गाकार वा पोर्ट्रेट फोटो अपलोड गर्दा सार्वजनिक नेतृत्व खण्डमा स्पष्ट र आकर्षक देखिन्छ।"
        />

        <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-[#B3140A]"
          />
          <span>शीर्ष / मुख्य नेतृत्वका रूपमा चिन्हित गर्नुहोस् (Featured Leadership)</span>
        </label>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162d4a]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{editingId ? 'परिवर्तन सुरक्षित गर्नुहोस्' : 'नेता थप्नुहोस्'}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              रद्द गर्नुहोस्
            </button>
          )}
        </div>

        {(name.trim() || role.trim()) && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              सार्वजनिक कार्ड पूर्वावलोकन (Live Card Preview)
            </p>
            <div className="flex max-w-md items-start gap-4 rounded-xl border border-slate-200 bg-white p-4">
              {previewThumb ? (
                <img
                  src={previewThumb}
                  alt={name.trim() || 'Preview'}
                  className="h-16 w-16 shrink-0 rounded-lg object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-base font-bold text-[#B3140A] border border-slate-200">
                  {getInitials(name)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#B3140A]">
                  {role.trim() || 'पद'}
                  {committee.trim() ? ` · ${committee.trim()}` : ''}
                </p>
                <p className="mt-0.5 text-base font-bold text-slate-900">
                  {name.trim() || 'नेताको नाम'}
                </p>
                {(district.trim() || province) && (
                  <p className="text-xs text-slate-500">
                    {[district.trim(), province].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Saved Leaders Directory inside CMS */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-base font-bold text-slate-900">
              थपिएका नेताहरू ({leaders.length})
            </h4>
            <p className="text-xs text-slate-500">
              क्रम परिवर्तन गर्न तीर बटन प्रयोग गर्नुहोस् र अन्त्यमा Publish Website थिच्नुहोस्।
            </p>
          </div>
          <div className="relative min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="नाम, पद वा जिल्ला खोज्नुहोस्..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        {leaders.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            अहिलेसम्म कुनै नेता थपिएको छैन। माथिको फारामबाट नेतृत्व विवरण थप्नुहोस्।
          </div>
        ) : filteredLeaders.length === 0 ? (
          <p className="text-sm text-slate-500">खोजसँग मिल्ने नेता भेटिएन।</p>
        ) : (
          <div className="space-y-2.5">
            {filteredLeaders.map((leader, idx) => {
              const thumb = resolveLeaderThumb(leader.photoUrl, mediaLibrary);
              return (
                <div
                  key={leader.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={leader.name}
                        className="h-12 w-12 shrink-0 rounded-lg object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-bold text-[#B3140A] border border-slate-200">
                        {getInitials(leader.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-900">{leader.name}</p>
                        {leader.nameEn && (
                          <span className="text-xs text-slate-500">({leader.nameEn})</span>
                        )}
                        {leader.featured && (
                          <Star
                            className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                            aria-label="Featured"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {[leader.role, leader.committee, leader.district, leader.province]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!filterQuery.trim() && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(leader.id, -1)}
                          title="माथि सार्नुहोस्"
                          className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === leaders.length - 1}
                          onClick={() => handleMove(leader.id, 1)}
                          title="तल सार्नुहोस्"
                          className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEdit(leader)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>सम्पादन</span>
                    </button>
                    {confirmDeleteId === leader.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDelete(leader.id)}
                          className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                        >
                          निश्चित हटाउनुहोस्
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                        >
                          रद्द
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(leader.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>हटाउनुहोस्</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
