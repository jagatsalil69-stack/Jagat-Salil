import { ArrowRight } from 'lucide-react';
import { HERO_CAMPAIGN_IMAGE } from '../data/products';
import { AppRoute } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onNavigate: (route: AppRoute) => void;
}

export function HeroSection({ onNavigate }: HeroSectionProps) {
  return (
    <section
      aria-label="Featured Autumn Winter Collection"
      className="relative w-full overflow-hidden bg-[#181817]"
    >
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[16/8] max-h-[760px]">
        <div className="animate-hero-zoom h-full w-full">
          <ResilientImage
            src={HERO_CAMPAIGN_IMAGE}
            alt="New Way Autumn Winter architectural outerwear campaign"
            className="h-full w-full object-cover object-center"
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10"
        />

        <div className="absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-end px-6 pb-10 sm:px-10 sm:pb-14 lg:px-14 lg:pb-16">
          <div className="animate-hero-fade-up max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/85">
              Autumn / Winter Atelier · Women &amp; Men
            </p>
            <h1 className="mt-3 font-serif text-4xl font-normal leading-[1.06] tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-6xl">
              Architectural Silhouettes in Pure Wool
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
              Tailored outerwear, traceable cashmere knitwear, and fluid drapery
              crafted for modern daily uniform.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'catalog',
                    gender: 'all',
                    highlight: 'new-arrivals',
                  })
                }
                className="inline-flex h-11 items-center gap-3 bg-white px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-[#ECECE9] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ view: 'catalog', gender: 'women' })}
                className="inline-flex h-11 items-center border border-white/50 bg-black/25 px-6 text-xs font-medium uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-colors hover:bg-white/15 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Shop Women
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ view: 'catalog', gender: 'men' })}
                className="inline-flex h-11 items-center border border-white/50 bg-black/25 px-6 text-xs font-medium uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-colors hover:bg-white/15 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Shop Men
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
