import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Instagram,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import api, { formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import Reveal from '../components/Reveal';
import SeoHead from '../components/SeoHead';
import heroFallbackImg from '../assets/hero-fallback.png';
import promoFallbackImg from '../assets/promo-fallback.png';

export default function HomePage() {
  const { siteConfig, categories, backendConnected, showToast } = useStore();
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [reviewsPaused, setReviewsPaused] = useState(false);
  const [storyFlipped, setStoryFlipped] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      setLoading(true);
      try {
        const [newRes, bestRes, trendRes, featRes, offRes] = await Promise.all([
          api.get('/api/products?new_arrival=1&limit=4'),
          api.get('/api/products?best_seller=1&limit=4'),
          api.get('/api/products?trending=1&limit=4'),
          api.get('/api/products?featured=1&limit=4'),
          api.get('/api/offers'),
        ]);
        if (!active) return;
        setNewArrivals(newRes.data?.data || []);
        setBestSellers(bestRes.data?.data || []);
        setTrending(trendRes.data?.data || []);
        setFeatured(featRes.data?.data || []);
        setOffers(offRes.data?.data || []);
      } catch {
        // graceful empty
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setStoryFlipped((v) => !v);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const heroBanner = siteConfig?.banners?.find((b) => b.placement === 'hero') || {
    badge_text: 'NEW FESTIVE EDIT',
    title: 'Timeless Grace in Every Detail',
    subtitle:
      'Discover curated South Indian AD stone bangles, Kemp designs, and heirloom antique gold bangles crafted for festive & everyday elegance.',
    cta_text: 'Explore Collection',
    cta_link: '/shop',
    image_url: '/uploads/banners/hero-main.png',
  };

  const promoBanner = siteConfig?.banners?.find((b) => b.placement === 'promo');
  const rawCollectionBanner = siteConfig?.banners?.find((b) => b.placement === 'collection');
  const activeCatSlugs = new Set(categories.map((c) => c.slug));
  // Hide collection banner if it promotes a category that has no active products (e.g. chains/studs out of stock)
  const collectionBanner = (() => {
    if (!rawCollectionBanner) return null;
    const link = String(rawCollectionBanner.cta_link || '');
    const catMatch = link.match(/category=([a-z0-9-]+)/i);
    if (catMatch && activeCatSlugs.size > 0 && !activeCatSlugs.has(catMatch[1])) {
      return null;
    }
    const text = `${rawCollectionBanner.title || ''} ${rawCollectionBanner.subtitle || ''}`.toLowerCase();
    if ((text.includes('chain') || text.includes('stud') || text.includes('earring')) && !activeCatSlugs.has('chains') && !activeCatSlugs.has('stud-earrings')) {
      return null;
    }
    return rawCollectionBanner;
  })();
  const testimonials = Array.isArray(siteConfig?.testimonials) ? siteConfig.testimonials : [];
  const settings = siteConfig?.settings || {};

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Coupon code ${code} copied!`);
  };

  const homeFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What bangle sizes are available at MelliYaal Boutique?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'MelliYaal Boutique offers Indian bangle sizes 2.2 (54 mm), 2.4 (57 mm), 2.6 (60 mm), and 2.8 (64 mm) depending on stock.',
        },
      },
      {
        '@type': 'Question',
        name: 'How much is shipping and how fast is delivery?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Shipping is ₹${settings.shipping_fee || '60'} Pan-India and FREE above ₹${settings.free_shipping_threshold || '999'}. Orders dispatch from Paramathi Velur, Namakkal in 1–2 working days.`,
        },
      },
      {
        '@type': 'Question',
        name: 'Can I order via WhatsApp or Cash on Delivery (COD)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can order directly on WhatsApp (GPay / PhonePe / UPI) or select Cash on Delivery at checkout without mandatory login.',
        },
      },
    ],
  };

  return (
    <div>
      <SeoHead
        title="South Indian AD Stone, Kemp & Antique Bangles Online"
        description="Shop AD stone bangles, Kemp Lakshmi temple bangles & dual-tone bridal bangles (sizes 2.2 to 2.8) from MelliYaal Boutique (மெல்லியாழ்), Paramathi Velur, Namakkal. Order via WhatsApp or COD."
        path="/"
        jsonLd={homeFaqSchema}
      />
      {/* 7. Large Hero Banner */}
      <section className="hero-section py-3 py-lg-5">
        <div className="container">
          <div className="hero-card anim-fade-up">
            <div className="row g-0 align-items-center flex-column-reverse flex-lg-row">
              <div className="col-lg-6 p-3 p-sm-4 p-md-5">
                <span className="section-eyebrow anim-fade-up anim-delay-1">
                  {heroBanner.badge_text || 'MELLIYAAL BOUTIQUE'}
                </span>
                <h1
                  className="font-serif-luxury fw-bold mb-2 mb-md-3 anim-fade-up anim-delay-1"
                  style={{ fontSize: 'clamp(1.85rem, 4.5vw, 3.25rem)', lineHeight: 1.08 }}
                >
                  {heroBanner.title}
                </h1>
                <p className="text-muted small fs-md-6 mb-3 mb-md-4 anim-fade-up anim-delay-2">
                  {heroBanner.subtitle}
                </p>
                <div className="d-flex flex-wrap gap-2 gap-sm-3 anim-fade-up anim-delay-3">
                  <Link to={heroBanner.cta_link || '/shop'} className="btn btn-gold px-3 px-sm-4 py-2 flex-grow-1 flex-sm-grow-0 text-center">
                    {heroBanner.cta_text || 'Shop Collection'}
                  </Link>
                  <Link to="/shop?new_arrival=1" className="btn btn-outline-brown px-3 px-sm-4 py-2 flex-grow-1 flex-sm-grow-0 text-center">
                    New Arrivals
                  </Link>
                </div>
                <div className="d-flex flex-wrap gap-3 mt-3 mt-md-4 pt-3 border-top small text-muted">
                  <span>✓ Free Shipping ₹{settings.free_shipping_threshold || 999}+</span>
                  <span>✓ WhatsApp Order & COD</span>
                </div>
              </div>

              <div className="col-lg-6 hero-image-wrap">
                <img
                  src={heroBanner.image_url ? resolveMediaUrl(heroBanner.image_url) : heroFallbackImg}
                  alt={heroBanner.title}
                  onError={(e) => {
                    if (e.currentTarget.src !== heroFallbackImg) {
                      e.currentTarget.src = heroFallbackImg;
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {/* Mobile Quick Category Pills */}
          {categories.length > 0 && (
            <div className="d-lg-none mt-3 anim-fade-up anim-delay-2">
              <div className="mobile-cat-strip">
                <Link to="/shop" className="mobile-cat-pill">
                  All Jewels
                </Link>
                {categories.map((cat) => (
                  <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="mobile-cat-pill">
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Infinite Boutique Marquee Ticker (VELORA-inspired) */}
      <div className="hero-ticker" data-paused={tickerPaused} role="region" aria-label="MelliYaal Boutique Highlights">
        <div className="ticker-window">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <ul className="ticker-group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
                {[
                  `Free Pan-India Shipping above ₹${settings.free_shipping_threshold || 999}`,
                  'Handcrafted South Indian Kemp & Temple Bangles (Sizes 2.2 – 2.8)',
                  'Order & Enquire Instantly via WhatsApp',
                  'Skin-Friendly 22K-Inspired Micro Gold Craftsmanship',
                ].map((phrase, idx) => (
                  <li key={idx}>
                    <span>{phrase}</span>
                    <span className="ticker-star" aria-hidden="true">✦</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="ticker-toggle"
          aria-label={tickerPaused ? 'Play ticker' : 'Pause ticker'}
          onClick={() => setTickerPaused((v) => !v)}
        >
          {tickerPaused ? '▶' : '⏸'}
        </button>
      </div>

      {/* 8. Shop by Category */}
      <section className="py-5">
        <div className="container">
          <Reveal className="text-center mb-4">
            <span className="section-eyebrow">CURATED DEPARTMENTS</span>
            <h2 className="section-title">Shop by Category</h2>
            <div className="gold-divider" />
          </Reveal>

          {!backendConnected && categories.length === 0 && (
            <div className="boutique-panel p-4 text-center small text-muted mb-3">
              <strong>Live Catalog Waiting for Backend API:</strong> Connect your PHP + MySQL server by setting{' '}
              <code>VITE_API_URL</code> in Vercel Environment Variables to display your live categories, products, and cart.
            </div>
          )}

          <div className="row g-3 g-md-4">
            {categories.map((cat, idx) => (
              <div key={cat.id} className="col-6 col-lg-3">
                <Reveal delay={idx * 80} className="h-100">
                  <Link to={`/shop?category=${cat.slug}`} className="text-decoration-none d-block h-100">
                    <div className="category-card">
                      <div className="category-img-box">
                        <img src={resolveMediaUrl(cat.image_url)} alt={cat.name} loading="lazy" />
                      </div>
                      <div className="p-3 text-center">
                        <h5 className="font-serif-luxury fw-bold mb-1">{cat.name}</h5>
                        <div className="small text-muted mb-2">{cat.product_count} Pieces Available</div>
                        <span className="small fw-semibold" style={{ color: 'var(--my-gold-dark)' }}>
                          View Products →
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. New Arrivals */}
      <section className="py-5 bg-white border-top border-bottom">
        <div className="container">
          <Reveal className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
            <div>
              <span className="section-eyebrow">FRESH FROM THE ATELIER</span>
              <h2 className="section-title mb-0">New Arrivals</h2>
            </div>
            <Link to="/shop?new_arrival=1" className="btn btn-outline-brown btn-sm px-3">
              View All New Arrivals
            </Link>
          </Reveal>

          {loading ? (
            <div className="text-center py-5 text-muted">Loading boutique pieces...</div>
          ) : (
            <div className="row g-3 g-md-4">
              {newArrivals.map((p, idx) => (
                <div key={p.id} className="col-6 col-md-4 col-lg-3">
                  <Reveal delay={idx * 75} className="h-100">
                    <ProductCard product={p} />
                  </Reveal>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 12. Special Offers & Promo Banner */}
      <section className="py-5">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-7">
              <Reveal direction="left" className="h-100">
                <div className="boutique-panel overflow-hidden h-100">
                  <div className="row g-0 h-100 align-items-center">
                    <div className="col-md-6 p-4">
                      <span className="section-eyebrow">{promoBanner?.badge_text || 'SPECIAL EDIT'}</span>
                      <h3 className="font-serif-luxury fw-bold mb-2">
                        {promoBanner?.title || 'Bridal Kemp & Pearl Bangles'}
                      </h3>
                      <p className="small text-muted mb-3">
                        {promoBanner?.subtitle || 'Available in bespoke sizes 2.2, 2.4, 2.6, and 2.8.'}
                      </p>
                      <Link to={promoBanner?.cta_link || '/shop?category=bangles'} className="btn btn-gold btn-sm px-3">
                        {promoBanner?.cta_text || 'Shop Bangles'}
                      </Link>
                    </div>
                    <div className="col-md-6" style={{ minHeight: '240px', maxHeight: '320px', overflow: 'hidden' }}>
                      <img
                        src={promoBanner?.image_url ? resolveMediaUrl(promoBanner.image_url) : promoFallbackImg}
                        alt={promoBanner?.title || 'Bridal Kemp & Pearl Bangles'}
                        className="w-100 h-100"
                        style={{ objectFit: 'cover' }}
                        onError={(e) => {
                          if (e.currentTarget.src !== promoFallbackImg) {
                            e.currentTarget.src = promoFallbackImg;
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            <div className="col-lg-5">
              <Reveal direction="right" delay={100} className="h-100">
                <div className="boutique-panel p-4 h-100 d-flex flex-column justify-content-center" style={{ backgroundColor: 'var(--my-beige-soft)' }}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <Tag size={18} style={{ color: 'var(--my-gold-dark)' }} />
                  <span className="section-eyebrow mb-0">SPECIAL BOUTIQUE OFFERS</span>
                </div>
                <h4 className="font-serif-luxury fw-bold mb-3">Exclusive Savings For You</h4>
                {offers.length === 0 ? (
                  <p className="small text-muted mb-0">Seasonal offers are updated directly by our boutique team.</p>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {offers.slice(0, 3).map((offer) => (
                      <div
                        key={offer.id}
                        className="bg-white p-3 rounded-3 border d-flex justify-content-between align-items-center gap-2"
                      >
                        <div>
                          <div className="fw-bold small">{offer.title}</div>
                          <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                            {offer.description || `Min purchase ${formatINR(offer.min_purchase_amount)}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyCoupon(offer.code)}
                          className="btn btn-outline-gold btn-sm fw-bold"
                          title="Click to copy code"
                        >
                          {offer.code}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Best Sellers */}
      <section className="py-5 bg-white border-top border-bottom">
        <div className="container">
          <Reveal className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
            <div>
              <span className="section-eyebrow">MOST LOVED BY CUSTOMERS</span>
              <h2 className="section-title mb-0">Best Sellers</h2>
            </div>
            <Link to="/shop?best_seller=1" className="btn btn-outline-brown btn-sm px-3">
              Shop Best Sellers
            </Link>
          </Reveal>
          <div className="row g-3 g-md-4">
            {bestSellers.map((p, idx) => (
              <div key={p.id} className="col-6 col-md-4 col-lg-3">
                <Reveal delay={idx * 75} className="h-100">
                  <ProductCard product={p} />
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Trending Jewellery */}
      <section className="py-5">
        <div className="container">
          <Reveal className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
            <div>
              <span className="section-eyebrow">IN THE SPOTLIGHT</span>
              <h2 className="section-title mb-0">Trending Jewellery</h2>
            </div>
            <Link to="/shop?trending=1" className="btn btn-outline-brown btn-sm px-3">
              Explore Trending
            </Link>
          </Reveal>
          <div className="row g-3 g-md-4">
            {trending.map((p, idx) => (
              <div key={p.id} className="col-6 col-md-4 col-lg-3">
                <Reveal delay={idx * 75} className="h-100">
                  <ProductCard product={p} />
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Featured Collections */}
      <section className="py-5 bg-white border-top border-bottom">
        <div className="container">
          {collectionBanner && (
            <Reveal direction="scale" className="mb-5">
              <div className="boutique-panel overflow-hidden">
                <div className="row g-0 align-items-center">
                  <div className="col-md-5" style={{ maxHeight: '280px', overflow: 'hidden' }}>
                    <img
                      src={resolveMediaUrl(collectionBanner.image_url)}
                      alt={collectionBanner.title}
                      className="w-100 h-100"
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                  <div className="col-md-7 p-4 p-md-5">
                    <span className="section-eyebrow">{collectionBanner.badge_text || 'FEATURED COLLECTION'}</span>
                    <h3 className="font-serif-luxury fw-bold mb-2">{collectionBanner.title}</h3>
                    <p className="text-muted small mb-3">{collectionBanner.subtitle}</p>
                    <Link to={collectionBanner.cta_link || '/shop?featured=1'} className="btn btn-brown btn-sm px-4">
                      {collectionBanner.cta_text || 'Discover Featured'}
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          <Reveal className="text-center mb-4">
            <span className="section-eyebrow">HANDPICKED SIGNATURES</span>
            <h2 className="section-title">Featured Collections</h2>
            <div className="gold-divider" />
          </Reveal>
          <div className="row g-3 g-md-4">
            {featured.map((p, idx) => (
              <div key={p.id} className="col-6 col-md-4 col-lg-3">
                <Reveal delay={idx * 75} className="h-100">
                  <ProductCard product={p} />
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14. Why Shop With Us */}
      <section className="py-5">
        <div className="container">
          <Reveal className="text-center mb-4">
            <span className="section-eyebrow">THE MELLIYAAL PROMISE</span>
            <h2 className="section-title">Why Shop With Us</h2>
            <div className="gold-divider" />
          </Reveal>
          <div className="row g-3 g-md-4">
            {[
              {
                icon: <Sparkles size={26} />,
                title: '22K-Inspired Craftsmanship',
                desc: 'Authentic South Indian antique matte, Kemp, and champagne gold finishes.',
                bg: '#F7EED7',
                color: '#A68438',
              },
              {
                icon: <ShieldCheck size={26} />,
                title: 'Lightweight Festive Comfort',
                desc: 'Smooth inner-rim finishing designed for comfortable festive and wedding wear.',
                bg: '#F9E6E9',
                color: '#B5344A',
              },
              {
                icon: <Truck size={26} />,
                title: 'Safe Pan-India Delivery',
                desc: 'Velvet-cushioned tamper-proof packaging dispatched across India.',
                bg: '#E3F2EB',
                color: '#2E7D5B',
              },
              {
                icon: <Award size={26} />,
                title: 'Owner-Curated Quality',
                desc: 'Every single jewel is hand-inspected and tagged with a unique boutique code.',
                bg: '#F3EBDC',
                color: '#6C4A26',
              },
            ].map((item, idx) => (
              <div key={idx} className="col-6 col-lg-3">
                <Reveal delay={idx * 90} className="h-100">
                  <div className="boutique-panel p-3 p-md-4 text-center h-100">
                    <div
                      className={`d-inline-flex align-items-center justify-content-center rounded-circle mb-3 why-icon-ring why-float-${idx + 1}`}
                      style={{
                        width: '58px',
                        height: '58px',
                        backgroundColor: item.bg,
                        color: item.color,
                      }}
                    >
                      {item.icon}
                    </div>
                    <h5 className="font-serif-luxury fw-bold mb-2">{item.title}</h5>
                    <p className="small text-muted mb-0">{item.desc}</p>
                  </div>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14B. 3D Flip Craftsmanship Story Spotlight (VELORA-inspired) */}
      <section className="py-5 soft-beige-band">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-5">
              <Reveal direction="left">
                <div className="story-flip-wrap">
                  <button
                    type="button"
                    className="story-flip-btn"
                    aria-pressed={storyFlipped}
                    aria-label="Flip boutique story card"
                    onClick={() => setStoryFlipped((v) => !v)}
                  >
                    <span className="story-flip-inner">
                      <span className="story-flip-face">
                        <img
                          src={heroBanner.image_url ? resolveMediaUrl(heroBanner.image_url) : heroFallbackImg}
                          alt="MelliYaal Heritage Craft"
                          onError={(e) => {
                            if (e.currentTarget.src !== heroFallbackImg) e.currentTarget.src = heroFallbackImg;
                          }}
                        />
                        <span className="story-flip-badge">Tap to Flip Collection ↻</span>
                      </span>
                      <span className="story-flip-face story-flip-back">
                        <img
                          src={promoBanner?.image_url ? resolveMediaUrl(promoBanner.image_url) : promoFallbackImg}
                          alt="Bridal Kemp Bangles Edit"
                          onError={(e) => {
                            if (e.currentTarget.src !== promoFallbackImg) e.currentTarget.src = promoFallbackImg;
                          }}
                        />
                        <span className="story-flip-badge">Back to Atelier ↶</span>
                      </span>
                    </span>
                  </button>
                </div>
              </Reveal>
            </div>
            <div className="col-lg-7">
              <Reveal direction="right" delay={90}>
                <span className="section-eyebrow">HERITAGE & ARTISTRY • மெல்லியாழ்</span>
                <h2 className="section-title mb-3">
                  {settings.about_title || 'Crafted for the Grace Within You'}
                </h2>
                <p className="text-muted mb-4" style={{ lineHeight: 1.75 }}>
                  {settings.about_content ||
                    'Celebrated South Indian artistry through handpicked AD stone bangles, Kemp designs, and luminous antique gold finishes crafted for festive and everyday wear.'}
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <Link to="/about" className="btn btn-brown px-4">
                    Read Our Story
                  </Link>
                  <Link to="/shop" className="btn btn-gold px-4">
                    Browse All Jewels
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 15. Customer Testimonials Marquee (VELORA-inspired) */}
      <section className="py-5 bg-white border-top border-bottom review-marquee-section" data-paused={reviewsPaused}>
        <div className="container">
          <Reveal className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
            <div>
              <span className="section-eyebrow">CHERISHED WORDS</span>
              <h2 className="section-title mb-0">Customer Testimonials</h2>
            </div>
            {testimonials.length > 1 && (
              <button
                type="button"
                className="ticker-toggle"
                aria-label={reviewsPaused ? 'Play testimonials' : 'Pause testimonials'}
                onClick={() => setReviewsPaused((v) => !v)}
              >
                {reviewsPaused ? '▶' : '⏸'}
              </button>
            )}
          </Reveal>
        </div>

        {testimonials.length > 0 ? (
          <div className="review-marquee-wrap">
            <div className={testimonials.length > 1 ? 'review-marquee-track' : 'container d-flex flex-wrap gap-3'}>
              {(testimonials.length > 1 ? [0, 1] : [0]).map((copy) => (
                <div key={copy} className="review-marquee-group" aria-hidden={copy === 1 ? true : undefined}>
                  {testimonials.map((rev, idx) => {
                    const accentClass = ['review-card-gold', 'review-card-ruby', 'review-card-emerald', 'review-card-bronze'][idx % 4];
                    return (
                    <article key={`${copy}-${rev.id}`} className={`review-marquee-card ${accentClass}`}>
                      <div>
                        <div className="review-stars-sweep mb-2" style={{ color: 'var(--my-gold)' }}>
                          {Array.from({ length: Number(rev.rating || 5) }).map((_, i) => (
                            <Star key={i} size={14} fill="currentColor" />
                          ))}
                        </div>
                        <p className="small fst-italic mb-3">“{rev.comment}”</p>
                      </div>
                      <div className="d-flex align-items-center gap-2 pt-2 border-top">
                        <CheckCircle2 size={15} className="text-success" />
                        <div>
                          <div className="small fw-bold">{rev.customer_name}</div>
                          <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                            {rev.location}
                          </div>
                        </div>
                      </div>
                    </article>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="container">
            <div className="boutique-panel p-4 text-center">
              <p className="small text-muted mb-0">
                Real customer bangle reviews & wrist-shot feedback will appear here as verified orders are delivered. Share your look on WhatsApp or tag{' '}
                <strong>{settings.instagram_handle || '@melliyaal.boutique'}</strong>!
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 16. Instagram / Social Showcase */}
      <section className="py-5">
        <div className="container text-center">
          <Reveal>
            <span className="section-eyebrow">COMMUNITY & STYLING</span>
            <h2 className="section-title">Style With Us on Instagram</h2>
            <p className="small text-muted mb-4">
              Tag <strong>{settings.instagram_handle || '@melliyaal.boutique'}</strong> to be featured in our bridal and festive diaries.
            </p>
          </Reveal>
          <div className="row g-3 mb-4">
            {bestSellers.slice(0, 4).map((item, idx) => (
              <div key={item.id} className="col-6 col-md-3">
                <Reveal delay={idx * 75}>
                  <Link to={`/product/${item.slug || item.id}`} className="d-block overflow-hidden rounded-3 border bg-white insta-tile" style={{ aspectRatio: '1/1' }}>
                    <img
                      src={resolveMediaUrl(item.primary_image)}
                      alt={item.name}
                      className="w-100 h-100"
                      style={{ objectFit: 'cover' }}
                    />
                  </Link>
                </Reveal>
              </div>
            ))}
          </div>
          {settings.instagram_url && (
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-brown d-inline-flex align-items-center gap-2 px-4"
            >
              <Instagram size={17} /> Follow {settings.instagram_handle || '@melliyaal.boutique'}
            </a>
          )}
        </div>
      </section>

      {/* 17. SEO Bangle Guide & Quick Answers */}
      <section className="py-5 bg-white border-top">
        <div className="container">
          <Reveal className="text-center mb-4">
            <span className="section-eyebrow">BOUTIQUE GUIDE • மெல்லியாழ்</span>
            <h2 className="section-title">South Indian Bangles & Ordering FAQ</h2>
            <div className="gold-divider" />
          </Reveal>
          <div className="row g-3">
            {[
              {
                q: 'Which bangle sizes does MelliYaal Boutique stock?',
                a: 'We stock standard Indian sizes 2.2 (54 mm inner diameter), 2.4 (57 mm), 2.6 (60 mm), and 2.8 (64 mm) across AD stone, Kemp, and matte gold finishes.',
              },
              {
                q: 'Where do you dispatch from & what is the delivery time?',
                a: `We pack and dispatch from Paramathi Velur, Namakkal within 1–2 working days. Delivery takes 3–5 days in Tamil Nadu and 5–7 days across India (₹${settings.shipping_fee || '60'}, FREE above ₹${settings.free_shipping_threshold || '999'}).`,
              },
              {
                q: 'Can I place an order on WhatsApp or choose COD?',
                a: 'Yes — checkout works without login. You can confirm via WhatsApp (UPI / GPay / PhonePe) or choose Cash on Delivery (verified on call/WhatsApp before packing).',
              },
              {
                q: 'How can I search by design code or request live photos?',
                a: 'Use the top search bar or Shop quick-search box to type any code (like BA101) or style (Kemp, AD Stone, Dual Tone), or tap WhatsApp Enquiry for live videos.',
              },
            ].map((item, idx) => (
              <div key={idx} className="col-md-6">
                <div className="boutique-panel p-3 p-md-4 h-100">
                  <h3 className="h6 font-serif-luxury fw-bold mb-2">{item.q}</h3>
                  <p className="small text-muted mb-0">{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
