import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Library, Trash2, Upload, X } from 'lucide-react';
import {
  BUILTIN_CMS_ASSETS,
  deleteCmsMedia,
  extractCmsMediaId,
  resolveCmsMediaUrl,
  sanitizeSafeUrl,
  uploadCmsMedia,
  type CmsMediaItem,
} from '../../services/cmsMedia';

interface CmsImagePickerProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  creatorUid: string;
  mediaLibrary: CmsMediaItem[];
  onMediaAdded: (item: CmsMediaItem) => void;
  placeholder?: string;
  helperText?: string;
}

export const CmsImagePicker: React.FC<CmsImagePickerProps> = ({
  label,
  value,
  onChange,
  creatorUid,
  mediaLibrary,
  onMediaAdded,
  placeholder = '/images/... वा https://...',
  helperText,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');

  useEffect(() => {
    let active = true;
    const raw = (value || '').trim();
    if (!raw) {
      setPreviewSrc('');
      return;
    }
    const mediaId = extractCmsMediaId(raw);
    if (mediaId) {
      const localMatch = mediaLibrary.find((m) => m.id === mediaId);
      if (localMatch) {
        setPreviewSrc(localMatch.dataUrl);
        return;
      }
      void resolveCmsMediaUrl(raw).then((resolved) => {
        if (active) setPreviewSrc(resolved);
      });
    } else {
      setPreviewSrc(sanitizeSafeUrl(raw, ''));
    }
    return () => {
      active = false;
    };
  }, [value, mediaLibrary]);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setUploadError('');
    try {
      const { refUrl, item } = await uploadCmsMedia(file, creatorUid);
      onMediaAdded(item);
      onChange(refUrl);
      setLibraryOpen(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'फोटो अपलोड गर्न सकिएन।'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">{label}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileSelected(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#162d4a] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{uploading ? 'अपलोड हुँदै...' : 'फोटो अपलोड'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLibraryOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Library className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{libraryOpen ? 'बन्द गर्नुहोस्' : 'लाइब्रेरीबाट छान्नुहोस्'}</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
              title="हटाउनुहोस्"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={label}
            className="h-16 w-24 shrink-0 rounded-md border border-slate-200 bg-white object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white text-slate-400">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          {helperText && <p className="text-[11px] text-slate-500">{helperText}</p>}
          {uploadError && (
            <p className="text-xs font-medium text-red-700">{uploadError}</p>
          )}
        </div>
      </div>

      {libraryOpen && (
        <div className="mt-2 space-y-3 rounded-lg border border-slate-200 bg-white p-3">
          {mediaLibrary.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                अपलोड गरिएका तस्बिरहरू ({mediaLibrary.length})
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {mediaLibrary.map((item) => {
                  const refUrl = `cms-media://${item.id}`;
                  const active = value === refUrl;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChange(refUrl);
                        setLibraryOpen(false);
                      }}
                      className={`group overflow-hidden rounded-md border p-1 text-left transition ${
                        active
                          ? 'border-[#1e3a5f] ring-2 ring-[#1e3a5f]/30'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        className="h-14 w-full rounded object-cover"
                      />
                      <p className="mt-1 truncate text-[10px] font-medium text-slate-700">
                        {item.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              संगठनका पूर्वनिर्धारित तस्बिरहरू
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUILTIN_CMS_ASSETS.map((asset) => {
                const active = value === asset.url;
                return (
                  <button
                    key={asset.url}
                    type="button"
                    onClick={() => {
                      onChange(asset.url);
                      setLibraryOpen(false);
                    }}
                    className={`overflow-hidden rounded-md border p-1 text-left transition ${
                      active
                        ? 'border-[#1e3a5f] ring-2 ring-[#1e3a5f]/30'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={asset.url}
                      alt={asset.label}
                      className="h-14 w-full rounded object-cover"
                    />
                    <p className="mt-1 truncate text-[10px] font-medium text-slate-700">
                      {asset.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface MediaLibraryManagerProps {
  creatorUid: string;
  mediaLibrary: CmsMediaItem[];
  onMediaAdded: (item: CmsMediaItem) => void;
  onMediaDeleted: (id: string) => void;
  onReload: () => void;
  loading: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export const MediaLibraryManager: React.FC<MediaLibraryManagerProps> = ({
  creatorUid,
  mediaLibrary,
  onMediaAdded,
  onMediaDeleted,
  onReload,
  loading,
  hasMore = false,
  onLoadMore,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const { item } = await uploadCmsMedia(file, creatorUid);
        onMediaAdded(item);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'अपलोड असफल भयो।');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError('');
    try {
      await deleteCmsMedia(id);
      onMediaDeleted(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'तस्बिर हटाउन सकिएन।');
    } finally {
      setDeletingId(null);
    }
  };

  const copyRef = (id: string) => {
    const refUrl = `cms-media://${id}`;
    void navigator.clipboard?.writeText(refUrl);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            तस्बिर तथा मिडिया लाइब्रेरी (Media Library)
          </h3>
          <p className="text-xs text-slate-500">
            वेबसाइटका समाचार, ब्यानर, लोगो, संगठन र ग्यालरीका लागि तस्बिर अपलोड र व्यवस्थापन गर्नुहोस्।
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={onReload}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {loading ? 'लोड हुँदै...' : 'पुनः लोड'}
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162d4a] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{uploading ? 'अपलोड हुँदै...' : 'नयाँ तस्बिर अपलोड गर्नुहोस्'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {mediaLibrary.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-medium text-slate-600">
            अहिलेसम्म लाइब्रेरीमा कुनै तस्बिर अपलोड गरिएको छैन।
          </p>
          <p className="mt-1 text-xs text-slate-500">
            माथिको बटनबाट PNG, JPG वा WebP तस्बिर अपलोड गर्नुहोस् — स्वचालित रूपमा सानो र छिटो आकारमा सुरक्षित हुन्छ।
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {mediaLibrary.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <img
                src={item.dataUrl}
                alt={item.name}
                className="h-36 w-full bg-slate-100 object-cover"
              />
              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <p className="truncate text-xs font-bold text-slate-900">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                    {Math.round(item.sizeBytes / 1024)} KB
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyRef(item.id)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedId === item.id ? 'कपी भयो!' : 'लिंक कपी'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => void handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>हटाउनुहोस्</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onLoadMore}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? 'लोड हुँदै...' : 'थप तस्बिर लोड गर्नुहोस्'}
          </button>
        </div>
      )}
    </div>
  );
};
