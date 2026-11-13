import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PRODUCTS_CATALOG } from '../data/products';
import { storeApi } from '../services/api';
import {
  CollectionHighlight,
  GenderFilter,
  Product,
  ProductCategory,
  SortOption,
} from '../types/store';
import { getAvailableCategories } from '../utils/catalog';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  initialGender: GenderFilter;
  initialHighlight?: CollectionHighlight;
  initialCategory?: ProductCategory | 'All';
  initialSearchQuery?: string;
  onSelectProduct: (productId: string) => void;
  onGenderChange: (gender: GenderFilter) => void;
}

type PriceRangePreset = 'all' | '3k-4k' | '4k-5k' | '5k-6k';

export function CatalogView({
  initialGender,
  initialHighlight = 'all',
  initialCategory = 'All',
  initialSearchQuery = '',
  onSelectProduct,
  onGenderChange,
}: CatalogViewProps) {
  const [gender, setGender] = useState<GenderFilter>(initialGender);
  const [category, setCategory] = useState<ProductCategory | 'All'>(initialCategory);
  const [highlight, setHighlight] =
    useState<CollectionHighlight>(initialHighlight);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [pricePreset, setPricePreset] = useState<PriceRangePreset>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [products, setProducts] = useState<Product[]>(PRODUCTS_CATALOG);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setGender(initialGender);
    setCategory(initialCategory ?? 'All');
  }, [initialGender, initialCategory]);

  useEffect(() => {
    setHighlight(initialHighlight);
  }, [initialHighlight]);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const { minPrice, maxPrice } = useMemo(() => {
    switch (pricePreset) {
      case '3k-4k':
        return { minPrice: 3000, maxPrice: 4000 };
      case '4k-5k':
        return { minPrice: 4001, maxPrice: 5000 };
      case '5k-6k':
        return { minPrice: 5001, maxPrice: 6000 };
      default:
        return { minPrice: null, maxPrice: null };
    }
  }, [pricePreset]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    storeApi
      .fetchProducts({
        gender,
        category,
        searchQuery,
        minPrice,
        maxPrice,
        collectionHighlight: highlight,
        sortBy,
      })
      .then((result) => {
        if (active) {
          setProducts(result);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [gender, category, searchQuery, minPrice, maxPrice, highlight, sortBy]);

  const availableCategories = useMemo(
    () => getAvailableCategories(PRODUCTS_CATALOG, gender),
    [gender]
  );

  const headingTitle =
    gender === 'women'
      ? "Women's Collection"
      : gender === 'men'
      ? "Men's Collection"
      : 'All Collections';

  const handleResetFilters = () => {
    setCategory('All');
    setHighlight('all');
    setSearchQuery('');
    setPricePreset('all');
    setSortBy('featured');
  };

  const hasActiveFilters =
    category !== 'All' ||
    highlight !== 'all' ||
    searchQuery.trim() !== '' ||
    pricePreset !== 'all';

  return (
    <section
      aria-labelledby="catalog-heading"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-14"
    >
      {/* Header & Department Switcher */}
      <div className="flex flex-col gap-6 border-b border-[#E5E5E2] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#666664]">
            New Way · Autumn / Winter
          </p>
          <h1
            id="catalog-heading"
            className="mt-2 font-serif text-3xl font-normal text-[#111111] sm:text-5xl"
          >
            {headingTitle}
          </h1>
        </div>

        <div
          role="group"
          aria-label="Filter by department"
          className="inline-flex w-fit items-center border border-[#E5E5E2] bg-[#F2F2F0] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'women', label: 'Women' },
              { id: 'men', label: 'Men' },
            ] as const
          ).map((dept) => {
            const active = gender === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setGender(dept.id);
                  onGenderChange(dept.id);
                }}
                className={`px-5 py-2 text-xs font-medium uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#111111] text-white'
                    : 'text-[#555553] hover:text-[#111111]'
                }`}
              >
                {dept.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-6 flex flex-col gap-5 border-b border-[#E5E5E2] pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Filter Buttons */}
          <div
            role="group"
            aria-label="Filter by category"
            className="flex flex-wrap items-center gap-2"
          >
            {availableCategories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(cat)}
                  className={`h-9 border px-3.5 text-xs font-medium uppercase tracking-[0.11em] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#DCDCD8] bg-white text-[#444442] hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search, Price Range, Sort */}
          <div className="flex flex-wrap items-center gap-2.5 xl:flex-nowrap">
            <div className="relative flex-1 min-w-[180px] sm:w-52 sm:flex-none">
              <label htmlFor="catalog-search-input" className="sr-only">
                Search garments
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666664]"
                aria-hidden="true"
              />
              <input
                id="catalog-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coats, cashmere, silk..."
                className="h-10 w-full border border-[#DCDCD8] bg-white pl-9 pr-8 text-sm text-[#111111] placeholder:text-[#888884] focus:border-[#111111] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#666664] hover:text-[#111111]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="price-range-select"
                className="flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#666664]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">Price Range</span>
              </label>
              <select
                id="price-range-select"
                aria-label="Filter by price range"
                value={pricePreset}
                onChange={(e) =>
                  setPricePreset(e.target.value as PriceRangePreset)
                }
                className="h-10 border border-[#DCDCD8] bg-white px-3 text-xs font-medium uppercase tracking-[0.1em] text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="all">All Prices</option>
                <option value="3k-4k">₹3,000 – ₹4,000</option>
                <option value="4k-5k">₹4,000 – ₹5,000</option>
                <option value="5k-6k">₹5,000 – ₹6,000</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-select"
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 border border-[#DCDCD8] bg-white px-3 text-xs font-medium uppercase tracking-[0.1em] text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="newest">Sort: New Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#666664]">
          <p className="tabular-nums">
            Showing {products.length}{' '}
            {products.length === 1 ? 'garment' : 'garments'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-medium uppercase tracking-[0.12em] text-[#111111] underline underline-offset-4"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-[3/4] w-full bg-[#EFEFED]" />
              <div className="mt-4 h-4 w-2/3 bg-[#EFEFED]" />
              <div className="mt-2 h-4 w-1/3 bg-[#EFEFED]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="my-16 flex flex-col items-center justify-center border border-[#E5E5E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">
            No garments match your current selection
          </p>
          <p className="mt-2 max-w-md text-sm text-[#666664]">
            Adjust your category, price range, or search keyword to explore the
            rest of the New Way collection.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-6 h-10 bg-[#111111] px-6 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
}
