import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

export interface ProductGridProps {
  products: Product[];
  className?: string;
  columns?: 3 | 4;
  compact?: boolean;
}

const GRID = {
  3: "grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
};

export function ProductGrid({ products, className, columns = 4, compact = false }: ProductGridProps) {
  return (
    <div className={cn("grid", GRID[columns], className)}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} compact={compact} />
      ))}
    </div>
  );
}

export default ProductGrid;
