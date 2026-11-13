import {
  GenderFilter,
  Product,
  ProductCategory,
  ProductFilterCriteria,
} from '../types/store';

export const ALL_CATEGORIES: Array<ProductCategory | 'All'> = [
  'All',
  'Outerwear',
  'Tailoring',
  'Knitwear',
  'Dresses',
  'Trousers',
];

export function filterProducts(
  products: Product[],
  criteria: ProductFilterCriteria
): Product[] {
  const query = criteria.searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (criteria.gender !== 'all' && product.gender !== criteria.gender) {
      return false;
    }

    if (criteria.category !== 'All' && product.category !== criteria.category) {
      return false;
    }

    if (
      criteria.collectionHighlight &&
      criteria.collectionHighlight !== 'all'
    ) {
      if (
        criteria.collectionHighlight === 'new-arrivals' &&
        !product.isNewArrival
      ) {
        return false;
      }
      if (criteria.collectionHighlight === 'featured' && !product.isFeatured) {
        return false;
      }
      if (criteria.collectionHighlight === 'trending' && !product.isTrending) {
        return false;
      }
    }

    if (criteria.minPrice !== null && product.price < criteria.minPrice) {
      return false;
    }

    if (criteria.maxPrice !== null && product.price > criteria.maxPrice) {
      return false;
    }

    if (query.length > 0) {
      const searchable = [
        product.name,
        product.category,
        product.gender,
        product.color,
        product.description,
        product.sku,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  switch (criteria.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      sorted.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      break;
  }

  return sorted;
}

export function getAvailableCategories(
  products: Product[],
  gender: GenderFilter
): Array<ProductCategory | 'All'> {
  const scoped =
    gender === 'all'
      ? products
      : products.filter((item) => item.gender === gender);
  const present = new Set(scoped.map((item) => item.category));
  return ALL_CATEGORIES.filter((cat) => cat === 'All' || present.has(cat));
}

export function formatCurrency(amount: number): string {
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}
