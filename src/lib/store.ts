import { Product, Sale, ShopUser, UdharCustomer, UdharTransaction } from './types';

const PREFIX = 'aishop_';

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

// Auth
export function getUsers(): ShopUser[] { return get('users', []); }
export function saveUsers(users: ShopUser[]) { set('users', users); }
export function getCurrentUser(): ShopUser | null { return get('currentUser', null); }
export function setCurrentUser(user: ShopUser | null) { set('currentUser', user); }
export function getRememberLogin(): boolean { return get('rememberLogin', false); }
export function setRememberLogin(v: boolean) { set('rememberLogin', v); }

export function generateShopId(shopName: string): string {
  const initials = shopName.split(' ').map(w => w[0]?.toUpperCase() || '').join('').slice(0, 2);
  const num = Math.floor(10000 + Math.random() * 90000);
  return `${initials || 'SH'}${num}`;
}

// Products
export function getProducts(): Product[] {
  return get<Product[]>('products', []).map(p => ({
    ...p,
    costPrice: p.costPrice ?? 0,
  }));
}
export function saveProducts(products: Product[]) { set('products', products); }

// Sales
export function getSales(): Sale[] {
  return get<Sale[]>('sales', []).map(s => ({
    ...s,
    totalProfit: s.totalProfit ?? 0,
    items: s.items.map(i => ({ ...i, costPrice: i.costPrice ?? 0, profit: i.profit ?? 0 })),
  }));
}
export function saveSales(sales: Sale[]) { set('sales', sales); }

// Udhar
export function getUdharCustomers(): UdharCustomer[] { return get('udharCustomers', []); }
export function saveUdharCustomers(customers: UdharCustomer[]) { set('udharCustomers', customers); }
export function getUdharTransactions(): UdharTransaction[] { return get('udharTransactions', []); }
export function saveUdharTransactions(txns: UdharTransaction[]) { set('udharTransactions', txns); }

// Settings
export function getStoreCapacity(): number { return get('storeCapacity', 2000); }
export function setStoreCapacity(cap: number) { set('storeCapacity', cap); }

// Helpers
export function getTodaySales(): Sale[] {
  const today = new Date().toDateString();
  return getSales().filter(s => new Date(s.date).toDateString() === today);
}

export function getTodayTotal(): number {
  return getTodaySales().reduce((sum, s) => sum + s.totalAmount, 0);
}

export function getTodayProfit(): number {
  return getTodaySales().reduce((sum, s) => sum + (s.totalProfit ?? 0), 0);
}

export function getLowStockProducts(): Product[] {
  return getProducts().filter(p => p.quantity <= p.minStockAlert);
}

export function getTotalUdhar(): number {
  const txns = getUdharTransactions();
  return txns.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
}

export function getCustomerBalance(customerId: string): number {
  return getUdharTransactions()
    .filter(t => t.customerId === customerId)
    .reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
}

export function getAverageDailySales(productId: string, days = 30): number {
  const sales = getSales();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const relevantSales = sales.filter(s => new Date(s.date) >= cutoff);
  const totalQty = relevantSales.reduce((sum, s) => {
    return sum + s.items.filter(i => i.productId === productId).reduce((q, i) => q + i.quantity, 0);
  }, 0);
  return Math.round((totalQty / days) * 10) / 10;
}

export function getFrequentProducts(limit = 8): Product[] {
  const sales = getSales();
  const freq: Record<string, number> = {};
  sales.forEach(s => s.items.forEach(i => { freq[i.productId] = (freq[i.productId] || 0) + i.quantity; }));
  const products = getProducts();
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => products.find(p => p.id === id))
    .filter(Boolean) as Product[];
}

export function getTopSellingProduct(): { name: string; units: number } | null {
  const sales = getSales();
  const freq: Record<string, { name: string; units: number }> = {};
  sales.forEach(s => s.items.forEach(i => {
    if (!freq[i.productId]) freq[i.productId] = { name: i.productName, units: 0 };
    freq[i.productId].units += i.quantity;
  }));
  const sorted = Object.values(freq).sort((a, b) => b.units - a.units);
  return sorted[0] || null;
}

export function getSlowMovingProduct(): Product | null {
  const products = getProducts().filter(p => p.quantity > 0);
  if (products.length === 0) return null;
  let slowest: Product | null = null;
  let minSales = Infinity;
  products.forEach(p => {
    const avg = getAverageDailySales(p.id);
    if (avg < minSales) { minSales = avg; slowest = p; }
  });
  return slowest;
}

// Business Health Score (0-100)
export function getBusinessHealthScore(): { score: number; factors: { label: string; status: 'good' | 'warn' | 'bad'; detail: string }[] } {
  const products = getProducts();
  const sales = getSales();
  const lowStock = getLowStockProducts();
  const totalUdhar = getTotalUdhar();
  const todayProfit = getTodayProfit();
  const factors: { label: string; status: 'good' | 'warn' | 'bad'; detail: string }[] = [];

  // Sales activity (0-30)
  let salesScore = 0;
  const todaySalesCount = getTodaySales().length;
  if (todaySalesCount >= 5) { salesScore = 30; factors.push({ label: 'Sales', status: 'good', detail: `${todaySalesCount} sales today` }); }
  else if (todaySalesCount >= 1) { salesScore = 20; factors.push({ label: 'Sales', status: 'warn', detail: `Only ${todaySalesCount} sale(s) today` }); }
  else { salesScore = 5; factors.push({ label: 'Sales', status: 'bad', detail: 'No sales today' }); }

  // Stock health (0-30)
  let stockScore = 0;
  const lowRatio = products.length > 0 ? lowStock.length / products.length : 0;
  if (lowRatio === 0) { stockScore = 30; factors.push({ label: 'Stock', status: 'good', detail: 'All items well-stocked' }); }
  else if (lowRatio < 0.3) { stockScore = 20; factors.push({ label: 'Stock', status: 'warn', detail: `${lowStock.length} items low` }); }
  else { stockScore = 10; factors.push({ label: 'Stock', status: 'bad', detail: `${lowStock.length} items critically low` }); }

  // Profit (0-20)
  let profitScore = 0;
  if (todayProfit > 500) { profitScore = 20; factors.push({ label: 'Profit', status: 'good', detail: `₹${todayProfit} earned today` }); }
  else if (todayProfit > 0) { profitScore = 12; factors.push({ label: 'Profit', status: 'warn', detail: `₹${todayProfit} earned` }); }
  else { profitScore = 5; factors.push({ label: 'Profit', status: 'bad', detail: 'No profit yet today' }); }

  // Udhar (0-20)
  let udharScore = 0;
  if (totalUdhar <= 0) { udharScore = 20; factors.push({ label: 'Udhar', status: 'good', detail: 'No pending credit' }); }
  else if (totalUdhar < 2000) { udharScore = 12; factors.push({ label: 'Udhar', status: 'warn', detail: `₹${totalUdhar} pending` }); }
  else { udharScore = 5; factors.push({ label: 'Udhar', status: 'bad', detail: `₹${totalUdhar} pending` }); }

  return { score: salesScore + stockScore + profitScore + udharScore, factors };
}

// Highest profit product this week
export function getHighestProfitProduct(): { name: string; profit: number } | null {
  const sales = getSales();
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const recentSales = sales.filter(s => new Date(s.date) >= weekAgo);
  const profitMap: Record<string, { name: string; profit: number }> = {};
  recentSales.forEach(s => s.items.forEach(i => {
    if (!profitMap[i.productId]) profitMap[i.productId] = { name: i.productName, profit: 0 };
    profitMap[i.productId].profit += i.profit ?? 0;
  }));
  const sorted = Object.values(profitMap).sort((a, b) => b.profit - a.profit);
  return sorted[0] || null;
}

// AI Daily Advice
export function getDailyAdvice(): string[] {
  const advice: string[] = [];
  const products = getProducts();
  const sales = getSales();
  const lowStock = getLowStockProducts();

  // Top selling suggestion
  const top = getTopSellingProduct();
  if (top && top.units > 3) {
    advice.push(`${top.name} is your best seller (${top.units} units). Keep it well-stocked!`);
  }

  // Slow moving warning
  const slow = getSlowMovingProduct();
  if (slow && products.length > 2) {
    const avg = getAverageDailySales(slow.id);
    if (avg < 0.5 && slow.quantity > 10) {
      advice.push(`${slow.name} is slow-moving (stock: ${slow.quantity}). Consider reducing stock or running a discount.`);
    }
  }

  // Low stock urgency
  if (lowStock.length > 0) {
    advice.push(`${lowStock.length} product(s) are running low. Restock soon to avoid losing sales.`);
  }

  // Profit insight
  const topProfit = getHighestProfitProduct();
  if (topProfit && topProfit.profit > 0) {
    advice.push(`${topProfit.name} gave you the highest profit this week: ₹${topProfit.profit}.`);
  }

  if (advice.length === 0 && products.length > 0) {
    advice.push('Your store is running smoothly. Keep recording sales for better insights!');
  }
  if (products.length === 0) {
    advice.push('Add products and start billing to unlock AI business insights.');
  }

  return advice;
}

// Overdue udhar customers (pending > N days)
export function getOverdueUdharCustomers(daysThreshold = 7): { customer: UdharCustomer; balance: number; daysSince: number }[] {
  const customers = getUdharCustomers();
  const transactions = getUdharTransactions();
  const results: { customer: UdharCustomer; balance: number; daysSince: number }[] = [];

  customers.forEach(c => {
    const txns = transactions.filter(t => t.customerId === c.id);
    const balance = txns.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
    if (balance <= 0) return;
    const lastTxn = txns.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    if (!lastTxn) return;
    const daysSince = Math.floor((Date.now() - new Date(lastTxn.date).getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince >= daysThreshold) {
      results.push({ customer: c, balance, daysSince });
    }
  });

  return results.sort((a, b) => b.daysSince - a.daysSince);
}

// 7-day sales forecast per product
export function getSalesForecast(days = 7): { productName: string; currentAvg: number; forecastChange: number }[] {
  const products = getProducts();
  const season = (() => {
    const m = new Date().getMonth();
    if (m >= 2 && m <= 5) return 'summer';
    if (m >= 9 && m <= 11) return 'winter';
    return 'normal';
  })();
  const seasonBoost: Record<string, string[]> = { summer: ['Beverages', 'Dairy'], winter: ['Grocery'], festival: ['Snacks'] };
  const boostCats = seasonBoost[season] || [];

  return products
    .map(p => {
      const avg = getAverageDailySales(p.id);
      if (avg === 0) return null;
      let change = 0;
      if (boostCats.includes(p.category)) change = 15 + Math.round(Math.random() * 15);
      else change = Math.round((Math.random() - 0.3) * 20);
      return { productName: p.name, currentAvg: avg, forecastChange: change };
    })
    .filter(Boolean) as { productName: string; currentAvg: number; forecastChange: number }[];
}
