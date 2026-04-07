import { ArrowLeft, TrendingUp, TrendingDown, Package, ShoppingCart, BarChart3, Lightbulb, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getProducts, getAverageDailySales, getStoreCapacity, getSales, getTopSellingProduct, getSlowMovingProduct, getSalesForecast, getDailyAdvice } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import AppLayout from '@/components/AppLayout';
import LalaJiAdvisor from '@/components/LalaJiAdvisor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const seasons: Record<string, string[]> = {
  summer: ['Beverages', 'Dairy'],
  winter: ['Grocery'],
  festival: ['Snacks'],
};

function getCurrentSeason(): string {
  const month = new Date().getMonth();
  if (month >= 2 && month <= 5) return 'summer';
  if (month >= 9 && month <= 11) return 'winter';
  return 'normal';
}

const PredictionPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const products = getProducts();
  const sales = getSales();
  const capacity = getStoreCapacity();
  const season = getCurrentSeason();
  const days = 7;
  const seasonLabel = t(`pred.${season}`);

  const hasProducts = products.length > 0;
  const hasSales = sales.length > 0;

  const topSelling = getTopSellingProduct();
  const slowMoving = getSlowMovingProduct();
  const forecast = getSalesForecast();
  const advice = getDailyAdvice();

  const predictions = products.map(p => {
    let avgDaily = getAverageDailySales(p.id);
    const seasonCats = seasons[season] || [];
    if (seasonCats.includes(p.category)) avgDaily = avgDaily * 1.15;
    const recommended = Math.ceil(avgDaily * days);
    const suggestedPurchase = Math.max(0, recommended - p.quantity);
    const investmentCost = suggestedPurchase * (p.costPrice || p.price);
    return { product: p, avgDaily: Math.round(avgDaily * 10) / 10, recommended, suggestedPurchase, investmentCost };
  }).filter(p => p.suggestedPurchase > 0 || p.avgDaily > 0);

  const totalCurrentStock = products.reduce((s, p) => s + p.quantity, 0);
  const totalInvestment = predictions.reduce((s, p) => s + p.investmentCost, 0);

  const forecastChartData = forecast.slice(0, 8).map(f => ({
    name: f.productName.length > 8 ? f.productName.slice(0, 8) + '…' : f.productName,
    change: f.forecastChange,
  }));

  return (
    <AppLayout hideChatAssistant>
      {/* Full viewport flex container, no scroll on body */}
      <div className="flex flex-col h-[calc(100dvh-3.5rem)] overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0 shadow-sm">
          <button onClick={() => navigate('/dashboard')} className="p-1 -ml-1 rounded-lg hover:bg-secondary active:scale-95 transition-all">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">{t('pred.title')}</h1>
        </div>

        {/* Empty State */}
        {!hasProducts && !hasSales ? (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center">
              <Lightbulb className="mx-auto h-16 w-16 text-warning/40 mb-4" />
              <p className="text-lg font-medium text-foreground">Start recording to unlock predictions</p>
              <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">
                Add products and record sales to generate smart AI-powered inventory predictions.
              </p>
              <div className="flex gap-3 justify-center mt-6">
                <button onClick={() => navigate('/inventory')} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Add Products</button>
                <button onClick={() => navigate('/bill')} className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground">Create Bill</button>
              </div>
            </div>
          </div>
        ) : (
          /* Tabs Layout - fills remaining space */
          <Tabs defaultValue="advisor" className="flex flex-col flex-1 min-h-0">
            <TabsList className="w-full justify-start rounded-none border-b border-border bg-card px-2 shrink-0 h-auto gap-0">
              {['advisor', 'predictions', 'charts', 'insights'].map(tab => (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none data-[state=active]:bg-transparent text-xs px-3 py-2.5 capitalize"
                >
                  {tab === 'advisor' ? 'AI Advisor' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* AI Advisor Tab - Full height, NO page scroll */}
            <TabsContent value="advisor" className="flex-1 min-h-0 m-0 overflow-hidden">
              <LalaJiAdvisor fullPage />
            </TabsContent>

            {/* Predictions Tab */}
            <TabsContent value="predictions" className="flex-1 overflow-y-auto m-0 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="stat-card">
                  <p className="text-sm text-muted-foreground">{t('pred.storeCapacity')}</p>
                  <p className="text-xl font-bold text-foreground">{capacity}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (totalCurrentStock / capacity) * 100)}%` }} />
                  </div>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-muted-foreground">{t('pred.season')}</p>
                  <p className="text-xl font-bold text-foreground">{seasonLabel}</p>
                  <p className="text-xs text-muted-foreground mt-1">Stock: {totalCurrentStock}/{capacity}</p>
                </div>
              </div>

              {totalInvestment > 0 && (
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('pred.investmentNeeded')}</p>
                    <p className="text-2xl font-bold text-primary">₹{totalInvestment.toLocaleString('en-IN')}</p>
                  </div>
                  <ShoppingCart className="h-8 w-8 text-primary/30" />
                </div>
              )}

              <h3 className="font-semibold text-foreground pt-2 flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Stock Recommendations
              </h3>

              {predictions.length === 0 && (
                <div className="text-center py-8">
                  <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground">{hasSales ? 'All products are well-stocked!' : t('pred.noData')}</p>
                </div>
              )}

              {predictions.map(({ product: p, avgDaily, recommended, suggestedPurchase, investmentCost }) => (
                <div key={p.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-primary" />
                      <h4 className="font-semibold text-foreground">{p.name}</h4>
                    </div>
                    <span className="text-xs text-muted-foreground rounded-full bg-secondary px-2 py-0.5">{p.category}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 text-sm">
                    <div><span className="text-muted-foreground">Current: </span><span className="font-medium text-foreground">{p.quantity}</span></div>
                    <div><span className="text-muted-foreground">Avg/day: </span><span className="font-medium text-foreground">{avgDaily}</span></div>
                    <div><span className="text-muted-foreground">Recommended: </span><span className="font-medium text-info">{recommended}</span></div>
                    <div><span className="text-muted-foreground">Buy: </span><span className="font-bold text-primary">{suggestedPurchase}</span></div>
                  </div>
                  {investmentCost > 0 && (
                    <p className="mt-2 text-sm text-muted-foreground border-t border-border pt-2">
                      Investment: <span className="font-semibold text-foreground">₹{investmentCost.toLocaleString('en-IN')}</span>
                    </p>
                  )}
                </div>
              ))}
            </TabsContent>

            {/* Charts Tab */}
            <TabsContent value="charts" className="flex-1 overflow-y-auto m-0 p-4 space-y-3">
              {forecastChartData.length > 0 ? (
                <div className="stat-card">
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Next Week Forecast
                  </h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={forecastChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} tickFormatter={v => `${v}%`} />
                      <Tooltip formatter={(value: number) => [`${value > 0 ? '+' : ''}${value}%`, 'Forecast']} />
                      <Bar dataKey="change" radius={[4, 4, 0, 0]}>
                        {forecastChartData.map((entry, index) => (
                          <Cell key={index} fill={entry.change >= 0 ? 'hsl(var(--accent))' : 'hsl(var(--destructive))'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground justify-center">
                    <span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3 text-accent" /> Demand Up</span>
                    <span className="flex items-center gap-1"><ArrowDownRight className="h-3 w-3 text-destructive" /> Demand Down</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground">No chart data available yet. Add sales to see forecasts.</p>
                </div>
              )}

              {forecast.length > 0 && (
                <div className="stat-card">
                  <h3 className="font-semibold text-foreground mb-2">Demand Forecast</h3>
                  {forecast.slice(0, 8).map((f, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0 text-sm">
                      <span className="text-foreground font-medium truncate flex-1">{f.productName}</span>
                      <span className={`font-semibold flex items-center gap-1 ${f.forecastChange >= 0 ? 'text-accent' : 'text-destructive'}`}>
                        {f.forecastChange >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                        {f.forecastChange > 0 ? '+' : ''}{f.forecastChange}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Insights Tab */}
            <TabsContent value="insights" className="flex-1 overflow-y-auto m-0 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {topSelling && (
                  <div className="stat-card">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <TrendingUp className="h-4 w-4 text-accent" />Top Selling
                    </div>
                    <p className="font-bold text-foreground truncate">{topSelling.name}</p>
                    <p className="text-xs text-muted-foreground">{topSelling.units} units sold</p>
                  </div>
                )}
                {slowMoving && (
                  <div className="stat-card">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <TrendingDown className="h-4 w-4 text-destructive" />Slow Moving
                    </div>
                    <p className="font-bold text-foreground truncate">{slowMoving.name}</p>
                    <p className="text-xs text-muted-foreground">Stock: {slowMoving.quantity}</p>
                  </div>
                )}
              </div>

              {advice.length > 0 && (
                <div className="rounded-2xl border border-info/30 bg-info/5 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="h-5 w-5 text-info" />
                    <span className="font-semibold text-foreground">AI Insights</span>
                  </div>
                  {advice.map((a, i) => (
                    <p key={i} className="text-sm text-muted-foreground py-1 border-b border-info/10 last:border-0">{a}</p>
                  ))}
                </div>
              )}

              {!topSelling && !slowMoving && advice.length === 0 && (
                <div className="text-center py-12">
                  <Lightbulb className="mx-auto h-12 w-12 text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground">Add products and record sales to see AI insights.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
};

export default PredictionPage;
