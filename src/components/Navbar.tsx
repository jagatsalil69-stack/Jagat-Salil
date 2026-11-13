import { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { AppRoute, UserAccount } from '../types/store';

interface NavbarProps {
  currentRoute: AppRoute;
  cartCount: number;
  user: UserAccount | null;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
  onOpenCartDrawer: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  currentRoute,
  cartCount,
  user,
  onNavigate,
  onOpenSearch,
  onOpenCartDrawer,
  onOpenAuth,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isNavActive = (label: 'home' | 'women' | 'men' | 'all' | 'track') => {
    if (label === 'home') return currentRoute.view === 'home';
    if (label === 'track') return currentRoute.view === 'track';
    if (currentRoute.view !== 'catalog') return false;
    return currentRoute.gender === label;
  };

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5E2] bg-[#FAFAFA]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-8 lg:gap-8 lg:px-12">
        {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center text-[#111111] transition-colors hover:bg-[#EFEFED] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick({ view: 'home' })}
            className="font-serif text-lg font-medium tracking-[0.1em] text-[#111111] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] sm:text-2xl sm:tracking-[0.14em]"
          >
            NEW WAY
          </button>
        </div>

        {/* Zone 2: Primary Text Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium uppercase tracking-[0.14em] text-[#555553]"
        >
          <button
            type="button"
            onClick={() => handleNavClick({ view: 'home' })}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
              isNavActive('home')
                ? 'text-[#111111] underline underline-offset-8 decoration-1'
                : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick({ view: 'catalog', gender: 'women' })}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
              isNavActive('women')
                ? 'text-[#111111] underline underline-offset-8 decoration-1'
                : ''
            }`}
          >
            Women
          </button>
          <button
            type="button"
            onClick={() => handleNavClick({ view: 'catalog', gender: 'men' })}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
              isNavActive('men')
                ? 'text-[#111111] underline underline-offset-8 decoration-1'
                : ''
            }`}
          >
            Men
          </button>
          <button
            type="button"
            onClick={() => handleNavClick({ view: 'catalog', gender: 'all' })}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
              isNavActive('all')
                ? 'text-[#111111] underline underline-offset-8 decoration-1'
                : ''
            }`}
          >
            Collections
          </button>
          <button
            type="button"
            onClick={() => handleNavClick({ view: 'track' })}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
              isNavActive('track')
                ? 'text-[#111111] underline underline-offset-8 decoration-1'
                : ''
            }`}
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: Utility Action Cluster (Search, Account, Shopping Bag) */}
        <div className="flex items-center gap-1 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search products"
            className="inline-flex h-10 items-center gap-2 px-2 text-xs font-medium uppercase tracking-[0.12em] text-[#111111] transition-colors hover:bg-[#EFEFED] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] sm:px-2.5"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={user ? `Account (${user.name})` : 'Sign in or create account'}
            className="hidden sm:inline-flex h-10 items-center gap-2 px-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#111111] transition-colors hover:bg-[#EFEFED] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline max-w-[100px] truncate">
              {user ? user.name.split(' ')[0] : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCartDrawer}
            aria-label={`Shopping bag with ${cartCount} items`}
            className="inline-flex h-10 items-center gap-1.5 bg-[#111111] px-2.5 text-xs font-medium uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#2B2B29] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] sm:gap-2 sm:px-3.5"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E5E5E2] bg-[#FAFAFA] px-6 py-6 md:hidden"
        >
          <div className="flex flex-col space-y-1">
            <button
              type="button"
              onClick={() => handleNavClick({ view: 'home' })}
              className="flex h-11 items-center justify-between border-b border-[#ECECE9] text-left text-sm font-medium uppercase tracking-[0.14em] text-[#111111]"
            >
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick({ view: 'catalog', gender: 'women' })}
              className="flex h-11 items-center justify-between border-b border-[#ECECE9] text-left text-sm font-medium uppercase tracking-[0.14em] text-[#111111]"
            >
              <span>Women</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick({ view: 'catalog', gender: 'men' })}
              className="flex h-11 items-center justify-between border-b border-[#ECECE9] text-left text-sm font-medium uppercase tracking-[0.14em] text-[#111111]"
            >
              <span>Men</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick({ view: 'catalog', gender: 'all' })}
              className="flex h-11 items-center justify-between border-b border-[#ECECE9] text-left text-sm font-medium uppercase tracking-[0.14em] text-[#111111]"
            >
              <span>All Collections</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick({ view: 'track' })}
              className="flex h-11 items-center justify-between border-b border-[#ECECE9] text-left text-sm font-medium uppercase tracking-[0.14em] text-[#111111]"
            >
              <span>Track Order</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="flex h-11 items-center justify-between text-left text-sm font-medium uppercase tracking-[0.14em] text-[#555553]"
            >
              <span>{user ? `Account · ${user.name}` : 'Sign In / Join'}</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
