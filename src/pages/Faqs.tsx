import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  HelpCircle,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { FaqItem } from '../types';
import { adminApi } from '../api/adminApi';
import ConfirmModal from '../components/common/ConfirmModal';

export default function Faqs() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, active: 0, inactive: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadFaqs = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getFaqs({
        search: searchQuery,
        status: statusFilter,
        page,
        limit: pageSize,
      });
      setFaqs(res.faqs || []);
      setCounts(res.counts || { total: 0, active: 0, inactive: 0 });
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalCount(res.pagination?.total ?? (res.faqs?.length || 0));
    } catch (err: any) {
      console.error('Failed to load FAQs:', err);
      toast.error(err?.message || 'Failed to load FAQs');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, page, pageSize]);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  const handleOpenCreate = () => {
    setEditingFaq(null);
    setQuestion('');
    setAnswer('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (faq: FaqItem) => {
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setIsActive(faq.isActive);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      toast.error('Please enter a question');
      return;
    }
    if (!answer.trim()) {
      toast.error('Please enter an answer');
      return;
    }

    try {
      setIsSaving(true);
      if (editingFaq) {
        const id = editingFaq.id || editingFaq._id || '';
        const updated = await adminApi.updateFaq(id, {
          question: question.trim(),
          answer: answer.trim(),
          isActive,
        });
        setFaqs((prev) => prev.map((f) => (f.id === id || f._id === id ? updated : f)));
        adminApi.addActivityLog('Updated FAQ', `Updated FAQ: ${updated.question}`);
        toast.success('FAQ updated successfully.');
      } else {
        const created = await adminApi.createFaq({
          question: question.trim(),
          answer: answer.trim(),
          isActive,
        });
        adminApi.addActivityLog('Created FAQ', `Added FAQ: ${created.question}`);
        toast.success('FAQ added successfully.');
      }
      setIsModalOpen(false);
      await loadFaqs();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save FAQ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (faq: FaqItem) => {
    const id = faq.id || faq._id || '';
    const nextActive = !faq.isActive;
    try {
      const updated = await adminApi.toggleFaqStatus(id, nextActive);
      setFaqs((prev) => prev.map((f) => (f.id === id || f._id === id ? updated : f)));
      toast.success(`FAQ marked as ${nextActive ? 'Active' : 'Inactive'}.`);
      loadFaqs();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id || deleteTarget._id || '';
    try {
      setIsDeleting(true);
      await adminApi.deleteFaq(id);
      adminApi.addActivityLog('Deleted FAQ', `Removed FAQ: ${deleteTarget.question}`);
      toast.success('FAQ deleted successfully.');
      setDeleteTarget(null);
      await loadFaqs();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete FAQ');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">FAQs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Frequently Asked Questions displayed on the customer website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add FAQ</span>
          </button>
        </div>
      </div>

      {/* 2. SEARCH (LEFT) & FILTER (RIGHT) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Left: Search */}
        <div className="relative flex-1 sm:max-w-md bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search question or answer..."
            className="w-full bg-slate-50 border border-slate-200/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>

        {/* Right: Status Filter */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs flex flex-wrap items-center gap-1.5 shrink-0 self-start sm:self-auto">
          {(['all', 'active', 'inactive'] as const).map((tab) => {
            const label = tab === 'all' ? 'All' : tab === 'active' ? 'Active' : 'Inactive';
            const badge =
              tab === 'all' ? counts.total : tab === 'active' ? counts.active : counts.inactive;
            return (
              <button
                key={tab}
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  statusFilter === tab
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    statusFilter === tab
                      ? 'bg-slate-800 text-slate-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. FAQS TABLE */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 text-[#00A389] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading FAQs...</p>
          </div>
        ) : faqs.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No FAQs Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'all'
                ? 'No FAQs matched your search or status filter.'
                : 'Click "Add FAQ" above to create your first question.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6 w-12">#</th>
                  <th className="py-3.5 px-4">Question & Answer</th>
                  <th className="py-3.5 px-4 w-32">Status</th>
                  <th className="py-3.5 px-6 text-right w-28">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {faqs.map((faq, idx) => (
                  <tr key={faq.id || faq._id || idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6 font-mono text-slate-400 font-bold align-top">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-4 px-4 align-top max-w-2xl">
                      <div className="font-bold text-slate-900 text-sm leading-snug">
                        {faq.question}
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed whitespace-pre-line">
                        {faq.answer}
                      </p>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap align-top">
                      <button
                        onClick={() => handleToggleStatus(faq)}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer inline-flex items-center space-x-1.5 ${
                          faq.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                        title="Click to toggle active status"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            faq.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span>{faq.isActive ? 'Active' : 'Inactive'}</span>
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap align-top">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleOpenEdit(faq)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                          title="Edit FAQ"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(faq)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                          title="Delete FAQ"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!isLoading && totalCount > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="sm:w-1/3 text-center sm:text-left">
              <span>
                Showing{' '}
                <strong className="text-slate-800 font-bold">
                  {(page - 1) * pageSize + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-slate-800 font-bold">
                  {Math.min(page * pageSize, totalCount)}
                </strong>{' '}
                of <strong className="text-slate-800 font-bold">{totalCount}</strong> FAQs
              </span>
            </div>

            {totalPages > 1 && (
              <div className="sm:w-1/3 flex items-center justify-center space-x-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                  title="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => {
                  if (
                    totalPages > 6 &&
                    pNum !== 1 &&
                    pNum !== totalPages &&
                    Math.abs(pNum - page) > 1
                  ) {
                    if (pNum === 2 || pNum === totalPages - 1) {
                      return (
                        <span key={pNum} className="px-1 text-slate-400 select-none">
                          ...
                        </span>
                      );
                    }
                    return null;
                  }

                  const active = pNum === page;
                  return (
                    <button
                      key={pNum}
                      onClick={() => setPage(pNum)}
                      className={`min-w-8 h-8 px-2.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                        active
                          ? 'bg-[#00A389] text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                  title="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="hidden sm:block sm:w-1/3 text-right">
              {totalPages > 1 && (
                <span className="text-[11px] text-slate-400 font-medium">
                  Page {page} of {totalPages}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT FAQ MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                {editingFaq ? 'Edit FAQ' : 'Add New FAQ'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Question *
                </label>
                <input
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. How does a Day Pass work on GYM ON?"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Answer *
                </label>
                <textarea
                  rows={4}
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Provide a clear, helpful answer for customers..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white resize-y"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-xs font-bold text-slate-800 block">Active Status</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    isActive ? 'bg-[#00A389]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-60 shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingFaq ? 'Update FAQ' : 'Save FAQ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete FAQ"
        itemName={deleteTarget?.question}
        itemType="FAQ"
        description="Are you sure you want to delete this FAQ? It will be permanently removed from the database."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
