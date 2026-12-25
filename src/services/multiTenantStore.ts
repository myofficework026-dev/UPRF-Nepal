import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import {
  DEFAULT_ORGANIZATIONS,
  DEFAULT_ORG_LOGO_MAP,
  DEFAULT_PORTAL_ARCHIVES,
  DEFAULT_PORTAL_ARTICLES,
  DEFAULT_PORTAL_GALLERY,
  DEFAULT_PORTAL_PUBLICATIONS,
  DEFAULT_SOLIDARITY_CAMPAIGNS,
  HUB_ORG_ID,
} from '../data/defaultPortalRegistry';
import type {
  ContactSubmission,
  MultiTenantDataset,
  OrganizationPortalRecord,
  PortalArchiveItem,
  PortalArticle,
  PortalGalleryItem,
  PortalPublication,
  SolidarityCampaign,
} from '../types/multiTenant';
import { sanitizeSafeUrl } from './cmsMedia';

function safeDocId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function mergeById<T extends { id: string }>(defaults: T[], live: T[]): T[] {
  if (live.length === 0) return defaults;
  return live;
}

/**
 * Loads the complete multi-tenant dataset (bounded queries) with safe fallback
 * to `DEFAULT_*` registry when normalized Firestore collections are not seeded yet.
 */
export async function loadMultiTenantPublicData(): Promise<MultiTenantDataset> {
  try {
    const [orgSnap, artSnap, arcSnap, pubSnap, galSnap, solSnap] = await Promise.all([
      getDocs(query(collection(db, 'organizations'), limit(50))),
      getDocs(
        query(
          collection(db, 'articles'),
          where('status', '==', 'published'),
          limit(100)
        )
      ),
      getDocs(query(collection(db, 'archives'), limit(100))),
      getDocs(query(collection(db, 'publications'), limit(80))),
      getDocs(query(collection(db, 'galleryItems'), limit(120))),
      getDocs(query(collection(db, 'solidarityCampaigns'), limit(40))),
    ]);

    const organizations = orgSnap.docs
      .map((d) => {
        const raw = { ...(d.data() as OrganizationPortalRecord), id: d.id };
        const defaultLogo = DEFAULT_ORG_LOGO_MAP[raw.id];
        const currentLogo = (raw.branding?.logoUrl || '').trim();
        if (
          defaultLogo &&
          (!currentLogo ||
            currentLogo === '/images/uprf-nepal-logo.png' ||
            (raw.id === 'meter-byaj-andolan' &&
              currentLogo.includes('logo_meterbyaj_andolan_1797852939913')) ||
            (raw.id === 'bittiya-shoshan-andolan' &&
              currentLogo.includes('logo_bittiya_shoshan_1797852940530')) ||
            (raw.id === 'bhumi-adhikar-andolan' &&
              currentLogo.includes('logo_bhumi_adhikar_1797852940852')) ||
            (raw.id === 'peoples-force-nepal' &&
              currentLogo.includes('logo_peoples_force_1797852939744')))
        ) {
          return {
            ...raw,
            branding: {
              ...raw.branding,
              logoUrl: defaultLogo,
            },
          };
        }
        return raw;
      })
      .filter((o) => o.status !== 'archived')
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    const articles = artSnap.docs
      .map((d) => ({ ...(d.data() as PortalArticle), id: d.id }))
      .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

    const archives = arcSnap.docs
      .map((d) => ({ ...(d.data() as PortalArchiveItem), id: d.id }))
      .sort((a, b) => (b.year || '').localeCompare(a.year || ''));

    const publications = pubSnap.docs.map((d) => ({
      ...(d.data() as PortalPublication),
      id: d.id,
    }));

    const galleryItems = galSnap.docs.map((d) => ({
      ...(d.data() as PortalGalleryItem),
      id: d.id,
    }));

    const solidarityCampaigns = solSnap.docs.map((d) => ({
      ...(d.data() as SolidarityCampaign),
      id: d.id,
    }));

    const hasLive =
      organizations.length > 0 ||
      articles.length > 0 ||
      archives.length > 0 ||
      publications.length > 0 ||
      galleryItems.length > 0 ||
      solidarityCampaigns.length > 0;

    return {
      organizations: mergeById(DEFAULT_ORGANIZATIONS, organizations),
      articles: mergeById(DEFAULT_PORTAL_ARTICLES, articles),
      archives: mergeById(DEFAULT_PORTAL_ARCHIVES, archives),
      publications: mergeById(DEFAULT_PORTAL_PUBLICATIONS, publications),
      galleryItems: mergeById(DEFAULT_PORTAL_GALLERY, galleryItems),
      solidarityCampaigns: mergeById(DEFAULT_SOLIDARITY_CAMPAIGNS, solidarityCampaigns),
      source: hasLive ? 'firestore' : 'fallback',
    };
  } catch (err) {
    console.warn('Multi-tenant public load using defaults:', err);
    return {
      organizations: DEFAULT_ORGANIZATIONS,
      articles: DEFAULT_PORTAL_ARTICLES,
      archives: DEFAULT_PORTAL_ARCHIVES,
      publications: DEFAULT_PORTAL_PUBLICATIONS,
      galleryItems: DEFAULT_PORTAL_GALLERY,
      solidarityCampaigns: DEFAULT_SOLIDARITY_CAMPAIGNS,
      source: 'fallback',
    };
  }
}

/**
 * Explicit admin-only initializer to copy the 4 default organizations and starter
 * hub/org records into Firestore's normalized collections. Never runs automatically.
 */
export async function seedMultiTenantCollectionsInFirestore(): Promise<{
  organizations: number;
  articles: number;
  archives: number;
  publications: number;
  galleryItems: number;
  solidarityCampaigns: number;
}> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('कृपया पहिले प्रमाणित एडमिन खाताबाट लगइन गर्नुहोस्।');

  try {
    const batch = writeBatch(db);
    for (const org of DEFAULT_ORGANIZATIONS) {
      batch.set(
        doc(db, 'organizations', org.id),
        {
          ...org,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    for (const art of DEFAULT_PORTAL_ARTICLES) {
      batch.set(
        doc(db, 'articles', art.id),
        { ...art, updatedBy: uid, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const arc of DEFAULT_PORTAL_ARCHIVES) {
      batch.set(
        doc(db, 'archives', arc.id),
        { ...arc, updatedBy: uid, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const pub of DEFAULT_PORTAL_PUBLICATIONS) {
      batch.set(
        doc(db, 'publications', pub.id),
        { ...pub, updatedBy: uid, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const g of DEFAULT_PORTAL_GALLERY) {
      batch.set(
        doc(db, 'galleryItems', g.id),
        { ...g, updatedBy: uid, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const s of DEFAULT_SOLIDARITY_CAMPAIGNS) {
      batch.set(
        doc(db, 'solidarityCampaigns', s.id),
        { ...s, updatedBy: uid, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    await batch.commit();
    return {
      organizations: DEFAULT_ORGANIZATIONS.length,
      articles: DEFAULT_PORTAL_ARTICLES.length,
      archives: DEFAULT_PORTAL_ARCHIVES.length,
      publications: DEFAULT_PORTAL_PUBLICATIONS.length,
      galleryItems: DEFAULT_PORTAL_GALLERY.length,
      solidarityCampaigns: DEFAULT_SOLIDARITY_CAMPAIGNS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'organizations');
  }
}

export async function saveOrganizationInFirestore(
  org: OrganizationPortalRecord
): Promise<OrganizationPortalRecord> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(org.id || org.slug || org.subdomain || `org-${Date.now()}`);
  const payload: Omit<OrganizationPortalRecord, 'updatedAt'> & {
    updatedBy: string;
    updatedAt: unknown;
    createdAt?: unknown;
  } = {
    ...org,
    id,
    slug: safeDocId(org.slug || id),
    subdomain: safeDocId(org.subdomain || org.slug || id).replace(/_/g, '-'),
    nameNe: org.nameNe.trim().slice(0, 160),
    nameEn: org.nameEn.trim().slice(0, 160),
    shortTag: org.shortTag.trim().slice(0, 80),
    taglineNe: org.taglineNe.trim().slice(0, 260),
    taglineEn: org.taglineEn.trim().slice(0, 260),
    descriptionNe: org.descriptionNe.trim().slice(0, 1500),
    branding: {
      ...org.branding,
      logoUrl:
        org.branding.logoUrl?.trim() &&
        org.branding.logoUrl.trim() !== '/images/uprf-nepal-logo.png'
          ? sanitizeSafeUrl(
              org.branding.logoUrl,
              DEFAULT_ORG_LOGO_MAP[id] ?? '/images/uprf-nepal-logo.png'
            )
          : DEFAULT_ORG_LOGO_MAP[id] ?? '/images/uprf-nepal-logo.png',
      coverUrl: sanitizeSafeUrl(org.branding.coverUrl, ''),
      initials: org.branding.initials.trim().slice(0, 4) || 'स',
    },
    contact: {
      ...org.contact,
      facebookUrl: sanitizeSafeUrl(org.contact.facebookUrl, ''),
    },
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'organizations', id), payload, { merge: true });
    return { ...org, id, slug: payload.slug, subdomain: payload.subdomain };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `organizations/${id}`);
  }
}

export async function deleteOrganizationInFirestore(orgId: string): Promise<void> {
  const id = safeDocId(orgId);
  try {
    await deleteDoc(doc(db, 'organizations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `organizations/${id}`);
  }
}

export async function saveArticleInFirestore(
  article: PortalArticle
): Promise<PortalArticle> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(article.id || `art-${Date.now().toString(36)}`);
  const clean: PortalArticle = {
    ...article,
    id,
    ownerOrgId: safeDocId(article.ownerOrgId || HUB_ORG_ID),
    slug: safeDocId(article.slug || id),
    titleNe: article.titleNe.trim().slice(0, 220),
    titleEn: article.titleEn.trim().slice(0, 220),
    summaryNe: article.summaryNe.trim().slice(0, 600),
    bodyNe: article.bodyNe.trim().slice(0, 12000),
    coverUrl: sanitizeSafeUrl(article.coverUrl, ''),
    author: article.author.trim().slice(0, 120),
    tags: article.tags.slice(0, 10),
    publishedAt: article.publishedAt || new Date().toISOString().slice(0, 10),
  };
  try {
    await setDoc(doc(db, 'articles', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `articles/${id}`);
  }
}

export async function deleteArticleInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${id}`);
  }
}

export async function saveArchiveInFirestore(
  item: PortalArchiveItem
): Promise<PortalArchiveItem> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(item.id || `arc-${Date.now().toString(36)}`);
  const clean: PortalArchiveItem = {
    ...item,
    id,
    ownerOrgId: safeDocId(item.ownerOrgId || HUB_ORG_ID),
    titleNe: item.titleNe.trim().slice(0, 220),
    descriptionNe: item.descriptionNe.trim().slice(0, 4000),
    documentUrl: sanitizeSafeUrl(item.documentUrl, ''),
    mediaUrl: sanitizeSafeUrl(item.mediaUrl, ''),
    createdAt: item.createdAt || new Date().toISOString().slice(0, 10),
  };
  try {
    await setDoc(doc(db, 'archives', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `archives/${id}`);
  }
}

export async function deleteArchiveInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'archives', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `archives/${id}`);
  }
}

export async function savePublicationInFirestore(
  item: PortalPublication
): Promise<PortalPublication> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(item.id || `ppub-${Date.now().toString(36)}`);
  const clean: PortalPublication = {
    ...item,
    id,
    ownerOrgId: safeDocId(item.ownerOrgId || HUB_ORG_ID),
    titleNe: item.titleNe.trim().slice(0, 220),
    summaryNe: item.summaryNe.trim().slice(0, 800),
    fileUrl: sanitizeSafeUrl(item.fileUrl, ''),
    coverUrl: sanitizeSafeUrl(item.coverUrl, ''),
  };
  try {
    await setDoc(doc(db, 'publications', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publications/${id}`);
  }
}

export async function deletePublicationInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'publications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `publications/${id}`);
  }
}

export async function saveGalleryItemInFirestore(
  item: PortalGalleryItem
): Promise<PortalGalleryItem> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(item.id || `pgal-${Date.now().toString(36)}`);
  const clean: PortalGalleryItem = {
    ...item,
    id,
    ownerOrgId: safeDocId(item.ownerOrgId || HUB_ORG_ID),
    url: sanitizeSafeUrl(item.url, ''),
    thumbnailUrl: sanitizeSafeUrl(item.thumbnailUrl || item.url, ''),
    titleNe: item.titleNe.trim().slice(0, 180),
    captionNe: item.captionNe.trim().slice(0, 600),
  };
  try {
    await setDoc(doc(db, 'galleryItems', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `galleryItems/${id}`);
  }
}

export async function deleteGalleryItemInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'galleryItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `galleryItems/${id}`);
  }
}

export async function saveSolidarityCampaignInFirestore(
  item: SolidarityCampaign
): Promise<SolidarityCampaign> {
  const uid = auth.currentUser?.uid ?? '';
  const id = safeDocId(item.id || `sol-${Date.now().toString(36)}`);
  const clean: SolidarityCampaign = {
    ...item,
    id,
    titleNe: item.titleNe.trim().slice(0, 220),
    titleEn: item.titleEn.trim().slice(0, 220),
    summaryNe: item.summaryNe.trim().slice(0, 600),
    bodyNe: item.bodyNe.trim().slice(0, 5000),
    participatingOrgIds: item.participatingOrgIds.slice(0, 20),
    callToActionUrl: sanitizeSafeUrl(item.callToActionUrl, ''),
    coverUrl: sanitizeSafeUrl(item.coverUrl, ''),
    createdAt: item.createdAt || new Date().toISOString().slice(0, 10),
  };
  try {
    await setDoc(doc(db, 'solidarityCampaigns', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `solidarityCampaigns/${id}`);
  }
}

export async function deleteSolidarityCampaignInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'solidarityCampaigns', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `solidarityCampaigns/${id}`);
  }
}

/**
 * Public submission writer for Contact, Membership, and Solidarity requests.
 */
export async function submitPublicContactToFirestore(
  input: Omit<ContactSubmission, 'id' | 'status' | 'createdAtClient'>
): Promise<ContactSubmission> {
  const prefix =
    input.type === 'membership'
      ? 'MEM'
      : input.type === 'solidarity'
      ? 'SOL'
      : 'CNT';
  const id = `${prefix}-${Date.now().toString(36).toUpperCase()}`;
  const clean: ContactSubmission = {
    id,
    type: input.type,
    targetOrgId: safeDocId(input.targetOrgId || HUB_ORG_ID),
    name: input.name.trim().slice(0, 120),
    contact: input.contact.trim().slice(0, 160),
    district: input.district.trim().slice(0, 80),
    province: input.province.trim().slice(0, 40),
    interest: input.interest.trim().slice(0, 120),
    message: input.message.trim().slice(0, 2000),
    status: 'new',
    createdAtClient: new Date().toISOString(),
  };
  await setDoc(doc(db, 'contactSubmissions', id), {
    ...clean,
    createdAt: serverTimestamp(),
  });
  return clean;
}

export async function loadInboxSubmissionsForAdmin(): Promise<ContactSubmission[]> {
  try {
    const [subSnap, legacyMemSnap] = await Promise.all([
      getDocs(query(collection(db, 'contactSubmissions'), limit(100))),
      getDocs(query(collection(db, 'membershipRequests'), limit(100))),
    ]);

    const normalized = subSnap.docs.map((d) => ({
      ...(d.data() as ContactSubmission),
      id: d.id,
    }));

    const legacy = legacyMemSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        type: 'membership' as const,
        targetOrgId: HUB_ORG_ID,
        name: String(data.name ?? ''),
        contact: String(data.contact ?? ''),
        district: String(data.district ?? ''),
        province: String(data.province ?? ''),
        interest: String(data.interest ?? ''),
        message: String(data.message ?? ''),
        status:
          data.status === 'archived'
            ? ('archived' as const)
            : data.status === 'contacted'
            ? ('reviewed' as const)
            : ('new' as const),
        createdAtClient: String(data.createdAtClient ?? ''),
      };
    });

    return [...normalized, ...legacy].sort((a, b) =>
      (b.createdAtClient || '').localeCompare(a.createdAtClient || '')
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactSubmissions');
  }
}

export async function updateSubmissionStatusInFirestore(
  id: string,
  status: ContactSubmission['status'],
  isLegacyMembership = false
): Promise<void> {
  const col = isLegacyMembership ? 'membershipRequests' : 'contactSubmissions';
  const mappedStatus = isLegacyMembership
    ? status === 'reviewed'
      ? 'contacted'
      : status
    : status;
  try {
    const payload = isLegacyMembership
      ? { status: mappedStatus }
      : { status: mappedStatus, updatedAt: serverTimestamp() };
    await updateDoc(doc(db, col, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${col}/${id}`);
  }
}

export function filterItemsForPortal<T extends { ownerOrgId: string; sharedToHub: boolean }>(
  items: T[],
  orgId: string | 'hub'
): T[] {
  if (orgId === 'hub') {
    return items.filter((item) => item.ownerOrgId === HUB_ORG_ID || item.sharedToHub);
  }
  return items.filter((item) => item.ownerOrgId === orgId);
}
