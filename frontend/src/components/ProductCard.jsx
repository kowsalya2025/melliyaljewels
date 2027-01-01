import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { wishlistIds, toggleWishlist, addToCart, setQuickViewProduct } = useStore();
  const [adding, setAdding] = useState(false);

  const sellNum = Number(product.selling_price || 0);
  const origNum = Number(product.original_price || 0);
  const rawPct = Math.round(Number(product.discount_percent || 0));
  const computedPct = origNum > sellNum ? Math.round(((origNum - sellNum) / origNum) * 100) : 0;
  const validDiscountPct = origNum > sellNum ? (rawPct >= 1 ? rawPct : computedPct) : 0;
  const showDiscountBadge = validDiscountPct >= 1 && origNum > sellNum;

  const isWishlisted = wishlistIds.includes(Number(product.id));
  const outOfStock = Number(product.stock_quantity) <= 0;
  const lowStock = !outOfStock && Number(product.stock_quantity) <= Number(product.low_stock_threshold || 5);
  const imgUrl = resolveMediaUrl(product.primary_image || product.images?.[0]?.image_url);
  const altImage = product.images?.[1]?.image_url ? resolveMediaUrl(product.images[1].image_url) : '';

  const handleDragStart = (e) => {
    if (outOfStock || (product.variants && product.variants.length > 0)) return;
    e.dataTransfer.setData('application/x-melliyal-product', String(product.id));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    // If product has size variants (like bangles), open quick view so customer selects size
    if (product.variants && product.variants.length > 0) {
      setQuickViewProduct(product);
      return;
    }
    setAdding(true);
    await addToCart(product.id, 1, null);
    setAdding(false);
  };

  return (
    <div
      className="product-card"
      draggable={!outOfStock && !(product.variants && product.variants.length > 0)}
      onDragStart={handleDragStart}
    >
      <div className="product-img-wrapper">
        <Link to={`/product/${product.slug || product.id}`} className="d-block w-100 h-100 position-relative">
          {imgUrl ? (
            <img src={imgUrl} alt={product.name} loading="lazy" />
          ) : (
            <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted small">
              MelliYaal Jewel
            </div>
          )}
          {altImage && altImage !== imgUrl && (
            <img src={altImage} alt="" className="product-alternate" loading="lazy" />
          )}
        </Link>

        <div className="product-badge-top">
          {showDiscountBadge && (
            <span className="badge-discount">{validDiscountPct}% OFF</span>
          )}
          {Number(product.is_new_arrival) === 1 && <span className="badge-tag-gold">NEW</span>}
          {Number(product.is_best_seller) === 1 && Number(product.is_new_arrival) !== 1 && (
            <span className="badge-tag-gold">BEST SELLER</span>
          )}
        </div>

        <div className="product-action-overlay">
          <button
            type="button"
            className={`circle-action-btn ${isWishlisted ? 'active' : ''}`}
            title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
          >
            <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="circle-action-btn"
            title="Quick View"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
          >
            <Eye size={15} />
          </button>
        </div>
      </div>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="d-flex align-items-center justify-content-between mb-1 gap-2">
          <span className="product-code-pill">{product.product_code}</span>
          <span
            className={`small fw-semibold ${
              outOfStock ? 'text-danger' : lowStock ? 'text-warning' : 'text-success'
            }`}
            style={{ fontSize: '0.72rem' }}
          >
            {outOfStock
              ? 'Out of Stock'
              : lowStock
              ? `Only ${product.stock_quantity} left`
              : 'In Stock'}
          </span>
        </div>

        <Link
          to={`/product/${product.slug || product.id}`}
          className="fw-semibold text-decoration-none mb-1"
          style={{
            color: 'var(--my-brown)',
            fontSize: '0.96rem',
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.name}
        </Link>

        <div className="small text-muted mb-2">{product.category_name}</div>

        <div className="mt-auto">
          <div className="d-flex align-items-baseline gap-2 mb-2">
            <span className="fw-bold fs-6" style={{ color: 'var(--my-brown)' }}>
              {formatINR(product.selling_price)}
            </span>
            {showDiscountBadge && (
              <span className="small text-muted text-decoration-line-through">
                {formatINR(product.original_price)}
              </span>
            )}
          </div>

          <button
            type="button"
            className={`btn btn-sm w-100 d-flex align-items-center justify-content-center gap-2 ${
              outOfStock ? 'btn-secondary' : 'btn-gold'
            }`}
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
          >
            <ShoppingBag size={15} />
            {outOfStock
              ? 'Sold Out'
              : adding
              ? 'Adding...'
              : product.variants?.length > 0
              ? 'Select Size & Add'
              : 'Add to Bag'}
          </button>
        </div>
      </div>
    </div>
  );
}
