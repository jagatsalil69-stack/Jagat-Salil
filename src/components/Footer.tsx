import { AppRoute, InfoPageTopic } from '../types/store';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onOpenInfo: (topic: InfoPageTopic) => void;
}

export function Footer({ onNavigate, onOpenInfo }: FooterProps) {
  return (
    <footer className="border-t border-[#E5E5E2] bg-[#FAFAFA] text-[#111111]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-serif text-2xl tracking-[0.14em] text-[#111111]">
              NEW WAY
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#555553]">
              Contemporary apparel designed for longevity. Architectural
              outerwear, fine tailoring, and pure natural knitwear for women and
              men.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#555553]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'catalog', gender: 'women' })}
                  className="hover:text-[#111111] transition-colors"
                >
                  Women
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'catalog', gender: 'men' })}
                  className="hover:text-[#111111] transition-colors"
                >
                  Men
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'catalog',
                      gender: 'women',
                      category: 'Dresses',
                    })
                  }
                  className="hover:text-[#111111] transition-colors"
                >
                  Dresses
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'catalog',
                      gender: 'all',
                      highlight: 'new-arrivals',
                    })
                  }
                  className="hover:text-[#111111] transition-colors"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'cart' })}
                  className="hover:text-[#111111] transition-colors"
                >
                  Shopping Bag
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'track' })}
                  className="hover:text-[#111111] transition-colors"
                >
                  Track Package
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
              Atelier
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#555553]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('about')}
                  className="hover:text-[#111111] transition-colors"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('contact')}
                  className="hover:text-[#111111] transition-colors"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('privacy')}
                  className="hover:text-[#111111] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
              Social Media
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#555553]">
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#111111] transition-colors"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://pinterest.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#111111] transition-colors"
                >
                  Pinterest
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('about')}
                  className="hover:text-[#111111] transition-colors"
                >
                  Seasonal Journal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#E5E5E2] pt-6 text-xs text-[#666664] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} New Way India Atelier. All rights reserved.</p>
          <p>Mumbai · New Delhi · Bengaluru</p>
        </div>
      </div>
    </footer>
  );
}
