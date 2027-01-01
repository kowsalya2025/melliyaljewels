import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, X } from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import Reveal from '../components/Reveal';
import SeoHead from '../components/SeoHead';

export default function ShopPage() {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);

  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const newArrival = searchParams.get('new_arrival') === '1';
  const bestSeller = searchParams.get('best_seller') === '1';
  const featured = searchParams.get('featured') === '1';
  const trending = searchParams.get('trending') === '1';
  const inStock = searchParams.get('in_stock') === '1';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Live debounced search for easy typing without needing to press Enter
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed === '') {
        next.delete('search');
      } else {
        next.set('search', trimmed);
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category) params.set('category', category);
        if (search) params.set('search', search);
        if (sort) params.set('sort', sort);
        if (minPrice) params.set('min_price', minPrice);
        if (maxPrice) params.set('max_price', maxPrice);
        if (newArrival) params.set('new_arrival', '1');
        if (bestSeller) params.set('best_seller', '1');
        if (featured) params.set('featured', '1');
        if (trending) params.set('trending', '1');
        if (inStock) params.set('in_stock', '1');
        params.set('page', String(page));
        params.set('limit', '12');

        const res = await api.get(`/api/products?${params.toString()}`);
        if (!active) return;
        setProducts(res.data?.data || []);
        setMeta(res.data?.meta || { total: 0, page: 1, total_pages: 1 });
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [category, search, sort, minPrice, maxPrice, newArrival, bestSeller, featured, trending, inStock, page]);

  const updateFilter = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val === '' || val === false || val === null) {
      next.delete(key);
    } else {
      next.set(key, val === true ? '1' : String(val));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const activeCatName = category
    ? categories.find((c) => c.slug === category)?.name || 'Collection'
    : 'All Bangles & Jewellery';

  const applyQuickBudget = (min, max) => {
    const next = new URLSearchParams(searchParams);
    if (min) next.set('min_price', String(min));
    else next.delete('min_price');
    if (max) next.set('max_price', String(max));
    else next.delete('max_price');
    next.delete('page');
    setSearchParams(next);
  };

  return (
    <div className="container py-4 py-lg-5">
      <SeoHead
        title={search ? `Search: ${search}` : activeCatName}
        description={`Browse ${activeCatName} at MelliYaal Boutique (மெல்லியாழ்). Filter AD stone bangles, Kemp designs & antique finishes by price, stock, and size (2.2–2.8).`}
        path="/shop"
      />
      <div className="d-flex flex-wrap justify-content-between align-items-end mb-3 gap-3">
        <div>
          <span className="section-eyebrow">MELLIYAAL BOUTIQUE CATALOG</span>
          <h1 className="font-serif-luxury fw-bold mb-1">
            {category
              ? categories.find((c) => c.slug === category)?.name || 'Collection'
              : 'All Jewellery'}
          </h1>
          <p className="small text-muted mb-0">
            Showing {products.length} of {meta.total} curated pieces
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <label className="small text-muted text-nowrap">Sort by:</label>
          <select
            className="form-select form-select-sm"
            style={{ width: '190px' }}
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Best Sellers</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Always-Visible Instant Search + 1-Tap Quick-Find Chips */}
      <div className="boutique-panel p-3 mb-3">
        <div className="row g-2 align-items-center mb-2">
          <div className="col-md-6">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Type bangle name, code (BA101), Kemp, AD stone, Dual Tone..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput('');
                    updateFilter('search', '');
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="col-md-6 text-md-end small text-muted">
            Tip: Try searching by product code like <strong>BA101</strong> or finish like <strong>AD Stone</strong>
          </div>
        </div>

        <div className="shop-quick-chips">
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${!search && !minPrice && !maxPrice && !inStock && !newArrival && !bestSeller && !category ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={resetFilters}
          >
            All Designs
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${maxPrice === '500' && !minPrice ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => (maxPrice === '500' && !minPrice ? applyQuickBudget('', '') : applyQuickBudget('', 500))}
          >
            Under ₹500
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${minPrice === '500' && maxPrice === '1000' ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => (minPrice === '500' && maxPrice === '1000' ? applyQuickBudget('', '') : applyQuickBudget(500, 1000))}
          >
            ₹500 – ₹1000
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${inStock ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => updateFilter('in_stock', !inStock)}
          >
            In Stock Only
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${newArrival ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => updateFilter('new_arrival', !newArrival)}
          >
            New Arrivals
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill text-nowrap ${bestSeller ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => updateFilter('best_seller', !bestSeller)}
          >
            Best Sellers
          </button>
          {['Kemp', 'AD', 'Dual', 'Bridal'].map((kw) => (
            <button
              key={kw}
              type="button"
              className={`btn btn-sm rounded-pill text-nowrap ${search.toLowerCase() === kw.toLowerCase() ? 'btn-brown' : 'btn-outline-brown'}`}
              onClick={() => {
                const nextVal = search.toLowerCase() === kw.toLowerCase() ? '' : kw;
                setSearchInput(nextVal);
                updateFilter('search', nextVal);
              }}
            >
              {kw === 'AD' ? 'AD Stone' : kw === 'Dual' ? 'Dual Tone' : kw}
            </button>
          ))}
        </div>
      </div>

      <div className="d-lg-none mb-3">
        <button
          type="button"
          className="btn btn-outline-brown btn-sm w-100 d-flex align-items-center justify-content-between px-3 py-2"
          aria-expanded={mobileFiltersOpen}
          onClick={() => setMobileFiltersOpen((v) => !v)}
        >
          <span className="d-inline-flex align-items-center gap-2 fw-semibold">
            <Filter size={15} /> {mobileFiltersOpen ? 'Hide Filters & Categories' : 'Filter & Search Jewellery'}
          </span>
          <span>{mobileFiltersOpen ? '−' : '+'}</span>
        </button>
      </div>

      <div className="row g-4">
        {/* Sidebar Filters (collapsed by default on mobile so bangles display first) */}
        <aside className={`col-lg-3 ${mobileFiltersOpen ? 'd-block' : 'd-none d-lg-block'}`}>
          <div className="boutique-panel p-3 p-md-4 sticky-lg-top" style={{ top: '92px' }}>
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
              <span className="fw-bold d-flex align-items-center gap-2">
                <Filter size={16} /> Filters
              </span>
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none p-0 text-muted d-flex align-items-center gap-1"
                onClick={resetFilters}
              >
                <RotateCcw size={13} /> Reset
              </button>
            </div>

            {/* Search */}
            <form
              className="mb-3"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilter('search', searchInput.trim());
              }}
            >
              <label className="small fw-semibold mb-1">Search Name or Code</label>
              <div className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Kemp, BA101"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button className="btn btn-brown" type="submit">
                  <Search size={14} />
                </button>
              </div>
            </form>

            {/* Categories */}
            <div className="mb-3">
              <label className="small fw-semibold mb-2 d-block">Category</label>
              <div className="d-flex flex-column gap-1">
                <button
                  type="button"
                  onClick={() => updateFilter('category', '')}
                  className={`btn btn-sm text-start ${
                    category === '' ? 'btn-brown' : 'btn-light'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => updateFilter('category', cat.slug)}
                    className={`btn btn-sm text-start d-flex justify-content-between align-items-center ${
                      category === cat.slug ? 'btn-brown' : 'btn-light'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="badge bg-secondary-subtle text-dark">{cat.product_count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="mb-3">
              <label className="small fw-semibold mb-1 d-block">Price Range (₹)</label>
              <div className="row g-2">
                <div className="col-6">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={(e) => updateFilter('min_price', e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={(e) => updateFilter('max_price', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Quick Collection Flags */}
            <div className="d-flex flex-column gap-2 pt-2 border-top">
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="chkNew"
                  checked={newArrival}
                  onChange={(e) => updateFilter('new_arrival', e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="chkNew">
                  New Arrivals Only
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="chkBest"
                  checked={bestSeller}
                  onChange={(e) => updateFilter('best_seller', e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="chkBest">
                  Best Sellers Only
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="chkStock"
                  checked={inStock}
                  onChange={(e) => updateFilter('in_stock', e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="chkStock">
                  In Stock Available Only
                </label>
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="col-lg-9">
          {loading ? (
            <div className="boutique-panel p-5 text-center text-muted">
              <div className="spinner-border spinner-border-sm me-2" /> Loading jewellery collection...
            </div>
          ) : products.length === 0 ? (
            <div className="boutique-panel p-5 text-center">
              <h4 className="font-serif-luxury fw-bold mb-2">No Pieces Matched Your Selection</h4>
              <p className="small text-muted mb-3">
                Try clearing some filters or browsing all MelliYaal Boutique categories.
              </p>
              <button type="button" className="btn btn-gold btn-sm px-4" onClick={resetFilters}>
                Show All Jewellery
              </button>
            </div>
          ) : (
            <>
              <div className="row g-3 g-md-4">
                {products.map((p, idx) => (
                  <div key={p.id} className="col-6 col-md-4">
                    <Reveal delay={(idx % 3) * 70} className="h-100">
                      <ProductCard product={p} />
                    </Reveal>
                  </div>
                ))}
              </div>

              {meta.total_pages > 1 && (
                <div className="d-flex justify-content-center gap-2 mt-4">
                  {Array.from({ length: meta.total_pages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => updateFilter('page', idx + 1)}
                      className={`btn btn-sm ${
                        page === idx + 1 ? 'btn-brown' : 'btn-outline-brown'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
