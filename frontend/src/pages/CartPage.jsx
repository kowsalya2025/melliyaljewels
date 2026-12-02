import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, MessageCircle, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import api, { buildWhatsAppUrl, formatINR, resolveMediaUrl } from '../services/api';

export default function CartPage() {
  const { cart, siteConfig, updateCartQty, removeCartItem, showToast } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const res = await api.post('/api/coupons/validate', {
        code: couponInput.trim(),
        subtotal: cart.subtotal,
      });
      setAppliedCoupon(res.data?.data);
      showToast(`Coupon ${res.data?.data?.coupon?.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.response?.data?.message || 'Invalid coupon code.', 'danger');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const couponDiscount = appliedCoupon ? Number(appliedCoupon.discount_amount || 0) : 0;
  const afterDiscount = Math.max(0, Number(cart.subtotal || 0) - couponDiscount);
  const shipping =
    afterDiscount <= 0 || afterDiscount >= Number(cart.free_shipping_threshold || 999)
      ? 0
      : Number(cart.shipping_amount || 60);
  const finalTotal = Math.max(0, afterDiscount + shipping);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container py-5 text-center">
        <div className="boutique-panel p-5 mx-auto" style={{ maxWidth: '520px' }}>
          <ShoppingBag size={46} className="mb-3" style={{ color: 'var(--my-gold-dark)' }} />
          <h2 className="font-serif-luxury fw-bold mb-2">Your Shopping Bag is Empty</h2>
          <p className="small text-muted mb-4">
            Explore our handcrafted bangles, temple studs, chains, and bridal hair clips.
          </p>
          <Link to="/shop" className="btn btn-gold px-4">
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <span className="section-eyebrow">YOUR SELECTION</span>
          <h1 className="font-serif-luxury fw-bold mb-0">Shopping Bag ({cart.item_count})</h1>
        </div>
        <Link to="/shop" className="btn btn-outline-brown btn-sm">
          ← Continue Shopping
        </Link>
      </div>

      {cart.has_stock_issues && (
        <div className="alert alert-warning d-flex align-items-center gap-2 mb-4">
          <AlertTriangle size={18} />
          <span className="small">
            One or more items exceed available stock. Please adjust quantities before checkout.
          </span>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="boutique-panel p-3 p-md-4 d-flex flex-column gap-3">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 pb-3 border-bottom"
              >
                <div className="d-flex align-items-center gap-3">
                  <Link to={`/product/${item.slug || item.product_id}`}>
                    <img
                      src={resolveMediaUrl(item.image_url)}
                      alt={item.name}
                      className="rounded-3 border"
                      style={{ width: '84px', height: '84px', objectFit: 'cover' }}
                    />
                  </Link>
                  <div>
                    <span className="product-code-pill mb-1">{item.product_code}</span>
                    <Link
                      to={`/product/${item.slug || item.product_id}`}
                      className="d-block fw-semibold text-decoration-none"
                    >
                      {item.name}
                    </Link>
                    {item.variant_label && (
                      <div className="small text-muted">{item.variant_label}</div>
                    )}
                    <div className="small fw-bold mt-1">{formatINR(item.unit_price)} each</div>
                    {!item.is_available && (
                      <div className="small text-danger fw-semibold">
                        Only {item.available_stock} left in stock
                      </div>
                    )}
                  </div>
                </div>

                <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                  <div className="input-group input-group-sm" style={{ width: '112px' }}>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => updateCartQty(item.id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <input type="text" className="form-control text-center" readOnly value={item.quantity} />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={item.quantity >= item.available_stock}
                      onClick={() => updateCartQty(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <div className="fw-bold text-end" style={{ minWidth: '82px' }}>
                    {formatINR(item.line_total)}
                  </div>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger border-0"
                    title="Remove item"
                    onClick={() => removeCartItem(item.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary Card */}
        <div className="col-lg-4">
          <div className="boutique-panel p-4">
            <h4 className="font-serif-luxury fw-bold mb-3">Order Summary</h4>

            <form onSubmit={handleApplyCoupon} className="mb-3">
              <label className="small fw-semibold mb-1 d-flex align-items-center gap-1">
                <Tag size={14} /> Have a Coupon Code?
              </label>
              <div className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control text-uppercase"
                  placeholder="e.g. MELLIYAL10"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                />
                <button className="btn btn-brown" type="submit" disabled={checkingCoupon}>
                  {checkingCoupon ? '...' : 'Apply'}
                </button>
              </div>
              {appliedCoupon && (
                <div className="small text-success mt-1">
                  Applied <strong>{appliedCoupon.coupon.code}</strong> (-{formatINR(couponDiscount)})
                </div>
              )}
            </form>

            <div className="d-flex flex-column gap-2 small border-top pt-3">
              <div className="d-flex justify-content-between">
                <span className="text-muted">Subtotal</span>
                <span className="fw-semibold">{formatINR(cart.subtotal)}</span>
              </div>
              {cart.product_savings > 0 && (
                <div className="d-flex justify-content-between text-success">
                  <span>Jewellery MRP Savings</span>
                  <span>-{formatINR(cart.product_savings)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="d-flex justify-content-between text-success">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="d-flex justify-content-between">
                <span className="text-muted">Shipping</span>
                <span>{shipping === 0 ? <span className="text-success fw-semibold">FREE</span> : formatINR(shipping)}</span>
              </div>
              {shipping > 0 && (
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  Add {formatINR(Number(cart.free_shipping_threshold || 999) - afterDiscount)} more for FREE Pan-India shipping.
                </div>
              )}
              <div className="d-flex justify-content-between fs-5 fw-bold border-top pt-2 mt-1">
                <span>Total</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-gold w-100 mt-4 py-2 d-flex align-items-center justify-content-center gap-2"
              disabled={cart.has_stock_issues}
              onClick={() =>
                navigate('/checkout', {
                  state: { couponCode: appliedCoupon?.coupon?.code || '' },
                })
              }
            >
              Proceed to Checkout <ArrowRight size={17} />
            </button>

            <a
              href={buildWhatsAppUrl(
                siteConfig?.settings?.whatsapp_number,
                `Namaskaram MelliYal Boutique! I'd like to enquire / order these items from my bag:\n${cart.items
                  .map(
                    (it) =>
                      `• ${it.name} (${it.product_code}${it.variant_label ? `, ${it.variant_label}` : ''}) x ${it.quantity} = ${formatINR(it.line_total)}`
                  )
                  .join('\n')}${
                  appliedCoupon ? `\nCoupon: ${appliedCoupon.coupon.code}` : ''
                }\nEstimated Total: ${formatINR(finalTotal)}`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-brown w-100 mt-2 py-2 d-flex align-items-center justify-content-center gap-2"
            >
              <MessageCircle size={17} /> Quick Order / Enquire on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
