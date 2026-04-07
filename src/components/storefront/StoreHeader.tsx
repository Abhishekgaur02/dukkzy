import { ArrowLeft, Search, Store, MapPin, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface StoreHeaderProps {
  store: any;
  search: string;
  onSearchChange: (val: string) => void;
  cartCount: number;
  onCartClick: () => void;
}

const StoreHeader = ({ store, search, onSearchChange, cartCount, onCartClick }: StoreHeaderProps) => {
  const navigate = useNavigate();

  return (
    <div className="shrink-0">
      {/* Top bar */}
      <div className="bg-primary px-4 pt-3 pb-4 safe-area-top">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => navigate(-1)} className="h-8 w-8 rounded-full bg-primary-foreground/15 flex items-center justify-center">
            <ArrowLeft className="h-4 w-4 text-primary-foreground" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-primary-foreground truncate">{store.shop_name}</h1>
            <div className="flex items-center gap-1 text-primary-foreground/70 text-[11px]">
              {store.address && (
                <>
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{store.address}</span>
                </>
              )}
            </div>
          </div>
          {store.is_delivery_available && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-accent/20 text-primary-foreground text-[10px] font-medium shrink-0">
              <Truck className="h-3 w-3" />
              Delivery
            </div>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            placeholder={`Search in ${store.shop_name}...`}
            className="w-full rounded-xl bg-background pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring shadow-sm"
          />
        </div>
      </div>
    </div>
  );
};

export default StoreHeader;
