import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Mail,
  Loader2,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  KeyRound,
} from 'lucide-react';
import type { AdminUserItem } from '../types';
import { adminApi } from '../api/adminApi';
import { AdminUsersSkeleton } from '../components/skeletons';
import ConfirmModal from '../components/common/ConfirmModal';

function generateAdminPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$&!';
  const all = upper + lower + digits + symbols;
  const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = 0; i < 6; i++) {
    chars.push(pick(all));
  }
  return chars.sort(() => Math.random() - 0.5).join('');
}

export default function AdminUsers() {
  const { isSuperAdmin, currentAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSuperAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [isSuperAdmin, navigate]);

  const [admins, setAdmins] = useState<AdminUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');

  // Add Sub Admin Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState(() => generateAdminPassword());
  const [showPassword, setShowPassword] = useState(true);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);

  // Edit Admin Modal State
  const [editingAdmin, setEditingAdmin] = useState<AdminUserItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Inactive'>('Active');
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(true);
  const [deleteTargetAdmin, setDeleteTargetAdmin] = useState<AdminUserItem | null>(null);
  const [isDeletingAdmin, setIsDeletingAdmin] = useState(false);

  const loadAdmins = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getAdminUsers();
      const list = Array.isArray(res) ? res : (res as any)?.admins || (res as any)?.data || [];
      setAdmins(list);
    } catch (err) {
      console.error(err);
      setAdmins([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleOpenAddModal = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPassword(generateAdminPassword());
    setShowPassword(true);
    setCopiedPassword(false);
    setIsAddModalOpen(true);
  };

  const handleCopyPassword = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || password.trim().length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    try {
      setIsSavingAdmin(true);
      const newAdmin = await adminApi.createAdminUser({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || '+91 98765 00000',
        password: password.trim(),
        role: 'sub_admin',
      });
      adminApi.addActivityLog('Created Sub Admin', `Created Sub Admin: ${newAdmin.name}`);
      setAdmins((prev) => [newAdmin, ...prev.filter((a) => a.id !== newAdmin.id)]);
      if (statusFilter === 'Inactive') setStatusFilter('ALL');
      setSearchQuery('');
      toast.success(`Sub Admin "${newAdmin.name}" added successfully.`);
      setName('');
      setEmail('');
      setPhone('');
      setPassword(generateAdminPassword());
      setIsAddModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add sub admin');
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleOpenEdit = (admin: AdminUserItem) => {
    setEditingAdmin(admin);
    setEditName(admin.name);
    setEditEmail(admin.email);
    setEditPhone(admin.phone || '+91 98765 43210');
    setEditStatus(admin.status);
    setEditPassword('');
    setShowEditPassword(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    if (editPassword.trim() && editPassword.trim().length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }
    try {
      setIsSavingAdmin(true);
      const updated = await adminApi.updateAdminUser(editingAdmin.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        phone: editPhone.trim(),
        role: editingAdmin.role,
        status: editStatus,
        ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
      });
      adminApi.addActivityLog('Updated Admin', `Modified ${editingAdmin.role}: ${editName}`);
      setAdmins((prev) =>
        prev.map((a) => (a.id === editingAdmin.id ? { ...a, ...updated } : a))
      );
      toast.success(`Admin account "${editName}" updated successfully.`);
      setEditingAdmin(null);
      setEditPassword('');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update admin');
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleToggleStatus = async (admin: AdminUserItem) => {
    const nextStatus = admin.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await adminApi.updateAdminStatus(admin.id, nextStatus);
      adminApi.addActivityLog('Updated Admin Status', `Changed ${admin.name} to ${nextStatus}`);
      setAdmins((prev) =>
        prev.map((a) => (a.id === admin.id ? { ...a, status: nextStatus } : a))
      );
      toast.success(`Status for "${admin.name}" updated to ${nextStatus}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update status');
    }
  };

  const handleDelete = (admin: AdminUserItem) => {
    if (admin.role === 'super_admin') {
      toast.error('Cannot delete the primary Super Admin account.');
      return;
    }
    setDeleteTargetAdmin(admin);
  };

  const handleConfirmDeleteAdmin = async () => {
    if (!deleteTargetAdmin) return;
    try {
      setIsDeletingAdmin(true);
      await adminApi.deleteAdminUser(deleteTargetAdmin.id);
      adminApi.addActivityLog('Deleted Admin', `Removed ${deleteTargetAdmin.role} ${deleteTargetAdmin.name}`);
      setAdmins((prev) => prev.filter((a) => a.id !== deleteTargetAdmin.id));
      toast.success(`Sub Admin "${deleteTargetAdmin.name}" removed.`);
      setDeleteTargetAdmin(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete');
    } finally {
      setIsDeletingAdmin(false);
    }
  };

  // Only manageable sub-admin accounts (super_admin is the logged-in owner and excluded from this management table)
  const subAdmins = useMemo(() => {
    return (admins || []).filter(
      (a) => a.role !== 'super_admin' && a.email.toLowerCase() !== (currentAdmin?.email || '').toLowerCase()
    );
  }, [admins, currentAdmin]);

  const totalCount = subAdmins.length;
  const activeCount = subAdmins.filter((a) => a.status === 'Active').length;
  const inactiveCount = subAdmins.filter((a) => a.status === 'Inactive').length;

  // Filtered List
  const filteredAdmins = useMemo(() => {
    return subAdmins.filter((a) => {
      // Status Filter
      if (statusFilter !== 'ALL' && a.status !== statusFilter) {
        return false;
      }
      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = a.name.toLowerCase().includes(q);
        const matchEmail = a.email.toLowerCase().includes(q);
        const matchPhone = a.phone ? a.phone.toLowerCase().includes(q) : false;
        return matchName || matchEmail || matchPhone;
      }
      return true;
    });
  }, [subAdmins, statusFilter, searchQuery]);

  if (!isSuperAdmin) {
    return null;
  }

  if (isLoading && admins.length === 0) {
    return <AdminUsersSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* 1. TOP TITLE & ACTION BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Admin Users</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Sub Admin</span>
          </button>
        </div>
      </div>

      {/* 2. STAT METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Sub Admins */}
        <div
          onClick={() => setStatusFilter('ALL')}
          className={`bg-white rounded-2xl p-5 border shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${
            statusFilter === 'ALL'
              ? 'border-slate-800 ring-2 ring-slate-800/10'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 leading-none">
              {isLoading ? '-' : totalCount}
            </div>
            <p className="text-xs font-bold text-slate-900 mt-1">Total Sub Admins</p>
            <p className="text-xs text-slate-400">All registered staff</p>
          </div>
        </div>

        {/* Card 2: Active Sub Admins */}
        <div
          onClick={() => setStatusFilter('Active')}
          className={`bg-white rounded-2xl p-5 border shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${
            statusFilter === 'Active'
              ? 'border-slate-800 ring-2 ring-slate-800/10'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 leading-none">
              {isLoading ? '-' : activeCount}
            </div>
            <p className="text-xs font-bold text-slate-900 mt-1">Active Sub Admins</p>
            <p className="text-xs text-slate-400">Full operations access</p>
          </div>
        </div>

        {/* Card 3: Inactive Sub Admins */}
        <div
          onClick={() => setStatusFilter('Inactive')}
          className={`bg-white rounded-2xl p-5 border shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${
            statusFilter === 'Inactive'
              ? 'border-slate-800 ring-2 ring-slate-800/10'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 leading-none">
              {isLoading ? '-' : inactiveCount}
            </div>
            <p className="text-xs font-bold text-slate-900 mt-1">Inactive Sub Admins</p>
            <p className="text-xs text-slate-400">Suspended / deactivated</p>
          </div>
        </div>
      </div>

      {/* 3. SEARCH & STATUS TABS ROW */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'ALL'
                ? 'bg-[#0F172A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>All</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                statusFilter === 'ALL'
                  ? 'bg-slate-800 text-slate-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {totalCount}
            </span>
          </button>
          <button
            onClick={() => setStatusFilter('Active')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'Active'
                ? 'bg-[#0F172A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>Active</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                statusFilter === 'Active'
                  ? 'bg-slate-800 text-slate-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {activeCount}
            </span>
          </button>
          <button
            onClick={() => setStatusFilter('Inactive')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'Inactive'
                ? 'bg-[#0F172A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>Inactive</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                statusFilter === 'Inactive'
                  ? 'bg-slate-800 text-slate-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {inactiveCount}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* 4. ADMIN USERS TABLE (SA-009) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 text-[#00A389] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading administrators...</p>
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <UserCheck className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Sub Admins Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No sub-admin accounts matched your search query or status filter.
            </p>
            {(searchQuery || statusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Admin Name</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredAdmins.map((admin) => {
                  return (
                    <tr key={admin.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Name & Avatar */}
                      <td className="py-4 px-6 font-bold text-slate-800">
                        <div className="flex items-center space-x-3">
                          <div className="h-9 w-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 border bg-slate-100 text-slate-700 border-slate-200/80">
                            {admin.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .substring(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm leading-tight flex items-center space-x-1.5">
                              <span>{admin.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex items-center space-x-2">
                              <span>{admin.phone || '+91 98765 43210'}</span>
                              {admin.lastActive && (
                                <>
                                  <span>•</span>
                                  <span>{admin.lastActive}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-4 px-4 text-slate-600 font-medium whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>{admin.email}</span>
                        </div>
                      </td>

                      {/* Status Toggle Badge */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(admin)}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer flex items-center space-x-1.5 ${
                            admin.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          title="Click to toggle status"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              admin.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span>{admin.status}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleOpenEdit(admin)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                            title="Edit Sub Admin"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(admin)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            title="Delete Sub Admin"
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

        <div className="px-6 py-3 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            Showing {filteredAdmins.length} of {subAdmins.length} sub-admin accounts
          </span>
          <span>GYMON Security & RBAC</span>
        </div>
      </div>

      {/* 5. ADD ADMIN MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">Add New Sub Admin</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. David Miller"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. david@gymon.in"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43214"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Password
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="h-3.5 w-3.5 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (min. 6 chars)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-24 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
                  />
                  <div className="absolute right-1.5 flex items-center space-x-0.5">
                    <button
                      type="button"
                      onClick={() => setPassword(generateAdminPassword())}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#00A389] hover:bg-teal-50 transition-colors cursor-pointer"
                      title="Generate new password"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyPassword(password)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#00A389] hover:bg-teal-50 transition-colors cursor-pointer"
                      title="Copy password"
                    >
                      {copiedPassword ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdmin}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-60 shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  {isSavingAdmin && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Sub Admin</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. EDIT ADMIN MODAL */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Edit Administrator</h3>
                <p className="text-[11px] text-slate-400">Modify details for {editingAdmin.name}</p>
              </div>
              <button
                onClick={() => setEditingAdmin(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00A389] cursor-pointer h-[38px]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  New Password
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="h-3.5 w-3.5 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    minLength={6}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Leave blank to keep existing password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-16 py-2 text-xs font-mono text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
                  />
                  <div className="absolute right-1.5 flex items-center space-x-0.5">
                    <button
                      type="button"
                      onClick={() => setEditPassword(generateAdminPassword())}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#00A389] hover:bg-teal-50 transition-colors cursor-pointer"
                      title="Generate new password"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEditPassword((prev) => !prev)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      title={showEditPassword ? 'Hide password' : 'Show password'}
                    >
                      {showEditPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdmin}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-60 shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  {isSavingAdmin && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Update Administrator</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetAdmin)}
        onClose={() => setDeleteTargetAdmin(null)}
        onConfirm={handleConfirmDeleteAdmin}
        title="Remove Sub Admin"
        itemName={deleteTargetAdmin?.name}
        itemType="Sub Admin"
        description={`Are you sure you want to remove Sub Admin "${deleteTargetAdmin?.name}"? They will lose access to the admin portal immediately.`}
        confirmText="Remove"
        variant="danger"
        isLoading={isDeletingAdmin}
      />
    </div>
  );
}
