import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Mail,
  Phone,
  MapPin,
  Search,
  Edit2,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Save,
} from 'lucide-react';
import type { ContactMessageItem, GymOnContactInfo } from '../types';
import { adminApi } from '../api/adminApi';
import ConfirmModal from '../components/common/ConfirmModal';

export default function Contacts() {
  // GYM ON Public Contact Info (shown on User App)
  const [contactInfo, setContactInfo] = useState<GymOnContactInfo>({
    email: 'support@gymon.ai.studio',
    phone: '+91 98765 43210',
    location: 'Kochi, Kerala, India',
  });
  const [isLoadingInfo, setIsLoadingInfo] = useState(true);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [isSavingInfo, setIsSavingInfo] = useState(false);

  // Contact Messages List State
  const [contacts, setContacts] = useState<ContactMessageItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, resolved: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  // Resolving / Deleting State
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessageItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadContactInfo = useCallback(async () => {
    try {
      setIsLoadingInfo(true);
      const info = await adminApi.getContactInfo();
      setContactInfo(info);
    } catch (err: any) {
      console.error('Failed to load GYM ON contact info:', err);
      toast.error(err?.message || 'Failed to load GYM ON contact info');
    } finally {
      setIsLoadingInfo(false);
    }
  }, []);

  const loadContacts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getContacts({
        search: searchQuery,
        status: statusFilter,
        page,
        limit: pageSize,
      });
      setContacts(res.contacts || []);
      setCounts(res.counts || { total: 0, pending: 0, resolved: 0 });
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalCount(res.pagination?.total ?? (res.contacts?.length || 0));
    } catch (err: any) {
      console.error('Failed to load contact messages:', err);
      toast.error(err?.message || 'Failed to load contact messages');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, page, pageSize]);

  useEffect(() => {
    loadContactInfo();
  }, [loadContactInfo]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const handleOpenEditInfo = () => {
    setEditEmail(contactInfo.email);
    setEditPhone(contactInfo.phone);
    setEditLocation(contactInfo.location);
    setIsInfoModalOpen(true);
  };

  const handleSaveContactInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmail.trim() || !/^\S+@\S+\.\S+$/.test(editEmail.trim())) {
      toast.error('Please enter a valid support email');
      return;
    }
    if (!editPhone.trim()) {
      toast.error('Please enter a phone number');
      return;
    }
    if (!editLocation.trim()) {
      toast.error('Please enter a location');
      return;
    }

    try {
      setIsSavingInfo(true);
      const updated = await adminApi.updateContactInfo({
        email: editEmail.trim(),
        phone: editPhone.trim(),
        location: editLocation.trim(),
      });
      setContactInfo(updated);
      setIsInfoModalOpen(false);
      adminApi.addActivityLog('Updated Contact Info', `Updated GYM ON contact details (${updated.email})`);
      toast.success('GYM ON contact details updated for customer website.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update contact details');
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleToggleResolved = async (item: ContactMessageItem) => {
    const id = item.id || item._id || '';
    const nextResolved = !item.isResolved;
    try {
      setResolvingId(id);
      const updated = await adminApi.resolveContact(id, nextResolved);
      setContacts((prev) => prev.map((c) => (c.id === id || c._id === id ? updated : c)));
      toast.success(nextResolved ? 'Issue marked as resolved.' : 'Issue reopened as pending.');
      await loadContacts();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update contact status');
    } finally {
      setResolvingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id || deleteTarget._id || '';
    try {
      setIsDeleting(true);
      await adminApi.deleteContact(id);
      toast.success('Contact message deleted.');
      setDeleteTarget(null);
      await loadContacts();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete contact message');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '-';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Contacts &amp; Support Info
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage GYM ON public contact details shown on the customer app and resolve submitted messages.
          </p>
        </div>
      </div>

      {/* 2. GYM ON PUBLIC CONTACT INFO SECTION (SHOWN ON USER APP) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm font-black text-slate-900">
                GYM ON Contact Details
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/20">
                Shown in User App
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              These contact details are dynamically displayed on the customer website&apos;s Contact page.
            </p>
          </div>

          <button
            onClick={handleOpenEditInfo}
            disabled={isLoadingInfo}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-60 shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors self-start sm:self-auto"
          >
            <Edit2 className="h-3.5 w-3.5" />
            <span>Update Contact Info</span>
          </button>
        </div>

        {isLoadingInfo ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 bg-slate-100 rounded-xl border border-slate-200/60" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 flex items-start space-x-3">
              <div className="h-9 w-9 rounded-xl bg-[#00A389]/10 text-[#00A389] flex items-center justify-center shrink-0">
                <Mail className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Email Us
                </span>
                <p className="text-xs font-bold text-slate-800 mt-0.5 break-all">
                  {contactInfo.email}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 flex items-start space-x-3">
              <div className="h-9 w-9 rounded-xl bg-[#00A389]/10 text-[#00A389] flex items-center justify-center shrink-0">
                <Phone className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Call Us
                </span>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  {contactInfo.phone}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-4 flex items-start space-x-3">
              <div className="h-9 w-9 rounded-xl bg-[#00A389]/10 text-[#00A389] flex items-center justify-center shrink-0">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Location
                </span>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  {contactInfo.location}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. SEARCH (LEFT) & STATUS FILTER (RIGHT) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 sm:max-w-md bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email or message..."
            className="w-full bg-slate-50 border border-slate-200/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs flex flex-wrap items-center gap-1.5 shrink-0 self-start sm:self-auto">
          {(['all', 'pending', 'resolved'] as const).map((tab) => {
            const label = tab === 'all' ? 'All' : tab === 'pending' ? 'Pending' : 'Resolved';
            const badge =
              tab === 'all' ? counts.total : tab === 'pending' ? counts.pending : counts.resolved;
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

      {/* 4. CONTACT MESSAGES TABLE */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 text-[#00A389] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading Contact Messages...</p>
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <MessageSquare className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Contact Messages Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'all'
                ? 'No messages matched your search or status filter.'
                : 'Messages submitted from the customer Contact page will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[750px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6 w-12">#</th>
                  <th className="py-3.5 px-4 w-56">Sender</th>
                  <th className="py-3.5 px-4">Message</th>
                  <th className="py-3.5 px-4 w-40">Received</th>
                  <th className="py-3.5 px-4 w-32">Status</th>
                  <th className="py-3.5 px-6 text-right w-48">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {contacts.map((item, idx) => {
                  const id = item.id || item._id || String(idx);
                  const isBusy = resolvingId === id;
                  return (
                    <tr key={id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-6 font-mono text-slate-400 font-bold align-top">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="font-bold text-slate-900 text-sm leading-snug">
                          {item.name}
                        </div>
                        <a
                          href={`mailto:${item.email}`}
                          className="text-[11px] text-[#00A389] hover:underline mt-0.5 block break-all"
                        >
                          {item.email}
                        </a>
                      </td>
                      <td className="py-4 px-4 align-top max-w-xl">
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {item.message}
                        </p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap align-top text-[11px] text-slate-500">
                        {formatDate(item.createdAt)}
                        {item.isResolved && item.resolvedAt && (
                          <div className="text-[10px] text-emerald-600 mt-1">
                            Resolved: {formatDate(item.resolvedAt)}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap align-top">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold border inline-flex items-center space-x-1.5 ${
                            item.isResolved
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {item.isResolved ? (
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Clock className="h-3 w-3 text-amber-600" />
                          )}
                          <span>{item.isResolved ? 'Resolved' : 'Pending'}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap align-top">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleToggleResolved(item)}
                            disabled={isBusy}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer inline-flex items-center space-x-1.5 disabled:opacity-50 ${
                              item.isResolved
                                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                                : 'bg-[#00A389] hover:bg-[#008f77] text-white shadow-2xs'
                            }`}
                            title={item.isResolved ? 'Reopen issue' : 'Mark issue as resolved'}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            <span>{item.isResolved ? 'Reopen' : 'Mark Resolved'}</span>
                          </button>

                          <button
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            title="Delete message"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                of <strong className="text-slate-800 font-bold">{totalCount}</strong> messages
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

      {/* UPDATE GYM ON PUBLIC CONTACT INFO MODAL */}
      {isInfoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Update GYM ON Contact Info
              </h3>
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveContactInfo} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Support Email *
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="support@gymon.ai.studio"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Support Phone *
                </label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Office Location *
                </label>
                <input
                  type="text"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="Kochi, Kerala, India"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsInfoModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingInfo}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-60 shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  {isSavingInfo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Save Changes</span>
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
        title="Delete Contact Message"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.email})` : undefined}
        itemType="message"
        description="Are you sure you want to delete this contact message? It will be permanently removed from the database."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
