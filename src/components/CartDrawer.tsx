import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { AppRoute, CartItem } from '../types/store';
import { calculateCartSummary } from '../utils/cart';
import { formatCurrency } from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (itemId: string, nextQuantity: number) => void;
  onRemoveItem: (itemId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartDrawerProps) {
  if (!open) return null;

  const summary = calculateCartSummary(items);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag drawer"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FAFAFA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E5E2] px-6 py-5">
          <h2 className="font-serif text-2xl font-normal text-[#111111]">
            Your Bag ({summary.totalItems})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#EFEFED]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-xl text-[#111111]">
                Your bag is empty
              </p>
              <p className="mt-2 text-xs text-[#666664]">
                Add garments from Women&apos;s or Men&apos;s collections.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E5E2]">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <div className="aspect-[3/4] w-20 shrink-0 overflow-hidden bg-[#EFEFED]">
                    <ResilientImage
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-[#111111]">
                          {item.product.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#666664]">
                          {item.product.color} · Size {item.size}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.product.name} size ${item.size}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1 text-[#666664] hover:text-[#111111]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex h-8 items-center border border-[#D0D0CC] bg-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${item.product.name}`}
                          onClick={() =>
                            onUpdateQuantity(item.id, item.quantity - 1)
                          }
                          className="flex h-full w-7 items-center justify-center hover:bg-[#F2F2F0]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${item.product.name}`}
                          onClick={() =>
                            onUpdateQuantity(item.id, item.quantity + 1)
                          }
                          className="flex h-full w-7 items-center justify-center hover:bg-[#F2F2F0]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium text-[#111111] tabular-nums">
                        {formatCurrency(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5E5E2] bg-white px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#555553]">Subtotal</span>
              <span className="font-semibold text-[#111111] tabular-nums">
                {formatCurrency(summary.subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#666664] tabular-nums">
              {summary.amountToFreeShipping === 0
                ? 'Complimentary express shipping unlocked.'
                : `Add ${formatCurrency(summary.amountToFreeShipping)} for complimentary shipping.`}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ view: 'cart' });
                }}
                className="h-11 border border-[#111111] text-xs font-semibold uppercase tracking-[0.12em] text-[#111111] hover:bg-[#F2F2F0]"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ view: 'checkout' });
                }}
                className="flex h-11 items-center justify-center gap-1.5 bg-[#111111] text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#2B2B29]"
              >
                <span>Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
