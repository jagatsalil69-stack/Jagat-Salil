import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { PRODUCTS_CATALOG } from '../data/products';
import { filterProducts, formatCurrency } from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (productId: string) => void;
  onViewAllResults: (query: string) => void;
}

export function SearchOverlay({
  open,
  onClose,
  onSelectProduct,
  onViewAllResults,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  const matches = filterProducts(PRODUCTS_CATALOG, {
    gender: 'all',
    category: 'All',
    searchQuery: query,
    minPrice: null,
    maxPrice: null,
    sortBy: 'featured',
  }).slice(0, 4);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onClose();
    onViewAllResults(query);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 pt-16 backdrop-blur-[2px] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search storefront"
    >
      <div className="w-full max-w-3xl border border-[#E5E5E2] bg-[#FAFAFA] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E5E5E2] pb-4">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#666664]">
            Search Atelier Catalog
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-9 w-9 items-center justify-center text-[#111111] hover:bg-[#EFEFED]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex gap-3">
          <div className="relative flex-1">
            <label htmlFor="overlay-search-input" className="sr-only">
              Search garments
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666664]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="overlay-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search coats, cashmere, silk, trousers..."
              className="h-12 w-full border border-[#DCDCD8] bg-white pl-10 pr-4 text-sm text-[#111111] placeholder:text-[#888884] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-12 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#2B2B29] whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[#666664]">
            <span>{query.trim() ? 'Matching Pieces' : 'Suggested Pieces'}</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewAllResults(query);
              }}
              className="inline-flex items-center gap-1 text-[#111111] hover:underline underline-offset-4"
            >
              <span>View in Catalog</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {matches.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#666664]">
              No matching garments found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {matches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(item.id);
                  }}
                  className="group text-left"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFEFED]">
                    <ResilientImage
                      src={item.images[0]}
                      alt={item.name}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-medium text-[#111111] group-hover:underline">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#666664] tabular-nums">
                    {formatCurrency(item.price)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
