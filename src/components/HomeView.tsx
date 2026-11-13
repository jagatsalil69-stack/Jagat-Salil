import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CATEGORY_MEN_IMAGE,
  CATEGORY_WOMEN_IMAGE,
  PRODUCTS_CATALOG,
} from '../data/products';
import { AppRoute, CollectionHighlight } from '../types/store';
import { filterProducts } from '../utils/catalog';
import { HeroSection } from './HeroSection';
import { ProductCard } from './ProductCard';
import { ResilientImage } from './ResilientImage';

interface HomeViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const [activeCollectionTab, setActiveCollectionTab] =
    useState<CollectionHighlight>('new-arrivals');

  const highlightedProducts = filterProducts(PRODUCTS_CATALOG, {
    gender: 'all',
    category: 'All',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    collectionHighlight: activeCollectionTab,
    sortBy: 'featured',
  }).slice(0, 4);

  return (
    <div className="flex flex-col">
      {/* 1. Animated Editorial Hero */}
      <HeroSection onNavigate={onNavigate} />

      {/* 2. Women & Men Category Highlights */}
      <section
        aria-labelledby="category-highlights-heading"
        className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-8 lg:px-12 lg:py-20"
      >
        <div className="mb-8 flex items-end justify-between border-b border-[#E5E5E2] pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#666664]">
              Department Edit
            </p>
            <h2
              id="category-highlights-heading"
              className="mt-1 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
            >
              Women &amp; Men
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
            className="hidden sm:inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>View All Collections</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* Women's Category Banner */}
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalog', gender: 'women' })}
            className="group relative aspect-[4/3] w-full overflow-hidden bg-[#EFEFED] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
          >
            <ResilientImage
              src={CATEGORY_WOMEN_IMAGE}
              alt="Women's tailored silk and wool collection"
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.16em] text-white/80">
                Women&apos;s Collection
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-normal text-white sm:text-3xl">
                  Fluid Tailoring &amp; Knitwear
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-white whitespace-nowrap shrink-0">
                  <span>Shop Women</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* Men's Category Banner */}
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalog', gender: 'men' })}
            className="group relative aspect-[4/3] w-full overflow-hidden bg-[#EFEFED] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
          >
            <ResilientImage
              src={CATEGORY_MEN_IMAGE}
              alt="Men's architectural outerwear and wool trousers"
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.16em] text-white/80">
                Men&apos;s Collection
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-normal text-white sm:text-3xl">
                  Structured Coats &amp; Essentials
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-white whitespace-nowrap shrink-0">
                  <span>Shop Men</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 3. Curated Product Showcase (New Arrivals / Featured / Trending) */}
      <section
        aria-labelledby="featured-edit-heading"
        className="mx-auto w-full max-w-[1440px] border-t border-[#E5E5E2] px-4 py-14 sm:px-8 lg:px-12 lg:py-20"
      >
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#666664]">
              Seasonal Curation
            </p>
            <h2
              id="featured-edit-heading"
              className="mt-1 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
            >
              The Edit
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Collection highlights"
            className="inline-flex w-fit items-center border border-[#E5E5E2] bg-[#F2F2F0] p-1"
          >
            {(
              [
                { id: 'new-arrivals', label: 'New Arrivals' },
                { id: 'featured', label: 'Featured' },
                { id: 'trending', label: 'Trending' },
              ] as const
            ).map((tab) => {
              const active = activeCollectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCollectionTab(tab.id)}
                  className={`px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'text-[#555553] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8">
          {highlightedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={(productId) =>
                onNavigate({ view: 'product', productId })
              }
            />
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() =>
              onNavigate({
                view: 'catalog',
                gender: 'all',
                highlight: activeCollectionTab,
              })
            }
            className="inline-flex h-11 items-center gap-3 border border-[#111111] px-8 text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 4. Promotional Editorial & Materiality Banner */}
      <section
        aria-label="Atelier Materiality Banner"
        className="border-t border-[#E5E5E2] bg-[#F2F2F0]"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-xs uppercase tracking-[0.16em] text-[#666664]">
              India Atelier · Complimentary Shipping Over ₹4,500
            </p>
            <h2 className="mt-3 font-serif text-3xl font-normal leading-tight text-[#111111] [text-wrap:balance] sm:text-4xl">
              Traceable Wool, Mulberry Silk &amp; Organic Linen Dresses
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#444442] sm:text-base">
              Every garment in the New Way collection is cut in small
              numbered runs from certified European and Japanese mills—dispatched
              directly from our Mumbai atelier across India.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'catalog',
                    gender: 'women',
                    category: 'Dresses',
                  })
                }
                className="inline-flex h-11 items-center gap-3 bg-[#111111] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29] whitespace-nowrap shrink-0"
              >
                <span>Shop Dress Collection</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
                className="inline-flex h-11 items-center border border-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-white whitespace-nowrap shrink-0"
              >
                All Garments
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-[#DCDCDA] pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pl-12 lg:pt-0">
            <div>
              <p className="font-serif text-3xl text-[#111111] tabular-nums">100%</p>
              <p className="mt-1 text-xs leading-relaxed text-[#555553]">
                Traceable natural fibers across dresses, knitwear, and coats
              </p>
            </div>
            <div>
              <p className="font-serif text-3xl text-[#111111] tabular-nums">30 Day</p>
              <p className="mt-1 text-xs leading-relaxed text-[#555553]">
                Complimentary returns and size exchanges across India
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl text-[#111111] tabular-nums sm:text-3xl">₹4,500+</p>
              <p className="mt-1 text-xs leading-relaxed text-[#555553]">
                Free express insured delivery pan-India
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
