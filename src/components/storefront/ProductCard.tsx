import { Plus, Minus, Package } from 'lucide-react';

interface ProductCardProps {
  product: any;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
}

const ProductCard = ({ product, quantity, onAdd, onRemove }: ProductCardProps) => (
  <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col">
    {/* Product image placeholder */}
    <div className="h-24 bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center relative">
      <Package className="h-10 w-10 text-primary/30" />
      {product.quantity <= 5 && (
        <span className="absolute top-2 left-2 text-[9px] font-bold bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-full">
          Low Stock
        </span>
      )}
    </div>

    <div className="p-3 flex-1 flex flex-col">
      <p className="text-xs font-semibold text-foreground line-clamp-2 leading-tight">{product.name}</p>
      {product.category && (
        <p className="text-[10px] text-muted-foreground mt-0.5">{product.category}</p>
      )}

      <div className="flex items-center justify-between mt-auto pt-2">
        <span className="text-sm font-bold text-foreground">₹{product.price}</span>

        {quantity === 0 ? (
          <button
            onClick={onAdd}
            className="px-3 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold active:scale-95 transition-transform shadow-sm"
          >
            ADD
          </button>
        ) : (
          <div className="flex items-center gap-1.5 bg-primary rounded-lg overflow-hidden shadow-sm">
            <button onClick={onRemove} className="px-2 py-1 text-primary-foreground active:scale-90 transition-transform">
              <Minus className="h-3 w-3" />
            </button>
            <span className="text-xs font-bold text-primary-foreground min-w-[16px] text-center">{quantity}</span>
            <button onClick={onAdd} className="px-2 py-1 text-primary-foreground active:scale-90 transition-transform">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
);

export default ProductCard;
