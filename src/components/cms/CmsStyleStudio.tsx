import React from 'react';
import { Eye, EyeOff, Palette, RotateCcw, Type } from 'lucide-react';
import {
  DEFAULT_SITE_THEME,
  HOME_SECTION_OPTIONS,
  SITE_THEME_PRESETS,
  THEME_FONT_OPTIONS,
  getFontStack,
  getPublicThemeCssVars,
  type BorderRadiusPreset,
  type ButtonStylePreset,
  type CardStylePreset,
  type MediaFitPreset,
  type SectionSpacingPreset,
  type SiteThemeConfig,
  type ThemeFontFamily,
} from '../../data/siteTheme';

interface CmsStyleStudioProps {
  theme: SiteThemeConfig;
  onChange: (nextTheme: SiteThemeConfig) => void;
}

const COLOR_FIELDS: {
  key: keyof Pick<
    SiteThemeConfig,
    | 'primaryColor'
    | 'primaryDarkColor'
    | 'accentColor'
    | 'backgroundColor'
    | 'surfaceColor'
    | 'textColor'
    | 'mutedTextColor'
  >;
  label: string;
  hint: string;
}[] = [
  { key: 'primaryColor', label: 'मुख्य ब्रान्ड रङ (Primary)', hint: 'बटन, हेडिङ ट्याग, हाइलाइट' },
  { key: 'primaryDarkColor', label: 'गाढा ब्रान्ड रङ (Header / Hover)', hint: 'नेभिगेसन पट्टी र होभर' },
  { key: 'accentColor', label: 'सहायक रङ (Accent / Gold)', hint: 'ब्याज र मुख्य फोकस चिन्ह' },
  { key: 'backgroundColor', label: 'पृष्ठभूमि रङ (Background)', hint: 'मुख्य पृष्ठ र सेक्सन' },
  { key: 'surfaceColor', label: 'कार्ड / दोस्रो पृष्ठभूमि (Surface)', hint: 'वैकल्पिक खण्ड र कार्ड' },
  { key: 'textColor', label: 'मुख्य अक्षर रङ (Text)', hint: 'शीर्षक र मुख्य अनुच्छेद' },
  { key: 'mutedTextColor', label: 'सहायक अक्षर रङ (Muted Text)', hint: 'विवरण र मितिहरू' },
];

export const CmsStyleStudio: React.FC<CmsStyleStudioProps> = ({
  theme,
  onChange,
}) => {
  const applyPreset = (presetId: string) => {
    const preset = SITE_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...DEFAULT_SITE_THEME,
      ...theme,
      ...preset.theme,
      presetId: preset.id,
    });
  };

  const toggleSection = (sectionId: string) => {
    const exists = theme.hiddenSections.includes(sectionId);
    onChange({
      ...theme,
      hiddenSections: exists
        ? theme.hiddenSections.filter((s) => s !== sectionId)
        : [...theme.hiddenSections, sectionId],
    });
  };

  const previewVars = getPublicThemeCssVars(theme);

  return (
    <div className="space-y-6">
      {/* Presets Row */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Palette className="h-4 w-4 text-[#B3140A]" aria-hidden="true" />
              <span>तयारी थिम र स्टाइल प्रिसेट (One-Click Presets)</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              एक क्लिकमा वेबसाइटको सम्पूर्ण रङ, फन्ट र बनावट छान्नुहोस् वा तल आफ्नै इच्छाअनुसार मिलाउनुहोस्।
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SITE_THEME })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>पूर्वनिर्धारितमा फर्काउनुहोस्</span>
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SITE_THEME_PRESETS.map((preset) => {
            const active = theme.presetId === preset.id;
            const pColor = preset.theme.primaryColor ?? DEFAULT_SITE_THEME.primaryColor;
            const bgColor = preset.theme.backgroundColor ?? DEFAULT_SITE_THEME.backgroundColor;
            const accColor = preset.theme.accentColor ?? DEFAULT_SITE_THEME.accentColor;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-[#1e3a5f] bg-blue-50/40 ring-2 ring-[#1e3a5f]/25'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: pColor }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: accColor }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: bgColor }}
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900">{preset.nameNe}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{preset.descriptionNe}</p>
                </div>
                {active && (
                  <span className="mt-2 inline-block text-[10px] font-bold uppercase tracking-wide text-[#1e3a5f]">
                    सक्रिय थिम
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Colors & Typography Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Colors */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h4 className="text-sm font-bold text-slate-900">रङ नियन्त्रण (Colors)</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {COLOR_FIELDS.map((field) => {
              const val = theme[field.key];
              return (
                <div
                  key={field.key}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`theme-${field.key}`}
                      className="text-xs font-semibold text-slate-800"
                    >
                      {field.label}
                    </label>
                    <input
                      id={`theme-${field.key}`}
                      type="color"
                      value={val}
                      onChange={(e) =>
                        onChange({
                          ...theme,
                          presetId: 'custom',
                          [field.key]: e.target.value,
                        })
                      }
                      className="h-7 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">{field.hint}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => {
                        const v = e.target.value;
                        onChange({
                          ...theme,
                          presetId: 'custom',
                          [field.key]: v,
                        });
                      }}
                      className="w-20 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Typography */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Type className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
            <span>फन्ट, साइज र पठनीयता (Fonts &amp; Sizing)</span>
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              शीर्षक फन्ट (Heading Font)
              <select
                value={theme.headingFont}
                onChange={(e) =>
                  onChange({
                    ...theme,
                    presetId: 'custom',
                    headingFont: e.target.value as ThemeFontFamily,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-medium"
              >
                {THEME_FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.labelNe}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-slate-700">
              अक्षर फन्ट (Body Font)
              <select
                value={theme.bodyFont}
                onChange={(e) =>
                  onChange({
                    ...theme,
                    presetId: 'custom',
                    bodyFont: e.target.value as ThemeFontFamily,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-medium"
              >
                {THEME_FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.labelNe}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <div className="flex justify-between">
                <span>मुख्य अक्षरको साइज (Body Font Size)</span>
                <span className="font-mono text-[#1e3a5f]">{theme.bodyFontSize}px</span>
              </div>
              <input
                type="range"
                min={14}
                max={20}
                step={1}
                value={theme.bodyFontSize}
                onChange={(e) =>
                  onChange({
                    ...theme,
                    bodyFontSize: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1e3a5f]"
              />
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <div className="flex justify-between">
                <span>शीर्षक अनुपात (Heading Scale)</span>
                <span className="font-mono text-[#1e3a5f]">{theme.headingScale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.3}
                step={0.05}
                value={theme.headingScale}
                onChange={(e) =>
                  onChange({
                    ...theme,
                    headingScale: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1e3a5f]"
              />
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <div className="flex justify-between">
                <span>पंक्ति अन्तर (Line Height)</span>
                <span className="font-mono text-[#1e3a5f]">{theme.lineHeight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={1.55}
                max={1.95}
                step={0.05}
                value={theme.lineHeight}
                onChange={(e) =>
                  onChange({
                    ...theme,
                    lineHeight: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1e3a5f]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Component Styles & Layout */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="text-sm font-bold text-slate-900">
          आकार, बटन, कार्ड, तस्बिर फिट र स्पेसिङ (Layout &amp; Component Styles)
        </h4>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-slate-700">
            कुनाको गोलाइ (Border Radius)
            <select
              value={theme.borderRadius}
              onChange={(e) =>
                onChange({
                  ...theme,
                  borderRadius: e.target.value as BorderRadiusPreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="sharp">सिधा कुना (Sharp 4px)</option>
              <option value="rounded">सन्तुलित गोलो (Rounded 10px)</option>
              <option value="soft">नरम ठूलो गोलाइ (Soft 18px)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            बटन शैली (Button Style)
            <select
              value={theme.buttonStyle}
              onChange={(e) =>
                onChange({
                  ...theme,
                  buttonStyle: e.target.value as ButtonStylePreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="solid">भरिएको बटन (Solid)</option>
              <option value="pill">पूर्ण गोलो किनारा (Pill)</option>
              <option value="outline">रेखाचित्र बटन (Outline)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            कार्ड शैली (Card Style)
            <select
              value={theme.cardStyle}
              onChange={(e) =>
                onChange({
                  ...theme,
                  cardStyle: e.target.value as CardStylePreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="bordered">सीमाङ्कित सफा कार्ड (Bordered)</option>
              <option value="elevated">छायाँयुक्त कार्ड (Elevated Shadow)</option>
              <option value="flat">सपाट मिनिमल कार्ड (Flat)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            खण्ड बीचको खाली ठाउँ (Section Spacing)
            <select
              value={theme.sectionSpacing}
              onChange={(e) =>
                onChange({
                  ...theme,
                  sectionSpacing: e.target.value as SectionSpacingPreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="compact">संक्षिप्त (Compact)</option>
              <option value="normal">मानक (Normal)</option>
              <option value="spacious">फराकिलो (Spacious)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            मुख्य ब्यानर तस्बिर फिट (Hero Image Fit)
            <select
              value={theme.heroImageFit}
              onChange={(e) =>
                onChange({
                  ...theme,
                  heroImageFit: e.target.value as MediaFitPreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="cover">पूरा फ्रेम भरिने (Cover)</option>
              <option value="contain">तस्बिर नकाटिने (Contain)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-slate-700">
            हाम्रो परिचय तस्बिर फिट (About Image Fit)
            <select
              value={theme.aboutImageFit}
              onChange={(e) =>
                onChange({
                  ...theme,
                  aboutImageFit: e.target.value as MediaFitPreset,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            >
              <option value="contain">पूरा प्रतीक चिन्ह देखिने (Contain)</option>
              <option value="cover">फ्रेम भरिने (Cover)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Section Visibility */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="text-sm font-bold text-slate-900">
          मुख्य पृष्ठका खण्डहरू देखाउने / लुकाउने (Section Visibility)
        </h4>
        <p className="mt-0.5 text-xs text-slate-500">
          कुन–कुन खण्ड सार्वजनिक मुख्य पृष्ठमा देखाउने हो यहाँबाट अन/अफ गर्नुहोस्।
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_SECTION_OPTIONS.map((sec) => {
            const isHidden = theme.hiddenSections.includes(sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => toggleSection(sec.id)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  isHidden
                    ? 'border-slate-200 bg-slate-100 text-slate-400'
                    : 'border-emerald-200 bg-emerald-50/50 text-slate-800'
                }`}
              >
                <span>{sec.labelNe}</span>
                {isHidden ? (
                  <EyeOff className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
          Live Theme Preview (तत्काल दृश्य पूर्वावलोकन)
        </p>
        <div
          className="overflow-hidden border border-slate-200 p-6 transition-all"
          style={{
            ...previewVars,
            borderRadius: previewVars['--uprf-radius' as keyof React.CSSProperties] as string,
          }}
        >
          <div
            className="mb-4 flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-white"
            style={{
              backgroundColor: theme.primaryDarkColor,
              borderRadius: previewVars['--uprf-radius' as keyof React.CSSProperties] as string,
            }}
          >
            <span>संयुक्त जनअधिकार मोर्चा, नेपाल</span>
            <span style={{ color: theme.accentColor }}>आधिकारिक पोर्टल</span>
          </div>

          <div
            className="p-5"
            style={{
              backgroundColor: theme.surfaceColor,
              borderRadius: previewVars['--uprf-radius' as keyof React.CSSProperties] as string,
              border:
                theme.cardStyle === 'bordered'
                  ? '1px solid rgba(0,0,0,0.12)'
                  : 'none',
              boxShadow:
                theme.cardStyle === 'elevated'
                  ? '0 10px 25px -5px rgba(0,0,0,0.12)'
                  : 'none',
            }}
          >
            <p
              className="text-xs font-bold uppercase tracking-wide"
              style={{ color: theme.primaryColor }}
            >
              हाम्रो परिचय · पूर्वावलोकन
            </p>
            <h5
              className="mt-1.5 font-bold"
              style={{
                fontFamily: getFontStack(theme.headingFont),
                fontSize: `${Math.round(22 * theme.headingScale)}px`,
                color: theme.textColor,
              }}
            >
              जनअधिकार, सामाजिक न्याय र श्रमजीवी मुक्तिको एकीकृत अभियान
            </h5>
            <p
              className="mt-2"
              style={{
                fontFamily: getFontStack(theme.bodyFont),
                fontSize: `${theme.bodyFontSize}px`,
                lineHeight: theme.lineHeight,
                color: theme.mutedTextColor,
              }}
            >
              यस पूर्वावलोकनले तपाईंले छान्नुभएको फन्ट ({theme.headingFont} / {theme.bodyFont}), साइज ({theme.bodyFontSize}px), रङ र बटन/कार्ड शैली वेबसाइटमा कस्तो देखिन्छ भनेर देखाउँछ।
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <span
                className="inline-flex items-center px-4 py-2 text-xs font-semibold"
                style={{
                  borderRadius:
                    theme.buttonStyle === 'pill'
                      ? '9999px'
                      : (previewVars['--uprf-radius' as keyof React.CSSProperties] as string),
                  backgroundColor:
                    theme.buttonStyle === 'outline' ? 'transparent' : theme.primaryColor,
                  color: theme.buttonStyle === 'outline' ? theme.primaryColor : '#ffffff',
                  border: `1.5px solid ${theme.primaryColor}`,
                }}
              >
                मुख्य कार्य बटन
              </span>
              <span
                className="inline-flex items-center border px-4 py-2 text-xs font-semibold"
                style={{
                  borderRadius:
                    theme.buttonStyle === 'pill'
                      ? '9999px'
                      : (previewVars['--uprf-radius' as keyof React.CSSProperties] as string),
                  borderColor: theme.textColor,
                  color: theme.textColor,
                }}
              >
                सहायक बटन
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
