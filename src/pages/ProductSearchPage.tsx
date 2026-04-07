import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ArrowLeft, MapPin, Store, Tag, ArrowRight, Mic, MicOff, X, SlidersHorizontal } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ProductResult {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string | null;
  store_id: string;
  store_name: string;
  shop_id: string;
  distance?: number;
  matchScore: number;
}

// Hindi → English product name mappings
const HINDI_MAP: Record<string, string> = {
  doodh: 'milk', dudh: 'milk', dhood: 'milk',
  tamatar: 'tomato', tamater: 'tomato',
  aloo: 'potato', aaloo: 'potato',
  pyaz: 'onion', pyaaz: 'onion',
  cheeni: 'sugar', chini: 'sugar',
  chawal: 'rice', chaawal: 'rice',
  aata: 'flour', atta: 'flour',
  tel: 'oil', teil: 'oil',
  sabun: 'soap', saabun: 'soap',
  namak: 'salt', namk: 'salt',
  dal: 'lentil', daal: 'lentil',
  pani: 'water', paani: 'water',
  chai: 'tea', chay: 'tea',
  ghee: 'ghee',
  makhan: 'butter', makkhan: 'butter',
  paneer: 'paneer', paner: 'paneer',
  dahi: 'curd', dahee: 'curd',
  lassi: 'lassi',
  biscuit: 'biscuit', biscut: 'biscuit', biskut: 'biscuit', biskuit: 'biscuit',
  maggi: 'maggi', magi: 'maggi', meggi: 'maggi',
  chips: 'chips', chps: 'chips',
  bread: 'bread', bred: 'bread', brd: 'bread',
  noodles: 'noodles', noodls: 'noodles',
  coffee: 'coffee', coffe: 'coffee', koffee: 'coffee',
  mirch: 'chilli', mirchi: 'chilli',
  haldi: 'turmeric', hldee: 'turmeric',
  jeera: 'cumin', zeera: 'cumin',
};

// Common typo corrections
const TYPO_MAP: Record<string, string> = {
  mlk: 'milk', milkk: 'milk', mikl: 'milk',
  bred: 'bread', braed: 'bread',
  biscut: 'biscuit', biskut: 'biscuit', biskit: 'biscuit',
  tamato: 'tomato', tometo: 'tomato', tamoto: 'tomato',
  sugr: 'sugar', shugar: 'sugar',
  ric: 'rice', rce: 'rice',
  oyl: 'oil', oill: 'oil',
  sope: 'soap', sop: 'soap',
  choclate: 'chocolate', choklet: 'chocolate', chocolat: 'chocolate',
  cofe: 'coffee', cofee: 'coffee',
  juic: 'juice', juce: 'juice',
  cooky: 'cookie', cokie: 'cookie',
  noddle: 'noodles', noodl: 'noodles',
};

function normalizeQuery(q: string): string {
  const lower = q.toLowerCase().trim();
  return HINDI_MAP[lower] || TYPO_MAP[lower] || lower;
}

// Levenshtein distance for fuzzy matching
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function scoreMatch(query: string, productName: string): number {
  const q = query.toLowerCase();
  const p = productName.toLowerCase();

  if (p === q) return 1.0;
  if (p.startsWith(q)) return 0.95;
  if (p.includes(q)) return 0.85;

  // Word-level match
  const qWords = q.split(/\s+/);
  const pWords = p.split(/\s+/);
  let wordMatches = 0;
  for (const qw of qWords) {
    if (pWords.some(pw => pw.includes(qw) || qw.includes(pw))) wordMatches++;
  }
  if (wordMatches > 0) return 0.6 + (wordMatches / qWords.length) * 0.2;

  // Levenshtein
  const dist = levenshtein(q, p);
  const maxLen = Math.max(q.length, p.length);
  const similarity = 1 - dist / maxLen;
  if (similarity > 0.5) return similarity * 0.7;

  // Per-word fuzzy
  for (const qw of qWords) {
    for (const pw of pWords) {
      const wDist = levenshtein(qw, pw);
      const wSim = 1 - wDist / Math.max(qw.length, pw.length);
      if (wSim > 0.6) return wSim * 0.5;
    }
  }

  return 0;
}

function extractPriceFilter(text: string): { minPrice: number | null; maxPrice: number | null; cleaned: string } {
  let minPrice: number | null = null;
  let maxPrice: number | null = null;
  let cleaned = text;

  // "between X and Y"
  const betweenMatch = text.match(/between\s+(\d+)\s+(?:and|to|aur)\s+(\d+)/i);
  if (betweenMatch) {
    minPrice = parseInt(betweenMatch[1]);
    maxPrice = parseInt(betweenMatch[2]);
    cleaned = text.replace(betweenMatch[0], '').trim();
    return { minPrice, maxPrice, cleaned };
  }

  // "under/below X"
  const underMatch = text.match(/(?:under|below|less than|kam|se kam|within|upto|tak)\s*(?:rs\.?|₹|rupees?)?\s*(\d+)/i)
    || text.match(/(\d+)\s*(?:rs\.?|₹|rupees?)\s*(?:se\s*)?(?:kam|under|below|niche)/i);
  if (underMatch) {
    maxPrice = parseInt(underMatch[1]);
    cleaned = text.replace(underMatch[0], '').trim();
    return { minPrice, maxPrice, cleaned };
  }

  // "above/over X"
  const aboveMatch = text.match(/(?:above|over|more than|zyada|se zyada)\s*(?:rs\.?|₹|rupees?)?\s*(\d+)/i);
  if (aboveMatch) {
    minPrice = parseInt(aboveMatch[1]);
    cleaned = text.replace(aboveMatch[0], '').trim();
    return { minPrice, maxPrice, cleaned };
  }

  return { minPrice, maxPrice, cleaned };
}

const CATEGORIES = ['grocery', 'beverages', 'dairy', 'snacks', 'personal care', 'household', 'other', 'fruits', 'vegetables', 'drinks'];
const CATEGORY_HINDI: Record<string, string> = {
  nashta: 'snacks', namkeen: 'snacks', meetha: 'snacks',
  peya: 'beverages', drinks: 'beverages',
  sabzi: 'vegetables', sabzee: 'vegetables',
  phal: 'fruits', fal: 'fruits',
};

const ProductSearchPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [allProducts, setAllProducts] = useState<ProductResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [listening, setListening] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const info = sessionStorage.getItem('customer_info');
    if (info) {
      const parsed = JSON.parse(info);
      if (parsed.coords) setCustomerCoords(parsed.coords);
    }
    loadAllProducts();
  }, []);

  const getDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const loadAllProducts = async () => {
    setLoading(true);
    const { data: products } = await supabase
      .from('store_products')
      .select('*')
      .gt('quantity', 0)
      .limit(1000);

    if (!products) { setLoading(false); setInitialLoaded(true); return; }

    const storeIds = [...new Set(products.map(p => p.store_id))];
    const { data: stores } = await supabase
      .from('stores')
      .select('*')
      .in('id', storeIds)
      .eq('is_active', true)
      .eq('is_suspended', false);

    const storeMap = new Map((stores || []).map(s => [s.id, s]));

    const merged: ProductResult[] = products
      .filter(p => storeMap.has(p.store_id))
      .map(p => {
        const store = storeMap.get(p.store_id)!;
        let distance: number | undefined;
        if (customerCoords && store.latitude && store.longitude) {
          distance = getDistance(customerCoords.lat, customerCoords.lng, store.latitude, store.longitude);
        }
        return {
          id: p.id, name: p.name, price: p.price, quantity: p.quantity,
          category: p.category, store_id: p.store_id,
          store_name: store.shop_name, shop_id: store.shop_id,
          distance, matchScore: 0,
        };
      });

    setAllProducts(merged);
    setLoading(false);
    setInitialLoaded(true);
  };

  // Filtered & scored results
  const results = useMemo(() => {
    if (!query.trim() && !selectedCategory && !maxPriceFilter) return [];

    const { minPrice, maxPrice: parsedMax, cleaned } = extractPriceFilter(query);
    const effectiveMax = maxPriceFilter || parsedMax;
    const normalized = normalizeQuery(cleaned || query);

    // Check if it's a category search
    const catSearch = CATEGORY_HINDI[normalized] || (CATEGORIES.includes(normalized) ? normalized : null) || selectedCategory;

    let filtered = allProducts;

    // Category filter
    if (catSearch) {
      filtered = filtered.filter(p => (p.category || '').toLowerCase().includes(catSearch.toLowerCase()));
    }

    // Price filters
    if (effectiveMax) filtered = filtered.filter(p => p.price <= effectiveMax);
    if (minPrice) filtered = filtered.filter(p => p.price >= minPrice);

    // Text search scoring
    const searchTerm = cleaned?.trim() || (catSearch ? '' : normalized);
    if (searchTerm && searchTerm.length >= 1) {
      filtered = filtered.map(p => ({
        ...p,
        matchScore: Math.max(
          scoreMatch(searchTerm, p.name),
          scoreMatch(searchTerm, p.category || '')  * 0.5,
        ),
      })).filter(p => p.matchScore > 0.25);
    } else if (catSearch) {
      filtered = filtered.map(p => ({ ...p, matchScore: 0.5 }));
    }

    // Sort: score → distance → price
    filtered.sort((a, b) => {
      if (Math.abs(a.matchScore - b.matchScore) > 0.1) return b.matchScore - a.matchScore;
      if (a.distance !== undefined && b.distance !== undefined && Math.abs(a.distance - b.distance) > 0.5) return a.distance - b.distance;
      return a.price - b.price;
    });

    return filtered.slice(0, 50);
  }, [query, allProducts, selectedCategory, maxPriceFilter, customerCoords]);

  // Autocomplete suggestions
  const suggestions = useMemo(() => {
    if (query.length < 1 || query.length > 15) return [];
    const normalized = normalizeQuery(query);
    const seen = new Set<string>();
    return allProducts
      .filter(p => {
        const name = p.name.toLowerCase();
        if (seen.has(name)) return false;
        if (name.startsWith(normalized) || name.includes(normalized) || scoreMatch(normalized, name) > 0.5) {
          seen.add(name);
          return true;
        }
        return false;
      })
      .slice(0, 5)
      .map(p => p.name);
  }, [query, allProducts]);

  const toggleVoice = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const r = new SR();
    r.lang = 'hi-IN';
    r.interimResults = false;
    r.onresult = (e: any) => { setQuery(e.results[0][0].transcript); setListening(false); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recognitionRef.current = r;
    r.start();
    setListening(true);
  }, [listening]);

  const categories = useMemo(() => {
    const cats = new Set(allProducts.map(p => p.category).filter(Boolean));
    return [...cats] as string[];
  }, [allProducts]);

  const quickSearches = ['Maggi', 'Milk', 'Bread', 'Rice', 'Oil', 'Sugar', 'Chips', 'Biscuit'];

  return (
    <div className="customer-theme min-h-[100dvh] flex flex-col bg-background">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 py-4 shrink-0">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => navigate('/customer-home')}>
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold flex-1">🔍 Smart Search</h1>
          <button onClick={toggleVoice} className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors ${listening ? 'bg-destructive animate-pulse' : 'bg-primary-foreground/20'}`}>
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-60" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search in Hindi or English... (e.g. doodh, milk, chips under 50)"
            className="w-full rounded-xl bg-primary-foreground/20 pl-10 pr-20 py-2.5 text-sm placeholder:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary-foreground/30"
            autoFocus
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
            {query && (
              <button onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="h-7 w-7 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button onClick={() => setShowFilters(!showFilters)} className={`h-7 w-7 rounded-full flex items-center justify-center ${showFilters || selectedCategory || maxPriceFilter ? 'bg-accent text-accent-foreground' : 'bg-primary-foreground/20'}`}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Autocomplete */}
        {suggestions.length > 0 && query.length >= 1 && query.length <= 15 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map(s => (
              <button key={s} onClick={() => setQuery(s)} className="px-3 py-1 bg-primary-foreground/15 rounded-full text-xs font-medium hover:bg-primary-foreground/25 transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-4 py-3 bg-card border-b border-border space-y-3 shrink-0">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Category</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setSelectedCategory(null)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${!selectedCategory ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary text-secondary-foreground border-border'}`}>
                All
              </button>
              {categories.map(cat => (
                <button key={cat} onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${selectedCategory === cat ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary text-secondary-foreground border-border'}`}>
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Max Price</p>
            <div className="flex gap-1.5">
              {[null, 20, 50, 100, 200, 500].map(price => (
                <button key={String(price)} onClick={() => setMaxPriceFilter(maxPriceFilter === price ? null : price)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${maxPriceFilter === price ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary text-secondary-foreground border-border'}`}>
                  {price === null ? 'Any' : `≤₹${price}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading && (
          <div className="text-center py-10 text-muted-foreground">
            <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full mx-auto mb-3" />
            Loading products...
          </div>
        )}

        {!loading && !query && !selectedCategory && !maxPriceFilter && (
          <div className="text-center py-8">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground mb-1">Search for products across all stores</p>
            <p className="text-xs text-muted-foreground mb-4">Supports Hindi, English & typo correction</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {quickSearches.map(item => (
                <button key={item} onClick={() => setQuery(item)} className="px-3 py-1.5 bg-secondary text-secondary-foreground text-sm rounded-full border border-border hover:bg-secondary/80 transition-colors">
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-6 text-left max-w-xs mx-auto space-y-2">
              <p className="text-xs font-medium text-muted-foreground">💡 Try these searches:</p>
              {['"doodh" → Milk', '"biscut" → Biscuit', '"snacks under 50"', '"chips between 10 and 30"'].map(hint => (
                <p key={hint} className="text-xs text-muted-foreground/70 pl-3">• {hint}</p>
              ))}
            </div>
          </div>
        )}

        {!loading && (query || selectedCategory || maxPriceFilter) && results.length === 0 && (
          <div className="text-center py-10">
            <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No products found for "{query}"</p>
            <p className="text-sm text-muted-foreground mt-1">Try a different spelling or category</p>
          </div>
        )}

        {results.length > 0 && (
          <p className="text-xs text-muted-foreground mb-2">{results.length} result{results.length !== 1 ? 's' : ''} found</p>
        )}

        {results.map(r => (
          <button
            key={r.id}
            onClick={() => navigate(`/store/${r.shop_id}`)}
            className="w-full bg-card border border-border rounded-xl p-3 flex items-center gap-3 text-left hover:shadow-md transition-shadow active:scale-[0.99]"
          >
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Store className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-foreground truncate">{r.name}</p>
              <p className="text-xs text-muted-foreground">{r.store_name} {r.category && `• ${r.category}`}</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm font-bold text-primary">₹{r.price}</span>
                <span className="text-xs text-muted-foreground">{r.quantity} in stock</span>
                {r.distance !== undefined && (
                  <span className="text-xs text-accent flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" />
                    {r.distance < 1 ? `${Math.round(r.distance * 1000)}m` : `${r.distance.toFixed(1)}km`}
                  </span>
                )}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductSearchPage;
