import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, ShoppingCart } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  id: string; // keep id as string for the cart
  name: string;
  price: number | null | undefined;
  salePrice?: number | null;
  imageUrl?: string | null;
  unit?: string | null;
  isFeatured?: boolean;
  className?: string;
}

// INR currency formatter
const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

// helper to ensure we only use real numbers
function safeNumber(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function ProductCard({
  id,
  name,
  price,
  salePrice,
  imageUrl,
  unit,
  isFeatured,
  className,
}: ProductCardProps) {
  const { items, addItem, updateQuantity } = useCart();
  const cartItem = items.find((item) => item.id === id);

  const basePrice = safeNumber(price);
  const discountPrice = safeNumber(salePrice);
  const displayPrice = discountPrice ?? basePrice; // what we actually show
  const hasDiscount =
    discountPrice !== null &&
    basePrice !== null &&
    discountPrice < basePrice;

  const handleAddToCart = () => {
    if (displayPrice === null) return;

    addItem({
      id,
      name,
      price: displayPrice,
      image_url: imageUrl || null,
    });
  };

  return (
    <Card
      className={cn(
        // black card background + subtle golden border
        "overflow-hidden group bg-[#020617] border border-amber-500/60 shadow-[0_12px_30px_rgba(0,0,0,0.8)]",
        className
      )}
    >
      <div className="relative aspect-square bg-black">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <ShoppingCart className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}
        {isFeatured && (
          <Badge className="absolute top-2 left-2 bg-secondary text-secondary-foreground">
            Featured
          </Badge>
        )}
        {hasDiscount && (
          <Badge className="absolute top-2 right-2 bg-destructive">
            Sale
          </Badge>
        )}
      </div>

      <div className="p-4">
        {/* Product name – thick yellow */}
        <h3 className="font-bold text-amber-300 tracking-wide line-clamp-2 mb-1">
          {name}
        </h3>

        <div className="flex items-baseline gap-2 mb-3">
          {/* Main price – GREEN */}
          <span className="text-lg font-bold text-green-500">
            {displayPrice !== null
              ? inrFormatter.format(displayPrice)
              : "Price not available"}
          </span>

          {/* Original price if there is a discount – light red, struck through */}
          {hasDiscount && basePrice !== null && (
            <span className="text-sm text-red-400 line-through">
              {inrFormatter.format(basePrice)}
            </span>
          )}

          {/* Unit, e.g. /piece – dark red */}
          {unit && (
            <span className="text-sm font-medium text-red-800">/{unit}</span>
          )}
        </div>

        {cartItem ? (
          <div className="flex items-center justify-between bg-black/40 rounded-lg p-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/10"
              onClick={() => updateQuantity(id, cartItem.quantity - 1)}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="font-medium text-white">
              {cartItem.quantity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/10"
              onClick={() => updateQuantity(id, cartItem.quantity + 1)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            className="w-full"
            onClick={handleAddToCart}
            disabled={displayPrice === null}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add to Cart
          </Button>
        )}
      </div>
    </Card>
  );
}