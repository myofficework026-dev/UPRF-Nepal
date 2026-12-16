import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { HomepageContentConfig } from '../../data/homepageContent';
import type { ConstituentOrganization } from '../../data/organizationsContent';
import {
  PROVINCE_ORDER,
  type DistrictDirectoryEntry,
  type IdeologyContent,
  type NepalProvince,
} from '../../data/publicContent';
import type { CmsMediaItem } from '../../services/cmsMedia';
import { CmsImagePicker } from './CmsImagePicker';

interface MediaContextProps {
  creatorUid: string;
  mediaLibrary: CmsMediaItem[];
  onMediaAdded: (item: CmsMediaItem) => void;
}

/* 1. Identity, Navigation, Hero & Footer Visual Editor */
export const IdentityHeroEditor: React.FC<
  {
    homepage: HomepageContentConfig;
    onChange: (next: HomepageContentConfig) => void;
  } & MediaContextProps
> = ({
  homepage,
  onChange,
  creatorUid,
  mediaLibrary,
  onMediaAdded,
}) => {
  const org = homepage.organization;
  const hero = homepage.hero;
  const nav = homepage.navigation;
  const footer = homepage.footer;

  const setOrg = (patch: Partial<typeof org>) =>
    onChange({ ...homepage, organization: { ...org, ...patch } });
  const setHero = (patch: Partial<typeof hero>) =>
    onChange({ ...homepage, hero: { ...hero, ...patch } });
  const setNav = (patch: Partial<typeof nav>) =>
    onChange({ ...homepage, navigation: { ...nav, ...patch } });
  const setFooter = (patch: Partial<typeof footer>) =>
    onChange({ ...homepage, footer: { ...footer, ...patch } });

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          संगठन परिचय र मुख्य ब्यानर (Website Identity &amp; Hero)
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            नेपाली नाम
            <input
              value={org.nameNe}
              onChange={(e) => setOrg({ nameNe: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            English Name
            <input
              value={org.nameEn}
              onChange={(e) => setOrg({ nameEn: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            छोटो पहिचान (Short Mark)
            <input
              value={org.shortMark}
              onChange={(e) => setOrg({ shortMark: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            Hero Kicker
            <input
              value={hero.kicker}
              onChange={(e) => setHero({ kicker: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक (Hero Headline)
          <input
            value={org.heroHeadline}
            onChange={(e) => setOrg({ heroHeadline: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-semibold"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            प्रारम्भिक परिचय (Intro Lead)
            <textarea
              rows={3}
              value={org.introLead}
              onChange={(e) => setOrg({ introLead: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            दोस्रो परिचय पंक्ति (Intro Secondary)
            <textarea
              rows={3}
              value={org.introSecondary}
              onChange={(e) => setOrg({ introSecondary: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            प्राथमिक बटन (Primary CTA)
            <input
              value={hero.primaryCta}
              onChange={(e) => setHero({ primaryCta: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            दोस्रो बटन (Secondary CTA)
            <input
              value={hero.secondaryCta}
              onChange={(e) => setHero({ secondaryCta: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>
      </div>

      {/* Images Management */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          लोगो र मुख्य पृष्ठका तस्बिरहरू (Site Images &amp; Banners)
        </h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <CmsImagePicker
            label="आधिकारिक लोगो (Official Logo)"
            value={org.logoSrc}
            onChange={(logoSrc) => setOrg({ logoSrc })}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={onMediaAdded}
          />
          <CmsImagePicker
            label="मुख्य ब्यानर तस्बिर (Hero Banner Image)"
            value={org.heroImageSrc}
            onChange={(heroImageSrc) => setOrg({ heroImageSrc })}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={onMediaAdded}
          />
          <CmsImagePicker
            label="हाम्रो परिचय तस्बिर (About Us Graphic)"
            value={org.aboutImageSrc}
            onChange={(aboutImageSrc) => setOrg({ aboutImageSrc })}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={onMediaAdded}
          />
          <CmsImagePicker
            label="गतिविधि खण्ड तस्बिर (Activities Image)"
            value={org.activitiesImageSrc}
            onChange={(activitiesImageSrc) => setOrg({ activitiesImageSrc })}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={onMediaAdded}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            Hero Image Caption / Alt Text
            <input
              value={org.heroImageAlt}
              onChange={(e) => setOrg({ heroImageAlt: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            About Image Alt Text
            <input
              value={org.aboutImageAlt}
              onChange={(e) => setOrg({ aboutImageAlt: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
            />
          </label>
        </div>
      </div>

      {/* Navigation & Footer */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          नेभिगेसन र फुटर (Navigation Labels &amp; Footer)
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            परिचय लिंक
            <input
              value={nav.about}
              onChange={(e) => setNav({ about: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            उद्देश्य लिंक
            <input
              value={nav.objectives}
              onChange={(e) => setNav({ objectives: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            गतिविधि लिंक
            <input
              value={nav.activities}
              onChange={(e) => setNav({ activities: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            सम्पर्क लिंक
            <input
              value={nav.contact}
              onChange={(e) => setNav({ contact: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            कर्मचारी लगइन लेबल
            <input
              value={nav.staffLogin}
              onChange={(e) => setNav({ staffLogin: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            ड्यासबोर्ड बटन लेबल
            <input
              value={nav.openDashboard}
              onChange={(e) => setNav({ openDashboard: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            फुटर नारा / विवरण (Footer Tagline)
            <input
              value={footer.tagline}
              onChange={(e) => setFooter({ tagline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            सर्वाधिकार पंक्ति (Copyright)
            <input
              value={footer.copyright}
              onChange={(e) => setFooter({ copyright: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

/* 2. About Us Visual Editor */
export const AboutVisualEditor: React.FC<{
  about: HomepageContentConfig['about'];
  onChange: (next: HomepageContentConfig['about']) => void;
}> = ({ about, onChange }) => {
  const updateParagraph = (idx: number, val: string) => {
    const next = [...about.paragraphs];
    next[idx] = val;
    onChange({ ...about, paragraphs: next });
  };
  const addParagraph = () =>
    onChange({ ...about, paragraphs: [...about.paragraphs, ''] });
  const removeParagraph = (idx: number) =>
    onChange({
      ...about,
      paragraphs: about.paragraphs.filter((_, i) => i !== idx),
    });

  const updatePillar = (
    idx: number,
    patch: Partial<{ title: string; detail: string }>
  ) => {
    const next = about.pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onChange({ ...about, pillars: next });
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">
        हाम्रो परिचय (About Us Visual Editor)
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          Kicker
          <input
            value={about.kicker}
            onChange={(e) => onChange({ ...about, kicker: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक (Heading)
          <input
            value={about.heading}
            onChange={(e) => onChange({ ...about, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            परिचय अनुच्छेदहरू ({about.paragraphs.length})
          </span>
          <button
            type="button"
            onClick={addParagraph}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>अनुच्छेद थप्नुहोस्</span>
          </button>
        </div>

        {about.paragraphs.map((para, idx) => (
          <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                अनुच्छेद #{idx + 1}
              </span>
              {about.paragraphs.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeParagraph(idx)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>हटाउनुहोस्</span>
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={para}
              onChange={(e) => updateParagraph(idx, e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm"
            />
          </div>
        ))}
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            मुख्य आधारस्तम्भहरू (Pillars)
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...about,
                pillars: [...about.pillars, { title: '', detail: '' }],
              })
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>स्तम्भ थप्नुहोस्</span>
          </button>
        </div>

        {about.pillars.map((pillar, idx) => (
          <div key={idx} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
            <input
              value={pillar.title}
              onChange={(e) => updatePillar(idx, { title: e.target.value })}
              placeholder="शीर्षक"
              className="rounded-md border border-slate-300 p-2 text-sm font-semibold sm:col-span-4"
            />
            <input
              value={pillar.detail}
              onChange={(e) => updatePillar(idx, { detail: e.target.value })}
              placeholder="संक्षिप्त विवरण"
              className="rounded-md border border-slate-300 p-2 text-sm sm:col-span-7"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...about,
                  pillars: about.pillars.filter((_, i) => i !== idx),
                })
              }
              className="inline-flex items-center justify-center rounded-md border border-red-200 px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 sm:col-span-1"
              title="हटाउनुहोस्"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 3. Objectives Visual Editor */
export const ObjectivesVisualEditor: React.FC<{
  objectives: HomepageContentConfig['objectives'];
  onChange: (next: HomepageContentConfig['objectives']) => void;
}> = ({ objectives, onChange }) => {
  const updateItem = (
    idx: number,
    patch: Partial<HomepageContentConfig['objectives']['items'][number]>
  ) => {
    onChange({
      ...objectives,
      items: objectives.items.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">
          हाम्रा उद्देश्यहरू (Objectives Visual Editor)
        </h3>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...objectives,
              items: [
                ...objectives.items,
                {
                  number: `०${objectives.items.length + 1}`,
                  title: 'नयाँ उद्देश्य',
                  subtitle: '',
                  description: '',
                },
              ],
            })
          }
          className="inline-flex items-center gap-1 rounded-md bg-[#1e3a5f] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>उद्देश्य थप्नुहोस्</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          Kicker
          <input
            value={objectives.kicker}
            onChange={(e) => onChange({ ...objectives, kicker: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक
          <input
            value={objectives.heading}
            onChange={(e) => onChange({ ...objectives, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
      </div>
      <label className="block space-y-1 text-xs font-semibold text-slate-700">
        संक्षिप्त परिचय (Lead)
        <textarea
          rows={2}
          value={objectives.lead}
          onChange={(e) => onChange({ ...objectives, lead: e.target.value })}
          className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
        />
      </label>

      <div className="space-y-3">
        {objectives.items.map((item, idx) => (
          <div key={idx} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                उद्देश्य कार्ड #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...objectives,
                    items: objectives.items.filter((_, i) => i !== idx),
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>हटाउनुहोस्</span>
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                value={item.number}
                onChange={(e) => updateItem(idx, { number: e.target.value })}
                placeholder="०१"
                className="rounded-md border border-slate-300 bg-white p-2 text-sm font-mono"
              />
              <input
                value={item.title}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="शीर्षक"
                className="rounded-md border border-slate-300 bg-white p-2 text-sm font-semibold sm:col-span-2"
              />
              <input
                value={item.subtitle}
                onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                placeholder="उपशीर्षक"
                className="rounded-md border border-slate-300 bg-white p-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={item.description}
              onChange={(e) => updateItem(idx, { description: e.target.value })}
              placeholder="विवरण"
              className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* 4. Activities Visual Editor */
export const ActivitiesVisualEditor: React.FC<{
  activities: HomepageContentConfig['activities'];
  onChange: (next: HomepageContentConfig['activities']) => void;
}> = ({ activities, onChange }) => {
  const updateItem = (
    idx: number,
    patch: Partial<HomepageContentConfig['activities']['items'][number]>
  ) => {
    onChange({
      ...activities,
      items: activities.items.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">
          गतिविधि तथा अभियानहरू (Activities Visual Editor)
        </h3>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...activities,
              items: [
                ...activities.items,
                {
                  id: `act-${Date.now()}`,
                  category: 'campaign',
                  categoryLabel: 'अभियान',
                  title: 'नयाँ गतिविधि',
                  summary: '',
                  schedulePlaceholder: 'मिति: अद्यावधिक गरिने',
                  locationPlaceholder: 'स्थान: सम्बन्धित जिल्ला',
                  editableNote: '',
                },
              ],
            })
          }
          className="inline-flex items-center gap-1 rounded-md bg-[#1e3a5f] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>गतिविधि थप्नुहोस्</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          Kicker
          <input
            value={activities.kicker}
            onChange={(e) => onChange({ ...activities, kicker: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक
          <input
            value={activities.heading}
            onChange={(e) => onChange({ ...activities, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs font-semibold text-slate-700">
        संक्षिप्त परिचय (Lead)
        <textarea
          rows={2}
          value={activities.lead}
          onChange={(e) => onChange({ ...activities, lead: e.target.value })}
          className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
        />
      </label>

      <div className="space-y-3">
        {activities.items.map((item, idx) => (
          <div key={item.id || idx} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                गतिविधि #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...activities,
                    items: activities.items.filter((_, i) => i !== idx),
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>हटाउनुहोस्</span>
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <select
                value={item.category}
                onChange={(e) =>
                  updateItem(idx, {
                    category: e.target.value as 'campaign' | 'program' | 'legal_aid',
                  })
                }
                className="rounded-md border border-slate-300 bg-white p-2 text-sm"
              >
                <option value="campaign">अभियान (Campaign)</option>
                <option value="program">जनकार्यक्रम (Program)</option>
                <option value="legal_aid">न्यायिक सहजीकरण (Legal Aid)</option>
              </select>
              <input
                value={item.categoryLabel}
                onChange={(e) => updateItem(idx, { categoryLabel: e.target.value })}
                placeholder="ट्याग लेबल"
                className="rounded-md border border-slate-300 bg-white p-2 text-sm"
              />
              <input
                value={item.title}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="शीर्षक"
                className="rounded-md border border-slate-300 bg-white p-2 text-sm font-semibold"
              />
            </div>
            <textarea
              rows={2}
              value={item.summary}
              onChange={(e) => updateItem(idx, { summary: e.target.value })}
              placeholder="सारांश विवरण"
              className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={item.schedulePlaceholder}
                onChange={(e) =>
                  updateItem(idx, { schedulePlaceholder: e.target.value })
                }
                placeholder="समय / मिति"
                className="rounded-md border border-slate-300 bg-white p-2 text-xs"
              />
              <input
                value={item.locationPlaceholder}
                onChange={(e) =>
                  updateItem(idx, { locationPlaceholder: e.target.value })
                }
                placeholder="स्थान"
                className="rounded-md border border-slate-300 bg-white p-2 text-xs"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 5. Contact & Social Visual Editor */
export const ContactVisualEditor: React.FC<{
  contact: HomepageContentConfig['contact'];
  onChange: (next: HomepageContentConfig['contact']) => void;
}> = ({ contact, onChange }) => {
  const updateInfo = (
    idx: number,
    patch: Partial<HomepageContentConfig['contact']['infoItems'][number]>
  ) => {
    onChange({
      ...contact,
      infoItems: contact.infoItems.map((it, i) =>
        i === idx ? { ...it, ...patch } : it
      ),
    });
  };
  const updateSocial = (
    idx: number,
    patch: Partial<HomepageContentConfig['contact']['socialLinks'][number]>
  ) => {
    onChange({
      ...contact,
      socialLinks: contact.socialLinks.map((it, i) =>
        i === idx ? { ...it, ...patch } : it
      ),
    });
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">
        सम्पर्क विवरण तथा सामाजिक सञ्जाल (Contact &amp; Socials)
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          Kicker
          <input
            value={contact.kicker}
            onChange={(e) => onChange({ ...contact, kicker: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक
          <input
            value={contact.heading}
            onChange={(e) => onChange({ ...contact, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs font-semibold text-slate-700">
        परिचय विवरण
        <textarea
          rows={2}
          value={contact.lead}
          onChange={(e) => onChange({ ...contact, lead: e.target.value })}
          className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-800">कार्यालय सम्पर्क विवरण</p>
        {contact.infoItems.map((item, idx) => (
          <div key={item.id} className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
            <input
              value={item.label}
              onChange={(e) => updateInfo(idx, { label: e.target.value })}
              placeholder="शीर्षक"
              className="rounded-md border border-slate-300 bg-white p-2 text-xs font-semibold"
            />
            <input
              value={item.value}
              onChange={(e) => updateInfo(idx, { value: e.target.value })}
              placeholder="मान"
              className="rounded-md border border-slate-300 bg-white p-2 text-sm"
            />
            <input
              value={item.placeholderNote}
              onChange={(e) => updateInfo(idx, { placeholderNote: e.target.value })}
              placeholder="टिप्पणी"
              className="rounded-md border border-slate-300 bg-white p-2 text-xs"
            />
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-800">वेबसाइट तथा सामाजिक सञ्जाल लिंक</p>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...contact,
                socialLinks: [
                  ...contact.socialLinks,
                  {
                    id: `soc-${Date.now()}`,
                    label: 'नयाँ माध्यम',
                    value: '',
                    placeholderNote: '',
                    href: '',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>लिंक थप्नुहोस्</span>
          </button>
        </div>

        {contact.socialLinks.map((soc, idx) => (
          <div key={soc.id} className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12">
            <input
              value={soc.label}
              onChange={(e) => updateSocial(idx, { label: e.target.value })}
              placeholder="माध्यम नाम"
              className="rounded-md border border-slate-300 bg-white p-2 text-xs font-semibold sm:col-span-3"
            />
            <input
              value={soc.value}
              onChange={(e) => updateSocial(idx, { value: e.target.value })}
              placeholder="प्रदर्शन नाम"
              className="rounded-md border border-slate-300 bg-white p-2 text-xs sm:col-span-4"
            />
            <input
              value={soc.href || ''}
              onChange={(e) => updateSocial(idx, { href: e.target.value })}
              placeholder="https://..."
              className="rounded-md border border-slate-300 bg-white p-2 text-xs sm:col-span-4"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...contact,
                  socialLinks: contact.socialLinks.filter((_, i) => i !== idx),
                })
              }
              className="inline-flex items-center justify-center rounded-md border border-red-200 bg-white px-2 py-2 text-xs text-red-700 sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 6. Organizations Visual Editor */
export const OrganizationVisualEditor: React.FC<
  {
    organizations: ConstituentOrganization[];
    selectedIndex: number;
    onSelectIndex: (idx: number) => void;
    onChange: (next: ConstituentOrganization[]) => void;
  } & MediaContextProps
> = ({
  organizations,
  selectedIndex,
  onSelectIndex,
  onChange,
  creatorUid,
  mediaLibrary,
  onMediaAdded,
}) => {
  const org = organizations[selectedIndex] ?? organizations[0];
  if (!org) return null;

  const updateOrg = (patch: Partial<ConstituentOrganization>) => {
    onChange(
      organizations.map((o, i) => (i === selectedIndex ? { ...o, ...patch } : o))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {organizations.map((item, idx) => (
          <button
            key={item.slug}
            type="button"
            onClick={() => onSelectIndex(idx)}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              selectedIndex === idx
                ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900">{org.name}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            संगठन नाम (नेपाली)
            <input
              value={org.name}
              onChange={(e) => updateOrg({ name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            English Subtitle
            <input
              value={org.englishSubtitle}
              onChange={(e) => updateOrg({ englishSubtitle: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            ट्याग (Short Tag)
            <input
              value={org.shortTag}
              onChange={(e) => updateOrg({ shortTag: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            आधिकारिक Facebook URL
            <input
              value={org.facebookUrl}
              onChange={(e) => updateOrg({ facebookUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>
        </div>

        <CmsImagePicker
          label="संगठन ब्यानर / कार्ड तस्बिर (Organization Banner Image)"
          value={org.bannerImageSrc}
          onChange={(bannerImageSrc) => updateOrg({ bannerImageSrc })}
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={onMediaAdded}
        />

        <label className="block space-y-1 text-xs font-semibold text-slate-700">
          प्रमुख परिचय (Intro Lead)
          <textarea
            rows={3}
            value={org.introLead}
            onChange={(e) => updateOrg({ introLead: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              विस्तृत परिचय अनुच्छेदहरू
            </span>
            <button
              type="button"
              onClick={() =>
                updateOrg({ introDetails: [...org.introDetails, ''] })
              }
              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>थप्नुहोस्</span>
            </button>
          </div>
          {org.introDetails.map((para, idx) => (
            <div key={idx} className="flex gap-2">
              <textarea
                rows={2}
                value={para}
                onChange={(e) =>
                  updateOrg({
                    introDetails: org.introDetails.map((p, i) =>
                      i === idx ? e.target.value : p
                    ),
                  })
                }
                className="flex-1 rounded-lg border border-slate-300 p-2 text-sm"
              />
              {org.introDetails.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    updateOrg({
                      introDetails: org.introDetails.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg border border-red-200 px-2.5 text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Campaigns */}
        <div className="space-y-2 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              संगठनका अभियानहरू ({org.campaigns.length})
            </span>
            <button
              type="button"
              onClick={() =>
                updateOrg({
                  campaigns: [
                    ...org.campaigns,
                    {
                      id: `cmp-${Date.now()}`,
                      categoryLabel: 'अभियान',
                      title: 'नयाँ अभियान',
                      summary: '',
                      schedulePlaceholder: 'मिति: अद्यावधिक गरिने',
                      locationPlaceholder: 'स्थान: सम्बन्धित जिल्ला',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded bg-[#1e3a5f] px-2.5 py-1 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>अभियान थप्नुहोस्</span>
            </button>
          </div>

          {org.campaigns.map((camp, idx) => (
            <div key={camp.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={camp.title}
                  onChange={(e) =>
                    updateOrg({
                      campaigns: org.campaigns.map((c, i) =>
                        i === idx ? { ...c, title: e.target.value } : c
                      ),
                    })
                  }
                  className="flex-1 rounded border border-slate-300 bg-white p-2 text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateOrg({
                      campaigns: org.campaigns.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded border border-red-200 bg-white px-2.5 py-2 text-xs text-red-700"
                >
                  हटाउनुहोस्
                </button>
              </div>
              <textarea
                rows={2}
                value={camp.summary}
                onChange={(e) =>
                  updateOrg({
                    campaigns: org.campaigns.map((c, i) =>
                      i === idx ? { ...c, summary: e.target.value } : c
                    ),
                  })
                }
                className="w-full rounded border border-slate-300 bg-white p-2 text-xs"
              />
            </div>
          ))}
        </div>

        {/* Contact Info */}
        <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            कार्यालय स्थान
            <input
              value={org.contactPlaceholder.office}
              onChange={(e) =>
                updateOrg({
                  contactPlaceholder: {
                    ...org.contactPlaceholder,
                    office: e.target.value,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 p-2 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            सम्पर्क सचिवालय
            <input
              value={org.contactPlaceholder.coordinator}
              onChange={(e) =>
                updateOrg({
                  contactPlaceholder: {
                    ...org.contactPlaceholder,
                    coordinator: e.target.value,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 p-2 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            प्रत्यक्ष सम्पर्क माध्यम
            <input
              value={org.contactPlaceholder.emailOrPhone}
              onChange={(e) =>
                updateOrg({
                  contactPlaceholder: {
                    ...org.contactPlaceholder,
                    emailOrPhone: e.target.value,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 p-2 text-xs"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

/* 7. Ideology Visual Editor */
export const IdeologyVisualEditor: React.FC<{
  ideology: IdeologyContent;
  onChange: (next: IdeologyContent) => void;
}> = ({ ideology, onChange }) => {
  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">
        वैचारिक दृष्टिकोण तथा घोषणापत्र (Ideology &amp; Manifesto)
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          Kicker
          <input
            value={ideology.kicker}
            onChange={(e) => onChange({ ...ideology, kicker: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          मुख्य शीर्षक
          <input
            value={ideology.heading}
            onChange={(e) => onChange({ ...ideology, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs font-semibold text-slate-700">
        प्रस्तावना (Lead)
        <textarea
          rows={2}
          value={ideology.lead}
          onChange={(e) => onChange({ ...ideology, lead: e.target.value })}
          className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
        />
      </label>

      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-800">
            घोषणापत्र शीर्षक र अनुच्छेदहरू
          </label>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...ideology,
                manifestoParagraphs: [...ideology.manifestoParagraphs, ''],
              })
            }
            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>अनुच्छेद थप्नुहोस्</span>
          </button>
        </div>
        <input
          value={ideology.manifestoTitle}
          onChange={(e) => onChange({ ...ideology, manifestoTitle: e.target.value })}
          className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-semibold"
        />
        {ideology.manifestoParagraphs.map((para, idx) => (
          <div key={idx} className="flex gap-2">
            <textarea
              rows={2}
              value={para}
              onChange={(e) =>
                onChange({
                  ...ideology,
                  manifestoParagraphs: ideology.manifestoParagraphs.map((p, i) =>
                    i === idx ? e.target.value : p
                  ),
                })
              }
              className="flex-1 rounded-lg border border-slate-300 p-2 text-sm"
            />
            {ideology.manifestoParagraphs.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...ideology,
                    manifestoParagraphs: ideology.manifestoParagraphs.filter(
                      (_, i) => i !== idx
                    ),
                  })
                }
                className="rounded-lg border border-red-200 px-2.5 text-red-700"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Principles */}
      <div className="space-y-2 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            आधारभूत सिद्धान्तहरू ({ideology.principles.length})
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...ideology,
                principles: [
                  ...ideology.principles,
                  { id: `pr-${Date.now()}`, title: '', detail: '' },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>सिद्धान्त थप्नुहोस्</span>
          </button>
        </div>
        {ideology.principles.map((pr, idx) => (
          <div key={pr.id || idx} className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12">
            <input
              value={pr.title}
              onChange={(e) =>
                onChange({
                  ...ideology,
                  principles: ideology.principles.map((x, i) =>
                    i === idx ? { ...x, title: e.target.value } : x
                  ),
                })
              }
              placeholder="सिद्धान्त"
              className="rounded border border-slate-300 bg-white p-2 text-sm font-semibold sm:col-span-4"
            />
            <input
              value={pr.detail}
              onChange={(e) =>
                onChange({
                  ...ideology,
                  principles: ideology.principles.map((x, i) =>
                    i === idx ? { ...x, detail: e.target.value } : x
                  ),
                })
              }
              placeholder="विवरण"
              className="rounded border border-slate-300 bg-white p-2 text-sm sm:col-span-7"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...ideology,
                  principles: ideology.principles.filter((_, i) => i !== idx),
                })
              }
              className="inline-flex items-center justify-center rounded border border-red-200 bg-white p-2 text-red-700 sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 8. District Directory Visual Editor */
export const DirectoryVisualEditor: React.FC<{
  directory: DistrictDirectoryEntry[];
  onChange: (next: DistrictDirectoryEntry[]) => void;
}> = ({ directory, onChange }) => {
  const [filter, setFilter] = useState('');
  const filtered = directory.filter(
    (d) =>
      !filter.trim() ||
      d.districtNe.toLowerCase().includes(filter.toLowerCase()) ||
      d.districtEn.toLowerCase().includes(filter.toLowerCase()) ||
      d.province.toLowerCase().includes(filter.toLowerCase())
  );

  const updateEntry = (id: string, patch: Partial<DistrictDirectoryEntry>) => {
    onChange(directory.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-900">
          जिल्ला समन्वय निर्देशिका ({directory.length})
        </h3>
        <div className="flex items-center gap-2">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="जिल्ला वा प्रदेश खोज्नुहोस्..."
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={() =>
              onChange([
                {
                  id: `d-${Date.now()}`,
                  districtNe: 'नयाँ जिल्ला',
                  districtEn: 'New District',
                  province: 'बगमती',
                  coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत',
                  contact: '',
                },
                ...directory,
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#1e3a5f] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>जिल्ला थप्नुहोस्</span>
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
        {filtered.map((entry) => (
          <div
            key={entry.id}
            className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
          >
            <input
              value={entry.districtNe}
              onChange={(e) => updateEntry(entry.id, { districtNe: e.target.value })}
              placeholder="नेपाली नाम"
              className="rounded border border-slate-300 bg-white p-2 text-xs font-semibold sm:col-span-2"
            />
            <input
              value={entry.districtEn}
              onChange={(e) => updateEntry(entry.id, { districtEn: e.target.value })}
              placeholder="English"
              className="rounded border border-slate-300 bg-white p-2 text-xs sm:col-span-2"
            />
            <select
              value={entry.province}
              onChange={(e) =>
                updateEntry(entry.id, { province: e.target.value as NepalProvince })
              }
              className="rounded border border-slate-300 bg-white p-2 text-xs sm:col-span-2"
            >
              {PROVINCE_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              value={entry.coordinationNote}
              onChange={(e) =>
                updateEntry(entry.id, { coordinationNote: e.target.value })
              }
              placeholder="समन्वय टिप्पणी"
              className="rounded border border-slate-300 bg-white p-2 text-xs sm:col-span-3"
            />
            <input
              value={entry.contact}
              onChange={(e) => updateEntry(entry.id, { contact: e.target.value })}
              placeholder="सम्पर्क नम्बर / इमेल"
              className="rounded border border-slate-300 bg-white p-2 text-xs sm:col-span-2"
            />
            <button
              type="button"
              onClick={() => onChange(directory.filter((d) => d.id !== entry.id))}
              className="inline-flex items-center justify-center rounded border border-red-200 bg-white p-2 text-xs text-red-700 sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
