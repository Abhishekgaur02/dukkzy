import { useState, useEffect } from 'react';
import { ArrowLeft, LogOut, Store, Save, Globe, Upload, ShoppingBag, Moon, Sun, Crown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage, languageNames, Language } from '@/contexts/LanguageContext';
import { useThemeMode } from '@/contexts/ThemeContext';
import { getStoreCapacity, setStoreCapacity } from '@/lib/store';
import { syncStoreToCloud, syncProductsToCloud } from '@/lib/storeSync';
import AppLayout from '@/components/AppLayout';
import StoreQRCode from '@/components/StoreQRCode';
import { useSubscription } from '@/hooks/useSubscription';
import { toast } from 'sonner';

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { mode, toggleMode } = useThemeMode();
  const [shopName, setShopName] = useState(user?.shopName || '');
  const [capacity, setCapacity] = useState(String(getStoreCapacity()));
  const [syncing, setSyncing] = useState(false);
  const { hasFeature, currentPlan } = useSubscription();

  const handleSave = () => {
    if (user) {
      updateUser({ ...user, shopName, storeCapacity: Number(capacity) });
      setStoreCapacity(Number(capacity));
      toast.success(t('set.saved'));
    }
  };

  const handleSyncToCloud = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      await syncStoreToCloud(user);
      await syncProductsToCloud(user.id);
      toast.success('Store & products synced to cloud! Customers can now order online.');
    } catch (err) {
      toast.error('Sync failed. Please try again.');
    }
    setSyncing(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const inputClass = "w-full rounded-xl border border-border bg-card px-4 py-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring";
  const languages = Object.entries(languageNames) as [Language, string][];

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">{t('set.title')}</h1>
        </div>
        <div className="p-4 space-y-4">
          {/* Dark Mode Toggle */}
          <div className="stat-card">
            <button
              onClick={toggleMode}
              className="w-full flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                {mode === 'dark' ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-warning" />}
                <div className="text-left">
                  <p className="font-semibold text-foreground">Dark Mode</p>
                  <p className="text-xs text-muted-foreground">{mode === 'dark' ? 'Dark theme active' : 'Light theme active'}</p>
                </div>
              </div>
              <div className={`w-12 h-7 rounded-full relative transition-colors ${mode === 'dark' ? 'bg-primary' : 'bg-muted'}`}>
                <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${mode === 'dark' ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
            </button>
          </div>

          {/* Language Selection */}
          <div className="stat-card space-y-3">
            <h3 className="font-semibold text-foreground flex items-center gap-2"><Globe className="h-5 w-5" /> {t('set.language')}</h3>
            <p className="text-sm text-muted-foreground">{t('set.selectLanguage')}</p>
            <div className="grid grid-cols-2 gap-2">
              {languages.map(([code, name]) => (
                <button
                  key={code}
                  className={`rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                    language === code
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-muted'
                  }`}
                  onClick={() => setLanguage(code)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="stat-card space-y-3">
            <h3 className="font-semibold text-foreground flex items-center gap-2"><Store className="h-5 w-5" /> {t('set.shopDetails')}</h3>
            <div>
              <label className="text-sm text-muted-foreground">{t('set.shopName')}</label>
              <input className={inputClass} value={shopName} onChange={e => setShopName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">{t('set.shopId')}</label>
              <p className="text-lg font-bold text-foreground">{user?.shopId}</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">{t('set.phone')}</label>
              <p className="text-base text-foreground">{user?.phone}</p>
            </div>
          </div>

          <div className="stat-card space-y-3">
            <h3 className="font-semibold text-foreground">{t('set.storeCapacity')}</h3>
            <p className="text-sm text-muted-foreground">{t('set.capacityDesc')}</p>
            <input className={inputClass} type="number" value={capacity} onChange={e => setCapacity(e.target.value)} />
          </div>

          <button className="w-full rounded-xl bg-primary py-3.5 text-lg font-semibold text-primary-foreground flex items-center justify-center gap-2 active:scale-[0.98] transition-transform" onClick={handleSave}>
            <Save className="h-5 w-5" /> {t('set.saveSettings')}
          </button>

          {/* Subscription Plan */}
          <button onClick={() => navigate('/subscription')} className="w-full rounded-2xl border border-warning/30 bg-gradient-to-r from-warning/10 to-primary/10 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-warning" />
              <div className="text-left">
                <p className="font-semibold text-foreground capitalize">{currentPlan} Plan</p>
                <p className="text-xs text-muted-foreground">Manage subscription & upgrade</p>
              </div>
            </div>
            <span className="text-xs font-medium text-primary">View →</span>
          </button>

          {/* QR Code & Online Ordering — Pro only */}
          {user && (
            <>
              {hasFeature('qrStore') ? (
                <>
                  <div className="stat-card space-y-3">
                    <h3 className="font-semibold text-foreground flex items-center gap-2">
                      <Upload className="h-5 w-5" /> Online Ordering Setup
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Sync your store & products to the cloud so customers can scan your QR code and order online.
                    </p>
                    <button
                      onClick={handleSyncToCloud}
                      disabled={syncing}
                      className="w-full rounded-xl bg-accent py-3 text-accent-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Upload className={`h-5 w-5 ${syncing ? 'animate-spin' : ''}`} />
                      {syncing ? 'Syncing...' : 'Sync Store to Cloud'}
                    </button>
                  </div>

                  <StoreQRCode shopId={user.shopId} shopName={user.shopName} />

                  <button
                    onClick={() => navigate('/orders')}
                    className="w-full rounded-xl bg-info py-3.5 text-info-foreground text-lg font-semibold flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="h-5 w-5" /> View Customer Orders
                  </button>
                </>
              ) : (
                <div className="rounded-2xl border border-warning/30 bg-warning/5 p-4 text-center">
                  <Crown className="h-8 w-8 text-warning mx-auto mb-2" />
                  <p className="font-semibold text-foreground">QR Store & Online Ordering</p>
                  <p className="text-sm text-muted-foreground mb-3">Upgrade to Pro plan (₹150/mo) to unlock</p>
                  <button onClick={() => navigate('/subscription')} className="rounded-xl bg-warning px-6 py-2.5 text-warning-foreground font-semibold text-sm">
                    Upgrade to Pro →
                  </button>
                </div>
              )}
            </>
          )}

          <button className="w-full rounded-xl border border-destructive py-3.5 text-lg font-semibold text-destructive flex items-center justify-center gap-2" onClick={handleLogout}>
            <LogOut className="h-5 w-5" /> {t('set.logout')}
          </button>
        </div>
      </div>
    </AppLayout>
  );
};

export default SettingsPage;
