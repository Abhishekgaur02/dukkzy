import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSales, getProducts, getTotalUdhar } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AppLayout from '@/components/AppLayout';
import { useState } from 'react';

type Period = 'daily' | 'weekly' | 'monthly';

const ReportsPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [period, setPeriod] = useState<Period>('daily');
  const sales = getSales();
  const products = getProducts();
  const totalUdhar = getTotalUdhar();

  const inventoryValue = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

  const getChartData = () => {
    const grouped: Record<string, number> = {};
    sales.forEach(s => {
      const d = new Date(s.date);
      let key: string;
      if (period === 'daily') key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      else if (period === 'weekly') {
        const week = Math.ceil(d.getDate() / 7);
        key = `W${week} ${d.toLocaleDateString('en-IN', { month: 'short' })}`;
      } else {
        key = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      }
      grouped[key] = (grouped[key] || 0) + s.totalAmount;
    });
    return Object.entries(grouped).slice(-10).map(([name, amount]) => ({ name, amount }));
  };

  const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
  sales.forEach(s => {
    s.items.forEach(i => {
      if (!productSales[i.productId]) productSales[i.productId] = { name: i.productName, qty: 0, revenue: 0 };
      productSales[i.productId].qty += i.quantity;
      productSales[i.productId].revenue += i.total;
    });
  });
  const topProducts = Object.values(productSales).sort((a, b) => b.qty - a.qty).slice(0, 5);

  const totalSales = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const chartData = getChartData();

  const tabClass = (active: boolean) => `flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`;

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">{t('rep.title')}</h1>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">{t('rep.totalSales')}</p>
              <p className="text-xl font-bold text-foreground">₹{totalSales.toLocaleString('en-IN')}</p>
            </div>
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">{t('rep.inventoryValue')}</p>
              <p className="text-xl font-bold text-foreground">₹{inventoryValue.toLocaleString('en-IN')}</p>
            </div>
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">{t('rep.totalUdhar')}</p>
              <p className="text-xl font-bold text-destructive">₹{totalUdhar.toLocaleString('en-IN')}</p>
            </div>
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">{t('rep.totalBills')}</p>
              <p className="text-xl font-bold text-foreground">{sales.length}</p>
            </div>
          </div>

          <div className="flex gap-1 rounded-xl bg-secondary p-1">
            <button className={tabClass(period === 'daily')} onClick={() => setPeriod('daily')}>{t('rep.daily')}</button>
            <button className={tabClass(period === 'weekly')} onClick={() => setPeriod('weekly')}>{t('rep.weekly')}</button>
            <button className={tabClass(period === 'monthly')} onClick={() => setPeriod('monthly')}>{t('rep.monthly')}</button>
          </div>

          {chartData.length > 0 ? (
            <div className="stat-card">
              <h3 className="mb-3 font-semibold text-foreground">{t('rep.salesTrend')}</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" fontSize={11} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis fontSize={11} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, t('rep.sales')]} />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">{t('rep.noSalesData')}</p>
          )}

          {topProducts.length > 0 && (
            <div className="stat-card">
              <h3 className="mb-3 font-semibold text-foreground">{t('rep.topSelling')}</h3>
              {topProducts.map((p, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium text-foreground">{p.name}</p>
                    <p className="text-sm text-muted-foreground">{p.qty} {t('rep.unitsSold')}</p>
                  </div>
                  <span className="font-semibold text-foreground">₹{p.revenue.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default ReportsPage;
