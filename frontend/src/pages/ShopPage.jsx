import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import Reveal from '../components/Reveal';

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

  return (
    <div className="container py-4 py-lg-5">
      <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-3">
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
