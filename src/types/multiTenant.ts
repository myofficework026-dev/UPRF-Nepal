/**
 * Normalized multi-tenant types for UPRF Nepal and all affiliated
 * organization subdomain portals. Adding a new organization requires
 * zero code changes — only a new document in Firestore `/organizations`.
 */

export type PortalTemplateId =
  | 'campaign_urgency'
  | 'research_advocacy'
  | 'editorial_story'
  | 'youth_action';

export type PortalNavKey =
  | 'home'
  | 'about'
  | 'documents'
  | 'news'
  | 'publications'
  | 'organizations'
  | 'archive'
  | 'gallery'
  | 'solidarity'
  | 'contact';

export type OrgPortalSectionKey =
  | 'home'
  | 'about'
  | 'news'
  | 'archive'
  | 'publications'
  | 'gallery'
  | 'contact';

export interface PortalCustomNavItem {
  id: OrgPortalSectionKey;
  labelNe: string;
  labelEn: string;
  enabled: boolean;
}

export interface PortalBranding {
  logoUrl: string;
  coverUrl: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  darkHero: boolean;
  initials: string;
  fontFamily: 'mukta' | 'noto_sans' | 'noto_serif';
}

export interface PortalObjective {
  number: string;
  title: string;
  description: string;
}

export interface PortalContactInfo {
  office: string;
  coordinator: string;
  phone: string;
  email: string;
  facebookUrl: string;
}

export interface OrganizationPortalRecord {
  id: string;
  slug: string;
  /** Real subdomain prefix under uprfnepal.org (e.g. 'meterbyaj' -> meterbyaj.uprfnepal.org) */
  subdomain: string;
  status: 'active' | 'draft' | 'archived';
  sortOrder: number;
  nameNe: string;
  nameEn: string;
  shortTag: string;
  taglineNe: string;
  taglineEn: string;
  descriptionNe: string;
  descriptionDetails: string[];
  branding: PortalBranding;
  portalLayout: {
    templateId: PortalTemplateId;
    heroHeadlineNe: string;
    heroSubheadlineNe: string;
    primaryCtaLabelNe: string;
    secondaryCtaLabelNe: string;
    customNav: PortalCustomNavItem[];
  };
  objectives: PortalObjective[];
  contact: PortalContactInfo;
  updatedAt?: string;
}

export type PortalArticleType =
  | 'news'
  | 'notice'
  | 'press_release'
  | 'event'
  | 'opinion'
  | 'document';

export interface PortalArticle {
  id: string;
  /** 'uprf-hub' for main site or an organization's `id` */
  ownerOrgId: string;
  sharedToHub: boolean;
  type: PortalArticleType;
  titleNe: string;
  titleEn: string;
  slug: string;
  summaryNe: string;
  bodyNe: string;
  coverUrl: string;
  author: string;
  tags: string[];
  status: 'draft' | 'published';
  eventDate?: string;
  publishedAt: string;
}

export type ArchiveMilestoneType =
  | 'movement'
  | 'agreement'
  | 'memorandum'
  | 'rally'
  | 'assembly'
  | 'report';

export interface PortalArchiveItem {
  id: string;
  ownerOrgId: string;
  sharedToHub: boolean;
  year: string;
  eventDateBs: string;
  eventDateAd: string;
  district: string;
  province: string;
  milestoneType: ArchiveMilestoneType;
  titleNe: string;
  descriptionNe: string;
  documentUrl: string;
  mediaUrl: string;
  createdAt: string;
}

export type PortalPublicationType =
  | 'manifesto'
  | 'report'
  | 'pamphlet'
  | 'statement'
  | 'book';

export interface PortalPublication {
  id: string;
  ownerOrgId: string;
  sharedToHub: boolean;
  type: PortalPublicationType;
  titleNe: string;
  summaryNe: string;
  year: string;
  fileUrl: string;
  coverUrl: string;
}

export interface PortalGalleryItem {
  id: string;
  ownerOrgId: string;
  sharedToHub: boolean;
  mediaType: 'image' | 'video';
  url: string;
  thumbnailUrl: string;
  titleNe: string;
  captionNe: string;
  date: string;
}

export interface SolidarityCampaign {
  id: string;
  titleNe: string;
  titleEn: string;
  summaryNe: string;
  bodyNe: string;
  participatingOrgIds: string[];
  status: 'active' | 'upcoming' | 'completed';
  location: string;
  dateLabel: string;
  callToActionUrl: string;
  coverUrl: string;
  createdAt: string;
}

export type ContactSubmissionType = 'membership' | 'contact' | 'solidarity';

export interface ContactSubmission {
  id: string;
  type: ContactSubmissionType;
  targetOrgId: string;
  name: string;
  contact: string;
  district: string;
  province: string;
  interest: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAtClient: string;
}

export interface MultiTenantDataset {
  organizations: OrganizationPortalRecord[];
  articles: PortalArticle[];
  archives: PortalArchiveItem[];
  publications: PortalPublication[];
  galleryItems: PortalGalleryItem[];
  solidarityCampaigns: SolidarityCampaign[];
  source: 'firestore' | 'fallback';
}
