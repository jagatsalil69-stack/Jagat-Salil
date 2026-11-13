import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { AppRoute, CartItem } from '../types/store';
import { calculateCartSummary } from '../utils/cart';
import { formatCurrency } from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface CartViewProps {
  items: CartItem[];
  onUpdateQuantity: (itemId: string, nextQuantity: number) => void;
  onRemoveItem: (itemId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CartView({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartViewProps) {
  const summary = calculateCartSummary(items);

  return (
    <section
      aria-labelledby="cart-page-heading"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-14"
    >
      <div className="border-b border-[#E5E5E2] pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-[#666664]">
          New Way
        </p>
        <h1
          id="cart-page-heading"
          className="mt-2 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
        >
          Shopping Bag ({summary.totalItems})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="my-14 border border-[#E5E5E2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#111111]">
            Your shopping bag is currently empty
          </p>
          <p className="mt-2 text-sm text-[#666664]">
            Explore our women&apos;s and men&apos;s seasonal collections to add pieces.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'catalog', gender: 'women' })}
              className="h-11 bg-[#111111] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#2B2B29]"
            >
              Shop Women
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'catalog', gender: 'men' })}
              className="h-11 border border-[#111111] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] hover:bg-[#F2F2F0]"
            >
              Shop Men
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Itemized List */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-[#E5E5E2] border-b border-[#E5E5E2]">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    aria-label={`View ${item.product.name}`}
                    onClick={() =>
                      onNavigate({
                        view: 'product',
                        productId: item.product.id,
                      })
                    }
                    className="aspect-[3/4] w-28 shrink-0 overflow-hidden bg-[#EFEFED]"
                  >
                    <ResilientImage
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#666664]">
                        {item.product.gender === 'women' ? 'Women' : 'Men'} ·{' '}
                        {item.product.category}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            view: 'product',
                            productId: item.product.id,
                          })
                        }
                        className="mt-1 text-left text-base font-medium text-[#111111] hover:underline underline-offset-4"
                      >
                        {item.product.name}
                      </button>
                      <p className="mt-1 text-xs text-[#666664]">
                        Color: {item.product.color} · Size: {item.size}
                      </p>
                      <p className="mt-2 text-sm text-[#444442] tabular-nums">
                        {formatCurrency(item.product.price)} each
                      </p>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex h-10 items-center border border-[#D0D0CC] bg-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.product.name} size ${item.size}`}
                          onClick={() =>
                            onUpdateQuantity(item.id, item.quantity - 1)
                          }
                          className="flex h-full w-9 items-center justify-center text-[#111111] hover:bg-[#F2F2F0]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.product.name} size ${item.size}`}
                          onClick={() =>
                            onUpdateQuantity(item.id, item.quantity + 1)
                          }
                          className="flex h-full w-9 items-center justify-center text-[#111111] hover:bg-[#F2F2F0]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="w-20 text-right text-sm font-semibold text-[#111111] tabular-nums">
                        {formatCurrency(item.product.price * item.quantity)}
                      </p>

                      <button
                        type="button"
                        aria-label={`Remove ${item.product.name} size ${item.size}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="p-2 text-[#666664] transition-colors hover:text-[#111111]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Card */}
          <aside className="lg:col-span-4">
            <div className="border border-[#E5E5E2] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-normal text-[#111111]">
                Order Summary
              </h2>

              <div className="mt-4 border-b border-[#E5E5E2] pb-4 text-xs text-[#555553]">
                {summary.amountToFreeShipping === 0 ? (
                  <p className="font-medium text-[#111111]">
                    Your order qualifies for complimentary express shipping.
                  </p>
                ) : (
                  <p className="tabular-nums">
                    Add {formatCurrency(summary.amountToFreeShipping)} more for
                    complimentary shipping.
                  </p>
                )}
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between text-[#444442]">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-[#111111] tabular-nums">
                    {formatCurrency(summary.subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#444442]">
                  <dt>Shipping</dt>
                  <dd className="tabular-nums">
                    {summary.shipping === 0
                      ? 'Complimentary'
                      : formatCurrency(summary.shipping)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#444442]">
                  <dt>Estimated GST (12%)</dt>
                  <dd className="tabular-nums">{formatCurrency(summary.tax)}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-[#E5E5E2] pt-4 text-base font-semibold text-[#111111]">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatCurrency(summary.total)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onNavigate({ view: 'checkout' })}
                className="mt-7 flex h-12 w-full items-center justify-center gap-2 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29]"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
                className="mt-3 flex h-10 w-full items-center justify-center text-xs font-medium uppercase tracking-[0.12em] text-[#555553] hover:text-[#111111]"
              >
                Continue Shopping
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
