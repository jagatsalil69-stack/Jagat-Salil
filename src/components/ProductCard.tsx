import { Product } from '../types/store';
import { formatCurrency } from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (productId: string) => void;
}

export function ProductCard({ product, onSelectProduct }: ProductCardProps) {
  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => onSelectProduct(product.id)}
        aria-label={`View ${product.name}, ${formatCurrency(product.price)}`}
        className="flex flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFEFED]">
          <ResilientImage
            src={product.images[0]}
            alt={`${product.name} in ${product.color}`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
        </div>

        <div className="mt-3.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#666664]">
            <span>
              {product.gender === 'women' ? 'Women' : 'Men'} · {product.category}
            </span>
            {product.tag && (
              <span className="text-[#111111] font-medium">{product.tag}</span>
            )}
          </div>

          <h3 className="text-[15px] font-medium leading-snug text-[#111111] group-hover:underline underline-offset-4 decoration-1">
            {product.name}
          </h3>

          <div className="flex items-center justify-between pt-0.5 text-sm text-[#444442]">
            <span className="text-xs text-[#666664]">{product.color}</span>
            <span className="font-medium text-[#111111] tabular-nums">
              {formatCurrency(product.price)}
            </span>
          </div>
        </div>
      </button>
    </article>
  );
}
