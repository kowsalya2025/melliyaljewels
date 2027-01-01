import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import api, { buildWhatsAppUrl, formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { WhatsAppGlyph } from '../components/WhatsAppConcierge';
import SeoHead from '../components/SeoHead';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlistIds, siteConfig } = useStore();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.get(`/api/products/${encodeURIComponent(id)}`);
        if (!active) return;
        const p = res.data?.data;
        setProduct(p);
        setActiveImage(p?.images?.[0]?.image_url || p?.primary_image || '');
        const firstAvail = p?.variants?.find((v) => Number(v.stock_quantity) > 0);
        setSelectedVariantId(firstAvail ? firstAvail.id : null);
        setQuantity(1);
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container py-5 text-center text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading jewellery details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-5 text-center">
        <h2 className="font-serif-luxury fw-bold mb-2">Product Not Found</h2>
        <p className="text-muted small mb-3">This piece may have been sold out or archived.</p>
        <Link to="/shop" className="btn btn-gold">
          Browse All Jewellery
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlistIds.includes(Number(product.id));
  const selectedVariant = product.variants?.find((v) => Number(v.id) === Number(selectedVariantId));
  const availableStock = selectedVariant
    ? Number(selectedVariant.stock_quantity)
    : Number(product.stock_quantity);
  const finalPrice = Number(product.selling_price) + Number(selectedVariant?.additional_price || 0);

  const handleAddToCart = async () => {
    setAdding(true);
    await addToCart(product.id, quantity, selectedVariantId);
    setAdding(false);
  };

  const handleBuyNow = () => {
    navigate('/checkout', {
      state: {
        buyNowItem: {
          product_id: product.id,
          variant_id: selectedVariantId,
          quantity,
          name: product.name,
          product_code: product.product_code,
          variant_label: selectedVariant
            ? `${selectedVariant.variant_type} ${selectedVariant.variant_value}`
            : null,
          unit_price: finalPrice,
          image_url: activeImage,
        },
      },
    });
  };

  const images =
    product.images?.length > 0
      ? product.images
      : product.primary_image
      ? [{ id: 0, image_url: product.primary_image, alt_text: product.name }]
      : [];

  return (
    <div className="container py-4 py-lg-5">
      <SeoHead
        title={`${product.name} (${product.product_code})`}
        description={
          product.description ||
          `Buy ${product.name} (${product.product_code}) at ${formatINR(finalPrice)} from MelliYaal Boutique (மெல்லியாழ்). WhatsApp & COD available across India.`
        }
        keywords={`${product.name}, ${product.product_code}, ${product.category_name}, MelliYaal Boutique bangles, மெல்லியாழ்`}
        path={`/product/${product.slug || product.id}`}
        image={activeImage ? resolveMediaUrl(activeImage) : undefined}
        type="product"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.product_code,
          image: activeImage ? [resolveMediaUrl(activeImage)] : undefined,
          description: product.description || product.name,
          brand: { '@type': 'Brand', name: 'MelliYaal Boutique' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: String(finalPrice),
            availability:
              availableStock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        }}
      />
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-3 small">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link to="/">Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link to={`/shop?category=${product.category_slug}`}>{product.category_name}</Link>
          </li>
          <li className="breadcrumb-item active">{product.product_code}</li>
        </ol>
      </nav>

      <div className="boutique-panel p-3 p-md-4 p-lg-5 mb-5">
        <div className="row g-4 g-lg-5">
          {/* Multi-Image Gallery */}
          <div className="col-lg-6">
            <div
              className="rounded-4 overflow-hidden border bg-white mb-3"
              style={{ aspectRatio: '1 / 1' }}
            >
              <img
                src={resolveMediaUrl(activeImage)}
                alt={product.name}
                className="w-100 h-100"
                style={{ objectFit: 'cover' }}
              />
            </div>

            {images.length > 1 && (
              <div className="d-flex flex-wrap gap-2">
                {images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img.image_url)}
                    className={`p-0 border rounded-3 overflow-hidden bg-white ${
                      activeImage === img.image_url ? 'border-warning border-2' : ''
                    }`}
                    style={{ width: '76px', height: '76px' }}
                  >
                    <img
                      src={resolveMediaUrl(img.image_url)}
                      alt={img.alt_text || product.name}
                      className="w-100 h-100"
                      style={{ objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="col-lg-6 d-flex flex-column">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="product-code-pill">CODE: {product.product_code}</span>
              <span className="small text-muted">{product.category_name}</span>
              {Number(product.is_new_arrival) === 1 && (
                <span className="badge-tag-gold">NEW ARRIVAL</span>
              )}
              {Number(product.is_best_seller) === 1 && (
                <span className="badge-tag-gold">BEST SELLER</span>
              )}
            </div>

            <h1 className="font-serif-luxury fw-bold mb-2">{product.name}</h1>

            {(() => {
              const origNum = Number(product.original_price || 0);
              const rawPct = Math.round(Number(product.discount_percent || 0));
              const computedPct = origNum > finalPrice ? Math.round(((origNum - finalPrice) / origNum) * 100) : 0;
              const validPct = origNum > finalPrice ? (rawPct >= 1 ? rawPct : computedPct) : 0;
              const showDisc = origNum > finalPrice && validPct >= 1;
              return (
                <div className="d-flex align-items-baseline gap-3 mb-3">
                  <span className="fs-2 fw-bold" style={{ color: 'var(--my-brown)' }}>
                    {formatINR(finalPrice)}
                  </span>
                  {showDisc && (
                    <>
                      <span className="fs-5 text-muted text-decoration-line-through">
                        {formatINR(product.original_price)}
                      </span>
                      <span className="badge bg-success-subtle text-success px-2 py-1">
                        {validPct}% OFF
                      </span>
                    </>
                  )}
                </div>
              );
            })()}

            <p className="text-muted mb-4">{product.description}</p>

            {/* Bangle / Variant Sizes */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-4">
                <div className="small fw-bold mb-2">
                  Select Size (Indian Bangle Sizing: 2.2, 2.4, 2.6, 2.8)
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const out = Number(v.stock_quantity) <= 0;
                    const active = Number(selectedVariantId) === Number(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={out}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`btn px-3 py-2 ${active ? 'btn-brown' : 'btn-outline-brown'}`}
                      >
                        {v.variant_value} {out ? '(Sold Out)' : `(${v.stock_quantity} left)`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock Status & Quantity */}
            <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
              <div className="input-group" style={{ width: '132px' }}>
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <input type="text" className="form-control text-center fw-bold" readOnly value={quantity} />
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                >
                  +
                </button>
              </div>

              <span
                className={`small fw-semibold d-inline-flex align-items-center gap-1 ${
                  availableStock > 0 ? 'text-success' : 'text-danger'
                }`}
              >
                <CheckCircle2 size={15} />
                {availableStock > 0
                  ? `${availableStock} pieces in stock & ready to ship`
                  : 'Currently Out of Stock'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="d-flex flex-wrap gap-2 mb-2">
              <button
                type="button"
                className="btn btn-gold flex-grow-1 py-2 d-flex align-items-center justify-content-center gap-2"
                disabled={availableStock <= 0 || adding}
                onClick={handleAddToCart}
              >
                <ShoppingBag size={18} />
                {adding ? 'Adding to Bag...' : 'Add to Cart'}
              </button>

              <button
                type="button"
                className="btn btn-brown flex-grow-1 py-2 d-flex align-items-center justify-content-center gap-2"
                disabled={availableStock <= 0}
                onClick={handleBuyNow}
              >
                <Zap size={18} /> Order Now
              </button>

              <button
                type="button"
                className={`btn px-3 ${isWishlisted ? 'btn-brown' : 'btn-outline-brown'}`}
                title="Save to Wishlist"
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            <a
              href={buildWhatsAppUrl(
                siteConfig?.settings?.whatsapp_number,
                `Namaskaram MelliYaal Boutique! I would like to enquire / order:\n• Product: ${product.name}\n• Code: ${product.product_code}${
                  selectedVariant ? `\n• Size: ${selectedVariant.variant_value}` : ''
                }\n• Quantity: ${quantity}\n• Price: ${formatINR(finalPrice)}`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp-luxury w-100 py-2 mb-3"
            >
              <WhatsAppGlyph size={18} /> Order or Enquire on WhatsApp
            </a>

            {/* Clear 4-Line Delivery, COD & Returns Summary */}
            <div className="p-3 rounded-3 border mb-4 small" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <div className="d-flex flex-column gap-1">
                <div>
                  <strong>Delivery Charge:</strong> ₹{siteConfig?.settings?.shipping_fee || '60'} Pan-India (Free above ₹{siteConfig?.settings?.free_shipping_threshold || '999'})
                </div>
                <div>
                  <strong>Delivery Time:</strong> Dispatched in 1–2 working days • 3–5 days in Tamil Nadu, 5–7 days rest of India
                </div>
                <div>
                  <strong>COD & WhatsApp Order:</strong> Prepaid UPI on WhatsApp or COD (confirmed via call/WhatsApp before packing)
                </div>
                <div>
                  <strong>Exchange Rule:</strong> Uncut parcel unboxing video within 24 hrs for damaged/wrong items ·{' '}
                  <Link to="/delivery-returns" className="fw-semibold" style={{ color: 'var(--my-gold-dark)' }}>
                    Delivery & Returns Policy
                  </Link>
                </div>
              </div>
            </div>

            {/* Specifications */}
            <div className="border-top pt-3 small d-flex flex-column gap-2">
              {product.material && (
                <div>
                  <strong>Material:</strong> {product.material}
                </div>
              )}
              {product.finish && (
                <div>
                  <strong>Finish & Polish:</strong> {product.finish}
                </div>
              )}
              {product.design_details && (
                <div>
                  <strong>Design Craftsmanship:</strong> {product.design_details}
                </div>
              )}
              {product.size_info && (
                <div>
                  <strong>Dimensions / Size Info:</strong> {product.size_info}
                </div>
              )}
            </div>

            {/* Trust Strip */}
            <div className="row g-2 mt-3 pt-3 border-top small text-muted">
              <div className="col-sm-4 d-flex align-items-center gap-1">
                <Sparkles size={15} style={{ color: 'var(--my-gold-dark)' }} /> Handpicked Quality
              </div>
              <div className="col-sm-4 d-flex align-items-center gap-1">
                <ShieldCheck size={15} style={{ color: 'var(--my-gold-dark)' }} /> Safe Craft Finish
              </div>
              <div className="col-sm-4 d-flex align-items-center gap-1">
                <Truck size={15} style={{ color: 'var(--my-gold-dark)' }} /> Fast Dispatch
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      {product.reviews && product.reviews.length > 0 && (
        <section className="mb-5">
          <h3 className="font-serif-luxury fw-bold mb-3">Customer Reviews</h3>
          <div className="row g-3">
            {product.reviews.map((rev) => (
              <div key={rev.id} className="col-md-6">
                <div className="boutique-panel p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong>{rev.customer_name}</strong>
                    <span className="d-flex gap-1" style={{ color: 'var(--my-gold)' }}>
                      {Array.from({ length: Number(rev.rating || 5) }).map((_, i) => (
                        <Star key={i} size={13} fill="currentColor" />
                      ))}
                    </span>
                  </div>
                  <p className="small text-muted mb-0">{rev.comment}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {product.related_products && product.related_products.length > 0 && (
        <section>
          <h3 className="font-serif-luxury fw-bold mb-3">You May Also Adore</h3>
          <div className="row g-4">
            {product.related_products.map((rp) => (
              <div key={rp.id} className="col-6 col-md-3">
                <ProductCard product={rp} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
