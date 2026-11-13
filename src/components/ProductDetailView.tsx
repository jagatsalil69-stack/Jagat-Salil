import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, Ruler } from 'lucide-react';
import { PRODUCTS_CATALOG } from '../data/products';
import { storeApi } from '../services/api';
import { AppRoute, Product, ProductSize } from '../types/store';
import { formatCurrency } from '../utils/catalog';
import { ProductCard } from './ProductCard';
import { ResilientImage } from './ResilientImage';

interface ProductDetailViewProps {
  productId: string;
  onAddToCart: (product: Product, size: ProductSize, quantity: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProductDetailView({
  productId,
  onAddToCart,
  onNavigate,
}: ProductDetailViewProps) {
  const [product, setProduct] = useState<Product | undefined>(() =>
    PRODUCTS_CATALOG.find((p) => p.id === productId)
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSize(null);
    setQuantity(1);
    setSizeError(null);
    setJustAdded(false);

    storeApi.fetchProductById(productId).then((found) => {
      if (found) setProduct(found);
    });
  }, [productId]);

  if (!product) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 py-20 text-center sm:px-8">
        <h1 className="font-serif text-3xl text-[#111111]">Garment not found</h1>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
          className="mt-6 h-11 bg-[#111111] px-7 text-xs font-medium uppercase tracking-[0.14em] text-white"
        >
          Return to Collections
        </button>
      </section>
    );
  }

  const relatedProducts = PRODUCTS_CATALOG.filter(
    (p) => p.gender === product.gender && p.id !== product.id
  ).slice(0, 3);

  const handleAdd = () => {
    if (!selectedSize) {
      setSizeError('Please select a size before adding to your bag.');
      return;
    }
    setSizeError(null);
    onAddToCart(product, selectedSize, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#666664]">
        <button
          type="button"
          onClick={() =>
            onNavigate({ view: 'catalog', gender: product.gender })
          }
          className="inline-flex items-center gap-1.5 uppercase tracking-[0.12em] text-[#111111] hover:underline underline-offset-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{product.gender === 'women' ? 'Women' : 'Men'}</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="uppercase tracking-[0.12em]">{product.category}</span>
        <span aria-hidden="true">/</span>
        <span className="truncate text-[#111111]">{product.name}</span>
      </nav>

      {/* Main Split: Sticky Editorial Gallery Left, Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            {product.images.length > 1 && (
              <div className="order-2 flex gap-3 sm:order-1 sm:col-span-2 sm:flex-col">
                {product.images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`aspect-[3/4] w-20 overflow-hidden border bg-[#EFEFED] sm:w-full ${
                      selectedImageIdx === idx
                        ? 'border-[#111111]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={`${product.name} preview ${idx + 1}`}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}

            <div
              className={`order-1 aspect-[3/4] w-full overflow-hidden bg-[#EFEFED] sm:order-2 ${
                product.images.length > 1 ? 'sm:col-span-10' : 'sm:col-span-12'
              }`}
            >
              <ResilientImage
                src={product.images[selectedImageIdx] ?? product.images[0]}
                alt={`${product.name} in ${product.color}`}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        {/* Sticky Purchase Module */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-[#666664]">
              <span>
                {product.gender === 'women' ? 'Women' : 'Men'} · {product.category}
              </span>
              <span className="tabular-nums">{product.sku}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl font-normal leading-tight text-[#111111] sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-3 text-xl font-medium text-[#111111] tabular-nums">
              {formatCurrency(product.price)}
            </p>

            <p className="mt-5 text-sm leading-relaxed text-[#444442]">
              {product.description}
            </p>

            <div className="mt-6 border-t border-[#E5E5E2] pt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.12em] text-[#666664]">
                  Color: <strong className="font-medium text-[#111111]">{product.color}</strong>
                </span>
              </div>
            </div>

            {/* Size Selection */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#111111]">
                  Select Size
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#555553] underline underline-offset-4 hover:text-[#111111]"
                >
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Size Guide</span>
                </button>
              </div>

              <div
                role="radiogroup"
                aria-label="Available sizes"
                className="mt-3 grid grid-cols-5 gap-2"
              >
                {(['XS', 'S', 'M', 'L', 'XL'] as ProductSize[]).map((size) => {
                  const available = product.sizes.includes(size);
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={!available}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(null);
                      }}
                      className={`h-11 border text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                        !available
                          ? 'cursor-not-allowed border-[#E5E5E2] bg-[#F5F5F3] text-[#B0B0AC] line-through'
                          : active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#D0D0CC] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {sizeError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#9B2C2C]">
                  {sizeError}
                </p>
              )}

              {showSizeGuide && (
                <div className="mt-3 border border-[#E5E5E2] bg-[#F2F2F0] p-4 text-xs text-[#444442]">
                  <p className="font-semibold uppercase tracking-[0.12em] text-[#111111]">
                    Atelier Sizing Reference
                  </p>
                  <p className="mt-1.5">{product.fitNote}</p>
                  <p className="mt-1 tabular-nums text-[#666664]">
                    XS (32–34&quot;) · S (35–37&quot;) · M (38–40&quot;) · L (41–43&quot;) · XL (44–46&quot;)
                  </p>
                </div>
              )}
            </div>

            {/* Quantity & Add to Cart CTA */}
            <div className="mt-6 flex items-stretch gap-3">
              <div className="flex h-12 items-center border border-[#D0D0CC] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-full w-10 items-center justify-center text-[#111111] hover:bg-[#F2F2F0]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span
                  aria-label="Selected quantity"
                  className="w-8 text-center text-sm font-medium tabular-nums text-[#111111]"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="flex h-full w-10 items-center justify-center text-[#111111] hover:bg-[#F2F2F0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex h-12 flex-1 items-center justify-center gap-2 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29] whitespace-nowrap"
              >
                {justAdded ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <span>Add to Bag · {formatCurrency(product.price * quantity)}</span>
                )}
              </button>
            </div>

            {/* Composition & Care Details */}
            <div className="mt-8 space-y-4 border-t border-[#E5E5E2] pt-6 text-sm">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Composition
                </h2>
                <p className="mt-1 text-[#555553]">{product.fabricDetails}</p>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Fit &amp; Silhouette
                </h2>
                <p className="mt-1 text-[#555553]">{product.fitNote}</p>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Care
                </h2>
                <p className="mt-1 text-[#555553]">{product.careInstructions}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="mt-20 border-t border-[#E5E5E2] pt-12"
        >
          <h2
            id="related-heading"
            className="font-serif text-2xl font-normal text-[#111111] sm:text-3xl"
          >
            Complement the Look
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onSelectProduct={(id) =>
                  onNavigate({ view: 'product', productId: id })
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
