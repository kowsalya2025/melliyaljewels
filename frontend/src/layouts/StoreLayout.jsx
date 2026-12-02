import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Heart,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import QuickViewModal from '../components/QuickViewModal';
import { useStore } from '../context/StoreContext';
import api, { buildWhatsAppUrl } from '../services/api';

export default function StoreLayout() {
  const { siteConfig, categories, cart, wishlistIds, customer, showToast } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const navigate = useNavigate();

  const settings = siteConfig?.settings || {};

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
      {/* 1. Announcement Bar */}
      {settings.announcement_active !== '0' && settings.announcement_text && (
        <div className="announcement-bar">
          <div className="container">{settings.announcement_text}</div>
        </div>
      )}

      {/* 2. Brand Logo, Navigation, Search & Utility Icons */}
      <header className="boutique-header">
        <div className="container py-2">
          <div className="d-flex align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm d-lg-none p-1 border-0"
                aria-label="Toggle Menu"
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <Link to="/" className="text-decoration-none navbar-brand-link">
                <BrandLogo height={84} />
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="d-none d-lg-flex align-items-center gap-1">
              <NavLink to="/" end className="nav-link-boutique">
                Home
              </NavLink>
              <NavLink to="/shop" className="nav-link-boutique">
                All Jewels
              </NavLink>
              {categories.slice(0, 4).map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className="nav-link-boutique"
                >
                  {cat.name}
                </NavLink>
              ))}
              <NavLink to="/about" className="nav-link-boutique">
                Our Story
              </NavLink>
              <NavLink to="/contact" className="nav-link-boutique">
                Contact
              </NavLink>
            </nav>

            {/* Search + Icons */}
            <div className="d-flex align-items-center gap-2">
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

              <Link
                to={customer ? '/account' : '/login'}
                className="icon-btn-boutique"
                title={customer ? `Hi, ${customer.full_name}` : 'Account / Login'}
              >
                <User size={18} />
              </Link>

              <Link
                to={customer ? '/account?tab=wishlist' : '/login'}
                className="icon-btn-boutique"
                title="Wishlist"
              >
                <Heart size={18} />
                {wishlistIds.length > 0 && <span className="badge-count">{wishlistIds.length}</span>}
              </Link>

              <Link to="/cart" className="icon-btn-boutique" title="Shopping Bag">
                <ShoppingBag size={18} />
                {cart.item_count > 0 && <span className="badge-count">{cart.item_count}</span>}
              </Link>
            </div>
          </div>

          {/* Mobile Search & Drawer */}
          {mobileMenuOpen && (
            <div className="d-lg-none pt-3 pb-2 border-top mt-2">
              <form onSubmit={handleSearch} className="d-flex gap-2 mb-3">
                <input
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Search bangles, studs, chains, BA101..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button className="btn btn-gold btn-sm px-3" type="submit">
                  Search
                </button>
              </form>
              <div className="d-flex flex-column gap-1">
                <NavLink to="/" end className="nav-link-boutique" onClick={() => setMobileMenuOpen(false)}>
                  Home
                </NavLink>
                <NavLink to="/shop" className="nav-link-boutique" onClick={() => setMobileMenuOpen(false)}>
                  All Jewels
                </NavLink>
                {categories.map((cat) => (
                  <NavLink
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="nav-link-boutique"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {cat.name}
                  </NavLink>
                ))}
                <NavLink to="/about" className="nav-link-boutique" onClick={() => setMobileMenuOpen(false)}>
                  Our Story
                </NavLink>
                <NavLink to="/contact" className="nav-link-boutique" onClick={() => setMobileMenuOpen(false)}>
                  Contact
                </NavLink>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow-1">
        <Outlet />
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
              <BrandLogo variant="dark" height={54} />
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
                    <Instagram size={14} /> {settings.instagram_handle || '@melliyalboutique'}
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
                <li><Link to="/about">About MelliYal</Link></li>
                <li><Link to="/contact">Contact & Support</Link></li>
                <li><Link to="/account">My Orders & Tracking</Link></li>
                <li><Link to="/cart">Shopping Bag</Link></li>
                <li><Link to="/admin/login">Owner Portal</Link></li>
              </ul>
            </div>

            <div className="col-lg-4">
              <h6 className="text-uppercase small fw-bold mb-3" style={{ color: 'var(--my-gold-light)' }}>
                Visit or Reach Us
              </h6>
              <ul className="list-unstyled small d-flex flex-column gap-2 opacity-90">
                <li className="d-flex gap-2">
                  <MapPin size={16} className="flex-shrink-0 mt-1" style={{ color: 'var(--my-gold)' }} />
                  <span>{settings.business_address}</span>
                </li>
                <li className="d-flex gap-2 align-items-center">
                  <Phone size={15} style={{ color: 'var(--my-gold)' }} />
                  <span>{settings.contact_phone}</span>
                </li>
                <li className="d-flex gap-2 align-items-center">
                  <Mail size={15} style={{ color: 'var(--my-gold)' }} />
                  <span>{settings.contact_email}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-3 d-flex flex-column flex-md-row justify-content-between align-items-center small opacity-75 gap-2">
            <span>© {new Date().getFullYear()} MelliYal Boutique (மெல்லியல் Boutique). All Rights Reserved.</span>
            <span>ALL JEWELS. ONE PLACE. YOU.</span>
          </div>
        </div>
      </footer>

      <QuickViewModal />

      {/* Floating WhatsApp Enquiry Button */}
      <a
        href={buildWhatsAppUrl(
          settings.whatsapp_number,
          'Namaskaram MelliYal Boutique! I would like to enquire about your jewellery collection.'
        )}
        target="_blank"
        rel="noreferrer"
        className="btn btn-brown rounded-pill shadow-lg position-fixed bottom-0 end-0 m-3 d-inline-flex align-items-center gap-2 px-3 py-2 no-print"
        style={{ zIndex: 1050, border: '1px solid var(--my-gold)' }}
        title="Enquire or Order on WhatsApp"
      >
        <MessageCircle size={18} style={{ color: 'var(--my-gold-light)' }} />
        <span className="small fw-semibold">WhatsApp Enquiry</span>
      </a>
    </div>
  );
}
