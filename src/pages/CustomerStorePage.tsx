import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Store, Send, ShoppingCart, ArrowLeft, Check, Package, Mic, MicOff, Sparkles, X, Minus, Plus, Trash2 } from 'lucide-react';
import { getStoreInfo, getStoreProducts, placeOrder } from '@/lib/storeSync';
import { notifyShopOwner } from '@/services/notificationService';
import { toast } from 'sonner';

interface CartItem {
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
}

interface ChatMsg {
  id: string;
  role: 'user' | 'bot';
  text: string;
}

type BotState = 'browsing' | 'confirm_cart' | 'ask_name' | 'ask_phone' | 'ask_address' | 'ask_time' | 'placing' | 'done';

// Fuzzy match helper — handles typos like "mlk" → "milk", "biscut" → "biscuit"
function fuzzyMatch(query: string, target: string): number {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  if (t === q) return 1;
  if (t.includes(q)) return 0.9;
  if (q.includes(t)) return 0.8;
  
  // Levenshtein-lite: check character overlap
  let matches = 0;
  const tChars = t.split('');
  for (const c of q) {
    const idx = tChars.indexOf(c);
    if (idx >= 0) { matches++; tChars.splice(idx, 1); }
  }
  return matches / Math.max(q.length, t.length);
}

function findProducts(query: string, products: any[]): any[] {
  const words = query.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 1);
  
  const scored = products.map(p => {
    const name = p.name.toLowerCase();
    const cat = (p.category || '').toLowerCase();
    let score = 0;
    
    for (const w of words) {
      score = Math.max(score, fuzzyMatch(w, name));
      if (cat.includes(w)) score = Math.max(score, 0.6);
    }
    // Full query match
    score = Math.max(score, fuzzyMatch(words.join(' '), name));
    return { product: p, score };
  });
  
  return scored.filter(s => s.score >= 0.4).sort((a, b) => b.score - a.score).map(s => s.product);
}

function extractQuantity(text: string): { qty: number; cleaned: string } {
  // Match patterns like "2 milk", "milk 2", "two milk"
  const numWords: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, do: 2, teen: 3, char: 4, panch: 5, ek: 1 };
  
  let qty = 1;
  let cleaned = text;
  
  const numMatch = text.match(/(\d+)/);
  if (numMatch) {
    qty = parseInt(numMatch[1]);
    cleaned = text.replace(/\d+/, '').trim();
  } else {
    for (const [word, num] of Object.entries(numWords)) {
      if (text.toLowerCase().includes(word)) {
        qty = num;
        cleaned = text.toLowerCase().replace(word, '').trim();
        break;
      }
    }
  }
  
  return { qty, cleaned };
}

function extractPriceFilter(text: string): { maxPrice: number | null; cleaned: string } {
  // "under 50", "below 100", "50 se kam", "50 rupees"
  const priceMatch = text.match(/(?:under|below|less than|kam|se kam|within|upto|under)\s*(?:rs\.?|₹|rupees?)?\s*(\d+)/i)
    || text.match(/(\d+)\s*(?:rs\.?|₹|rupees?)\s*(?:se\s*)?(?:kam|under|below|niche)/i)
    || text.match(/(?:rs\.?|₹)\s*(\d+)\s*(?:se\s*)?(?:kam|under|below)/i);
  
  if (priceMatch) {
    return { maxPrice: parseInt(priceMatch[1]), cleaned: text.replace(priceMatch[0], '').trim() };
  }
  return { maxPrice: null, cleaned: text };
}

function getRelatedProducts(product: any, allProducts: any[]): any[] {
  const cat = product.category;
  return allProducts
    .filter(p => p.id !== product.id && p.category === cat && p.quantity > 0)
    .slice(0, 3);
}

const CustomerStorePage = () => {
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [botState, setBotState] = useState<BotState>('browsing');
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '', address: '', time: '' });
  const [orderId, setOrderId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (shopId) loadStore();
  }, [shopId]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const loadStore = async () => {
    setLoading(true);
    const storeData = await getStoreInfo(shopId!);
    if (!storeData) { setLoading(false); return; }
    setStore(storeData);
    const prods = await getStoreProducts(storeData.id);
    setProducts(prods);
    setLoading(false);
    addBot(`🏪 Welcome to **${storeData.shop_name}**!\n\nI'm your smart shopping assistant! I can:\n• 🔍 Find products — "Maggi chahiye", "show snacks"\n• 💰 Filter by price — "snacks under 50"\n• 🛒 Manage cart — "add 2 milk", "remove bread"\n• 🎤 Accept voice commands\n\nJust tell me what you need! 😊`);
  };

  const addBot = (text: string) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'bot', text }]);
  };

  const addUser = (text: string) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text }]);
  };

  const toggleVoice = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice not supported on this device');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setTimeout(() => handleSendText(transcript), 100);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [listening]);

  const handleSendText = (text: string) => {
    const raw = text.trim();
    if (!raw) return;
    setInput('');
    addUser(raw);

    switch (botState) {
      case 'browsing': handleBrowsing(raw); break;
      case 'confirm_cart': handleConfirmCart(raw); break;
      case 'ask_name':
        setCustomerInfo(p => ({ ...p, name: raw }));
        setBotState('ask_phone');
        addBot(`📱 Please enter your **phone number**:`);
        break;
      case 'ask_phone':
        setCustomerInfo(p => ({ ...p, phone: raw }));
        setBotState('ask_address');
        addBot(`📍 Please enter your **delivery address**:`);
        break;
      case 'ask_address':
        setCustomerInfo(p => ({ ...p, address: raw }));
        setBotState('ask_time');
        addBot(`🕐 Preferred **delivery time**? (e.g., "2 PM", "Evening", "ASAP")`);
        break;
      case 'ask_time':
        setCustomerInfo(p => ({ ...p, time: raw }));
        handlePlaceOrder(raw);
        break;
      default: handleBrowsing(raw);
    }
  };

  const handleSend = () => handleSendText(input);

  const handleBrowsing = (raw: string) => {
    const lower = raw.toLowerCase();

    // Remove from cart
    if (['remove', 'hata', 'delete', 'nikal'].some(k => lower.includes(k))) {
      const { cleaned } = extractQuantity(raw);
      const cleanedLower = cleaned.replace(/remove|hata|delete|nikal|from|cart|se/gi, '').trim();
      const cartItem = cart.find(c => c.product_name.toLowerCase().includes(cleanedLower) || fuzzyMatch(cleanedLower, c.product_name) > 0.5);
      if (cartItem) {
        setCart(prev => prev.filter(c => c.product_id !== cartItem.product_id));
        addBot(`✅ Removed **${cartItem.product_name}** from cart.`);
      } else {
        addBot(`🤔 Couldn't find that item in your cart. Say **"my cart"** to see what's there.`);
      }
      return;
    }

    // Checkout intent
    if (['checkout', 'order', 'done', 'place order', 'bill', 'buy', 'kharid', 'order karo'].some(k => lower.includes(k))) {
      if (cart.length === 0) { addBot('🛒 Your cart is empty! Tell me what you need first.'); return; }
      showCartSummary();
      setBotState('confirm_cart');
      return;
    }

    // Cart view
    if (['cart', 'my cart', 'mera cart', 'kya hai cart'].some(k => lower.includes(k))) {
      if (cart.length === 0) { addBot('🛒 Your cart is empty! Tell me what you need.'); }
      else { showCartSummary(); }
      return;
    }

    // Show all
    if (['show all', 'what do you have', 'list', 'products', 'menu', 'available', 'sab dikhao', 'kya hai'].some(k => lower.includes(k))) {
      if (products.length === 0) { addBot('😔 No products available right now.'); return; }
      let msg = `📦 **Available Products:**\n\n`;
      const cats = [...new Set(products.map(p => p.category))];
      cats.forEach(cat => {
        msg += `**${cat}**\n`;
        products.filter(p => p.category === cat).forEach(p => {
          msg += `• ${p.name} — ₹${p.price} (${p.quantity > 0 ? p.quantity + ' available' : '❌ out of stock'})\n`;
        });
        msg += '\n';
      });
      msg += `Just tell me what you want! 😊`;
      addBot(msg);
      return;
    }

    // Extract price filter
    const { maxPrice, cleaned: afterPrice } = extractPriceFilter(raw);
    const { qty, cleaned: searchTerm } = extractQuantity(afterPrice);

    // Price-only filter (e.g., "snacks under 50")
    if (maxPrice) {
      let filtered = products.filter(p => p.price <= maxPrice && p.quantity > 0);
      // Check if there's also a category/search term
      if (searchTerm.length > 1) {
        const matched = findProducts(searchTerm, filtered);
        if (matched.length > 0) filtered = matched;
      }
      if (filtered.length === 0) {
        addBot(`😔 No products found under ₹${maxPrice}. Try a higher budget?`);
      } else {
        let msg = `💰 **Products under ₹${maxPrice}:**\n\n`;
        filtered.slice(0, 10).forEach(p => {
          msg += `• ${p.name} — ₹${p.price}\n`;
        });
        msg += `\nSay the product name to add it to cart!`;
        addBot(msg);
      }
      return;
    }

    // Smart product search
    const matches = findProducts(searchTerm || raw, products);

    if (matches.length === 1 || (matches.length > 0 && fuzzyMatch(searchTerm || raw, matches[0].name) > 0.7)) {
      const found = matches[0];
      if (found.quantity === 0) {
        const alternatives = getRelatedProducts(found, products);
        let msg = `❌ **${found.name}** is currently out of stock.`;
        if (alternatives.length > 0) {
          msg += `\n\n🔄 Similar items available:\n`;
          alternatives.forEach(a => { msg += `• ${a.name} — ₹${a.price}\n`; });
        }
        addBot(msg);
        return;
      }
      if (found.quantity < qty) {
        addBot(`⚠️ Only **${found.quantity}** ${found.name} available. Want to add ${found.quantity}?`);
        return;
      }
      const existing = cart.find(c => c.product_id === found.id);
      if (existing) {
        setCart(prev => prev.map(c => c.product_id === found.id
          ? { ...c, quantity: c.quantity + qty, total: (c.quantity + qty) * c.price }
          : c
        ));
      } else {
        setCart(prev => [...prev, {
          product_id: found.id,
          product_name: found.name,
          quantity: qty,
          price: Number(found.price),
          total: Number(found.price) * qty,
        }]);
      }
      const totalItems = cart.reduce((s, c) => s + c.quantity, 0) + qty;
      const related = getRelatedProducts(found, products);
      let msg = `✅ Added **${found.name} × ${qty}** (₹${Number(found.price) * qty})\n\n🛒 Cart: ${totalItems} items`;
      if (related.length > 0) {
        msg += `\n\n💡 You might also like:\n`;
        related.forEach(r => { msg += `• ${r.name} — ₹${r.price}\n`; });
      }
      msg += `\nSay **"checkout"** when ready! 🛍️`;
      addBot(msg);
      return;
    }

    if (matches.length > 1) {
      let msg = `🔍 I found these matches:\n\n`;
      matches.slice(0, 6).forEach(p => {
        msg += `• ${p.name} — ₹${p.price}${p.quantity === 0 ? ' (out of stock)' : ''}\n`;
      });
      msg += `\nWhich one do you want? Just say the name!`;
      addBot(msg);
      return;
    }

    // Category search
    const catProducts = products.filter(p => (p.category || '').toLowerCase().includes((searchTerm || raw).toLowerCase()));
    if (catProducts.length > 0) {
      let msg = `📦 **${catProducts[0].category}:**\n\n`;
      catProducts.forEach(p => { msg += `• ${p.name} — ₹${p.price}${p.quantity === 0 ? ' (out of stock)' : ''}\n`; });
      msg += `\nTell me which one you want!`;
      addBot(msg);
      return;
    }

    addBot(`🤔 I couldn't find "${raw}" in this store.\n\nTry:\n• **"show all"** to see available products\n• Check the spelling\n• Search by category like **"Snacks"** or **"Dairy"**`);
  };

  const getDeliveryCharge = () => Number(store?.delivery_charge || 0);

  const showCartSummary = () => {
    const subtotal = cart.reduce((s, c) => s + c.total, 0);
    const delivery = getDeliveryCharge();
    const total = subtotal + delivery;
    let msg = `🛒 **Order Summary:**\n\n`;
    cart.forEach(c => { msg += `• ${c.product_name} × ${c.quantity} = ₹${c.total}\n`; });
    msg += `\n━━━━━━━━━━━━━━━━\n`;
    msg += `📦 Subtotal: ₹${subtotal}\n`;
    msg += `🚚 Delivery Charge: ₹${delivery}\n`;
    msg += `━━━━━━━━━━━━━━━━\n`;
    msg += `💰 **Total Payable: ₹${total}**\n\nSay **"confirm"** to proceed or **"add more"** to continue shopping.`;
    addBot(msg);
  };

  const handleConfirmCart = (raw: string) => {
    const lower = raw.toLowerCase();
    if (['confirm', 'yes', 'haan', 'ha', 'ok', 'proceed'].some(k => lower.includes(k))) {
      setBotState('ask_name');
      addBot('👤 Please enter your **name**:');
    } else if (['add', 'more', 'no', 'nahi', 'cancel'].some(k => lower.includes(k))) {
      setBotState('browsing');
      addBot('👍 No problem! Keep adding items. Say **"checkout"** when ready.');
    } else {
      addBot('Please say **"confirm"** to proceed or **"add more"** to continue shopping.');
    }
  };

  const handlePlaceOrder = async (time: string) => {
    setBotState('placing');
    const subtotal = cart.reduce((s, c) => s + c.total, 0);
    const delivery = getDeliveryCharge();
    const total = subtotal + delivery;
    addBot('⏳ Placing your order...');

    const info = { ...customerInfo, time };
    const result = await placeOrder({
      store_id: store.id,
      customer_name: info.name,
      customer_phone: info.phone,
      delivery_address: info.address,
      preferred_time: info.time,
      total_amount: total,
      subtotal,
      delivery_charge: delivery,
      items: cart,
    });

    if (result) {
      setOrderId(result.id);
      setBotState('done');
      let msg = `🎉 **Order Placed Successfully!**\n\n`;
      msg += `📋 Order ID: \`${result.id.slice(0, 8)}\`\n`;
      msg += `👤 ${info.name}\n📱 ${info.phone}\n📍 ${info.address}\n🕐 ${info.time}\n\n`;
      msg += `━━━━━━━━━━━━━━━━\n`;
      cart.forEach(c => { msg += `• ${c.product_name} × ${c.quantity} = ₹${c.total}\n`; });
      msg += `\n📦 Subtotal: ₹${subtotal}\n`;
      msg += `🚚 Delivery: ₹${delivery}\n`;
      msg += `💰 **Total: ₹${total}**\n`;
      msg += `━━━━━━━━━━━━━━━━\n\n`;
      msg += `The store owner has been notified!\n`;
      msg += `📞 Store contact will be shared once order is confirmed. 🙏`;
      addBot(msg);

      if (store.owner_phone) {
        notifyShopOwner({
          orderId: result.id,
          storeName: store.shop_name,
          ownerPhone: store.owner_phone,
          customerName: info.name,
          customerPhone: info.phone,
          address: info.address,
          items: cart,
          subtotal,
          deliveryCharge: delivery,
          total,
          preferredTime: info.time,
        });
      }
      toast.success('Order placed successfully!');
    } else {
      setBotState('browsing');
      addBot('❌ Failed to place order. Please try again.');
    }
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart(prev => prev.map(c => {
      if (c.product_id !== productId) return c;
      const newQty = c.quantity + delta;
      if (newQty <= 0) return c;
      return { ...c, quantity: newQty, total: newQty * c.price };
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(c => c.product_id !== productId));
  };

  const quickActions = [
    { label: '📦 Show All', action: 'Show all products' },
    { label: '💰 Under ₹50', action: 'products under 50 rupees' },
    { label: '🛒 My Cart', action: 'Show my cart' },
    { label: '🍫 Snacks', action: 'Show Snacks' },
    { label: '🥛 Dairy', action: 'Show Dairy' },
    { label: '✅ Checkout', action: 'Checkout' },
  ];

  if (loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading store...</p>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="customer-theme h-[100dvh] flex items-center justify-center bg-background p-6">
        <div className="text-center space-y-4">
          <Store className="h-16 w-16 text-muted-foreground mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Store Not Found</h1>
          <p className="text-muted-foreground">This store doesn't exist or is no longer active.</p>
          <button onClick={() => navigate('/customer-home')} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium">
            Browse Stores
          </button>
        </div>
      </div>
    );
  }

  const cartSubtotal = cart.reduce((s, c) => s + c.total, 0);
  const deliveryCharge = getDeliveryCharge();
  const cartTotal = cartSubtotal + deliveryCharge;
  const cartItemCount = cart.reduce((s, c) => s + c.quantity, 0);

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3 safe-area-top shrink-0">
        <button onClick={() => navigate('/customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="h-10 w-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
          <Store className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-base truncate">{store.shop_name}</h1>
          <p className="text-xs opacity-80">{products.length} products available</p>
        </div>
        <button onClick={() => setShowCart(!showCart)} className="relative p-2">
          <ShoppingCart className="h-6 w-6" />
          {cartItemCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center">
              {cartItemCount}
            </span>
          )}
        </button>
      </div>

      {/* Cart Drawer */}
      {showCart && cart.length > 0 && (
        <div className="border-b border-border bg-card px-4 py-3 space-y-2 max-h-[40vh] overflow-y-auto shrink-0">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground">🛒 Cart ({cartItemCount} items)</h3>
            <button onClick={() => setShowCart(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
          </div>
          {cart.map(item => (
            <div key={item.product_id} className="flex items-center gap-2 text-sm">
              <span className="flex-1 truncate text-foreground">{item.product_name}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => updateCartQty(item.product_id, -1)} className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center">
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-6 text-center font-medium text-foreground">{item.quantity}</span>
                <button onClick={() => updateCartQty(item.product_id, 1)} className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center">
                  <Plus className="h-3 w-3" />
                </button>
              </div>
              <span className="font-medium text-foreground w-14 text-right">₹{item.total}</span>
              <button onClick={() => removeFromCart(item.product_id)} className="text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <div className="pt-2 border-t border-border space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Subtotal</span><span>₹{cartSubtotal}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>🚚 Delivery</span><span>₹{deliveryCharge}</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-bold text-foreground">Total: ₹{cartTotal}</span>
              <button onClick={() => { setShowCart(false); addUser('Checkout'); handleBrowsing('checkout'); }} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
                Checkout →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div ref={chatRef} className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
              msg.role === 'user'
                ? 'bg-primary text-primary-foreground rounded-br-md'
                : 'bg-card border border-border text-foreground rounded-bl-md'
            }`}>
              {msg.text.split(/(\*\*.*?\*\*)/g).map((part, i) =>
                part.startsWith('**') && part.endsWith('**')
                  ? <strong key={i}>{part.slice(2, -2)}</strong>
                  : <span key={i}>{part}</span>
              )}
            </div>
          </div>
        ))}
        {botState === 'placing' && (
          <div className="flex justify-start">
            <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {botState === 'browsing' && (
        <div className="px-4 py-2 flex gap-2 overflow-x-auto scrollbar-hide shrink-0 border-t border-border">
          {quickActions.map(qa => (
            <button
              key={qa.label}
              onClick={() => { addUser(qa.action); handleBrowsing(qa.action); }}
              className="shrink-0 px-3 py-1.5 bg-secondary text-secondary-foreground text-xs font-medium rounded-full border border-border whitespace-nowrap"
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      {botState !== 'done' && (
        <div className="px-4 py-3 border-t border-border bg-card safe-area-bottom shrink-0">
          <div className="flex gap-2">
            <button
              onClick={toggleVoice}
              className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                listening ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-muted text-muted-foreground'
              }`}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder={
                listening ? '🎤 Listening...' :
                botState === 'ask_name' ? 'Enter your name...' :
                botState === 'ask_phone' ? 'Enter phone number...' :
                botState === 'ask_address' ? 'Enter delivery address...' :
                botState === 'ask_time' ? 'e.g. 2 PM, Evening, ASAP...' :
                'Search products or ask me...'
              }
              className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Order Complete */}
      {botState === 'done' && orderId && (
        <div className="px-4 py-4 border-t border-border bg-card safe-area-bottom shrink-0 space-y-2">
          <div className="flex items-center gap-2 justify-center text-accent">
            <Check className="h-5 w-5" />
            <span className="font-semibold text-sm">Order Placed Successfully!</span>
          </div>
          <button
            onClick={() => navigate(`/track/${orderId}`)}
            className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-medium text-sm flex items-center justify-center gap-2"
          >
            <Package className="h-4 w-4" /> Track Order
          </button>
        </div>
      )}
    </div>
  );
};

export default CustomerStorePage;
