import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Send, Loader2, Sparkles, Volume2, VolumeX, Package, TrendingUp, DollarSign, AlertTriangle, BarChart3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getProducts, saveProducts, getSales, saveSales, getTodayTotal, getTodayProfit, getLowStockProducts, getStoreCapacity, getTopSellingProduct, getSlowMovingProduct, getDailyAdvice, getUdharCustomers, saveUdharCustomers, getUdharTransactions, saveUdharTransactions } from '@/lib/store';
import { Product, Sale, SaleItem, UdharTransaction } from '@/lib/types';
import lalajiImg from '@/assets/lalaji-character.png';

// ─── Types ───
interface Message {
  id: string;
  role: 'user' | 'lalaji';
  text: string;
}

// ─── Shop Data ───
function getShopDataSnapshot() {
  const products = getProducts();
  const sales = getSales();
  const today = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter(s => s.date?.startsWith(today));
  const thisWeekSales = sales.filter(s => {
    const d = new Date(s.date);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    return diff <= 7;
  });

  // Calculate category-wise sales
  const categorySales: Record<string, { units: number; revenue: number }> = {};
  sales.forEach(s => s.items?.forEach(item => {
    const prod = products.find(p => p.id === item.productId);
    const cat = prod?.category || 'Other';
    if (!categorySales[cat]) categorySales[cat] = { units: 0, revenue: 0 };
    categorySales[cat].units += item.quantity;
    categorySales[cat].revenue += item.total;
  }));

  // Product-wise sales ranking
  const productSales: Record<string, number> = {};
  sales.forEach(s => s.items?.forEach(item => {
    productSales[item.productName] = (productSales[item.productName] || 0) + item.quantity;
  }));
  const rankedProducts = Object.entries(productSales).sort((a, b) => b[1] - a[1]);

  // Udhar summary
  const udharCustomers = getUdharCustomers();
  const udharTxns = getUdharTransactions();
  const totalUdhar = udharTxns.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);

  const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];

  return {
    totalProducts: products.length,
    products: products.map(p => ({
      name: p.name, category: p.category, stock: p.quantity,
      costPrice: p.costPrice, sellingPrice: p.price, minAlert: p.minStockAlert,
      profitMargin: p.price > 0 ? Math.round(((p.price - p.costPrice) / p.price) * 100) : 0,
    })),
    todaySalesTotal: getTodayTotal(),
    todayProfit: getTodayProfit(),
    todayOrderCount: todaySales.length,
    weekSalesTotal: thisWeekSales.reduce((s, sale) => s + sale.totalAmount, 0),
    weekProfit: thisWeekSales.reduce((s, sale) => s + sale.totalProfit, 0),
    lowStockItems: getLowStockProducts().map(p => ({ name: p.name, stock: p.quantity, min: p.minStockAlert })),
    outOfStockItems: products.filter(p => p.quantity === 0).map(p => p.name),
    storeCapacity: getStoreCapacity(),
    topSellingProducts: rankedProducts.slice(0, 5).map(([name, units]) => ({ name, unitsSold: units })),
    slowMovingProducts: rankedProducts.slice(-3).map(([name, units]) => ({ name, unitsSold: units })),
    categorySales,
    totalSalesRecords: sales.length,
    totalUdharOutstanding: totalUdhar > 0 ? totalUdhar : 0,
    udharCustomerCount: udharCustomers.length,
    season: (() => { const m = new Date().getMonth(); if (m >= 2 && m <= 5) return 'summer'; if (m >= 6 && m <= 8) return 'monsoon'; if (m >= 9 && m <= 11) return 'winter'; return 'spring'; })(),
    dayOfWeek,
    currentDate: new Date().toLocaleDateString('en-IN'),
    currentTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
}

// ─── Greeting ───
const GREETING = () => {
  const hour = new Date().getHours();
  const advice = getDailyAdvice();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const tip = advice.length > 0 ? `\n\n${advice[0]}` : '';
  return `🙏 ${greeting} Boss! Main hoon Lala Ji, aapka AI dukaan advisor.\n\nMujhse kuch bhi puchho — stock, sales, profit, ya kya mangwana chahiye!${tip}`;
};

// ─── TTS ───
function cleanForSpeech(text: string): string {
  return text.replace(/[🙏🎉✅❌📊💡⬆️⬇️🔥📦💰⚠]/g, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/_(.*?)_/g, '$1').replace(/\n+/g, '. ').trim();
}

function speakText(text: string, onStart?: () => void, onEnd?: () => void) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanForSpeech(text));
  utterance.lang = 'hi-IN';
  utterance.rate = 0.95;
  utterance.pitch = 1.0;
  const voices = window.speechSynthesis.getVoices();
  const hindiVoice = voices.find(v => v.lang.startsWith('hi')) || voices.find(v => v.lang.startsWith('en-IN'));
  if (hindiVoice) utterance.voice = hindiVoice;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

// ─── Quick Actions ───
const QUICK_ACTIONS = [
  { icon: BarChart3, label: 'Store Health', query: 'Lala ji meri dukaan ka aaj ka full summary batao — revenue, orders, top product, low stock, health score sab' },
  { icon: TrendingUp, label: 'Sales Report', query: 'Lala ji aaj ki sales ka detailed report batao — kitna bika, top products, category wise breakdown' },
  { icon: DollarSign, label: 'Profit Check', query: 'Lala ji mera profit analysis batao — kaunse products mein zyada margin hai?' },
  { icon: AlertTriangle, label: 'Low Stock', query: 'Lala ji kaunse products ka stock kam hai? Out of stock kya hai? Restock suggestions do' },
  { icon: Package, label: 'Demand Predict', query: 'Lala ji agle kuch dino ka demand prediction batao — weekend ya season ke hisaab se' },
];

// ─── Fuzzy find ───
function findProduct(name: string) {
  const products = getProducts();
  const n = name.toLowerCase().trim();
  if (!n) return null;
  return products.find(p => p.name.toLowerCase() === n) ||
    products.find(p => p.name.toLowerCase().includes(n)) ||
    products.find(p => n.includes(p.name.toLowerCase()));
}

function findCustomer(name: string) {
  const customers = getUdharCustomers();
  const n = name.toLowerCase().trim();
  if (!n) return null;
  return customers.find(c => c.name.toLowerCase() === n) ||
    customers.find(c => c.name.toLowerCase().includes(n)) ||
    customers.find(c => n.includes(c.name.toLowerCase()));
}

// ─── Execute Action ───
function executeLalaAction(data: any): string | null {
  if (data.mode !== 'action' || !data.action) return null;
  try {
    switch (data.action) {
      case 'add_product': {
        if (!data.product) return null;
        if (findProduct(data.product)) return null;
        const newProduct: Product = {
          id: Date.now().toString(), name: data.product, category: data.category || 'Other',
          costPrice: data.costPrice || Math.round((data.price || 10) * 0.8),
          price: data.price || 10, quantity: data.quantity || 1,
          minStockAlert: 5, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        };
        const products = getProducts(); products.push(newProduct); saveProducts(products);
        return `✅ ${newProduct.name} added (${newProduct.quantity} units, ₹${newProduct.price})`;
      }
      case 'add_inventory': {
        const product = findProduct(data.product || '');
        if (!product || !data.quantity) return null;
        const products = getProducts();
        const idx = products.findIndex(p => p.id === product.id);
        products[idx].quantity += data.quantity;
        products[idx].updatedAt = new Date().toISOString();
        saveProducts(products);
        return `✅ ${product.name} stock +${data.quantity} → ${products[idx].quantity}`;
      }
      case 'remove_inventory': {
        const product = findProduct(data.product || '');
        if (!product || !data.quantity) return null;
        if (product.quantity < data.quantity) return `❌ ${product.name} has only ${product.quantity}`;
        const products = getProducts();
        const idx = products.findIndex(p => p.id === product.id);
        products[idx].quantity -= data.quantity;
        products[idx].updatedAt = new Date().toISOString();
        saveProducts(products);
        return `✅ ${product.name} stock -${data.quantity} → ${products[idx].quantity}`;
      }
      case 'update_product': {
        const product = findProduct(data.product || '');
        if (!product) return null;
        const products = getProducts();
        const idx = products.findIndex(p => p.id === product.id);
        if (data.price != null) products[idx].price = data.price;
        if (data.costPrice != null) products[idx].costPrice = data.costPrice;
        products[idx].updatedAt = new Date().toISOString();
        saveProducts(products);
        return `✅ ${product.name} updated`;
      }
      case 'delete_product': {
        const product = findProduct(data.product || '');
        if (!product) return null;
        saveProducts(getProducts().filter(p => p.id !== product.id));
        return `✅ ${product.name} removed`;
      }
      case 'create_bill': {
        if (!data.items?.length) return null;
        const saleItems: SaleItem[] = [];
        const products = getProducts();
        for (const item of data.items) {
          const product = findProduct(item.product);
          if (!product || product.quantity < (item.quantity || 1)) continue;
          const qty = item.quantity || 1;
          const pidx = products.findIndex(p => p.id === product.id);
          products[pidx].quantity -= qty;
          saleItems.push({ productId: product.id, productName: product.name, quantity: qty, price: product.price, costPrice: product.costPrice, total: product.price * qty, profit: (product.price - product.costPrice) * qty });
        }
        if (saleItems.length === 0) return null;
        const totalAmount = saleItems.reduce((s, i) => s + i.total, 0);
        const sale: Sale = { id: Date.now().toString(), items: saleItems, totalAmount, totalProfit: saleItems.reduce((s, i) => s + i.profit, 0), date: new Date().toISOString(), isCredit: data.isCredit || false };
        if (data.isCredit && data.customer) {
          let customer = findCustomer(data.customer);
          if (!customer) { customer = { id: Date.now().toString(), name: data.customer, phone: '', createdAt: new Date().toISOString() }; const cs = getUdharCustomers(); cs.push(customer); saveUdharCustomers(cs); }
          sale.customerId = customer.id;
          const txn: UdharTransaction = { id: (Date.now() + 1).toString(), customerId: customer.id, type: 'credit', amount: totalAmount, description: 'Bill via Lala Ji', date: new Date().toISOString() };
          const txns = getUdharTransactions(); txns.push(txn); saveUdharTransactions(txns);
        }
        const sales = getSales(); sales.push(sale); saveSales(sales); saveProducts(products);
        return `✅ Bill created: ₹${totalAmount}`;
      }
      case 'add_udhar': {
        if (!data.customer || !data.amount) return null;
        let customer = findCustomer(data.customer);
        if (!customer) { customer = { id: Date.now().toString(), name: data.customer, phone: '', createdAt: new Date().toISOString() }; const cs = getUdharCustomers(); cs.push(customer); saveUdharCustomers(cs); }
        const txn: UdharTransaction = { id: Date.now().toString(), customerId: customer.id, type: 'credit', amount: data.amount, description: 'Via Lala Ji', date: new Date().toISOString() };
        const txns = getUdharTransactions(); txns.push(txn); saveUdharTransactions(txns);
        return `✅ ₹${data.amount} udhar added for ${customer.name}`;
      }
      case 'record_payment': {
        if (!data.customer || !data.amount) return null;
        const customer = findCustomer(data.customer);
        if (!customer) return null;
        const txn: UdharTransaction = { id: Date.now().toString(), customerId: customer.id, type: 'payment', amount: data.amount, description: 'Via Lala Ji', date: new Date().toISOString() };
        const txns = getUdharTransactions(); txns.push(txn); saveUdharTransactions(txns);
        return `✅ ₹${data.amount} payment recorded for ${customer.name}`;
      }
      default: return null;
    }
  } catch (e) {
    console.error('Lala Ji action error:', e);
    return null;
  }
}

// ─── Render formatted text ───
function renderText(text: string) {
  return text.split('\n').map((line, i) => {
    const formatted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/_(.*?)_/g, '<em>$1</em>');
    return <div key={i} dangerouslySetInnerHTML={{ __html: formatted }} className={line === '' ? 'h-2' : ''} />;
  });
}

// ═══════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════
interface LalaJiAdvisorProps {
  fullPage?: boolean;
}

export default function LalaJiAdvisor({ fullPage = false }: LalaJiAdvisorProps) {
  const [messages, setMessages] = useState<Message[]>([
    { id: '0', role: 'lalaji', text: GREETING() },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll chat container only
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  useEffect(() => {
    window.speechSynthesis?.getVoices();
    const handler = () => window.speechSynthesis?.getVoices();
    window.speechSynthesis?.addEventListener?.('voiceschanged', handler);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', handler);
  }, []);

  const handleSpeak = useCallback((text: string) => {
    if (!voiceEnabled) return;
    speakText(text, () => setSpeaking(true), () => setSpeaking(false));
  }, [voiceEnabled]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const toggleVoiceOutput = useCallback(() => {
    if (speaking) stopSpeaking();
    setVoiceEnabled(prev => !prev);
  }, [speaking, stopSpeaking]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    stopSpeaking();
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: text.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const shopData = getShopDataSnapshot();
      const { data, error } = await supabase.functions.invoke('lalaji-advisor', {
        body: { message: text.trim(), shopData },
      });
      if (error) throw error;

      if (data?.mode === 'action' && data?.action) {
        const actionResult = executeLalaAction(data);
        const reply = data?.reply || actionResult || 'Beta, kuch samajh nahi aaya. Dobara puchho!';
        const fullReply = actionResult && !reply.includes('✅') ? `${reply}\n\n${actionResult}` : reply;
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'lalaji', text: fullReply }]);
        handleSpeak(data?.reply || reply);
      } else {
        const reply = data?.reply || 'Beta, kuch samajh nahi aaya. Dobara puchho!';
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'lalaji', text: reply }]);
        handleSpeak(reply);
      }
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'lalaji', text: 'Arre, kuch gadbad ho gayi. Thodi der baad try karo!' }]);
    } finally {
      setLoading(false);
    }
  }, [loading, handleSpeak, stopSpeaking]);

  const toggleVoiceInput = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    stopSpeaking();
    const r = new SR();
    r.lang = 'hi-IN'; r.interimResults = false; r.continuous = false;
    r.onresult = (e: any) => { const t = e.results[0][0].transcript; setInput(t); sendMessage(t); setListening(false); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recognitionRef.current = r; r.start(); setListening(true);
  }, [listening, sendMessage, stopSpeaking]);

  // ─── Non-fullPage (embedded widget) ───
  if (!fullPage) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
        <ChatHeader speaking={speaking} listening={listening} voiceEnabled={voiceEnabled} toggleVoiceOutput={toggleVoiceOutput} />
        <div ref={chatContainerRef} className="max-h-64 overflow-y-auto p-3 space-y-2.5 overscroll-contain">
          {messages.map(msg => <ChatBubble key={msg.id} msg={msg} setSpeaking={setSpeaking} />)}
          {loading && <LoadingBubble />}
          <div ref={chatEndRef} />
        </div>
        <QuickActions sendMessage={sendMessage} loading={loading} />
        <ChatInput input={input} setInput={setInput} sendMessage={sendMessage} loading={loading} listening={listening} toggleVoiceInput={toggleVoiceInput} inputRef={inputRef} />
      </div>
    );
  }

  // ─── Full Page Layout (mobile-first fixed structure) ───
  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      {/* FIXED HEADER */}
      <ChatHeader speaking={speaking} listening={listening} voiceEnabled={voiceEnabled} toggleVoiceOutput={toggleVoiceOutput} />

      {/* SCROLLABLE CHAT AREA - this is the ONLY scrollable section */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto overscroll-contain scroll-smooth bg-gradient-to-b from-background to-secondary/20"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div className="p-3 space-y-3 pb-4">
          {messages.map(msg => <ChatBubble key={msg.id} msg={msg} setSpeaking={setSpeaking} />)}
          {loading && <LoadingBubble />}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* FIXED QUICK ACTIONS */}
      <QuickActions sendMessage={sendMessage} loading={loading} />

      {/* FIXED INPUT BAR */}
      <ChatInput input={input} setInput={setInput} sendMessage={sendMessage} loading={loading} listening={listening} toggleVoiceInput={toggleVoiceInput} inputRef={inputRef} />
    </div>
  );
}

// ═══════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════

function ChatHeader({ speaking, listening, voiceEnabled, toggleVoiceOutput }: {
  speaking: boolean; listening: boolean; voiceEnabled: boolean; toggleVoiceOutput: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-primary/10 to-accent/10 border-b border-border shrink-0">
      <div className="relative">
        <img
          src={lalajiImg}
          alt="Lala Ji"
          className={`h-12 w-12 rounded-full border-2 border-primary/30 bg-card object-cover transition-transform duration-300 shadow-md ${speaking ? 'animate-pulse scale-105' : ''}`}
        />
        <div className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${speaking ? 'bg-accent animate-ping' : 'bg-accent'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-foreground flex items-center gap-1.5 text-sm">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          Lala Ji – AI Advisor
        </h3>
        <p className="text-xs text-muted-foreground">
          {speaking ? '🔊 Bol raha hoon...' : listening ? '🎤 Sun raha hoon...' : 'Hindi / English / Hinglish'}
        </p>
      </div>
      <button
        onClick={toggleVoiceOutput}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all shrink-0 ${
          voiceEnabled ? 'bg-primary/10 text-primary hover:bg-primary/20' : 'bg-muted text-muted-foreground hover:bg-muted/80'
        }`}
      >
        {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ChatBubble({ msg, setSpeaking }: { msg: Message; setSpeaking: (v: boolean) => void }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <img src={lalajiImg} alt="Lala Ji" className="h-8 w-8 rounded-full border border-primary/20 bg-card object-cover shrink-0 mt-1 shadow-sm" />
      )}
      <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
        isUser
          ? 'bg-primary text-primary-foreground rounded-br-md'
          : 'bg-card text-card-foreground border border-border rounded-bl-md'
      }`}>
        {renderText(msg.text)}
        {!isUser && msg.id !== '0' && (
          <button
            onClick={() => speakText(msg.text, () => setSpeaking(true), () => setSpeaking(false))}
            className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors"
          >
            <Volume2 className="h-3 w-3" /> Replay
          </button>
        )}
      </div>
    </div>
  );
}

function LoadingBubble() {
  return (
    <div className="flex gap-2">
      <img src={lalajiImg} alt="Lala Ji" className="h-8 w-8 rounded-full border border-primary/20 bg-card object-cover shrink-0 shadow-sm" />
      <div className="rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 shadow-sm">
        <div className="flex gap-1.5">
          <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function QuickActions({ sendMessage, loading }: { sendMessage: (text: string) => void; loading: boolean }) {
  return (
    <div className="flex gap-2 px-3 py-2 overflow-x-auto border-t border-border/50 bg-card/80 backdrop-blur-sm shrink-0 scrollbar-hide">
      {QUICK_ACTIONS.map(action => (
        <button
          key={action.label}
          onClick={() => sendMessage(action.query)}
          disabled={loading}
          className="flex items-center gap-1.5 shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all active:scale-95 disabled:opacity-40 shadow-sm"
        >
          <action.icon className="h-3.5 w-3.5" />
          {action.label}
        </button>
      ))}
    </div>
  );
}

function ChatInput({ input, setInput, sendMessage, loading, listening, toggleVoiceInput, inputRef }: {
  input: string; setInput: (v: string) => void; sendMessage: (text: string) => void;
  loading: boolean; listening: boolean; toggleVoiceInput: () => void; inputRef: React.RefObject<HTMLInputElement>;
}) {
  return (
    <div className="flex items-center gap-2 border-t border-border bg-card px-3 py-2.5 shrink-0 safe-area-bottom">
      <button
        onClick={toggleVoiceInput}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
          listening
            ? 'bg-destructive text-destructive-foreground animate-pulse shadow-lg shadow-destructive/30'
            : 'bg-secondary text-muted-foreground hover:bg-secondary/80 active:scale-95'
        }`}
      >
        {listening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
      </button>
      <input
        ref={inputRef}
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
        placeholder={listening ? 'Sun raha hoon...' : 'Lala Ji se kuch puchho...'}
        className="flex-1 rounded-full border border-input bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
        disabled={loading}
      />
      <button
        onClick={() => sendMessage(input)}
        disabled={!input.trim() || loading}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40 transition-all active:scale-95 shadow-md shadow-primary/20"
      >
        <Send className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}
