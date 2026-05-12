import { Product } from "../types";

export function ProductCard({
  product,
  onAdd
}: {
  product: Product;
  onAdd: (product: Product) => void;
}) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        {product.image ? (
          <img loading="lazy" src={product.image} alt={product.name} />
        ) : (
          <div className="image-fallback">{product.platform.slice(0, 2)}</div>
        )}
      </div>
      <div className="product-meta">
        <p className="product-brand">{product.brand || "Unknown brand"}</p>
        <h3>{product.name}</h3>
        <p className="product-quantity">{product.quantity}</p>
        <div className="product-footer">
          <strong>Rs. {product.price}</strong>
          <button onClick={() => onAdd(product)}>Add</button>
        </div>
      </div>
    </article>
  );
}
