import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, X } from 'lucide-react';
import api, { formatINR, resolveMediaUrl } from '../services/api';

const QUICK_SEARCHES = [
  { label: 'Kemp', to: '/shop?search=Kemp' },
  { label: 'AD Stone', to: '/shop?search=AD' },
  { label: 'Dual Tone', to: '/shop?search=Dual' },
  { label: 'Bridal', to: '/shop?search=Bridal' },
  { label: 'Under ₹500', to: '/shop?max_price=500' },
  { label: 'BA101', to: '/shop?search=BA101' },
];

export default function SmartSearch({
  variant = 'desktop',
  autoFocus = false,
  onAfterNavigate,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.get(`/api/products?search=${encodeURIComponent(trimmed)}&limit=5`);
        if (active) setResults(res.data?.data || []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const go = (to) => {
    setOpen(false);
    navigate(to);
    if (onAfterNavigate) onAfterNavigate();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    go(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const isMobile = variant === 'mobile';

  return (
    <div ref={wrapRef} className={`smart-search-wrap ${isMobile ? 'w-100' : ''}`}>
      <form onSubmit={handleSubmit} className="position-relative d-flex align-items-center">
        <Search
          size={15}
          className="position-absolute text-muted"
          style={{ left: '12px', pointerEvents: 'none' }}
        />
        <input
          type="search"
          autoFocus={autoFocus}
          className={`form-control form-control-sm smart-search-input ${isMobile ? 'w-100' : ''}`}
          placeholder={isMobile ? 'Search bangles, AD stone, Kemp, BA101...' : 'Search bangles or code...'}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
        />
        {query && (
          <button
            type="button"
            className="btn btn-sm position-absolute border-0 text-muted p-1"
            style={{ right: isMobile ? '48px' : '6px' }}
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
          >
            <X size={14} />
          </button>
        )}
        {isMobile && (
          <button className="btn btn-gold btn-sm rounded-pill px-3 ms-2 flex-shrink-0" type="submit">
            Go
          </button>
        )}
      </form>

      {open && (
        <div className="smart-search-dropdown" role="listbox" aria-label="Search suggestions">
          {query.trim() === '' ? (
            <div className="p-3">
              <div className="d-flex align-items-center gap-1 mb-2 small fw-semibold" style={{ color: 'var(--my-gold-dark)' }}>
                <Sparkles size={13} /> Popular Searches
              </div>
              <div className="d-flex flex-wrap gap-1">
                {QUICK_SEARCHES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="btn btn-sm btn-outline-brown rounded-pill px-2 py-1"
                    style={{ fontSize: '0.76rem' }}
                    onClick={() => {
                      setQuery(item.label.startsWith('Under') ? '' : item.label);
                      go(item.to);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : loading ? (
            <div className="p-3 small text-muted text-center">Searching MelliYaal jewels...</div>
          ) : results.length === 0 ? (
            <div className="p-3 small text-center">
              <div className="text-muted mb-2">No exact matches for &ldquo;{query.trim()}&rdquo;</div>
              <button
                type="button"
                className="btn btn-outline-brown btn-sm"
                onClick={() => go('/shop')}
              >
                Browse All Bangles
              </button>
            </div>
          ) : (
            <div className="py-1">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="smart-search-item"
                  onClick={() => go(`/product/${item.slug || item.id}`)}
                >
                  <img
                    src={resolveMediaUrl(item.primary_image || item.images?.[0]?.image_url)}
                    alt={item.name}
                    className="smart-search-thumb"
                  />
                  <div className="min-w-0 flex-grow-1 text-start">
                    <div className="d-flex align-items-center gap-2">
                      <span className="product-code-pill" style={{ fontSize: '0.68rem' }}>
                        {item.product_code}
                      </span>
                      <span className="small fw-bold" style={{ color: 'var(--my-brown)' }}>
                        {formatINR(item.selling_price)}
                      </span>
                    </div>
                    <div className="small fw-semibold text-truncate">{item.name}</div>
                  </div>
                </button>
              ))}
              <button
                type="button"
                className="smart-search-footer"
                onClick={() => go(`/shop?search=${encodeURIComponent(query.trim())}`)}
              >
                <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
