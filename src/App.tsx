import { lazy, Suspense } from 'react';
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import LoadingSpinner from "@/components/LoadingSpinner";

// Lazy-loaded pages
const SplashPage = lazy(() => import("./pages/SplashPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RoleSelectPage = lazy(() => import("./pages/RoleSelectPage"));
const CustomerSetupPage = lazy(() => import("./pages/CustomerSetupPage"));
const CustomerHomePage = lazy(() => import("./pages/CustomerHomePage"));
const CustomerProfilePage = lazy(() => import("./pages/CustomerProfilePage"));
const RetailerProfilePage = lazy(() => import("./pages/RetailerProfilePage"));
const ShopSetupPage = lazy(() => import("./pages/ShopSetupPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const InventoryPage = lazy(() => import("./pages/InventoryPage"));
const CreateBillPage = lazy(() => import("./pages/CreateBillPage"));
const UdharPage = lazy(() => import("./pages/UdharPage"));
const PredictionPage = lazy(() => import("./pages/PredictionPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const CustomerStorePage = lazy(() => import("./pages/CustomerStorePage"));
const StoreFrontPage = lazy(() => import("./pages/StoreFrontPage"));
const ProductSearchPage = lazy(() => import("./pages/ProductSearchPage"));
const OrderTrackPage = lazy(() => import("./pages/OrderTrackPage"));
const SubscriptionPage = lazy(() => import("./pages/SubscriptionPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminRetailers = lazy(() => import("./pages/admin/AdminRetailers"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminFeedback = lazy(() => import("./pages/admin/AdminFeedback"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminMessages = lazy(() => import("./pages/admin/AdminMessages"));
const AdminCoupons = lazy(() => import("./pages/admin/AdminCoupons"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner />
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <BrowserRouter>
                <Suspense fallback={<LoadingSpinner />}>
                  <Routes>
                    <Route path="/" element={<SplashPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/select-role" element={<RoleSelectPage />} />
                    <Route path="/customer-setup" element={<CustomerSetupPage />} />
                    <Route path="/customer-home" element={<CustomerHomePage />} />
                    <Route path="/customer-profile" element={<CustomerProfilePage />} />
                    <Route path="/shop-setup" element={<ShopSetupPage />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/inventory" element={<InventoryPage />} />
                    <Route path="/bill" element={<CreateBillPage />} />
                    <Route path="/udhar" element={<UdharPage />} />
                    <Route path="/prediction" element={<PredictionPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/retailer-profile" element={<RetailerProfilePage />} />
                    <Route path="/orders" element={<OrdersPage />} />
                    <Route path="/store/:shopId" element={<CustomerStorePage />} />
                    <Route path="/shop/:shopId" element={<StoreFrontPage />} />
                    <Route path="/search-products" element={<ProductSearchPage />} />
                    <Route path="/track/:orderId" element={<OrderTrackPage />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin/customers" element={<AdminCustomers />} />
                    <Route path="/admin/retailers" element={<AdminRetailers />} />
                    <Route path="/admin/orders" element={<AdminOrders />} />
                    <Route path="/admin/messages" element={<AdminMessages />} />
                    <Route path="/admin/feedback" element={<AdminFeedback />} />
                    <Route path="/admin/analytics" element={<AdminAnalytics />} />
                    <Route path="/admin/settings" element={<AdminSettings />} />
                    <Route path="/admin/coupons" element={<AdminCoupons />} />
                    <Route path="/subscription" element={<SubscriptionPage />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
