import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import BrandLogo from '../components/BrandLogo';
import SeoHead from '../components/SeoHead';

export default function AboutPage() {
  const { siteConfig } = useStore();
  const settings = siteConfig?.settings || {};

  return (
    <div className="container py-5">
      <SeoHead
        title="About Us"
        description="Discover MelliYaal Boutique (மெல்லியாழ்) — South Indian AD stone, Kemp & antique gold imitation bangles crafted with Tamil heritage from Paramathi Velur, Namakkal."
        path="/about"
      />
      <div className="boutique-panel p-4 p-md-5 mx-auto" style={{ maxWidth: '880px' }}>
        <div className="text-center mb-4">
          <BrandLogo height={96} />
          <div className="gold-divider mt-4" />
          <h1 className="font-serif-luxury fw-bold mb-2">
            {settings.about_title || 'Crafted for the Grace Within You'}
          </h1>
        </div>

        <p className="lead fs-6 text-muted text-center mb-4" style={{ lineHeight: 1.8 }}>
          {settings.about_content}
        </p>

        <div className="row g-3 mt-4 text-center">
          <div className="col-md-4">
            <div className="p-3 rounded-3 border" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <h5 className="font-serif-luxury fw-bold">Tamil Heritage</h5>
              <p className="small text-muted mb-0">Inspired by classic temple motifs, Kemp craftsmanship, and timeless elegance.</p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-3 rounded-3 border" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <h5 className="font-serif-luxury fw-bold">Everyday & Bridal</h5>
              <p className="small text-muted mb-0">From minimal everyday bangles to grand bridal Kemp sets in sizes 2.2 to 2.8.</p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-3 rounded-3 border" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <h5 className="font-serif-luxury fw-bold">Trusted Service</h5>
              <p className="small text-muted mb-0">Transparent pricing, quality inspection, and responsive WhatsApp assistance.</p>
            </div>
          </div>
        </div>

        <div className="text-center mt-4 pt-2">
          <Link to="/shop" className="btn btn-gold px-4">
            Explore Our Collections
          </Link>
        </div>
      </div>
    </div>
  );
}
