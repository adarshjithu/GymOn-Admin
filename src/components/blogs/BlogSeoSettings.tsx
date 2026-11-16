import { useState } from 'react';
import {
  Globe,
  Sparkles,
  Share2,
  Search,
  HelpCircle,
  Upload,
} from 'lucide-react';
import type { BlogSEO } from '../../types';
import { adminApi } from '../../api/adminApi';

interface BlogSeoSettingsProps {
  seo: BlogSEO;
  onChange: (seo: BlogSEO) => void;
  blogTitle: string;
  blogExcerpt: string;
  blogSlug: string;
  featuredImage: string;
}

export default function BlogSeoSettings({
  seo,
  onChange,
  blogTitle,
  blogExcerpt,
  blogSlug,
  featuredImage,
}: BlogSeoSettingsProps) {
  const [activePreviewTab, setActivePreviewTab] = useState<'google' | 'social'>('google');
  const [isUploadingOg, setIsUploadingOg] = useState(false);

  const metaTitle = seo.metaTitle || '';
  const metaDescription = seo.metaDescription || '';
  const focusKeyword = seo.focusKeyword || '';
  const canonicalUrl = seo.canonicalUrl || '';
  const ogTitle = seo.ogTitle || '';
  const ogDescription = seo.ogDescription || '';
  const ogImage = seo.ogImage || '';

  const updateField = (field: keyof BlogSEO, val: string) => {
    onChange({
      ...seo,
      [field]: val,
    });
  };

  // Auto-suggest SEO details from blog title and excerpt
  const handleAutoSuggest = () => {
    const suggestedTitle = blogTitle
      ? `${blogTitle.trim().slice(0, 60)}${blogTitle.length < 50 ? ' | GYMON' : ''}`
      : '';
    const suggestedDesc = blogExcerpt
      ? blogExcerpt.trim().slice(0, 160)
      : blogTitle
      ? `Read ${blogTitle} on GYMON. Find out everything you need to know about fitness, workout routines and day passes.`
      : '';

    onChange({
      ...seo,
      metaTitle: metaTitle || suggestedTitle,
      metaDescription: metaDescription || suggestedDesc,
      ogTitle: ogTitle || suggestedTitle || metaTitle,
      ogDescription: ogDescription || suggestedDesc || metaDescription,
      ogImage: ogImage || featuredImage,
    });
  };

  const handleOgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingOg(true);
      const url = await adminApi.uploadBlogImage(file);
      updateField('ogImage', url);
    } catch (err: any) {
      alert(err?.message || 'Failed to upload Open Graph image');
    } finally {
      setIsUploadingOg(false);
    }
  };

  // Recommended character lengths & status
  // Meta Title: recommended ~50 to 60 characters
  const titleLen = metaTitle.length;
  let titleBadgeColor = 'text-slate-500 bg-slate-100';
  if (titleLen >= 40 && titleLen <= 65) titleBadgeColor = 'text-emerald-700 bg-emerald-50 border border-emerald-200';
  else if (titleLen > 65) titleBadgeColor = 'text-amber-700 bg-amber-50 border border-amber-200';

  // Meta Description: recommended ~140 to 160 characters
  const descLen = metaDescription.length;
  let descBadgeColor = 'text-slate-500 bg-slate-100';
  if (descLen >= 120 && descLen <= 165) descBadgeColor = 'text-emerald-700 bg-emerald-50 border border-emerald-200';
  else if (descLen > 165) descBadgeColor = 'text-amber-700 bg-amber-50 border border-amber-200';

  const previewDisplayTitle = metaTitle || blogTitle || 'Blog Article Title';
  const previewDisplayDesc =
    metaDescription ||
    blogExcerpt ||
    'Discover helpful fitness advice, workout tips, and gym recommendations on the official GYMON blog.';
  const previewUrl = `https://gymon.in/blog/${blogSlug || 'article-slug'}`;
  const displayOgImage = ogImage || featuredImage || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=80';

  return (
    <div className="space-y-6">
      {/* HEADER WITH AUTO-SUGGEST BUTTON */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-teal-50/60 border border-teal-100 rounded-2xl">
        <div className="flex items-center space-x-2.5">
          <Globe className="h-5 w-5 text-[#00A389]" />
          <div>
            <h4 className="text-xs font-black text-slate-900 tracking-tight">Search Engine & Social Optimization</h4>
            <p className="text-[11px] text-slate-500">
              Customize how this article ranks on Google and renders when shared across WhatsApp, LinkedIn, and X.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAutoSuggest}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#00A389] bg-white border border-[#00A389]/30 hover:bg-[#00A389]/10 shadow-2xs flex items-center space-x-1.5 cursor-pointer transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Auto-fill from Article</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: EDITABLE INPUTS */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Meta Title */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>SEO Meta Title</span>
                <span className="text-slate-400 font-normal">(recommended 50–60 chars)</span>
              </label>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${titleBadgeColor}`}>
                {titleLen} / 60
              </span>
            </div>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => updateField('metaTitle', e.target.value)}
              placeholder={blogTitle ? `${blogTitle} | GYMON` : 'e.g. 10 Proven Tips to Build Consistent Gym Habits | GYMON'}
              className="w-full px-3.5 py-2.5 text-xs border border-slate-200/90 rounded-xl outline-none focus:border-[#00A389] bg-white text-slate-900 transition-colors shadow-2xs"
            />
          </div>

          {/* 2. Meta Description */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>SEO Meta Description</span>
                <span className="text-slate-400 font-normal">(recommended 150–160 chars)</span>
              </label>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${descBadgeColor}`}>
                {descLen} / 160
              </span>
            </div>
            <textarea
              rows={3}
              value={metaDescription}
              onChange={(e) => updateField('metaDescription', e.target.value)}
              placeholder="e.g. Learn how to build lasting workout habits in 2026 with 10 actionable, research-backed fitness strategies from GYMON experts."
              className="w-full px-3.5 py-2.5 text-xs border border-slate-200/90 rounded-xl outline-none focus:border-[#00A389] bg-white text-slate-900 transition-colors shadow-2xs resize-none"
            />
          </div>

          {/* 3. Focus Keyword & Canonical URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">Focus Keyword</label>
              <input
                type="text"
                value={focusKeyword}
                onChange={(e) => updateField('focusKeyword', e.target.value)}
                placeholder="e.g. gym consistency habits"
                className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-xl outline-none focus:border-[#00A389] bg-white text-slate-900 shadow-2xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">Canonical URL (optional)</label>
              <input
                type="url"
                value={canonicalUrl}
                onChange={(e) => updateField('canonicalUrl', e.target.value)}
                placeholder="https://gymon.in/blog/your-slug"
                className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-xl outline-none focus:border-[#00A389] bg-white text-slate-900 shadow-2xs"
              />
            </div>
          </div>

          {/* 4. Open Graph Social Metadata */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <h5 className="text-xs font-black text-slate-800 flex items-center space-x-1.5">
              <Share2 className="h-3.5 w-3.5 text-indigo-500" />
              <span>Social Media Card (Open Graph)</span>
            </h5>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">OG Social Title</label>
                <input
                  type="text"
                  value={ogTitle}
                  onChange={(e) => updateField('ogTitle', e.target.value)}
                  placeholder={previewDisplayTitle}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">OG Social Description</label>
                <textarea
                  rows={2}
                  value={ogDescription}
                  onChange={(e) => updateField('ogDescription', e.target.value)}
                  placeholder={previewDisplayDesc}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] bg-white resize-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">OG Share Image URL</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="url"
                    value={ogImage}
                    onChange={(e) => updateField('ogImage', e.target.value)}
                    placeholder="Leave empty to use Featured Image"
                    className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] bg-white"
                  />
                  <label className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer flex items-center space-x-1 shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{isUploadingOg ? '...' : 'Upload'}</span>
                    <input type="file" accept="image/*" onChange={handleOgImageUpload} className="hidden" disabled={isUploadingOg} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE REAL-TIME PREVIEW CARDS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                <Search className="h-3.5 w-3.5 text-[#00A389]" />
                <span>Search & Social Previews</span>
              </span>

              {/* Preview Tabs */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setActivePreviewTab('google')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    activePreviewTab === 'google'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Google SERP
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewTab('social')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    activePreviewTab === 'social'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Social Card
                </button>
              </div>
            </div>

            {/* TAB 1: GOOGLE SEARCH RESULTS PREVIEW */}
            {activePreviewTab === 'google' && (
              <div className="p-4 bg-slate-50/70 border border-slate-200/70 rounded-xl space-y-1.5 font-sans animate-in fade-in">
                <div className="flex items-center space-x-2 text-[11px] text-slate-600">
                  <div className="h-4 w-4 rounded-full bg-[#00A389] text-white text-[9px] font-bold flex items-center justify-center">
                    G
                  </div>
                  <div className="truncate">
                    <span className="text-slate-900 font-semibold">GYMON</span>
                    <span className="text-slate-400 mx-1">›</span>
                    <span className="text-slate-500 truncate">{previewUrl}</span>
                  </div>
                </div>

                <div className="text-blue-700 hover:underline text-sm font-semibold leading-snug cursor-pointer line-clamp-2">
                  {previewDisplayTitle}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {previewDisplayDesc}
                </p>
              </div>
            )}

            {/* TAB 2: SOCIAL SHARE PREVIEW */}
            {activePreviewTab === 'social' && (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs animate-in fade-in">
                <div className="h-36 w-full bg-slate-100 overflow-hidden relative">
                  <img
                    src={displayOgImage}
                    alt="OG Social Card Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 space-y-1 bg-slate-50">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">GYMON.IN</div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">
                    {ogTitle || previewDisplayTitle}
                  </div>
                  <div className="text-[11px] text-slate-500 line-clamp-2">
                    {ogDescription || previewDisplayDesc}
                  </div>
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-400 leading-normal flex items-start space-x-1 pt-1">
              <HelpCircle className="h-3 w-3 shrink-0 mt-0.5 text-slate-400" />
              <span>
                Search engines automatically render the primary title tag, meta description, and open graph markup present in the HTML response.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
