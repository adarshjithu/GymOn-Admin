import React, { createContext, useContext, useState, useEffect } from 'react';
import type { AdminRole } from '../types';

export interface CurrentAdmin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

interface AuthContextType {
  currentAdmin: CurrentAdmin;
  login: (email: string, explicitRole?: AdminRole) => void;
  switchRole: (role: AdminRole) => void;
  logout: () => void;
  isSuperAdmin: boolean;
}

const DEFAULT_SUPER_ADMIN: CurrentAdmin = {
  id: 'adm-1',
  name: 'Admin',
  email: 'admin@gymon.in',
  role: 'super_admin',
};

const AuthContext = createContext<AuthContextType>({
  currentAdmin: DEFAULT_SUPER_ADMIN,
  login: () => {},
  switchRole: () => {},
  logout: () => {},
  isSuperAdmin: true,
});

function normalizeRole(raw: any): AdminRole | null {
  if (raw === 'super_admin' || raw === 'Super Admin') return 'super_admin';
  if (raw === 'sub_admin' || raw === 'Sub Admin') return 'sub_admin';
  return null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentAdmin, setCurrentAdmin] = useState<CurrentAdmin>(() => {
    try {
      const saved = localStorage.getItem('gymon_current_admin');
      if (saved) {
        const parsed = JSON.parse(saved);
        const normalized = parsed ? normalizeRole(parsed.role) : null;
        if (parsed && normalized) {
          return { ...parsed, role: normalized };
        }
      }
    } catch {
      // Fallback
    }
    return DEFAULT_SUPER_ADMIN;
  });

  useEffect(() => {
    try {
      localStorage.setItem('gymon_current_admin', JSON.stringify(currentAdmin));
    } catch {
      // Ignore
    }
  }, [currentAdmin]);

  const login = (email: string, explicitRole?: AdminRole) => {
    const role: AdminRole =
      explicitRole || (email.toLowerCase().trim() === 'admin@gymon.in' ? 'super_admin' : 'sub_admin');
    const name = role === 'super_admin' ? 'Admin' : (email.split('@')[0] || 'Sub Admin');
    setCurrentAdmin({
      id: role === 'super_admin' ? 'adm-1' : `sub-${Date.now()}`,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email,
      role,
    });
  };

  const switchRole = (role: AdminRole) => {
    if (role === 'super_admin') {
      setCurrentAdmin(DEFAULT_SUPER_ADMIN);
    } else {
      setCurrentAdmin({
        id: 'adm-2',
        name: 'John Doe',
        email: 'john@gymon.in',
        role: 'sub_admin',
      });
    }
  };

  const logout = () => {
    setCurrentAdmin(DEFAULT_SUPER_ADMIN);
  };

  return (
    <AuthContext.Provider
      value={{
        currentAdmin,
        login,
        switchRole,
        logout,
        isSuperAdmin: currentAdmin.role === 'super_admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

