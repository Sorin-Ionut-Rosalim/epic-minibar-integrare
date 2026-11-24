import { Beer, Candy, Coffee, Cookie, GlassWater, Minus, Plus, Wine, type LucideIcon } from 'lucide-react';
import { MAX_PER_PRODUCT } from '../config';
import { formatLei } from '../lib/format';
import { CATEGORIES, type Cart, type Category, type Product } from '../types';

const CATEGORY_ICON: Record<Category, LucideIcon> = {
  vinuri: Wine,
  bere: Beer,
  'cafea-ceai': Coffee,
  'apa-sucuri': GlassWater,
  snacks: Cookie,
  ciocolata: Candy,
};

interface Props {
  products: Product[];
  cart: Cart;
  onChange: (productId: string, quantity: number) => void;
}

export default function ProductList({ products, cart, onChange }: Props) {
  return (
    <div>
      {CATEGORIES.map((category) => {
        const items = products.filter((p) => p.category === category.id && p.active);
        if (items.length === 0) return null;
        return (
          <section key={category.id} className="mb-category" aria-labelledby={`mb-cat-${category.id}`}>
            <h2 id={`mb-cat-${category.id}`} className="mb-h2">
              {category.label}
            </h2>
            <ul className="mb-products">
              {items.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  quantity={cart[product.id] ?? 0}
                  onChange={(quantity) => onChange(product.id, quantity)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ProductRow(props: { product: Product; quantity: number; onChange: (quantity: number) => void }) {
  const { product, quantity, onChange } = props;
  const Icon = CATEGORY_ICON[product.category];
  const soldOut = product.stock <= 0;

  return (
    <li className={`mb-card mb-product ${soldOut ? 'mb-product--out' : ''}`}>
      {/* Fără poză: iconița categoriei. */}
      <div className="mb-thumb">
        {product.imageUrl ? <img src={product.imageUrl} alt="" /> : <Icon strokeWidth={1.25} aria-hidden />}
      </div>

      <div className="mb-product-body">
        <div>
          <h3 className="mb-h3">{product.name}</h3>
          <p className="mb-product-desc">{product.description}</p>
        </div>
        <div className="mb-between">
          <span className="mb-price">{formatLei(product.priceBani)}</span>
          {soldOut ? (
            <span className="mb-soldout">Stoc epuizat</span>
          ) : (
            <div className="mb-qty">
              <button
                type="button"
                className="mb-round"
                onClick={() => onChange(quantity - 1)}
                disabled={quantity === 0}
                aria-label={`Scade cantitatea pentru ${product.name}`}
              >
                <Minus className="mb-icon" aria-hidden />
              </button>
              <span className="mb-qty-value" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                className="mb-round mb-round--gold"
                onClick={() => onChange(quantity + 1)}
                disabled={quantity >= Math.min(product.stock, MAX_PER_PRODUCT)}
                aria-label={`Adaugă ${product.name}`}
              >
                <Plus className="mb-icon" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
