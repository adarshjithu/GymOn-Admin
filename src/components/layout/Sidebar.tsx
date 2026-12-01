import { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GymOnLogo, GymOnIcon } from '../common/GymOnLogo';
import {
  LayoutDashboard,
  BarChart3,
  Building2,
  UserPlus,
  Users,
  Database,
  ShieldCheck,
  LogOut,
  ChevronDown,
  Dumbbell,
  MapPin,
  Sparkles,
  Layers,
  Activity,
  Tag,
  X,
  BookOpen,
  HelpCircle,
  Mail,
} from 'lucide-react';

interface SidebarProps {
  isSidebarOpen: boolean; // desktop expanded / collapsed
  isMobileOpen: boolean; // mobile drawer open / closed
  onCloseMobile: () => void;
  pendingApprovalsCount?: number;
  onLogout: () => void;
}

export default function Sidebar({
  isSidebarOpen,
  isMobileOpen,
  onCloseMobile,
  pendingApprovalsCount = 0,
  onLogout,
}: SidebarProps) {
  const { isSuperAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isMasterDataActive = location.pathname.startsWith('/master-data');
  const [masterDataOpen, setMasterDataOpen] = useState(isMasterDataActive);

  useEffect(() => {
    if (isMasterDataActive) setMasterDataOpen(true);
  }, [location.pathname, isMasterDataActive]);

  const isProvidersActive = location.pathname.startsWith('/providers');
  const isGymsActive = location.pathname.startsWith('/gyms');

  const handleNavClick = () => {
    onCloseMobile();
  };

  return (
    <aside
      className={`bg-[#060D25] text-white flex flex-col transition-all duration-300 select-none border-r border-slate-800 shadow-xl
        fixed inset-y-0 left-0 z-50 w-72 md:static md:translate-x-0 shrink-0
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        ${isSidebarOpen ? 'md:w-64' : 'md:w-20'}
      `}
    >
      {/* Brand Logo Header */}
      <div className="px-4 py-4 sm:px-5 sm:py-5 flex items-center justify-between border-b border-slate-800/80 min-h-[69px]">
        <div
          onClick={() => {
            navigate('/dashboard');
            handleNavClick();
          }}
          className="flex items-center cursor-pointer min-w-0"
        >
          {isSidebarOpen || isMobileOpen ? (
            <GymOnLogo size="md" />
          ) : (
            <div className="w-full flex justify-center">
              <GymOnIcon className="h-8 w-8" />
            </div>
          )}
        </div>

        {/* Close Button on Mobile Drawer */}
        <button
          onClick={onCloseMobile}
          className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          title="Close Navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {/* 1. Dashboard */}
        <NavLink
          to="/dashboard"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Dashboard"
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Dashboard</span>}
        </NavLink>

        {/* 2. Analysis */}
        <NavLink
          to="/analysis"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Analysis"
        >
          <BarChart3 className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Analysis</span>}
        </NavLink>

        {/* 2. Gym Providers (SEPARATE) */}
        <NavLink
          to="/providers"
          onClick={handleNavClick}
          className={() =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isProvidersActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Gym Providers"
        >
          <Building2 className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Gym Providers</span>}
        </NavLink>

        {/* 3. Gyms (SEPARATE WITH PENDING BADGE) */}
        <NavLink
          to="/gyms"
          onClick={handleNavClick}
          className={() =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
              isGymsActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Gyms"
        >
          <Dumbbell className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) ? (
            <div className="flex items-center justify-between flex-1 min-w-0">
              <span className="truncate">Gyms</span>
              {pendingApprovalsCount > 0 && (
                <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isGymsActive ? 'bg-white text-[#00A389]' : 'bg-slate-700 text-slate-200'
                }`}>
                  {pendingApprovalsCount}
                </span>
              )}
            </div>
          ) : (
            pendingApprovalsCount > 0 && (
              <span className={`absolute top-2 right-2 h-2 w-2 rounded-full ${
                isGymsActive ? 'bg-white' : 'bg-[#00A389]'
              }`} />
            )
          )}
        </NavLink>

        {/* 4. Customer Leads */}
        <NavLink
          to="/leads"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Customer Leads"
        >
          <UserPlus className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Customer Leads</span>}
        </NavLink>

        {/* 5. Customers */}
        <NavLink
          to="/customers"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Customers"
        >
          <Users className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Customers</span>}
        </NavLink>

        {/* 6. Blog Management */}
        <NavLink
          to="/blogs"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Blogs"
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Blogs</span>}
        </NavLink>

        {/* FAQ Management */}
        <NavLink
          to="/faqs"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="FAQs"
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">FAQs</span>}
        </NavLink>

        {/* Contacts Management */}
        <NavLink
          to="/contacts"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`
          }
          title="Contacts"
        >
          <Mail className="h-4 w-4 shrink-0" />
          {(isSidebarOpen || isMobileOpen) && <span className="truncate">Contacts</span>}
        </NavLink>

        {/* 6. Master Data (Expandable accordion) */}
        <div>
          <button
            onClick={() => {
              setMasterDataOpen(!masterDataOpen);
              if (!masterDataOpen && !isMasterDataActive) {
                navigate('/master-data/cities');
              }
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isMasterDataActive
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
            title="Master Data"
          >
            <div className="flex items-center space-x-3.5">
              <Database className="h-4 w-4 shrink-0 text-[#00C49F]" />
              {(isSidebarOpen || isMobileOpen) && <span>Master Data</span>}
            </div>
            {(isSidebarOpen || isMobileOpen) && (
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                  masterDataOpen ? 'rotate-180' : ''
                }`}
              />
            )}
          </button>

          {(isSidebarOpen || isMobileOpen) && masterDataOpen && (
            <div className="pl-8 pr-2 py-1 space-y-1">
              <NavLink
                to="/master-data/cities"
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#00C49F] font-bold bg-[#00A389]/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span>Cities</span>
              </NavLink>
              <NavLink
                to="/master-data/facilities"
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#00C49F] font-bold bg-[#00A389]/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Facilities</span>
              </NavLink>
              <NavLink
                to="/master-data/gym-types"
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#00C49F] font-bold bg-[#00A389]/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <Layers className="h-3 w-3 shrink-0" />
                <span>Gym Types</span>
              </NavLink>
              <NavLink
                to="/master-data/crowd-levels"
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#00C49F] font-bold bg-[#00A389]/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <Activity className="h-3 w-3 shrink-0" />
                <span>Crowd Levels</span>
              </NavLink>
              <NavLink
                to="/master-data/blog-categories"
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `w-full text-left px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#00C49F] font-bold bg-[#00A389]/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <Tag className="h-3 w-3 shrink-0" />
                <span>Blog Categories</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 7. Admin Users (Only visible to Super Admin) */}
        {isSuperAdmin && (
          <NavLink
            to="/admins"
            onClick={handleNavClick}
            className={({ isActive }) =>
              `w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#00A389] text-white shadow-md shadow-[#00A389]/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`
            }
            title="Admin Users"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {(isSidebarOpen || isMobileOpen) && <span className="truncate">Admin Users</span>}
          </NavLink>
        )}

        {/* 8. Logout */}
        <div className="pt-4 mt-4 border-t border-slate-800/80">
          <button
            onClick={() => {
              onLogout();
              handleNavClick();
            }}
            className="w-full flex items-center space-x-3.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
            title="Logout"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(isSidebarOpen || isMobileOpen) && <span className="truncate">Logout</span>}
          </button>
        </div>
      </nav>
    </aside>
  );
}
