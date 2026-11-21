import { useLocation, Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const p = location.pathname;
  const search = location.search;

  // On Dashboard root (/dashboard or /), don't show breadcrumbs
  if (p === '/dashboard' || p === '/') {
    return null;
  }

  const crumbs: { label: string; path?: string }[] = [];

  // Always start with Dashboard
  crumbs.push({ label: 'Dashboard', path: '/dashboard' });

  if (p.startsWith('/analysis')) {
    if (p.includes('/analysis/gym/')) {
      const gId = p.replace('/analysis/gym/', '').split('/')[0] || '';
      crumbs.push({ label: 'Gyms', path: '/gyms' });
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

      crumbs.push({ label: 'Analysis', path: '/analysis' });
      const isCustTab =
        searchParams.get('tab') === 'customer' ||
        search.includes('tab=customer') ||
        (location.state as any)?.activeTab === 'customer';
      crumbs.push({
        label: isCustTab ? `${cityName} Customers` : `${cityName} Providers`,
      });
    } else {
      crumbs.push({ label: 'Analysis' });
    }
  } else if (p.startsWith('/providers')) {
    const parts = p.split('/').filter(Boolean);
    if (parts.length > 1) {
      if (p.includes('/analysis')) {
        const pId = parts[1];
        crumbs.push({ label: 'Gym Providers', path: '/providers' });
        if (pId && pId !== 'analysis') {
          crumbs.push({ label: 'Provider Details', path: `/providers/${pId}` });
        }
        crumbs.push({ label: 'Provider Analysis' });
      } else if (p.includes('/leads') || p.includes('/customer-leads')) {
        const pId = parts[1];
        crumbs.push({ label: 'Gym Providers', path: '/providers' });
        if (pId && pId !== 'leads' && pId !== 'customer-leads') {
          crumbs.push({ label: 'Provider Details', path: `/providers/${pId}` });
        }
        crumbs.push({ label: 'Customer Leads' });
      } else {
        const isFromCity =
          searchParams.get('from') === 'city-analysis' ||
          search.includes('from=city-analysis') ||
          (typeof window !== 'undefined' &&
            sessionStorage.getItem('gymon_from_city_analysis'));
        const cityName =
          searchParams.get('cityName') ||
          (typeof window !== 'undefined'
            ? sessionStorage.getItem('gymon_city_name')
            : null);
        const cityId =
          searchParams.get('cityId') ||
          (typeof window !== 'undefined'
            ? sessionStorage.getItem('gymon_from_city_id')
            : null);

        if (isFromCity && cityId) {
          crumbs.push({ label: 'Analysis', path: '/analysis' });
          crumbs.push({
            label: `${cityName || 'City'} Providers`,
            path: `/analysis/city/${cityId}`,
          });
          crumbs.push({ label: 'Provider Details' });
        } else {
          crumbs.push({ label: 'Gym Providers', path: '/providers' });
          crumbs.push({ label: 'Provider Details' });
        }
      }
    } else {
      crumbs.push({ label: 'Gym Providers' });
    }
  } else if (p.startsWith('/gyms')) {
    if (p.includes('/analysis')) {
      const parts = p.split('/').filter(Boolean);
      const gId = parts[1]; // /gyms/:gymId/analysis
      crumbs.push({ label: 'Gyms', path: '/gyms' });
      if (gId && gId !== 'analysis') {
        crumbs.push({ label: 'Gym Details', path: `/gyms/${gId}` });
      }
      crumbs.push({ label: 'Gym Analysis' });
    } else if (p.includes('/leads') || p.includes('/customer-leads')) {
      const parts = p.split('/').filter(Boolean);
      const gId = parts[1]; // /gyms/:gymId/leads
      crumbs.push({ label: 'Gyms', path: '/gyms' });
      if (gId && gId !== 'leads' && gId !== 'customer-leads') {
        crumbs.push({ label: 'Gym Details', path: `/gyms/${gId}` });
      }
      crumbs.push({ label: 'Customer Leads' });
    } else if (p === '/gyms/new') {
      const providerId = searchParams.get('providerId');
      const providerName = searchParams.get('providerName');
      if (providerId) {
        crumbs.push({ label: 'Gym Providers', path: '/providers' });
        crumbs.push({
          label: providerName ? `${providerName}` : 'Provider Details',
          path: `/providers/${providerId}`,
        });
        crumbs.push({ label: 'Register New Fitness Center' });
      } else {
        crumbs.push({ label: 'Gyms', path: '/gyms' });
        crumbs.push({ label: 'Register New Fitness Center' });
      }
    } else {
      const parts = p.split('/').filter(Boolean);
      if (parts.length > 1) {
        crumbs.push({ label: 'Gyms', path: '/gyms' });
        crumbs.push({ label: 'Gym Details' });
      } else {
        crumbs.push({ label: 'Gyms' });
      }
    }
  } else if (p.startsWith('/leads') || p.startsWith('/customer-leads')) {
    crumbs.push({ label: 'Customer Leads' });
  } else if (p.startsWith('/customers')) {
    const parts = p.split('/').filter(Boolean);
    if (parts.length > 1) {
      const isFromCity =
        searchParams.get('from') === 'city-analysis' ||
        search.includes('from=city-analysis') ||
        (typeof window !== 'undefined' &&
          sessionStorage.getItem('gymon_from_city_analysis_cust'));
      const cityName =
        searchParams.get('cityName') ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('gymon_city_name_cust')
          : null);
      const cityId =
        searchParams.get('cityId') ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('gymon_from_city_id_cust')
          : null);

      if (isFromCity && cityId) {
        crumbs.push({ label: 'Analysis', path: '/analysis' });
        crumbs.push({
          label: `${cityName || 'City'} Customers`,
          path: `/analysis/city/${cityId}?tab=customer`,
        });
        crumbs.push({ label: 'Customer Details' });
      } else {
        crumbs.push({ label: 'Customers', path: '/customers' });
        crumbs.push({ label: 'Customer Details' });
      }
    } else {
      crumbs.push({ label: 'Customers' });
    }
  } else if (p.startsWith('/blogs')) {
    crumbs.push({ label: 'Blogs' });
  } else if (p.startsWith('/master-data')) {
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
                : sub.charAt(0).toUpperCase() + sub.slice(1);
      crumbs.push({ label: subTitle });
    }
  } else if (p.startsWith('/admins') || p.startsWith('/admin-users')) {
    crumbs.push({ label: 'Admin Users' });
  } else {
    crumbs.push({
      label:
        p.replace('/', '').charAt(0).toUpperCase() +
        p.replace('/', '').slice(1),
    });
  }

  // If there's only Dashboard, don't render breadcrumbs
  if (crumbs.length <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center space-x-1 text-xs font-medium overflow-x-auto no-scrollbar py-0.5"
    >
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        return (
          <div
            key={crumb.label + index}
            className="flex items-center space-x-1 shrink-0"
          >
            {index > 0 && (
              <span className="text-slate-300 font-normal mx-1 select-none text-xs">/</span>
            )}
            {isLast ? (
              <span className="font-bold text-slate-900 tracking-tight">
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.path || '#'}
                className="font-medium text-slate-500 hover:text-[#00A389] transition-colors"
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
