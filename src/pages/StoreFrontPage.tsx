import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Store, Package, ShoppingBag } from 'lucide-react';
import { getStoreInfo, getStoreProducts } from '@/lib/storeSync';
import StoreHeader from '@/components/storefront/StoreHeader';
import CategoryBar from '@/components/storefront/CategoryBar';
import ProductCard from '@/components/storefront/ProductCard';
import CartPanel from '@/components/storefront/CartPanel';

interface CartItem {
  product: any;
  quantity: number;
}

const StoreFrontPage = () => {
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    if (shopId) loadStore();
  }, [shopId]);

  const loadStore = async () => {
    setLoading(true);
    const storeData = await getStoreInfo(shopId!);
    if (storeData) {
      setStore(storeData);
      const prods = await getStoreProducts(storeData.id);
      setProducts(prods);
    }
    setLoading(false);
  };

  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map(p => p.category || 'Other')))], [products]);

  const filtered = useMemo(() => products.filter(p => {
    const matchCat = activeCategory === 'All' || p.category === activeCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  }), [products, activeCategory, search]);

  const cartItems = Object.values(cart).filter(i => i.quantity > 0);
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);

  const addToCart = (product: any) => {
    setCart(prev => ({
      ...prev,
      [product.id]: { product, quantity: (prev[product.id]?.quantity || 0) + 1 },
    }));
  };

  const removeFromCart = (product: any) => {
    setCart(prev => {
      const current = prev[product.id]?.quantity || 0;
      if (current <= 1) {
        const { [product.id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [product.id]: { product, quantity: current - 1 } };
    });
  };

  const updateCartQty = (productId: string, qty: number) => {
    setCart(prev => {
      if (qty <= 0) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: { ...prev[productId], quantity: qty } };
    });
  };

  if (loading) {
    return (
      <div className="h-[100dvh] flex flex-col bg-background">
        {/* Skeleton header */}
        <div className="bg-primary/80 px-4 pt-3 pb-4 safe-area-top space-y-3">
          <div className="h-5 w-32 bg-primary-foreground/10 rounded-lg animate-pulse" />
          <div className="h-10 bg-primary-foreground/10 rounded-xl animate-pulse" />
        </div>
        {/* Skeleton categories */}
        <div className="px-4 py-3 flex gap-2">
          {[1,2,3,4].map(i => <div key={i} className="h-7 w-20 bg-secondary rounded-full animate-pulse" />)}
        </div>
        {/* Skeleton products */}
        <div className="p-4 grid grid-cols-2 gap-3">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="h-24 bg-secondary animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="h-3 w-20 bg-secondary rounded animate-pulse" />
                <div className="h-4 w-12 bg-secondary rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-background p-6">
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

  return (
    <div className="h-[100dvh] flex flex-col bg-background overflow-hidden">
      <StoreHeader store={store} search={search} onSearchChange={setSearch} cartCount={cartCount} onCartClick={() => setCartOpen(true)} />
      <CategoryBar categories={categories} active={activeCategory} onSelect={setActiveCategory} />

      {/* Products */}
      <div className="flex-1 overflow-y-auto">
        {/* Popular section banner */}
        {!search && activeCategory === 'All' && products.length > 0 && (
          <div className="mx-4 mt-4 p-3 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/10">
            <p className="text-xs font-bold text-foreground">🔥 {products.length} products available</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Browse categories or search for items</p>
          </div>
        )}

        <div className="p-4">
          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium text-muted-foreground">No products found</p>
              <p className="text-xs text-muted-foreground mt-1">Try a different search or category</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filtered.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  quantity={cart[product.id]?.quantity || 0}
                  onAdd={() => addToCart(product)}
                  onRemove={() => removeFromCart(product)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Cart Button */}
      {cartCount > 0 && (
        <div className="px-4 py-3 safe-area-bottom shrink-0">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full py-3.5 bg-primary text-primary-foreground rounded-2xl font-bold text-sm flex items-center justify-center gap-3 shadow-lg shadow-primary/25 active:scale-[0.98] transition-transform"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              <span>{cartCount} item{cartCount > 1 ? 's' : ''}</span>
            </div>
            <span className="mx-2">|</span>
            <span>₹{cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0)}</span>
            <span className="ml-1">→ View Cart</span>
          </button>
        </div>
      )}

      <CartPanel
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQty={updateCartQty}
        store={store}
        deliveryCharge={store.delivery_charge || 0}
      />
    </div>
  );
};

export default StoreFrontPage;
