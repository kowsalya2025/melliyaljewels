import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  Instagram,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import QuickViewModal from '../components/QuickViewModal';
import CartDrawer from '../components/CartDrawer';
import BoutiqueOfferPopup from '../components/BoutiqueOfferPopup';
import WhatsAppConcierge, { WhatsAppGlyph } from '../components/WhatsAppConcierge';
import { useStore } from '../context/StoreContext';
import api, { buildWhatsAppUrl, formatINR, formatWhatsAppDisplay } from '../services/api';

function HeaderSparkles() {
  return (
    <span className="header-sparkles" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export default function StoreLayout() {
  const {
    siteConfig,
    categories,
    cart,
    wishlistIds,
    customer,
    setCartDrawerOpen,
    addToCart,
    showToast,
  } = useStore();
  const [basketDragOver, setBasketDragOver] = useState(false);
  const [clickedNavKey, setClickedNavKey] = useState('');
  const [routeKey, setRouteKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setRouteKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, location.search]);

  const handleNavClick = (key) => {
    setClickedNavKey(key);
    window.setTimeout(() => setClickedNavKey((prev) => (prev === key ? '' : prev)), 550);
  };

  const isNavItemActive = (path, catSlug = null) => {
    if (catSlug) {
      return location.pathname === '/shop' && location.search === `?category=${catSlug}`;
    }
    if (path === '/shop') {
      return location.pathname === '/shop' && !location.search.includes('category=');
    }
    return location.pathname === path;
  };

  const settings = siteConfig?.settings || {};
  const waDisplay = formatWhatsAppDisplay(settings.whatsapp_number);
  const rawAnnouncement = String(settings.announcement_text || '');
  const displayAnnouncement =
    rawAnnouncement && /MELLIYAL10/i.test(rawAnnouncement) && !/799/.test(rawAnnouncement)
      ? `${rawAnnouncement.replace(/!$/, '')} (on orders above ₹799)!`
      : rawAnnouncement;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setMobileMenuOpen(false);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await api.post('/api/newsletter', { email: newsletterEmail.trim() });
      showToast(res.data?.message || 'Subscribed!');
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Please enter a valid email.', 'danger');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      {/* Top Jewel Route Progress Bar on Every Navigation */}
      <div key={`progress-${routeKey}`} className="route-progress-bar no-print" />

      {/* Ambient Floating Colorful Jewel Particles (Gold, Ruby Kemp, Emerald, Pearl) */}
      <div className="ambient-particles no-print" aria-hidden="true">
        <span className="gem-gold">✦</span>
        <span className="gem-pearl" />
        <span className="gem-ruby">◆</span>
        <span className="gem-emerald">◈</span>
        <span className="gem-gold">✦</span>
        <span className="gem-pearl" />
        <span className="gem-ruby">◆</span>
        <span className="gem-gold">✦</span>
        <span className="gem-emerald">◈</span>
        <span className="gem-pearl" />
      </div>

      {/* 1. Announcement Bar */}
      {settings.announcement_active !== '0' && displayAnnouncement && (
        <div className="announcement-bar">
          <div className="container">{displayAnnouncement}</div>
        </div>
      )}

      {/* 2. Brand Logo, Navigation, Search & Utility Icons */}
      <header className={`boutique-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container py-2">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-1 gap-sm-2 min-w-0">
              <button
                type="button"
                className="btn btn-sm d-lg-none p-1 border-0 flex-shrink-0"
                style={{ color: 'var(--my-brown)' }}
                aria-label="Toggle Menu"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu size={22} />
              </button>
              <Link to="/" className="text-decoration-none navbar-brand-link min-w-0">
                <BrandLogo height={84} />
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="d-none d-lg-flex align-items-center gap-1">
              <Link
                to="/"
                onClick={() => handleNavClick('home')}
                className={`nav-link-boutique ${isNavItemActive('/') ? 'active' : ''} ${clickedNavKey === 'home' ? 'nav-clicked' : ''}`}
              >
                Home
                <HeaderSparkles />
              </Link>
              <Link
                to="/shop"
                onClick={() => handleNavClick('shop')}
                className={`nav-link-boutique ${isNavItemActive('/shop') ? 'active' : ''} ${clickedNavKey === 'shop' ? 'nav-clicked' : ''}`}
              >
                All Jewels
                <HeaderSparkles />
              </Link>
              {categories.slice(0, 4).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  onClick={() => handleNavClick(cat.slug)}
                  className={`nav-link-boutique ${isNavItemActive('/shop', cat.slug) ? 'active' : ''} ${clickedNavKey === cat.slug ? 'nav-clicked' : ''}`}
                >
                  {cat.name}
                  <HeaderSparkles />
                </Link>
              ))}
              <Link
                to="/about"
                onClick={() => handleNavClick('about')}
                className={`nav-link-boutique ${isNavItemActive('/about') ? 'active' : ''} ${clickedNavKey === 'about' ? 'nav-clicked' : ''}`}
              >
                Our Story
                <HeaderSparkles />
              </Link>
              <Link
                to="/contact"
                onClick={() => handleNavClick('contact')}
                className={`nav-link-boutique ${isNavItemActive('/contact') ? 'active' : ''} ${clickedNavKey === 'contact' ? 'nav-clicked' : ''}`}
              >
                Contact
                <HeaderSparkles />
              </Link>
            </nav>

            {/* Search + Icons */}
            <div className="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
              <form onSubmit={handleSearch} className="d-none d-md-flex align-items-center position-relative">
                <input
                  type="search"
                  className="form-control form-control-sm pe-4"
                  placeholder="Search jewels or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '180px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--my-ivory)',
                    borderColor: 'var(--my-border)',
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-sm position-absolute end-0 border-0 text-muted"
                  aria-label="Search"
                >
                  <Search size={15} />
                </button>
              </form>

              <button
                type="button"
                className="icon-btn-boutique d-md-none"
                aria-label="Search"
                onClick={() => setMobileSearchOpen((v) => !v)}
              >
                <Search size={16} />
              </button>

              <Link
                to={customer ? '/account' : '/login'}
                className="icon-btn-boutique"
                title={customer ? `Hi, ${customer.full_name}` : 'Account / Login'}
              >
                <User size={16} />
                <HeaderSparkles />
              </Link>

              <Link
                to={customer ? '/account?tab=wishlist' : '/login'}
                className="icon-btn-boutique d-none d-sm-inline-flex"
                title="Wishlist"
              >
                <Heart size={16} />
                <HeaderSparkles />
                {wishlistIds.length > 0 && <span className="badge-count">{wishlistIds.length}</span>}
              </Link>

              <button
                type="button"
                className="icon-btn-boutique"
                title="Open Shopping Bag"
                aria-label="Open Shopping Bag"
                onClick={() => setCartDrawerOpen(true)}
              >
                <ShoppingBag size={16} />
                <HeaderSparkles />
                {cart.item_count > 0 && <span className="badge-count">{cart.item_count}</span>}
              </button>
            </div>
          </div>

          {/* Expandable Mobile Search Strip */}
          {mobileSearchOpen && (
            <div className="d-md-none pt-2 pb-1 anim-fade-up">
              <form
                onSubmit={(e) => {
                  handleSearch(e);
                  setMobileSearchOpen(false);
                }}
                className="d-flex gap-2"
              >
                <input
                  type="search"
                  autoFocus
                  className="form-control form-control-sm rounded-pill px-3"
                  placeholder="Search bangles, studs, chains, BA101..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button className="btn btn-gold btn-sm rounded-pill px-3" type="submit">
                  Go
                </button>
              </form>
            </div>
          )}
        </div>
        <div className="jewel-ribbon-bar" />
      </header>

      {/* Animated Slide-In Mobile Drawer */}
      {mobileMenuOpen && (
        <>
          <div className="mobile-drawer-backdrop d-lg-none" onClick={() => setMobileMenuOpen(false)} />
          <aside className="mobile-drawer-panel d-lg-none p-3">
            <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
              <BrandLogo height={48} showTagline={false} />
              <button
                type="button"
                className="icon-btn-boutique"
                aria-label="Close Menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSearch} className="d-flex gap-2 mb-3">
              <input
                type="search"
                className="form-control form-control-sm rounded-pill px-3 bg-white"
                placeholder="Search jewels or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="btn btn-gold btn-sm rounded-pill px-3" type="submit">
                Search
              </button>
            </form>

            <div className="small text-uppercase fw-bold text-muted px-2 mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.12em' }}>
              Collections
            </div>
            <div className="d-flex flex-column gap-1 mb-3">
              <NavLink to="/" end className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>Home</span> <ChevronRight size={16} />
              </NavLink>
              <NavLink to="/shop" className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>All Jewellery</span> <ChevronRight size={16} />
              </NavLink>
              {categories.map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className="mobile-drawer-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{cat.name}</span>
                  <span className="badge bg-white text-dark border">{cat.product_count}</span>
                </NavLink>
              ))}
            </div>

            <div className="small text-uppercase fw-bold text-muted px-2 mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.12em' }}>
              Your Account & Support
            </div>
            <div className="d-flex flex-column gap-1 mb-4">
              <NavLink to={customer ? '/account' : '/login'} className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>{customer ? `My Account (${customer.full_name})` : 'Login / Register'}</span>
                <ChevronRight size={16} />
              </NavLink>
              <NavLink to={customer ? '/account?tab=wishlist' : '/login'} className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>Saved Wishlist</span>
                {wishlistIds.length > 0 && <span className="badge bg-dark">{wishlistIds.length}</span>}
              </NavLink>
              <NavLink to="/about" className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>Our Story</span> <ChevronRight size={16} />
              </NavLink>
              <NavLink to="/contact" className="mobile-drawer-link" onClick={() => setMobileMenuOpen(false)}>
                <span>Contact & Support</span> <ChevronRight size={16} />
              </NavLink>
            </div>

            <div className="mt-auto pt-3 border-top">
              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp_number,
                  'Namaskaram MelliYaal Boutique! I would like to enquire about your jewellery.'
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp-luxury w-100"
              >
                <WhatsAppGlyph size={17} /> Chat on WhatsApp
              </a>
            </div>
          </aside>
        </>
      )}

      {/* Main Content */}
      <main className="flex-grow-1">
        <div key={location.pathname + location.search} className="page-transition-wrap">
          <Outlet />
        </div>
      </main>

      {/* Newsletter Band */}
      <section className="soft-beige-band py-5 no-print">
        <div className="container">
          <div className="row align-items-center justify-content-between g-4">
            <div className="col-lg-6">
              <span className="section-eyebrow">EXCLUSIVE BOUTIQUE CIRCLE</span>
              <h3 className="font-serif-luxury fw-bold mb-1">Receive New Arrival & Festive Previews</h3>
              <p className="text-muted small mb-0">
                Join our newsletter for curated South Indian bridal edits, early coupon drops, and restock alerts.
              </p>
            </div>
            <div className="col-lg-5">
              <form onSubmit={handleNewsletter} className="d-flex gap-2">
                <input
                  type="email"
                  required
                  className="form-control bg-white"
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                />
                <button className="btn btn-brown px-4 text-nowrap" disabled={subscribing} type="submit">
                  {subscribing ? 'Joining...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 18. Footer */}
      <footer className="boutique-footer pt-5 pb-4 no-print">
        <div className="container">
          <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
            <div className="col-lg-4">
              <BrandLogo height={76} />
              <p className="small mt-3 opacity-75">
                {settings.footer_note ||
                  'Curated Indian imitation jewellery crafted with love, elegance, and heritage.'}
              </p>
              <div className="d-flex gap-2 mt-3">
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-light rounded-pill d-inline-flex align-items-center gap-1"
                  >
                    <Instagram size={14} /> {settings.instagram_handle || '@melliyaal.boutique'}
                  </a>
                )}
              </div>
            </div>

            <div className="col-6 col-lg-2">
              <h6 className="text-uppercase small fw-bold mb-3" style={{ color: 'var(--my-gold-light)' }}>
                Collections
              </h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link to="/shop">All Jewellery</Link></li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link to={`/shop?category=${c.slug}`}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-6 col-lg-2">
              <h6 className="text-uppercase small fw-bold mb-3" style={{ color: 'var(--my-gold-light)' }}>
                Boutique Care
              </h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link to="/about">About MelliYaal</Link></li>
                <li><Link to="/delivery-returns">Delivery & Returns</Link></li>
                <li><Link to="/contact">Contact & Support</Link></li>
                <li><Link to="/account">My Orders & Tracking</Link></li>
                <li><Link to="/cart">Shopping Bag</Link></li>
              </ul>
            </div>

            <div className="col-lg-4">
              <h6 className="text-uppercase small fw-bold mb-3" style={{ color: 'var(--my-gold-light)' }}>
                Visit or Reach Us
              </h6>
              <ul className="list-unstyled small d-flex flex-column gap-2 opacity-90">
                {settings.business_address && (
                  <li className="d-flex gap-2">
                    <MapPin size={16} className="flex-shrink-0 mt-1" style={{ color: 'var(--my-gold)' }} />
                    <span>{settings.business_address}</span>
                  </li>
                )}
                {settings.contact_phone && (
                  <li className="d-flex gap-2 align-items-center">
                    <Phone size={15} style={{ color: 'var(--my-gold)' }} />
                    <span>Call: {settings.contact_phone}</span>
                  </li>
                )}
                {waDisplay && (
                  <li className="d-flex gap-2 align-items-center">
                    <WhatsAppGlyph size={15} style={{ color: 'var(--my-gold)' }} />
                    <span>WhatsApp: {waDisplay}</span>
                  </li>
                )}
                {settings.contact_email && (
                  <li className="d-flex gap-2 align-items-center">
                    <Mail size={15} style={{ color: 'var(--my-gold)' }} />
                    <span>{settings.contact_email}</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-3 d-flex flex-column flex-md-row justify-content-between align-items-center small opacity-75 gap-2">
            <span>© {new Date().getFullYear()} MelliYaal Boutique (மெல்லியாழ்). All Rights Reserved.</span>
            <span>ALL JEWELS. ONE PLACE. YOU.</span>
          </div>
        </div>
      </footer>

      <QuickViewModal />
      <CartDrawer />
      <BoutiqueOfferPopup />

      {/* Floating Frosted Mini-Basket Bar (Drag-and-Drop enabled, inspired by VELORA) */}
      {cart.item_count > 0 &&
        !['/cart', '/checkout'].includes(location.pathname) && (
          <div
            className={`floating-basket-bar no-print ${basketDragOver ? 'drop-active' : ''}`}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes('application/x-melliyal-product')) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              setBasketDragOver(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setBasketDragOver(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setBasketDragOver(false);
              const pid = Number(e.dataTransfer.getData('application/x-melliyal-product'));
              if (pid > 0) addToCart(pid, 1, null, true);
            }}
          >
            <div className="d-flex align-items-center gap-2 min-w-0">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                  width: '36px',
                  height: '36px',
                  backgroundColor: 'var(--my-beige-soft)',
                  color: 'var(--my-brown)',
                  border: '1px solid var(--my-gold)',
                }}
              >
                <ShoppingBag size={16} />
              </div>
              <div className="lh-sm min-w-0">
                <div className="small fw-bold text-truncate">
                  {cart.item_count} {cart.item_count === 1 ? 'Jewel' : 'Jewels'} in Bag
                </div>
                <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                  Subtotal: <strong>{formatINR(cart.subtotal)}</strong>
                </div>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2 flex-shrink-0">
              <button
                type="button"
                className="btn btn-gold btn-sm px-3"
                onClick={() => setCartDrawerOpen(true)}
              >
                Open Bag
              </button>
            </div>
          </div>
        )}

      {/* Luxury WhatsApp Concierge Widget */}
      <WhatsAppConcierge />
    </div>
  );
}
