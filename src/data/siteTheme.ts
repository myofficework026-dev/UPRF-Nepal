import type React from 'react';

export type ThemeFontFamily =
  | 'Noto Sans Devanagari'
  | 'Noto Serif Devanagari'
  | 'Tiro Devanagari Sanskrit'
  | 'Mukta'
  | 'Playfair Display'
  | 'Plus Jakarta Sans';

export type BorderRadiusPreset = 'sharp' | 'rounded' | 'soft';
export type ButtonStylePreset = 'solid' | 'pill' | 'outline';
export type CardStylePreset = 'bordered' | 'elevated' | 'flat';
export type MediaFitPreset = 'cover' | 'contain';
export type SectionSpacingPreset = 'compact' | 'normal' | 'spacious';

export interface SiteThemeConfig {
  presetId: string;
  primaryColor: string;
  primaryDarkColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  headingFont: ThemeFontFamily;
  bodyFont: ThemeFontFamily;
  headingScale: number;
  bodyFontSize: number;
  lineHeight: number;
  borderRadius: BorderRadiusPreset;
  buttonStyle: ButtonStylePreset;
  cardStyle: CardStylePreset;
  heroImageFit: MediaFitPreset;
  aboutImageFit: MediaFitPreset;
  sectionSpacing: SectionSpacingPreset;
  hiddenSections: string[];
}

export const THEME_FONT_OPTIONS: {
  id: ThemeFontFamily;
  label: string;
  labelNe: string;
  stack: string;
}[] = [
  {
    id: 'Noto Sans Devanagari',
    label: 'Noto Sans Devanagari (Modern Clean)',
    labelNe: 'Noto Sans Devanagari (आधुनिक र स्पष्ट)',
    stack: "'Noto Sans Devanagari', 'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'Mukta',
    label: 'Mukta (Contemporary Editorial)',
    labelNe: 'Mukta (समसामयिक सम्पादकीय)',
    stack: "'Mukta', 'Noto Sans Devanagari', system-ui, sans-serif",
  },
  {
    id: 'Noto Serif Devanagari',
    label: 'Noto Serif Devanagari (Formal Print)',
    labelNe: 'Noto Serif Devanagari (औपचारिक पत्रिका शैली)',
    stack: "'Noto Serif Devanagari', 'Playfair Display', Georgia, serif",
  },
  {
    id: 'Tiro Devanagari Sanskrit',
    label: 'Tiro Devanagari (Classic Publication)',
    labelNe: 'Tiro Devanagari (परम्परागत पुस्तक शैली)',
    stack: "'Tiro Devanagari Sanskrit', 'Playfair Display', Georgia, serif",
  },
  {
    id: 'Playfair Display',
    label: 'Playfair Display (Editorial Headline)',
    labelNe: 'Playfair Display (सम्पादकीय शीर्षक)',
    stack: "'Playfair Display', 'Noto Serif Devanagari', Georgia, serif",
  },
  {
    id: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans (Geometric UI)',
    labelNe: 'Plus Jakarta Sans (ज्यामितीय सफा)',
    stack: "'Plus Jakarta Sans', 'Noto Sans Devanagari', system-ui, sans-serif",
  },
];

export const DEFAULT_SITE_THEME: SiteThemeConfig = {
  presetId: 'crimson-classic',
  primaryColor: '#B3140A',
  primaryDarkColor: '#B3140A',
  accentColor: '#fde047',
  backgroundColor: '#ffffff',
  surfaceColor: '#fafafa',
  textColor: '#18181b',
  mutedTextColor: '#52525b',
  headingFont: 'Noto Sans Devanagari',
  bodyFont: 'Noto Sans Devanagari',
  headingScale: 1,
  bodyFontSize: 16,
  lineHeight: 1.75,
  borderRadius: 'rounded',
  buttonStyle: 'solid',
  cardStyle: 'bordered',
  heroImageFit: 'cover',
  aboutImageFit: 'contain',
  sectionSpacing: 'normal',
  hiddenSections: [],
};

export interface ThemePresetDefinition {
  id: string;
  nameNe: string;
  nameEn: string;
  descriptionNe: string;
  theme: Partial<SiteThemeConfig>;
}

export const SITE_THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'crimson-classic',
    nameNe: 'मोर्चा क्रिमसन क्लासिक',
    nameEn: 'UPRF Crimson Classic',
    descriptionNe: 'आधिकारिक रातो, गाढा मसि र स्पष्ट देवनागरी फन्ट',
    theme: { ...DEFAULT_SITE_THEME },
  },
  {
    id: 'editorial-serif',
    nameNe: 'ऐतिहासिक सम्पादकीय (Serif)',
    nameEn: 'Editorial Serif Warm',
    descriptionNe: 'तातो कागज पृष्ठभूमि र औपचारिक सेरिफ टाइपिङ',
    theme: {
      presetId: 'editorial-serif',
      primaryColor: '#B3140A',
      primaryDarkColor: '#B3140A',
      accentColor: '#f59e0b',
      backgroundColor: '#fffdf9',
      surfaceColor: '#faf6ef',
      textColor: '#1c1917',
      mutedTextColor: '#57534e',
      headingFont: 'Noto Serif Devanagari',
      bodyFont: 'Tiro Devanagari Sanskrit',
      borderRadius: 'sharp',
      cardStyle: 'bordered',
    },
  },
  {
    id: 'navy-civic',
    nameNe: 'नागरिक निलो र सुनौलो',
    nameEn: 'Deep Navy Institutional',
    descriptionNe: 'संस्थागत निलो र सुव्यवस्थित आधुनिक ढाँचा',
    theme: {
      presetId: 'navy-civic',
      primaryColor: '#1e3a5f',
      primaryDarkColor: '#162d4a',
      accentColor: '#eab308',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      mutedTextColor: '#475569',
      headingFont: 'Mukta',
      bodyFont: 'Noto Sans Devanagari',
      borderRadius: 'rounded',
      cardStyle: 'elevated',
    },
  },
  {
    id: 'minimal-news',
    nameNe: 'स्वच्छ समाचार पोर्टल',
    nameEn: 'Minimal Editorial News',
    descriptionNe: 'उच्च कन्ट्रास्ट र सहज पठनीयता केन्द्रित',
    theme: {
      presetId: 'minimal-news',
      primaryColor: '#B3140A',
      primaryDarkColor: '#B3140A',
      accentColor: '#B3140A',
      backgroundColor: '#ffffff',
      surfaceColor: '#f4f4f5',
      textColor: '#09090b',
      mutedTextColor: '#3f3f46',
      headingFont: 'Mukta',
      bodyFont: 'Mukta',
      borderRadius: 'sharp',
      buttonStyle: 'outline',
      cardStyle: 'flat',
    },
  },
  {
    id: 'forest-solidarity',
    nameNe: 'हरित जनएकता',
    nameEn: 'Forest Solidarity',
    descriptionNe: 'हरित-रातो एकता र नरम गोलो किनारा',
    theme: {
      presetId: 'forest-solidarity',
      primaryColor: '#166534',
      primaryDarkColor: '#14532d',
      accentColor: '#fde047',
      backgroundColor: '#ffffff',
      surfaceColor: '#f7fee7',
      textColor: '#14532d',
      mutedTextColor: '#3f6212',
      headingFont: 'Noto Sans Devanagari',
      bodyFont: 'Noto Sans Devanagari',
      borderRadius: 'soft',
      buttonStyle: 'pill',
      cardStyle: 'elevated',
    },
  },
];

export const HOME_SECTION_OPTIONS: { id: string; labelNe: string; labelEn: string }[] = [
  { id: 'hero', labelNe: 'मुख्य हिरो खण्ड (Hero Banner)', labelEn: 'Hero Banner' },
  { id: 'organizations', labelNe: 'घटक संगठनहरू (Organizations)', labelEn: 'Constituent Organizations' },
  { id: 'about', labelNe: 'हाम्रो बारेमा (About Us)', labelEn: 'About Us' },
  { id: 'leadership', labelNe: 'नेतृत्व र पदाधिकारी (Leadership)', labelEn: 'Leadership Directory' },
  { id: 'objectives', labelNe: 'हाम्रा उद्देश्यहरू (Objectives)', labelEn: 'Objectives' },
  { id: 'ideology', labelNe: 'वैचारिक दृष्टिकोण र घोषणापत्र', labelEn: 'Ideology & Manifesto' },
  { id: 'news', labelNe: 'ताजा समाचार र सूचनाहरू (News)', labelEn: 'Latest News & Notices' },
  { id: 'activities', labelNe: 'मुख्य गतिविधि र संघर्षहरू', labelEn: 'Key Activities' },
  { id: 'publications', labelNe: 'प्रकाशन र दस्तावेजहरू', labelEn: 'Publications' },
  { id: 'gallery', labelNe: 'फोटो र भिडियो ग्यालरी', labelEn: 'Photo & Video Gallery' },
  { id: 'directory', labelNe: 'जिल्ला समन्वय निर्देशिका', labelEn: 'District Directory' },
  { id: 'join', labelNe: 'सदस्यता र सम्पर्क फारम (Join)', labelEn: 'Membership & Contact' },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function validHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim())
    ? val.trim()
    : fallback;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function validFont(val: unknown, fallback: ThemeFontFamily): ThemeFontFamily {
  return THEME_FONT_OPTIONS.some((f) => f.id === val)
    ? (val as ThemeFontFamily)
    : fallback;
}

const LEGACY_RED_HEXES = new Set([
  '#b91c1c',
  '#991b1b',
  '#c20000',
  '#a50000',
  '#9f0000',
  '#7f0000',
  '#6b0000',
  '#7f1d1d',
  '#dc2626',
  '#c21f30',
]);

function normalizeBrandRed(hex: string): string {
  return LEGACY_RED_HEXES.has(hex.toLowerCase()) ? '#B3140A' : hex;
}

export function normalizeSiteTheme(raw: unknown): SiteThemeConfig {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<SiteThemeConfig>;
  return {
    presetId: typeof obj.presetId === 'string' && obj.presetId.trim() ? obj.presetId.trim() : DEFAULT_SITE_THEME.presetId,
    primaryColor: normalizeBrandRed(validHex(obj.primaryColor, DEFAULT_SITE_THEME.primaryColor)),
    primaryDarkColor: normalizeBrandRed(validHex(obj.primaryDarkColor, DEFAULT_SITE_THEME.primaryDarkColor)),
    accentColor: normalizeBrandRed(validHex(obj.accentColor, DEFAULT_SITE_THEME.accentColor)),
    backgroundColor: validHex(obj.backgroundColor, DEFAULT_SITE_THEME.backgroundColor),
    surfaceColor: validHex(obj.surfaceColor, DEFAULT_SITE_THEME.surfaceColor),
    textColor: validHex(obj.textColor, DEFAULT_SITE_THEME.textColor),
    mutedTextColor: validHex(obj.mutedTextColor, DEFAULT_SITE_THEME.mutedTextColor),
    headingFont: validFont(obj.headingFont, DEFAULT_SITE_THEME.headingFont),
    bodyFont: validFont(obj.bodyFont, DEFAULT_SITE_THEME.bodyFont),
    headingScale: clampNumber(obj.headingScale, 0.85, 1.3, DEFAULT_SITE_THEME.headingScale),
    bodyFontSize: clampNumber(obj.bodyFontSize, 14, 20, DEFAULT_SITE_THEME.bodyFontSize),
    lineHeight: clampNumber(obj.lineHeight, 1.55, 1.95, DEFAULT_SITE_THEME.lineHeight),
    borderRadius:
      obj.borderRadius === 'sharp' || obj.borderRadius === 'rounded' || obj.borderRadius === 'soft'
        ? obj.borderRadius
        : DEFAULT_SITE_THEME.borderRadius,
    buttonStyle:
      obj.buttonStyle === 'solid' || obj.buttonStyle === 'pill' || obj.buttonStyle === 'outline'
        ? obj.buttonStyle
        : DEFAULT_SITE_THEME.buttonStyle,
    cardStyle:
      obj.cardStyle === 'bordered' || obj.cardStyle === 'elevated' || obj.cardStyle === 'flat'
        ? obj.cardStyle
        : DEFAULT_SITE_THEME.cardStyle,
    heroImageFit:
      obj.heroImageFit === 'cover' || obj.heroImageFit === 'contain'
        ? obj.heroImageFit
        : DEFAULT_SITE_THEME.heroImageFit,
    aboutImageFit:
      obj.aboutImageFit === 'cover' || obj.aboutImageFit === 'contain'
        ? obj.aboutImageFit
        : DEFAULT_SITE_THEME.aboutImageFit,
    sectionSpacing:
      obj.sectionSpacing === 'compact' || obj.sectionSpacing === 'normal' || obj.sectionSpacing === 'spacious'
        ? obj.sectionSpacing
        : DEFAULT_SITE_THEME.sectionSpacing,
    hiddenSections: Array.isArray(obj.hiddenSections)
      ? obj.hiddenSections.filter((s): s is string => typeof s === 'string')
      : [],
  };
}

export function getFontStack(fontId: ThemeFontFamily): string {
  return (
    THEME_FONT_OPTIONS.find((f) => f.id === fontId)?.stack ??
    THEME_FONT_OPTIONS[0].stack
  );
}

export function getRadiusValue(preset: BorderRadiusPreset): string {
  if (preset === 'sharp') return '0.25rem';
  if (preset === 'soft') return '1.125rem';
  return '0.625rem';
}

export function getPublicThemeCssVars(themeInput?: SiteThemeConfig): React.CSSProperties {
  const theme = normalizeSiteTheme(themeInput);
  return {
    ['--uprf-primary' as string]: theme.primaryColor,
    ['--uprf-primary-dark' as string]: theme.primaryDarkColor,
    ['--uprf-accent' as string]: theme.accentColor,
    ['--uprf-bg' as string]: theme.backgroundColor,
    ['--uprf-surface' as string]: theme.surfaceColor,
    ['--uprf-text' as string]: theme.textColor,
    ['--uprf-muted' as string]: theme.mutedTextColor,
    ['--uprf-font-heading' as string]: getFontStack(theme.headingFont),
    ['--uprf-font-body' as string]: getFontStack(theme.bodyFont),
    ['--uprf-heading-scale' as string]: String(theme.headingScale),
    ['--uprf-body-size' as string]: `${theme.bodyFontSize}px`,
    ['--uprf-line-height' as string]: String(theme.lineHeight),
    ['--uprf-radius' as string]: getRadiusValue(theme.borderRadius),
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: getFontStack(theme.bodyFont),
    fontSize: `${theme.bodyFontSize}px`,
    lineHeight: String(theme.lineHeight),
  };
}
