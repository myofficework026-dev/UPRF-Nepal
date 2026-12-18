import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Globe,
  Layers,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { CONSTITUENT_ORGANIZATIONS } from '../../data/organizationsContent';
import {
  extractCmsMediaId,
  sanitizeSafeUrl,
  type CmsMediaItem,
} from '../../services/cmsMedia';
import type { MovementPoster } from '../MovementsPosterStack';
import type { SocialLinkItem } from '../SocialFollowBar';
import { CmsImagePicker } from './CmsImagePicker';

interface MovementsAndSocialEditorProps {
  posters: MovementPoster[];
  socialLinks: SocialLinkItem[];
  onPostersChange: (next: MovementPoster[]) => void;
  onSocialLinksChange: (next: SocialLinkItem[]) => void;
  creatorUid: string;
  mediaLibrary: CmsMediaItem[];
  onMediaAdded: (item: CmsMediaItem) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const ACCENT_PRESETS: { value: string; label: string }[] = [
  { value: '#b91c1c', label: 'Crimson Red (#b91c1c)' },
  { value: '#991b1b', label: 'Deep Crimson (#991b1b)' },
  { value: '#b45309', label: 'Warm Amber (#b45309)' },
  { value: '#1d4ed8', label: 'Cobalt Blue (#1d4ed8)' },
  { value: '#15803d', label: 'Forest Green (#15803d)' },
  { value: '#7e22ce', label: 'Deep Plum (#7e22ce)' },
];

function resolvePosterThumb(
  rawUrl: string,
  mediaLibrary: CmsMediaItem[]
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const id = extractCmsMediaId(trimmed);
  if (id) {
    return mediaLibrary.find((item) => item.id === id)?.dataUrl ?? '';
  }
  return sanitizeSafeUrl(trimmed, '');
}

export const MovementsAndSocialEditor: React.FC<
  MovementsAndSocialEditorProps
> = ({
  posters,
  socialLinks,
  onPostersChange,
  onSocialLinksChange,
  creatorUid,
  mediaLibrary,
  onMediaAdded,
  onNotify,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState('Social Justice');
  const [categoryNe, setCategoryNe] = useState('सामाजिक न्याय');
  const [title, setTitle] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryNe, setSummaryNe] = useState('');
  const [demand, setDemand] = useState('');
  const [demandNe, setDemandNe] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [accentColor, setAccentColor] = useState('#b91c1c');
  const [targetSlug, setTargetSlug] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCategory('Social Justice');
    setCategoryNe('सामाजिक न्याय');
    setTitle('');
    setTitleNe('');
    setSummary('');
    setSummaryNe('');
    setDemand('');
    setDemandNe('');
    setImageUrl('');
    setImageAlt('');
    setAccentColor('#b91c1c');
    setTargetSlug('');
  };

  const handleSavePoster = () => {
    const cleanTitle = title.trim();
    const cleanTitleNe = titleNe.trim();
    if (!cleanTitle && !cleanTitleNe) {
      onNotify('पोस्टरको शीर्षक (English वा नेपाली) अनिवार्य छ।', 'error');
      return;
    }

    const safeImg = imageUrl.trim() ? sanitizeSafeUrl(imageUrl.trim(), '') : '';

    const record: MovementPoster = {
      id: editingId ?? `poster-${Date.now()}`,
      category: category.trim() || 'Social Justice',
      categoryNe: categoryNe.trim() || category.trim() || 'सामाजिक न्याय',
      title: cleanTitle || cleanTitleNe,
      titleNe: cleanTitleNe || cleanTitle,
      summary: summary.trim() || summaryNe.trim(),
      summaryNe: summaryNe.trim() || summary.trim(),
      demand: demand.trim() || demandNe.trim(),
      demandNe: demandNe.trim() || demand.trim(),
      imageUrl: safeImg,
      imageAlt: imageAlt.trim() || cleanTitle || cleanTitleNe,
      accentColor,
      targetSlug: targetSlug.trim(),
    };

    const nextList = editingId
      ? posters.map((item) => (item.id === editingId ? record : item))
      : [...posters, record];

    onPostersChange(nextList);
    resetForm();
    onNotify(
      editingId
        ? 'आन्दोलन पोस्टर अद्यावधिक भयो। वेबसाइटमा लाइभ गर्न Publish Website थिच्नुहोस्।'
        : 'नयाँ आन्दोलन पोस्टर थपियो। वेबसाइटमा लाइभ गर्न Publish Website थिच्नुहोस्।',
      'success'
    );
  };

  const handleEditPoster = (poster: MovementPoster) => {
    setEditingId(poster.id);
    setCategory(poster.category);
    setCategoryNe(poster.categoryNe);
    setTitle(poster.title);
    setTitleNe(poster.titleNe);
    setSummary(poster.summary);
    setSummaryNe(poster.summaryNe);
    setDemand(poster.demand);
    setDemandNe(poster.demandNe);
    setImageUrl(poster.imageUrl);
    setImageAlt(poster.imageAlt);
    setAccentColor(poster.accentColor || '#b91c1c');
    setTargetSlug(poster.targetSlug || '');
    setConfirmDeleteId(null);
  };

  const handleMovePoster = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= posters.length) return;
    const copy = [...posters];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onPostersChange(copy);
  };

  const handleDeletePoster = (id: string) => {
    onPostersChange(posters.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
    onNotify('पोस्टर हटाइयो। सुरक्षित गर्न Publish Website थिच्नुहोस्।', 'info');
  };

  const updateSocialItem = (
    id: SocialLinkItem['id'],
    patch: Partial<SocialLinkItem>
  ) => {
    onSocialLinksChange(
      socialLinks.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* PART 1: Header "Follow Us" Social Links Editor */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Share2 className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
              <span>
                हेडर &quot;Follow Us&quot; सामाजिक सञ्जाल लिङ्कहरू (Header Social Bar)
              </span>
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              वेबसाइटको शीर्ष पट्टी र मोबाइल मेनुमा देखिने ५ वटै सामाजिक सञ्जाल (Facebook, Instagram, TikTok, YouTube, X) का आधिकारिक लिङ्कहरू यहाँबाट अद्यावधिक वा लुकाउन सक्नुहुन्छ।
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50">
          {socialLinks.map((item) => {
            const isEnabled = item.enabled !== false;
            return (
              <div
                key={item.id}
                className="grid gap-3 p-3.5 sm:grid-cols-12 sm:items-center"
              >
                <div className="flex items-center gap-2.5 sm:col-span-3">
                  <input
                    id={`social-toggle-${item.id}`}
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) =>
                      updateSocialItem(item.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#991b1b] focus:ring-[#991b1b]"
                  />
                  <label
                    htmlFor={`social-toggle-${item.id}`}
                    className="cursor-pointer text-sm font-semibold text-slate-900"
                  >
                    {item.name}
                  </label>
                </div>

                <div className="sm:col-span-9">
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) =>
                      updateSocialItem(item.id, { url: e.target.value })
                    }
                    onBlur={(e) => {
                      const trimmed = e.target.value.trim();
                      if (trimmed) {
                        const safe = sanitizeSafeUrl(trimmed, '');
                        if (safe) updateSocialItem(item.id, { url: safe });
                      }
                    }}
                    placeholder={`https://... (${item.name} Profile URL)`}
                    aria-label={`${item.name} URL`}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#991b1b] focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PART 2: Movements & Issues Poster Stack Editor */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Layers className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
            <span>
              {editingId
                ? 'आन्दोलन पोस्टर सम्पादन (Edit Movement Poster)'
                : 'मुख्य पृष्ठ पोस्टर स्ट्याक — नयाँ पोस्टर थप्नुहोस् (Movements & Issues Posters)'}
            </span>
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            मुख्य पृष्ठको शीर्षक र बटनहरूमुनि देखिने अन्तरक्रियात्मक स्वाइप/ड्र्याग पोस्टर कार्डहरू यहाँबाट थप्नुहोस्, सम्पादन गर्नुहोस् वा क्रम मिलाउनुहोस्।
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            वर्ग / Category (English)
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Social Justice"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            वर्ग / Category (नेपाली)
            <input
              value={categoryNe}
              onChange={(e) => setCategoryNe(e.target.value)}
              placeholder="सामाजिक न्याय"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            शीर्षक / Headline (English) *
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ending Usury & Forged Debt Bonds Across Nepal"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            शीर्षक / Headline (नेपाली) *
            <input
              value={titleNe}
              onChange={(e) => setTitleNe(e.target.value)}
              placeholder="मिटरब्याज र जाली तमसुक विरुद्ध न्याय अभियान"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            संक्षिप्त विवरण / Summary (English)
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="2-3 crisp sentences about the movement..."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            संक्षिप्त विवरण / Summary (नेपाली)
            <textarea
              rows={3}
              value={summaryNe}
              onChange={(e) => setSummaryNe(e.target.value)}
              placeholder="आन्दोलन र मुद्दाको २–३ वाक्यको संक्षिप्त विवरण..."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            मुख्य माग / Core Demand (English)
            <input
              value={demand}
              onChange={(e) => setDemand(e.target.value)}
              placeholder="Cancel forged debt deeds and restore seized land."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            मुख्य माग / Core Demand (नेपाली)
            <input
              value={demandNe}
              onChange={(e) => setDemandNe(e.target.value)}
              placeholder="जाली तमसुक खारेजी र हडपिएको सम्पत्ति फिर्ता।"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            रङ एक्सेंट (Accent Color)
            <select
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-normal"
            >
              {ACCENT_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            Read More लिङ्क लक्ष्य (वैकल्पिक)
            <select
              value={targetSlug}
              onChange={(e) => setTargetSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-normal"
            >
              <option value="">पपअप विवरण खोल्नुहोस् (Poster Modal)</option>
              {CONSTITUENT_ORGANIZATIONS.map((org) => (
                <option key={org.slug} value={org.slug}>
                  {org.shortTag} ({org.slug})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            तस्बिर Alt विवरण (Accessibility)
            <input
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              placeholder="Image description..."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <CmsImagePicker
          label="पोस्टर तस्बिर (Poster Image — Upload or URL)"
          value={imageUrl}
          onChange={setImageUrl}
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={onMediaAdded}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSavePoster}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162d4a]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>
              {editingId ? 'परिवर्तन लागू गर्नुहोस्' : 'पोस्टर थप्नुहोस्'}
            </span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              रद्द गर्नुहोस्
            </button>
          )}
        </div>

        {/* Saved Posters List */}
        <div className="space-y-2.5 border-t border-slate-200 pt-4">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Globe className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>हालका पोस्टरहरू ({posters.length})</span>
          </h4>

          {posters.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
              कुनै पोस्टर बाँकी छैन। माथिको फारामबाट नयाँ पोस्टर थप्नुहोस्।
            </p>
          ) : (
            <div className="space-y-2">
              {posters.map((poster, idx) => {
                const thumb = resolvePosterThumb(poster.imageUrl, mediaLibrary);
                return (
                  <div
                    key={poster.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-md border border-slate-200 object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                          style={{ backgroundColor: poster.accentColor || '#b91c1c' }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#991b1b]">
                          {String(idx + 1).padStart(2, '0')} · {poster.category}
                          {poster.categoryNe ? ` / ${poster.categoryNe}` : ''}
                        </p>
                        <p className="truncate text-sm font-bold text-slate-900">
                          {poster.titleNe || poster.title}
                        </p>
                        {poster.title && poster.titleNe && (
                          <p className="truncate text-xs text-slate-500">
                            {poster.title}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMovePoster(idx, -1)}
                        aria-label="माथि सार्नुहोस्"
                        className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === posters.length - 1}
                        onClick={() => handleMovePoster(idx, 1)}
                        aria-label="तल सार्नुहोस्"
                        className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditPoster(poster)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>सम्पादन</span>
                      </button>

                      {confirmDeleteId === poster.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDeletePoster(poster.id)}
                            className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            निश्चित हटाउनुहोस्
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            रद्द
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(poster.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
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
    </div>
  );
};
