import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  MapPin,
  Sparkles,
  Layers,
  Activity,
  Tag,
  X,
} from 'lucide-react';
import type {
  MasterCity,
  MasterFacility,
  MasterGymType,
  MasterCrowdLevel,
  MasterBlogCategory,
} from '../types';
import { adminApi } from '../api/adminApi';
import { MasterDataSkeleton } from '../components/skeletons';
import ConfirmModal from '../components/common/ConfirmModal';

type MasterTab = 'cities' | 'facilities' | 'gym-types' | 'crowd-levels' | 'blog-categories';

interface MasterDataProps {
  initialTab?: MasterTab;
}

export default function MasterData({ initialTab = 'cities' }: MasterDataProps) {
  const { subTab } = useParams<{ subTab?: string }>();
  const navigate = useNavigate();

  const activeTab: MasterTab =
    subTab === 'facilities'
      ? 'facilities'
      : subTab === 'gym-types'
      ? 'gym-types'
      : subTab === 'crowd-levels'
      ? 'crowd-levels'
      : subTab === 'blog-categories'
      ? 'blog-categories'
      : initialTab;

  // States
  const [cities, setCities] = useState<MasterCity[]>([]);
  const [facilities, setFacilities] = useState<MasterFacility[]>([]);
  const [gymTypes, setGymTypes] = useState<MasterGymType[]>([]);
  const [crowdLevels, setCrowdLevels] = useState<MasterCrowdLevel[]>([]);
  const [blogCategories, setBlogCategories] = useState<MasterBlogCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [editingItem, setEditingItem] = useState<{
    id: string;
    name: string;
    status: 'Active' | 'Inactive';
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [c, f, gt, cl, bc] = await Promise.all([
        adminApi.getCities(),
        adminApi.getFacilities(),
        adminApi.getGymTypes(),
        adminApi.getCrowdLevels(),
        adminApi.getBlogCategories(),
      ]);
      setCities(Array.isArray(c) ? [...c] : []);
      setFacilities(Array.isArray(f) ? [...f] : []);
      setGymTypes(Array.isArray(gt) ? [...gt] : []);
      setCrowdLevels(Array.isArray(cl) ? [...cl] : []);
      setBlogCategories(Array.isArray(bc) ? [...bc] : []);
    } catch (err) {
      console.error(err);
      setCities([]);
      setFacilities([]);
      setGymTypes([]);
      setCrowdLevels([]);
      setBlogCategories([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) return;

    try {
      if (activeTab === 'cities') {
        const created = await adminApi.createCity(trimmed);
        setCities((prev) => [...prev, created]);
        adminApi.addActivityLog('Added City', `Added city ${trimmed}`);
        toast.success(`City "${trimmed}" added successfully.`);
      } else if (activeTab === 'facilities') {
        const created = await adminApi.createFacility(trimmed);
        setFacilities((prev) => [...prev, created]);
        adminApi.addActivityLog('Added Facility', `Added facility ${trimmed}`);
        toast.success(`Facility "${trimmed}" added successfully.`);
      } else if (activeTab === 'gym-types') {
        const created = await adminApi.createGymType(trimmed);
        setGymTypes((prev) => [...prev, created]);
        adminApi.addActivityLog('Added Gym Type', `Added gym type ${trimmed}`);
        toast.success(`Gym Type "${trimmed}" added successfully.`);
      } else if (activeTab === 'crowd-levels') {
        const created = await adminApi.createCrowdLevel(trimmed);
        setCrowdLevels((prev) => [...prev, created]);
        adminApi.addActivityLog('Added Crowd Level', `Added level ${trimmed}`);
        toast.success(`Crowd Level "${trimmed}" added successfully.`);
      } else if (activeTab === 'blog-categories') {
        const created = await adminApi.createBlogCategory(trimmed);
        setBlogCategories((prev) => [...prev, created]);
        adminApi.addActivityLog('Added Blog Category', `Added blog category ${trimmed}`);
        toast.success(`Blog Category "${trimmed}" added successfully.`);
      }
      setNewItemName('');
      setIsAddModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim()) return;

    const trimmed = editingItem.name.trim();
    const id = editingItem.id;
    const status = editingItem.status;

    try {
      if (activeTab === 'cities') {
        const updated = await adminApi.updateCity(id, { name: trimmed, status });
        setCities((prev) => prev.map((c) => (c.id === id ? updated : c)));
      } else if (activeTab === 'facilities') {
        const updated = await adminApi.updateFacility(id, { name: trimmed, status });
        setFacilities((prev) => prev.map((f) => (f.id === id ? updated : f)));
      } else if (activeTab === 'gym-types') {
        const updated = await adminApi.updateGymType(id, { name: trimmed, status });
        setGymTypes((prev) => prev.map((gt) => (gt.id === id ? updated : gt)));
      } else if (activeTab === 'crowd-levels') {
        const updated = await adminApi.updateCrowdLevel(id, { name: trimmed, status });
        setCrowdLevels((prev) => prev.map((cl) => (cl.id === id ? updated : cl)));
      } else if (activeTab === 'blog-categories') {
        const updated = await adminApi.updateBlogCategory(id, { name: trimmed, status });
        setBlogCategories((prev) => prev.map((bc) => (bc.id === id ? updated : bc)));
      }

      adminApi.addActivityLog('Updated Master Data', `Updated ${trimmed}`);
      toast.success(`"${trimmed}" updated successfully.`);
      setEditingItem(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    try {
      setIsDeleting(true);
      if (activeTab === 'cities') {
        await adminApi.deleteCity(id);
        setCities((prev) => prev.filter((item) => item.id !== id));
      } else if (activeTab === 'facilities') {
        await adminApi.deleteFacility(id);
        setFacilities((prev) => prev.filter((item) => item.id !== id));
      } else if (activeTab === 'gym-types') {
        await adminApi.deleteGymType(id);
        setGymTypes((prev) => prev.filter((item) => item.id !== id));
      } else if (activeTab === 'crowd-levels') {
        await adminApi.deleteCrowdLevel(id);
        setCrowdLevels((prev) => prev.filter((item) => item.id !== id));
      } else if (activeTab === 'blog-categories') {
        await adminApi.deleteBlogCategory(id);
        setBlogCategories((prev) => prev.filter((item) => item.id !== id));
      }

      adminApi.addActivityLog('Deleted Master Data', `Deleted ${name}`);
      toast.success(`"${name}" deleted successfully.`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const getTabLabel = (tab: typeof activeTab) => {
    switch (tab) {
      case 'cities':
        return 'City';
      case 'facilities':
        return 'Facility';
      case 'gym-types':
        return 'Gym Type';
      case 'crowd-levels':
        return 'Crowd Level';
      case 'blog-categories':
        return 'Blog Category';
    }
  };

  const getTabPluralLabel = (tab: typeof activeTab) => {
    switch (tab) {
      case 'cities':
        return 'cities';
      case 'facilities':
        return 'facilities';
      case 'gym-types':
        return 'gym types';
      case 'crowd-levels':
        return 'crowd levels';
      case 'blog-categories':
        return 'blog categories';
    }
  };

  // Filter current items based on activeTab and searchQuery
  const currentItems = useMemo(() => {
    let list: Array<
      MasterCity | MasterFacility | MasterGymType | MasterCrowdLevel | MasterBlogCategory
    > = [];
    if (activeTab === 'cities') list = cities;
    else if (activeTab === 'facilities') list = facilities;
    else if (activeTab === 'gym-types') list = gymTypes;
    else if (activeTab === 'crowd-levels') list = crowdLevels;
    else if (activeTab === 'blog-categories') list = blogCategories;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((item) => item.name.toLowerCase().includes(q));
  }, [activeTab, cities, facilities, gymTypes, crowdLevels, blogCategories, searchQuery]);

  if (isLoading && cities.length === 0 && facilities.length === 0) {
    return <MasterDataSkeleton />;
  }

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Master Data
          </h1>
        </div>

        {/* Sub-tabs pills */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-2xl overflow-x-auto max-w-full">
          <button
            onClick={() => navigate('/master-data/cities')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'cities'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-[#00A389]" />
            <span>Cities</span>
          </button>
          <button
            onClick={() => navigate('/master-data/facilities')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'facilities'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#00A389]" />
            <span>Facilities</span>
          </button>
          <button
            onClick={() => navigate('/master-data/gym-types')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'gym-types'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-[#00A389]" />
            <span>Gym Types</span>
          </button>
          <button
            onClick={() => navigate('/master-data/crowd-levels')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'crowd-levels'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-[#00A389]" />
            <span>Crowd Levels</span>
          </button>
          <button
            onClick={() => navigate('/master-data/blog-categories')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'blog-categories'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="h-3.5 w-3.5 text-[#00A389]" />
            <span>Blog Categories</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-emerald-700 font-bold ml-4 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Search & Add Action Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-none sm:max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${getTabLabel(activeTab).toLowerCase()}...`}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>

        <button
          onClick={() => {
            setNewItemName('');
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add {getTabLabel(activeTab)}</span>
        </button>
      </div>

      {/* MASTER DATA TABLE */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">
                  {getTabLabel(activeTab)} Name
                </th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Created On</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <p className="text-sm font-semibold text-slate-600">
                        No {getTabPluralLabel(activeTab)} found
                      </p>
                      <p className="text-xs text-slate-400">
                        {searchQuery
                          ? 'Try searching for something else.'
                          : `Click "Add ${getTabLabel(activeTab)}" above to create one.`}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-6 font-bold text-slate-800">{item.name}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          item.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{item.createdOn}</td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() =>
                            setEditingItem({
                              id: item.id,
                              name: item.name,
                              status: item.status,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: item.id, name: item.name })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer pagination info */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing {currentItems.length > 0 ? 1 : 0} to {currentItems.length} items
          </div>
          <div className="flex items-center space-x-1">
            <span className="px-2.5 py-1 bg-[#00A389] text-white rounded font-bold text-xs">
              1
            </span>
          </div>
        </div>
      </div>

      {/* ADD ITEM MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Add {getTabLabel(activeTab)}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder={`Enter ${getTabLabel(activeTab).toLowerCase()} name...`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ITEM MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Edit {getTabLabel(activeTab)}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={editingItem.name}
                  onChange={(e) =>
                    setEditingItem((prev) =>
                      prev ? { ...prev, name: e.target.value } : null
                    )
                  }
                  placeholder={`Enter ${getTabLabel(activeTab).toLowerCase()} name...`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Status
                </label>
                <select
                  value={editingItem.status}
                  onChange={(e) =>
                    setEditingItem((prev) =>
                      prev
                        ? {
                            ...prev,
                            status: e.target.value as 'Active' | 'Inactive',
                          }
                        : null
                    )
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs cursor-pointer"
                >
                  Save Changes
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
        title={`Delete ${getTabLabel(activeTab)}`}
        itemName={deleteTarget?.name}
        itemType={getTabLabel(activeTab)}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? It will be removed immediately from platform options.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
