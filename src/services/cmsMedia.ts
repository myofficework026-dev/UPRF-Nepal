import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';

export const CMS_MEDIA_PAGE_SIZE = 20;

export interface CmsMediaItem {
  id: string;
  name: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  createdBy: string;
  createdAtIso: string;
}

export interface BuiltinCmsAsset {
  label: string;
  url: string;
  category: string;
}

export const CMS_MEDIA_PREFIX = 'cms-media://';

export const BUILTIN_CMS_ASSETS: BuiltinCmsAsset[] = [
  { label: 'UPRF Official Logo (PNG)', url: '/images/uprf-nepal-logo.png', category: 'Logo' },
  { label: 'UPRF Official Logo (Photo)', url: '/assets/aistudio/uprf-official-logo.jpg', category: 'Logo' },
  { label: 'Hero Banner Group', url: '/assets/aistudio/_DSC0097_1859ab61.JPG', category: 'Banner' },
  { label: 'About Unity Graphic', url: '/assets/aistudio/Untitled_Design_fcf2a95c.png', category: 'About' },
  { label: 'Public Assembly Feature', url: '/assets/aistudio/image_b6e7944a.png', category: 'Activities' },
  { label: 'Meter Byaj Anti-Usury Wing', url: '/images/organizations/meterbyaj.jpg', category: 'Organization' },
  { label: 'Financial Exploitation Wing', url: '/images/organizations/financial-exploitation.jpg', category: 'Organization' },
  { label: 'Land Rights Front', url: '/images/organizations/land-rights.jpg', category: 'Organization' },
  { label: "People's Force Nepal", url: '/images/organizations/peoples-force.jpg', category: 'Organization' },
];

const mediaCache = new Map<string, string>();

/**
 * Blocks javascript:, vbscript:, and non-image data: URIs on CMS links and images.
 */
export function sanitizeSafeUrl(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith(CMS_MEDIA_PREFIX)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function extractCmsMediaId(url: string): string | null {
  if (!url.startsWith(CMS_MEDIA_PREFIX)) return null;
  const id = url.slice(CMS_MEDIA_PREFIX.length).trim();
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id) ? id : null;
}

async function compressImageFile(file: File): Promise<{
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  width: number;
  height: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('कृपया मान्य छवि फाइल (PNG, JPG, WebP) चयन गर्नुहोस्।');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('फाइल १५ MB भन्दा कम हुनुपर्छ।');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('छवि फाइल पढ्न सकिएन।'));
      el.src = bitmapUrl;
    });

    const maxDim = 1280;
    let width = img.naturalWidth || 800;
    let height = img.naturalHeight || 600;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas छवि प्रशोधन उपलब्ध छैन।');
    }

    const preferredMime: 'image/png' | 'image/jpeg' | 'image/webp' =
      file.type === 'image/png' ? 'image/png' : 'image/jpeg';

    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl =
      preferredMime === 'image/png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.82);

    // If PNG is too large, convert to WebP/JPEG to stay safely within Firestore limit
    if (dataUrl.length > 680000) {
      dataUrl = canvas.toDataURL('image/webp', 0.8);
      if (dataUrl.length > 680000 || !dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      }
    }

    if (dataUrl.length > 740000) {
      // Final scale-down pass
      const shrinkCanvas = document.createElement('canvas');
      shrinkCanvas.width = Math.max(1, Math.round(width * 0.65));
      shrinkCanvas.height = Math.max(1, Math.round(height * 0.65));
      const sctx = shrinkCanvas.getContext('2d');
      if (sctx) {
        sctx.drawImage(canvas, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
        dataUrl = shrinkCanvas.toDataURL('image/jpeg', 0.7);
        width = shrinkCanvas.width;
        height = shrinkCanvas.height;
      }
    }

    if (dataUrl.length > 740000) {
      throw new Error('छवि साइज धेरै ठूलो भयो। कृपया सानो वा कम रिजोलुसनको छवि छान्नुहोस्।');
    }

    const finalMime: 'image/jpeg' | 'image/png' | 'image/webp' = dataUrl.startsWith(
      'data:image/png;base64,'
    )
      ? 'image/png'
      : dataUrl.startsWith('data:image/webp;base64,')
      ? 'image/webp'
      : 'image/jpeg';

    return {
      mimeType: finalMime,
      dataUrl,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadCmsMedia(
  file: File,
  creatorUid: string
): Promise<{ refUrl: string; item: CmsMediaItem }> {
  const compressed = await compressImageFile(file);
  const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const safeName = (file.name || 'image').trim().slice(0, 150) || 'image';
  const sizeBytes = compressed.dataUrl.length;
  const mediaPath = `cmsMedia/${id}`;

  try {
    await setDoc(doc(db, 'cmsMedia', id), {
      id,
      name: safeName,
      mimeType: compressed.mimeType,
      dataUrl: compressed.dataUrl,
      sizeBytes,
      width: compressed.width,
      height: compressed.height,
      createdBy: creatorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, mediaPath);
  }

  mediaCache.set(id, compressed.dataUrl);
  return {
    refUrl: `${CMS_MEDIA_PREFIX}${id}`,
    item: {
      id,
      name: safeName,
      mimeType: compressed.mimeType,
      dataUrl: compressed.dataUrl,
      sizeBytes,
      width: compressed.width,
      height: compressed.height,
      createdBy: creatorUid,
      createdAtIso: new Date().toISOString(),
    },
  };
}

export async function listCmsMediaPage(
  cursor?: QueryDocumentSnapshot<DocumentData> | null,
  pageSize = CMS_MEDIA_PAGE_SIZE
): Promise<{
  items: CmsMediaItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  try {
    const colRef = collection(db, 'cmsMedia');
    const q = cursor
      ? query(
          colRef,
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursor),
          limit(pageSize + 1)
        )
      : query(
          colRef,
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(pageSize + 1)
        );
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;
    const items = pageDocs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const dataUrl = String(data.dataUrl || '');
      if (dataUrl) {
        mediaCache.set(d.id, dataUrl);
      }
      const createdAtVal = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: d.id,
        name: String(data.name || d.id),
        mimeType:
          (data.mimeType as CmsMediaItem['mimeType']) || 'image/jpeg',
        dataUrl,
        sizeBytes: Number(data.sizeBytes || dataUrl.length),
        width: typeof data.width === 'number' ? data.width : undefined,
        height: typeof data.height === 'number' ? data.height : undefined,
        createdBy: String(data.createdBy || ''),
        createdAtIso: createdAtVal?.toDate
          ? createdAtVal.toDate().toISOString()
          : new Date().toISOString(),
      };
    });
    return { items, lastDoc, hasMore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cmsMedia');
  }
}

export async function listCmsMedia(): Promise<CmsMediaItem[]> {
  const { items } = await listCmsMediaPage(null, CMS_MEDIA_PAGE_SIZE);
  return items;
}

export async function deleteCmsMedia(mediaId: string): Promise<void> {
  const safeId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return;
  try {
    await deleteDoc(doc(db, 'cmsMedia', safeId));
    mediaCache.delete(safeId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `cmsMedia/${safeId}`);
  }
}

export async function resolveCmsMediaUrl(url: string): Promise<string> {
  const safe = sanitizeSafeUrl(url, '');
  if (!safe) return '';
  const mediaId = extractCmsMediaId(safe);
  if (!mediaId) return safe;

  const cached = mediaCache.get(mediaId);
  if (cached) return cached;

  try {
    const snap = await getDoc(doc(db, 'cmsMedia', mediaId));
    if (snap.exists()) {
      const dataUrl = sanitizeSafeUrl(snap.data()?.dataUrl, '');
      if (dataUrl) {
        mediaCache.set(mediaId, dataUrl);
        return dataUrl;
      }
    }
  } catch {
    // Fallback cleanly if media document is missing or unreachable
  }
  return '';
}

export async function resolveCmsMediaBatch(
  urls: string[]
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const uniqueIds = Array.from(
    new Set(
      urls
        .map((u) => extractCmsMediaId(u))
        .filter((id): id is string => Boolean(id))
    )
  );

  await Promise.all(
    uniqueIds.map(async (id) => {
      const resolved = await resolveCmsMediaUrl(`${CMS_MEDIA_PREFIX}${id}`);
      if (resolved) {
        out.set(`${CMS_MEDIA_PREFIX}${id}`, resolved);
      }
    })
  );

  return out;
}
