import { NavLink, Navigate } from 'react-router-dom';
import { Home, ShoppingCart, Package, Users, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ReactNode } from 'react';
import ChatAssistant from '@/components/ChatAssistant';

interface AppLayoutProps {
  children: ReactNode;
  hideChatAssistant?: boolean;
}

export default function AppLayout({ children, hideChatAssistant = false }: AppLayoutProps) {
  const { user } = useAuth();
  const { t } = useLanguage();

  const userPhone = localStorage.getItem('ds_user_phone');
  const userRole = localStorage.getItem('ds_user_role');
  const isLoggedIn = !!user || (!!userPhone && userRole === 'shopkeeper');

  const navItems = [
    { to: '/dashboard', icon: Home, label: t('nav.home') },
    { to: '/bill', icon: ShoppingCart, label: t('nav.bill') },
    { to: '/inventory', icon: Package, label: t('nav.stock') },
    { to: '/udhar', icon: Users, label: t('nav.udhar') },
    { to: '/retailer-profile', icon: User, label: 'Profile' },
  ];

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="shopkeeper-theme h-[100dvh] flex flex-col bg-background overflow-hidden">
      <div className="flex-1 overflow-y-auto pb-14">
        {children}
      </div>
      {!hideChatAssistant && <ChatAssistant />}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card shadow-[0_-2px_10px_rgba(0,0,0,0.05)] safe-area-bottom">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-2.5 text-[11px] font-medium transition-colors relative ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />}
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
