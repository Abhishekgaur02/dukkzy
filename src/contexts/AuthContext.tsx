import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ShopUser } from '@/lib/types';
import { getCurrentUser, setCurrentUser, getUsers, saveUsers, generateShopId, getRememberLogin, setRememberLogin } from '@/lib/store';

interface AuthContextType {
  user: ShopUser | null;
  login: (phone: string, password: string, remember: boolean) => boolean;
  register: (phone: string, password: string, shopName: string) => ShopUser;
  logout: () => void;
  updateUser: (user: ShopUser) => void;
  resetPassword: (phone: string, newPassword: string) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ShopUser | null>(null);

  useEffect(() => {
    // Try to restore from aishop_currentUser first
    const storedUser = getCurrentUser();
    if (storedUser) {
      setUser(storedUser);
      return;
    }

    // Fallback: try to reconstruct from ds_* localStorage keys (for OTP-based login)
    const dsPhone = localStorage.getItem('ds_user_phone');
    const dsRole = localStorage.getItem('ds_user_role');
    const dsStoreId = localStorage.getItem('ds_store_id');
    const dsShopId = localStorage.getItem('ds_shop_id');
    const dsShopName = localStorage.getItem('ds_shop_name');

    if (dsPhone && dsRole === 'shopkeeper' && dsStoreId && dsShopId && dsShopName) {
      const reconstructed: ShopUser = {
        id: dsStoreId,
        phone: dsPhone,
        password: 'otp-login',
        shopName: dsShopName,
        shopId: dsShopId,
        storeCapacity: 2000,
        createdAt: new Date().toISOString(),
      };
      setUser(reconstructed);
      setCurrentUser(reconstructed);
      setRememberLogin(true);
    }
  }, []);

  const login = (phone: string, password: string, remember: boolean): boolean => {
    const users = getUsers();
    const found = users.find(u => u.phone === phone && u.password === password);
    if (found) {
      setUser(found);
      setCurrentUser(found);
      setRememberLogin(remember);
      return true;
    }
    return false;
  };

  const register = (phone: string, password: string, shopName: string): ShopUser => {
    const newUser: ShopUser = {
      id: crypto.randomUUID(),
      phone,
      password,
      shopName,
      shopId: generateShopId(shopName),
      storeCapacity: 2000,
      createdAt: new Date().toISOString(),
    };
    const users = getUsers();
    users.push(newUser);
    saveUsers(users);
    setUser(newUser);
    setCurrentUser(newUser);
    setRememberLogin(true);
    return newUser;
  };

  const logout = () => {
    setUser(null);
    setCurrentUser(null);
    setRememberLogin(false);
    // Clear local session keys — DB profile remains intact for next login
    localStorage.removeItem('ds_user_phone');
    localStorage.removeItem('ds_user_role');
    localStorage.removeItem('ds_shop_id');
    localStorage.removeItem('ds_store_id');
    localStorage.removeItem('ds_shop_name');
    localStorage.removeItem('ds_owner_name');
    localStorage.removeItem('ds_customer_name');
    localStorage.removeItem('aishop_currentUser');
    localStorage.removeItem('aishop_rememberLogin');
    sessionStorage.removeItem('customer_info');
  };

  const updateUser = (updated: ShopUser) => {
    const users = getUsers().map(u => u.id === updated.id ? updated : u);
    saveUsers(users);
    setUser(updated);
    setCurrentUser(updated);
  };

  const resetPassword = (phone: string, newPassword: string): boolean => {
    const users = getUsers();
    const idx = users.findIndex(u => u.phone === phone);
    if (idx === -1) return false;
    users[idx].password = newPassword;
    saveUsers(users);
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
