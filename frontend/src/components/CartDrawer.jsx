import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatINR, resolveMediaUrl } from '../services/api';

export default function CartDrawer() {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeCartItem,
    siteConfig,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const settings = siteConfig?.settings || {};
  const threshold = Number(cart.free_shipping_threshold || settings.free_shipping_threshold || 999);
  const subtotal = Number(cart.subtotal || 0);
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / Math.max(1, threshold)) * 100));

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Namaskaram MelliYal Boutique! I'd like to order from my bag:\n${(cart.items || [])
      .map(
        (it) =>
          `• ${it.name} (${it.product_code}${it.variant_label ? `, ${it.variant_label}` : ''}) x ${it.quantity} = ${formatINR(it.line_total)}`
      )
      .join('\n')}\nSubtotal: ${formatINR(subtotal)}`
  );

  return (
    <>
      <div className="cart-drawer-backdrop no-print" onClick={() => setCartDrawerOpen(false)} />
      <aside className="cart-drawer-panel no-print" aria-label="Shopping Bag Drawer">
        {/* Header */}
        <div className="p-3 px-4 bg-white border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <ShoppingBag size={20} style={{ color: 'var(--my-gold-dark)' }} />
            <h5 className="font-serif-luxury fw-bold mb-0">
              Your Boutique Bag ({cart.item_count || 0})
            </h5>
          </div>
          <button
            type="button"
            className="icon-btn-boutique"
            aria-label="Close Cart Drawer"
            onClick={() => setCartDrawerOpen(false)}
          >
            <X size={17} />
          </button>
        </div>

        {/* Free Shipping Progress Meter */}
        <div className="px-4 py-2 border-bottom" style={{ backgroundColor: 'var(--my-beige-soft)' }}>
          <div className="small fw-medium mb-1 d-flex align-items-center gap-1">
            <Sparkles size={14} style={{ color: 'var(--my-gold-dark)' }} />
            {remaining <= 0 && subtotal > 0 ? (
              <span className="text-success fw-semibold">
                Unlocked FREE Pan-India Shipping!
              </span>
            ) : (
              <span>
                Add <strong>{formatINR(remaining)}</strong> more for FREE Pan-India Shipping
              </span>
            )}
          </div>
          <div className="progress" style={{ height: '6px', backgroundColor: 'var(--my-border)' }}>
            <div
              className="progress-bar"
              style={{
                width: `${progressPct}%`,
                backgroundColor: remaining <= 0 && subtotal > 0 ? 'var(--my-success)' : 'var(--my-gold)',
                transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </div>

        {/* Items Body */}
        <div className="flex-grow-1 overflow-auto p-3 px-4 d-flex flex-column gap-3">
          {!cart.items || cart.items.length === 0 ? (
            <div className="text-center my-auto py-4">
              <ShoppingBag size={42} className="mb-3" style={{ color: 'var(--my-gold)' }} />
              <h5 className="font-serif-luxury fw-bold mb-1">Your Bag is Empty</h5>
              <p className="small text-muted mb-3">
                Explore handcrafted bangles, temple studs, chains, and hair clips—or drag any jewel into your bag!
              </p>
              <button
                type="button"
                className="btn btn-gold btn-sm px-4"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
              >
                Explore Jewellery
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.id}
                className="p-2 rounded-3 bg-white border d-flex align-items-center gap-3"
              >
                <Link
                  to={`/product/${item.slug || item.product_id}`}
                  onClick={() => setCartDrawerOpen(false)}
                >
                  <img
                    src={resolveMediaUrl(item.image_url)}
                    alt={item.name}
                    className="rounded border"
                    style={{ width: '64px', height: '64px', objectFit: 'cover' }}
                  />
                </Link>
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex justify-content-between align-items-start gap-1">
                    <Link
                      to={`/product/${item.slug || item.product_id}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="small fw-semibold text-truncate d-block"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm p-0 border-0 text-danger"
                      aria-label="Remove item"
                      onClick={() => removeCartItem(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                    {item.product_code} {item.variant_label ? `• ${item.variant_label}` : ''}
                  </div>
                  <div className="d-flex align-items-center justify-content-between mt-2">
                    <div className="input-group input-group-sm" style={{ width: '92px' }}>
                      <button
                        type="button"
                        className="btn btn-outline-secondary py-0 px-2"
                        onClick={() => updateCartQty(item.id, item.quantity - 1)}
                      >
                        -
                      </button>
                      <input type="text" readOnly className="form-control text-center py-0" value={item.quantity} />
                      <button
                        type="button"
                        className="btn btn-outline-secondary py-0 px-2"
                        disabled={item.quantity >= item.available_stock}
                        onClick={() => updateCartQty(item.id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <strong className="small">{formatINR(item.line_total)}</strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Actions */}
        {cart.items && cart.items.length > 0 && (
          <div className="p-3 px-4 bg-white border-top">
            <div className="d-flex justify-content-between align-items-center mb-1 small">
              <span className="text-muted">Subtotal</span>
              <strong className="fs-6">{formatINR(subtotal)}</strong>
            </div>
            {cart.product_savings > 0 && (
              <div className="d-flex justify-content-between align-items-center mb-2 small text-success">
                <span>MRP Savings</span>
                <span>-{formatINR(cart.product_savings)}</span>
              </div>
            )}

            <div className="d-flex flex-column gap-2 mt-2">
              <button
                type="button"
                className="btn btn-gold w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                disabled={cart.has_stock_issues}
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
              >
                Checkout Now <ArrowRight size={16} />
              </button>

              <div className="d-flex gap-2">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline-brown btn-sm flex-grow-1 d-flex align-items-center justify-content-center gap-1"
                >
                  <MessageCircle size={15} /> WhatsApp Order
                </a>
                <button
                  type="button"
                  className="btn btn-light btn-sm border flex-grow-1"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('/cart');
                  }}
                >
                  View Full Bag
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
