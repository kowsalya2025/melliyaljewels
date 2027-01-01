import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, resolveMediaUrl } from '../services/api';

export default function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, wishlistIds } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (quickViewProduct) {
      const firstAvail = quickViewProduct.variants?.find((v) => Number(v.stock_quantity) > 0);
      setSelectedVariantId(firstAvail ? firstAvail.id : null);
      setQuantity(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const imgUrl = resolveMediaUrl(product.primary_image || product.images?.[0]?.image_url);
  const isWishlisted = wishlistIds.includes(Number(product.id));
  const selectedVariant = product.variants?.find((v) => Number(v.id) === Number(selectedVariantId));
  const availableStock = selectedVariant
    ? Number(selectedVariant.stock_quantity)
    : Number(product.stock_quantity);

  const handleAdd = async () => {
    setSubmitting(true);
    const ok = await addToCart(product.id, quantity, selectedVariantId);
    setSubmitting(false);
    if (ok) setQuickViewProduct(null);
  };

  return (
    <div
      className="modal d-block mobile-drawer-backdrop"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(42, 29, 16, 0.55)', zIndex: 1080 }}
      onClick={() => setQuickViewProduct(null)}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content border-0 overflow-hidden modal-luxury-pop" style={{ borderRadius: '18px', backgroundColor: '#F8F3E9' }}>
          <div className="modal-body p-0">
            <button
              type="button"
              className="btn btn-light btn-sm rounded-circle position-absolute top-0 end-0 m-3 shadow-sm"
              style={{ zIndex: 5 }}
              onClick={() => setQuickViewProduct(null)}
            >
              <X size={18} />
            </button>

            <div className="row g-0">
              <div className="col-md-6 bg-white d-flex align-items-center justify-content-center p-3">
                <img
                  src={imgUrl}
                  alt={product.name}
                  className="img-fluid rounded-3"
                  style={{ maxHeight: '380px', width: '100%', objectFit: 'cover' }}
                />
              </div>

              <div className="col-md-6 p-4 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <span className="product-code-pill">{product.product_code}</span>
                    <span className="small text-muted">{product.category_name}</span>
                  </div>

                  <h3 className="font-serif-luxury fw-bold mb-2">{product.name}</h3>

                  {(() => {
                    const sell = Number(product.selling_price || 0);
                    const orig = Number(product.original_price || 0);
                    const pct = orig > sell ? Math.round(Number(product.discount_percent || ((orig - sell) / orig) * 100)) : 0;
                    const showDisc = orig > sell && pct >= 1;
                    return (
                      <div className="d-flex align-items-baseline gap-2 mb-3">
                        <span className="fs-4 fw-bold" style={{ color: 'var(--my-brown)' }}>
                          {formatINR(product.selling_price)}
                        </span>
                        {showDisc && (
                          <>
                            <span className="text-muted text-decoration-line-through">
                              {formatINR(product.original_price)}
                            </span>
                            <span className="badge bg-success-subtle text-success">
                              Save {pct}%
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  <p className="small text-muted mb-3">{product.description}</p>

                  {product.material && (
                    <div className="small mb-2">
                      <strong>Material & Finish:</strong> {product.material}
                      {product.finish ? ` • ${product.finish}` : ''}
                    </div>
                  )}

                  {product.variants && product.variants.length > 0 && (
                    <div className="mb-3">
                      <div className="small fw-semibold mb-1">Select Bangle Size:</div>
                      <div className="d-flex flex-wrap gap-2">
                        {product.variants.map((v) => {
                          const disabled = Number(v.stock_quantity) <= 0;
                          const active = Number(selectedVariantId) === Number(v.id);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => setSelectedVariantId(v.id)}
                              className={`btn btn-sm ${
                                active ? 'btn-brown' : 'btn-outline-brown'
                              }`}
                            >
                              {v.variant_value} {disabled ? '(Out)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div className="input-group input-group-sm" style={{ width: '115px' }}>
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      >
                        -
                      </button>
                      <input type="text" className="form-control text-center" readOnly value={quantity} />
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                      >
                        +
                      </button>
                    </div>
                    <span className="small text-muted">
                      {availableStock > 0 ? `${availableStock} available` : 'Out of stock'}
                    </span>
                  </div>
                </div>

                <div className="d-flex flex-column gap-2">
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-gold flex-grow-1 d-flex align-items-center justify-content-center gap-2"
                      disabled={availableStock <= 0 || submitting}
                      onClick={handleAdd}
                    >
                      <ShoppingBag size={17} />
                      {availableStock <= 0 ? 'Out of Stock' : submitting ? 'Adding...' : 'Add to Bag'}
                    </button>
                    <button
                      type="button"
                      className={`btn ${isWishlisted ? 'btn-brown' : 'btn-outline-brown'}`}
                      onClick={() => toggleWishlist(product.id)}
                    >
                      <Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <Link
                    to={`/product/${product.slug || product.id}`}
                    className="btn btn-link btn-sm text-decoration-none"
                    style={{ color: 'var(--my-brown)' }}
                    onClick={() => setQuickViewProduct(null)}
                  >
                    View Full Details & Care Guide →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
