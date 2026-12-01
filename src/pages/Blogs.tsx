import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Upload,
  X,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Check,
  Globe,
} from 'lucide-react';
import type { BlogItem, BlogStatus, BlogSEO, MasterBlogCategory } from '../types';
import { adminApi } from '../api/adminApi';
import RichTextEditor from '../components/blogs/RichTextEditor';
import BlogSeoSettings from '../components/blogs/BlogSeoSettings';
import { BlogsSkeleton } from '../components/skeletons';

const FALLBACK_CATEGORIES = [
  'Fitness & Wellness',
  'Workout Plans',
  'Nutrition & Diet',
  'Gym Reviews',
  'Bodybuilding & Strength',
  'Cardio & Fat Loss',
  'Industry News',
];

export default function Blogs() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [masterCategories, setMasterCategories] = useState<MasterBlogCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'published' | 'draft'>('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0 });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Active blog category options sourced from Master Data
  const categoryOptions = masterCategories.length > 0
    ? masterCategories.filter((c) => c.status === 'Active').map((c) => c.name)
    : FALLBACK_CATEGORIES;

  // Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogItem | null>(null);
  const [activeFormTab, setActiveFormTab] = useState<'content' | 'seo'>('content');
  const [isSaving, setIsSaving] = useState(false);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [isCustomSlug, setIsCustomSlug] = useState(false);
  const [formExcerpt, setFormExcerpt] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState(FALLBACK_CATEGORIES[0]);
  const [formAuthor, setFormAuthor] = useState('GYM ON Editorial');
  const [formFeaturedImage, setFormFeaturedImage] = useState('');
  const [formFeaturedImageAlt, setFormFeaturedImageAlt] = useState('');
  const [formSeo, setFormSeo] = useState<BlogSEO>({});
  const [isUploadingThumb, setIsUploadingThumb] = useState(false);

  // Delete Modal State
  const [deleteBlogTarget, setDeleteBlogTarget] = useState<BlogItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'error') {
      toast.error(message);
    } else {
      toast.success(message);
    }
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadBlogs = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getBlogs({
        search: searchQuery,
        category: categoryFilter,
        status: statusFilter,
        page,
        limit: 10,
      });

      setBlogs(res.blogs || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalCount(res.pagination?.total || 0);
      setStats(res.counts || { total: 0, published: 0, draft: 0 });
    } catch (err: any) {
      console.error('Failed to load blogs:', err);
      showNotification(err?.message || 'Failed to load blog articles', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, categoryFilter, statusFilter, page]);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  useEffect(() => {
    adminApi
      .getBlogCategories()
      .then((cats) => {
        if (Array.isArray(cats)) {
          setMasterCategories(cats);
        }
      })
      .catch(() => {});
  }, []);

  // Generate clean slug from title
  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (newTitle: string) => {
    setFormTitle(newTitle);
    if (!isCustomSlug && !editingBlog) {
      setFormSlug(slugify(newTitle));
    }
  };

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingBlog(null);
    setFormTitle('');
    setFormSlug('');
    setIsCustomSlug(false);
    setFormExcerpt('');
    setFormContent(`
      <h2>Introduction</h2>
      <p>Write an engaging opening that hooks the reader and introduces the core topic.</p>
      
      <h2>Main Insights</h2>
      <p>Break down the primary actionable advice, workout techniques, or nutritional strategies.</p>
      
      <blockquote>"Consistency in small habits leads to remarkable lifelong fitness transformations."</blockquote>
      
      <h2>Summary & Takeaways</h2>
      <ul>
        <li>Key point 1</li>
        <li>Key point 2</li>
      </ul>
    `);
    setFormCategory(categoryOptions[0] || FALLBACK_CATEGORIES[0]);
    setFormAuthor('GYM ON Editorial');
    setFormFeaturedImage('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80');
    setFormFeaturedImageAlt('');
    setFormSeo({});
    setActiveFormTab('content');
    setIsEditorOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (blog: BlogItem) => {
    setEditingBlog(blog);
    setFormTitle(blog.title || '');
    setFormSlug(blog.slug || '');
    setIsCustomSlug(true);
    setFormExcerpt(blog.excerpt || '');
    setFormContent(blog.content || '');
    setFormCategory(blog.category || categoryOptions[0] || FALLBACK_CATEGORIES[0]);
    setFormAuthor(blog.author || 'GYM ON Editorial');
    setFormFeaturedImage(blog.featuredImage || '');
    setFormFeaturedImageAlt(blog.featuredImageAlt || blog.title || '');
    setFormSeo(blog.seo || {});
    setActiveFormTab('content');
    setIsEditorOpen(true);
  };

  // Handle Featured Image Upload
  const handleFeaturedImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingThumb(true);
      const url = await adminApi.uploadBlogImage(file);
      setFormFeaturedImage(url);
      toast.success('Featured image uploaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload featured image');
    } finally {
      setIsUploadingThumb(false);
    }
  };

  // Save Blog (Draft or Publish)
  const handleSaveBlog = async (targetStatus: BlogStatus) => {
    if (!formTitle.trim()) {
      toast.error('Please provide an article title');
      return;
    }
    if (!formContent.trim()) {
      toast.error('Please write article content');
      return;
    }

    try {
      setIsSaving(true);
      const finalSlug = formSlug.trim() ? slugify(formSlug) : slugify(formTitle);

      const payload: Partial<BlogItem> = {
        title: formTitle.trim(),
        slug: finalSlug,
        excerpt: formExcerpt.trim(),
        content: formContent,
        category: formCategory,
        author: formAuthor.trim(),
        featuredImage: formFeaturedImage.trim(),
        featuredImageAlt: formFeaturedImageAlt.trim() || formTitle.trim(),
        seo: {
          metaTitle: formSeo.metaTitle || formTitle,
          metaDescription: formSeo.metaDescription || formExcerpt,
          focusKeyword: formSeo.focusKeyword || '',
          canonicalUrl: formSeo.canonicalUrl || '',
          ogTitle: formSeo.ogTitle || formSeo.metaTitle || formTitle,
          ogDescription: formSeo.ogDescription || formSeo.metaDescription || formExcerpt,
          ogImage: formSeo.ogImage || formFeaturedImage,
        },
        status: targetStatus,
      };

      if (editingBlog) {
        const id = editingBlog._id || editingBlog.id;
        await adminApi.updateBlog(id, payload);
        showNotification(
          targetStatus === 'published'
            ? 'Article updated and live on GYMON'
            : 'Article changes saved as draft'
        );
      } else {
        await adminApi.createBlog(payload);
        showNotification(
          targetStatus === 'published'
            ? 'New article published successfully!'
            : 'New article draft saved successfully!'
        );
      }

      setIsEditorOpen(false);
      loadBlogs();
    } catch (err: any) {
      console.error('Error saving blog:', err);
      showNotification(err?.message || 'Failed to save blog article', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Quick toggle Publish / Unpublish
  const handleTogglePublish = async (blog: BlogItem) => {
    const id = blog._id || blog.id;
    const newStatus: BlogStatus = blog.status === 'published' ? 'draft' : 'published';

    try {
      await adminApi.updateBlogStatus(id, newStatus);
      showNotification(
        newStatus === 'published'
          ? `"${blog.title}" is now published and visible to users!`
          : `"${blog.title}" has been unpublished and moved to drafts.`
      );
      loadBlogs();
    } catch (err: any) {
      showNotification(err?.message || 'Failed to update article status', 'error');
    }
  };

  // Confirm delete
  const handleConfirmDelete = async () => {
    if (!deleteBlogTarget) return;
    const id = deleteBlogTarget._id || deleteBlogTarget.id;

    try {
      setIsDeleting(true);
      await adminApi.deleteBlog(id);
      showNotification(`"${deleteBlogTarget.title}" was deleted permanently.`);
      setDeleteBlogTarget(null);
      loadBlogs();
    } catch (err: any) {
      showNotification(err?.message || 'Failed to delete blog article', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Format date helper
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return '—';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  if (isLoading && blogs.length === 0) {
    return <BlogsSkeleton />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. TOP HEADER & PRIMARY ACTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-2.5">
            <BookOpen className="h-6 w-6 text-[#00A389]" />
            <span>Blog Articles & SEO</span>
          </h1>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-sm flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto transition-colors"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add New Blog</span>
        </button>
      </div>

      {/* FEEDBACK ALERT BANNER */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border border-rose-300 text-rose-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
          <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">Total Articles</div>
            <div className="text-xl font-black text-slate-900">{stats.total}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">Live / Published</div>
            <div className="text-xl font-black text-emerald-700">{stats.published}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
          <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">Drafts</div>
            <div className="text-xl font-black text-amber-700">{stats.draft}</div>
          </div>
        </div>
      </div>

      {/* 3. SEARCH & FILTERS BAR */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search articles by title, excerpt, or author..."
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] transition-colors"
          />
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Dropdown */}
          <div className="flex items-center space-x-1.5 text-xs text-slate-600">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-800 outline-none focus:border-[#00A389] font-medium"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
            <button
              onClick={() => {
                setStatusFilter('All');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'All'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => {
                setStatusFilter('published');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'published'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Published
            </button>
            <button
              onClick={() => {
                setStatusFilter('draft');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'draft'
                  ? 'bg-white text-amber-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Drafts
            </button>
          </div>

          {/* Reset Filters */}
          {(searchQuery || categoryFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('All');
                setStatusFilter('All');
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4. BLOGS TABLE */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Article</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Author</th>
                <th className="py-3.5 px-4">Published / Created</th>
                <th className="py-3.5 px-4">Last Updated</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-4 w-44 bg-slate-200 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-28 bg-slate-100 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-24 bg-slate-100 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-28 bg-slate-100 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-24 bg-slate-100 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-6 w-20 bg-slate-100 rounded-full" /></td>
                    <td className="py-4 px-4 text-right"><div className="h-8 w-16 bg-slate-100 rounded-xl ml-auto" /></td>
                  </tr>
                ))
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <BookOpen className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                    <div className="font-bold text-slate-700 text-sm">No blog articles found</div>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {searchQuery || categoryFilter !== 'All' || statusFilter !== 'All'
                        ? 'Try clearing your search query or filters to find what you are looking for.'
                        : 'Get started by publishing your first fitness article or gym workout guide.'}
                    </p>
                    <button
                      onClick={handleOpenCreate}
                      className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-sm inline-flex items-center space-x-1"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Write First Article</span>
                    </button>
                  </td>
                </tr>
              ) : (
                blogs.map((blog) => {
                  const id = blog._id || blog.id;
                  const isPub = blog.status === 'published';

                  return (
                    <tr key={id} className="hover:bg-slate-50/60 transition-colors group">
                      {/* Featured Image & Title */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3 max-w-md">
                          <div className="h-12 w-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative">
                            {blog.featuredImage ? (
                              <img
                                src={blog.featuredImage}
                                alt={blog.featuredImageAlt || blog.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <FileText className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 group-hover:text-[#00A389] transition-colors truncate text-sm">
                              {blog.title}
                            </h3>
                            <p className="text-[11px] text-slate-400 font-mono truncate">
                              /blog/{blog.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {blog.category}
                        </span>
                      </td>

                      {/* Author */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-700">
                        {blog.author || 'Editorial'}
                      </td>

                      {/* Created / Published Date */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                        <div>{formatDate(blog.publishedAt || blog.createdAt)}</div>
                        <div className="text-[10px] text-slate-400">
                          {isPub ? 'Published' : 'Created'}
                        </div>
                      </td>

                      {/* Last Updated */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 text-[11px]">
                        {formatDate(blog.updatedAt || blog.createdAt)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            isPub
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                              isPub ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                            }`}
                          />
                          {isPub ? 'Published' : 'Draft'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          {/* View in Public App */}
                          <a
                            href={`http://localhost:3000/blog/${blog.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#00A389] hover:bg-teal-50 transition-colors"
                            title="Preview on Public User App"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEdit(blog)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Edit Article & SEO"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          {/* Publish / Unpublish Toggle */}
                          <button
                            onClick={() => handleTogglePublish(blog)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                              isPub
                                ? 'text-amber-700 hover:bg-amber-50 border border-amber-200'
                                : 'text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
                            }`}
                            title={isPub ? 'Unpublish to Draft' : 'Publish to Public Site'}
                          >
                            {isPub ? 'Unpublish' : 'Publish'}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteBlogTarget(blog)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Article"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION BAR */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="sm:w-1/3 text-center sm:text-left">
              Showing page <strong className="text-slate-800 font-bold">{page}</strong> of{' '}
              <strong className="text-slate-800 font-bold">{totalPages}</strong> ({totalCount} total)
            </div>

            <div className="sm:w-1/3 flex items-center justify-center space-x-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden sm:block sm:w-1/3" />
          </div>
        )}
      </div>

      {/* 5. ADD / EDIT BLOG FULL SCREEN MODAL */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 rounded-2xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                  <Edit3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">
                    {editingBlog ? 'Edit Blog Article' : 'Write New Blog Article'}
                  </h3>
                </div>
              </div>

              {/* Form Navigation Tabs */}
              <div className="flex items-center bg-slate-200/80 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveFormTab('content')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFormTab === 'content'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1. Article Content
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFormTab('seo')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeFormTab === 'seo'
                      ? 'bg-white text-[#00A389] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2. SEO & Social
                </button>
              </div>

              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {activeFormTab === 'content' ? (
                /* TAB 1: BASIC INFO & RICH TEXT EDITOR */
                <div className="space-y-5">
                  {/* Title & Slug */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-8 space-y-1">
                      <label className="text-xs font-bold text-slate-800 block">
                        Blog Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formTitle}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        placeholder="e.g. 10 Proven Tips to Build Consistent Gym Habits in 2026"
                        className="w-full px-4 py-2.5 text-sm font-semibold border border-slate-200 rounded-xl outline-none focus:border-[#00A389] transition-colors"
                        autoFocus
                      />
                    </div>

                    <div className="md:col-span-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800">URL Slug</label>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomSlug(false);
                            setFormSlug(slugify(formTitle));
                          }}
                          className="text-[10px] text-[#00A389] hover:underline font-bold"
                        >
                          Reset from title
                        </button>
                      </div>
                      <div className="flex items-center border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus-within:border-[#00A389] focus-within:bg-white transition-colors">
                        <span className="text-[11px] text-slate-400 font-mono">/blog/</span>
                        <input
                          type="text"
                          value={formSlug}
                          onChange={(e) => {
                            setIsCustomSlug(true);
                            setFormSlug(slugify(e.target.value));
                          }}
                          placeholder="article-slug"
                          className="w-full text-xs font-mono text-slate-800 outline-none bg-transparent ml-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Excerpt / Short Description */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-800 block">
                      Short Description / Excerpt
                    </label>
                    <textarea
                      rows={2}
                      value={formExcerpt}
                      onChange={(e) => setFormExcerpt(e.target.value)}
                      placeholder="Brief teaser summarizing the key takeaways for blog cards and search snippet..."
                      className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] transition-colors resize-none"
                    />
                  </div>

                  {/* Category, Author, Featured Image Alt */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-800 block">Category</label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none focus:border-[#00A389] font-medium"
                      >
                        {(formCategory && !categoryOptions.includes(formCategory)
                          ? [formCategory, ...categoryOptions]
                          : categoryOptions
                        ).map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-800 block">Author Name</label>
                      <input
                        type="text"
                        value={formAuthor}
                        onChange={(e) => setFormAuthor(e.target.value)}
                        placeholder="e.g. Rahul Verma"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-800 block">Image Alt Text (SEO)</label>
                      <input
                        type="text"
                        value={formFeaturedImageAlt}
                        onChange={(e) => setFormFeaturedImageAlt(e.target.value)}
                        placeholder="Descriptive image caption for accessibility"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                      />
                    </div>
                  </div>

                  {/* Featured Image Upload & Preview */}
                  <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
                    <label className="text-xs font-bold text-slate-800 block">Featured Header Image</label>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-8 flex items-center space-x-2">
                        <input
                          type="url"
                          value={formFeaturedImage}
                          onChange={(e) => setFormFeaturedImage(e.target.value)}
                          placeholder="https://images.unsplash.com/photo-..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:border-[#00A389] bg-white"
                        />
                        <label className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer flex items-center space-x-1 shrink-0">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{isUploadingThumb ? '...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFeaturedImageUpload}
                            className="hidden"
                            disabled={isUploadingThumb}
                          />
                        </label>
                      </div>

                      <div className="sm:col-span-4 h-20 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                        {formFeaturedImage ? (
                          <img
                            src={formFeaturedImage}
                            alt="Featured Thumbnail Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-[11px]">
                            No image selected
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Rich Text Editor */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-800 block">
                      Article Content & Formatting <span className="text-rose-500">*</span>
                    </label>
                    <RichTextEditor
                      value={formContent}
                      onChange={setFormContent}
                      placeholder="Write your in-depth fitness article here. Add headings, lists, tables, quotes, and images..."
                      minHeight="400px"
                    />
                  </div>
                </div>
              ) : (
                /* TAB 2: SEO SETTINGS */
                <BlogSeoSettings
                  seo={formSeo}
                  onChange={setFormSeo}
                  blogTitle={formTitle}
                  blogExcerpt={formExcerpt}
                  blogSlug={formSlug || slugify(formTitle)}
                  featuredImage={formFeaturedImage}
                />
              )}
            </div>

            {/* Modal Bottom Action Bar */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-500 font-medium">Status:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    editingBlog?.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {editingBlog?.status || 'New Draft'}
                </span>
              </div>

              <div className="flex items-center space-x-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                {/* Save as Draft */}
                <button
                  type="button"
                  onClick={() => handleSaveBlog('draft')}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save as Draft'}
                </button>

                {/* Publish Now */}
                <button
                  type="button"
                  onClick={() => handleSaveBlog('published')}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
                >
                  <Globe className="h-4 w-4" />
                  <span>{isSaving ? 'Publishing...' : 'Publish to User App'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. DELETE CONFIRMATION MODAL */}
      {deleteBlogTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">Delete Blog Article?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800">&quot;{deleteBlogTarget.title}&quot;</strong>? This action cannot be undone and will immediately remove the article from the public site.
              </p>
            </div>

            <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteBlogTarget(null)}
                className="flex-1 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Blog'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
