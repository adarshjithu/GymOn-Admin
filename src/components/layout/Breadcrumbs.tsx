import { useLocation, Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const p = location.pathname;
  const search = location.search;

  // Do not render breadcrumbs on top-level pages or pages that have dedicated full-page headers
  const isTopLevel =
    p === '/' ||
    p === '/dashboard' ||
    p === '/gyms/new' ||
    p === '/providers' ||
    p === '/gyms' ||
    p === '/leads' ||
    p === '/customer-leads' ||
    p === '/customers' ||
    p === '/blogs' ||
    p === '/faqs' ||
    p === '/analysis' ||
    p === '/admins' ||
    p === '/admin-users' ||
    p === '/master-data';

  if (isTopLevel) {
    return null;
  }

  const crumbs: { label: string; path?: string }[] = [];

  // Analysis Sub-pages
  if (p.startsWith('/analysis')) {
    crumbs.push({ label: 'Analysis', path: '/analysis' });
    if (p.includes('/analysis/gym/')) {
      const gId = p.replace('/analysis/gym/', '').split('/')[0] || '';
      if (gId) crumbs.push({ label: 'Gym Details', path: `/gyms/${gId}` });
      crumbs.push({ label: 'Gym Analysis' });
    } else if (p.includes('/analysis/city/') || p.replace('/analysis', '').length > 1) {
      const cityKey =
        p.replace('/analysis/city/', '').replace('/analysis/', '').split('/')[0] || '';
      const cityName =
        cityKey === 'city-1' || cityKey.toLowerCase() === 'kochi'
          ? 'Kochi'
          : cityKey === 'city-2' || cityKey.toLowerCase() === 'bangalore'
            ? 'Bangalore'
            : cityKey === 'city-3' || cityKey.toLowerCase() === 'mumbai'
              ? 'Mumbai'
              : cityKey === 'city-4' || cityKey.toLowerCase() === 'thiruvananthapuram'
                ? 'Thiruvananthapuram'
                : cityKey === 'city-5' || cityKey.toLowerCase() === 'calicut'
                  ? 'Calicut'
                  : cityKey
                    ? cityKey.charAt(0).toUpperCase() + cityKey.slice(1)
                    : 'City';

      const isCustTab =
        searchParams.get('tab') === 'customer' ||
        search.includes('tab=customer') ||
        (location.state as any)?.activeTab === 'customer';
      crumbs.push({
        label: isCustTab ? `${cityName} Customers` : `${cityName} Providers`,
      });
    }
  }
  // Providers Sub-pages
  else if (p.startsWith('/providers')) {
    const parts = p.split('/').filter(Boolean);
    crumbs.push({ label: 'Gym Providers', path: '/providers' });

    if (parts.length > 1) {
      const pId = parts[1];
      if (p.includes('/analysis')) {
        if (pId && pId !== 'analysis') {
          crumbs.push({ label: 'Provider Details', path: `/providers/${pId}` });
        }
        crumbs.push({ label: 'Analysis' });
      } else if (p.includes('/leads') || p.includes('/customer-leads')) {
        if (pId && pId !== 'leads' && pId !== 'customer-leads') {
          crumbs.push({ label: 'Provider Details', path: `/providers/${pId}` });
        }
        crumbs.push({ label: 'Customer Leads' });
      } else {
        crumbs.push({ label: 'Provider Details' });
      }
    }
  }
  // Gyms Sub-pages
  else if (p.startsWith('/gyms')) {
    const parts = p.split('/').filter(Boolean);
    crumbs.push({ label: 'Gyms', path: '/gyms' });

    if (p.includes('/analysis')) {
      const gId = parts[1];
      if (gId && gId !== 'analysis') {
        crumbs.push({ label: 'Gym Details', path: `/gyms/${gId}` });
      }
      crumbs.push({ label: 'Analysis' });
    } else if (p.includes('/leads') || p.includes('/customer-leads')) {
      const gId = parts[1];
      if (gId && gId !== 'leads' && gId !== 'customer-leads') {
        crumbs.push({ label: 'Gym Details', path: `/gyms/${gId}` });
      }
      crumbs.push({ label: 'Customer Leads' });
    } else if (parts.length > 1) {
      crumbs.push({ label: 'Gym Details' });
    }
  }
  // Customers Sub-pages
  else if (p.startsWith('/customers')) {
    const parts = p.split('/').filter(Boolean);
    if (parts.length > 1) {
      crumbs.push({ label: 'Customers', path: '/customers' });
      crumbs.push({ label: 'Customer Details' });
    }
  }
  // Master Data Sub-pages
  else if (p.startsWith('/master-data/')) {
    crumbs.push({ label: 'Master Data', path: '/master-data/cities' });
    const sub = p.replace('/master-data/', '').split('/')[0];
    if (sub && sub !== 'master-data') {
      const subTitle =
        sub === 'cities'
          ? 'Cities'
          : sub === 'facilities'
            ? 'Facilities'
            : sub === 'gym-types'
              ? 'Gym Types'
              : sub === 'crowd-levels'
                ? 'Crowd Levels'
                : sub === 'blog-categories'
                  ? 'Blog Categories'
                  : sub.charAt(0).toUpperCase() + sub.slice(1);
      crumbs.push({ label: subTitle });
    }
  }

  // If there's only 1 or 0 crumbs, don't show
  if (crumbs.length <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center space-x-1.5 text-xs font-medium text-slate-500 overflow-x-auto no-scrollbar py-0.5 -mt-1"
    >
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        return (
          <div key={crumb.label + index} className="flex items-center space-x-1.5 shrink-0">
            {index > 0 && (
              <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />
            )}
            {isLast ? (
              <span className="font-semibold text-slate-800 tracking-tight">
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.path || '#'}
                className="text-slate-500 hover:text-[#00A389] transition-colors"
              >
                {crumb.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
