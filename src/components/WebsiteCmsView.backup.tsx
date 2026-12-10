import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { HOMEPAGE_CONTENT } from '../data/homepageContent';
import { CONSTITUENT_ORGANIZATIONS } from '../data/organizationsContent';
import type { StaffUser } from '../types';

interface Props {
  currentUser: StaffUser | null;
  isAdmin: boolean;
  adminEmail: string | null;
}

type WebsiteContent = {
  homepage: typeof HOMEPAGE_CONTENT;
  organizations: typeof CONSTITUENT_ORGANIZATIONS;
};

const DEFAULT_CONTENT: WebsiteContent = {
  homepage: HOMEPAGE_CONTENT,
  organizations: CONSTITUENT_ORGANIZATIONS,
};

export const WebsiteCmsView: React.FC<Props> = ({ currentUser, isAdmin, adminEmail }) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    const loadContent = async () => {
      try {
        const snapshot = await getDoc(
          doc(db, 'publicSiteContent', 'draft')
        );

        const data = snapshot.exists()
          ? snapshot.data().content
          : DEFAULT_CONTENT;

        setContent(JSON.stringify(data, null, 2));
      } catch (error) {
        console.error('CMS load error:', error);
        setContent(JSON.stringify(DEFAULT_CONTENT, null, 2));
        setMessage('सामग्री लोड भएन। Firestore Rules जाँच आवश्यक छ।');
      } finally {
        setLoading(false);
      }
    };

    void loadContent();
  }, [isAdmin]);

  const saveContent = async (publish: boolean) => {
    if (!isAdmin || (!currentUser?.uid && !adminEmail)) return;

    let parsed: WebsiteContent;

    try {
      parsed = JSON.parse(content) as WebsiteContent;

      if (!parsed.homepage || !Array.isArray(parsed.organizations)) {
        throw new Error('Invalid content structure');
      }

      if (parsed.organizations.length !== 4) {
        throw new Error('चारवटै संगठनको विवरण आवश्यक छ।');
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `JSON त्रुटि: ${error.message}`
          : 'सामग्रीको ढाँचा मिलेन।'
      );
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const payload = {
        content: parsed,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser?.uid ?? adminEmail ?? 'admin',
      };

      await setDoc(doc(db, 'publicSiteContent', 'draft'), {
        ...payload,
        status: 'draft',
      });

      if (publish) {
        await setDoc(doc(db, 'publicSiteContent', 'published'), {
          ...payload,
          status: 'published',
          publishedAt: serverTimestamp(),
        });
      }

      setMessage(
        publish
          ? 'सामग्री Publish भयो।'
          : 'Draft सुरक्षित भयो।'
      );
    } catch (error) {
      console.error('CMS save error:', error);
      setMessage('Save भएन। Firestore Rules अनुमति जाँच गर्नुहोस्।');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
        यो सुविधा Super Admin का लागि मात्र उपलब्ध छ।
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Website Content Management
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Homepage र चारवटै संगठनको सम्पूर्ण सामग्री यहाँबाट सम्पादन गर्नुहोस्।
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">सामग्री लोड हुँदैछ...</p>
      ) : (
        <>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            spellCheck={false}
            className="min-h-[600px] w-full rounded-xl border border-slate-300 bg-slate-950 p-4 font-mono text-xs leading-6 text-green-300 outline-none focus:border-blue-500"
            aria-label="Website content JSON editor"
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveContent(false)}
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void saveContent(true)}
              className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              Publish Website
            </button>
          </div>

          {message && (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              {message}
            </p>
          )}
        </>
      )}
    </section>
  );
};
