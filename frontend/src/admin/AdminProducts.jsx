import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, ToggleLeft, ToggleRight, Trash2, Upload } from 'lucide-react';
import api, { compressImageForUpload, formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

const DEFAULT_FORM = {
  id: null,
  category_id: '',
  product_code: '',
  name: '',
  description: '',
  material: '',
  finish: '',
  design_details: '',
  size_info: '',
  purchase_price: '',
  selling_price: '',
  original_price: '',
  discount_percent: '',
  stock_quantity: '10',
  low_stock_threshold: '5',
  is_new_arrival: false,
  is_best_seller: false,
  is_featured: false,
  is_trending: false,
  is_active: true,
  variants: [],
  existing_images: [],
  remove_image_ids: [],
};

export default function AdminProducts() {
  const { refreshCategories, showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, total_pages: 1 });
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [allowCodeEdit, setAllowCodeEdit] = useState(false);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/categories');
      setCategories(res.data?.data || []);
    } catch {
      // ignore
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (catFilter) params.set('category_id', catFilter);
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await api.get(`/api/admin/products?${params.toString()}`);
      setProducts(res.data?.data || []);
      setMeta(res.data?.meta || { total: 0, page: 1, total_pages: 1 });
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search, catFilter, page]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const fetchNextCodeForCategory = async (categoryId) => {
    if (!categoryId) return;
    try {
      const res = await api.get(`/api/admin/products/next-code?category_id=${categoryId}`);
      const nextCode = res.data?.data?.product_code || '';
      setForm((prev) => ({ ...prev, product_code: nextCode }));
    } catch {
      // ignore
    }
  };

  const openCreateModal = async () => {
    const firstCatId = categories[0]?.id ? String(categories[0].id) : '';
    setForm({ ...DEFAULT_FORM, category_id: firstCatId });
    setAllowCodeEdit(false);
    setFiles([]);
    setModalOpen(true);
    if (firstCatId) {
      await fetchNextCodeForCategory(firstCatId);
    }
  };

  const openEditModal = (p) => {
    setForm({
      id: p.id,
      category_id: String(p.category_id),
      product_code: p.product_code,
      name: p.name,
      description: p.description || '',
      material: p.material || '',
      finish: p.finish || '',
      design_details: p.design_details || '',
      size_info: p.size_info || '',
      purchase_price: String(p.purchase_price ?? ''),
      selling_price: String(p.selling_price ?? ''),
      original_price: p.original_price !== null ? String(p.original_price) : '',
      discount_percent: String(p.discount_percent ?? ''),
      stock_quantity: String(p.stock_quantity ?? 0),
      low_stock_threshold: String(p.low_stock_threshold ?? 5),
      is_new_arrival: Number(p.is_new_arrival) === 1,
      is_best_seller: Number(p.is_best_seller) === 1,
      is_featured: Number(p.is_featured) === 1,
      is_trending: Number(p.is_trending) === 1,
      is_active: Number(p.is_active) === 1,
      variants: p.variants || [],
      existing_images: p.images || [],
      remove_image_ids: [],
    });
    setAllowCodeEdit(false);
    setFiles([]);
    setModalOpen(true);
  };

  const handleCategoryChange = async (newCatId) => {
    setForm((prev) => ({ ...prev, category_id: newCatId }));
    if (!form.id && newCatId) {
      await fetchNextCodeForCategory(newCatId);
    }
  };

  const addBanglePresetSizes = () => {
    setForm((prev) => ({
      ...prev,
      size_info: '2.2, 2.4, 2.6, 2.8',
      variants: [
        { variant_type: 'Size', variant_value: '2.2', stock_quantity: 5 },
        { variant_type: 'Size', variant_value: '2.4', stock_quantity: 8 },
        { variant_type: 'Size', variant_value: '2.6', stock_quantity: 8 },
        { variant_type: 'Size', variant_value: '2.8', stock_quantity: 5 },
      ],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('category_id', form.category_id);
      if (allowCodeEdit || form.id) {
        fd.append('product_code', form.product_code.trim().toUpperCase());
      }
      fd.append('name', form.name);
      fd.append('description', form.description);
      fd.append('material', form.material);
      fd.append('finish', form.finish);
      fd.append('design_details', form.design_details);
      fd.append('size_info', form.size_info);
      fd.append('purchase_price', form.purchase_price || '0');
      fd.append('selling_price', form.selling_price);
      fd.append('original_price', form.original_price);
      fd.append('discount_percent', form.discount_percent || '0');
      fd.append('stock_quantity', form.stock_quantity || '0');
      fd.append('low_stock_threshold', form.low_stock_threshold || '5');
      fd.append('is_new_arrival', form.is_new_arrival ? '1' : '0');
      fd.append('is_best_seller', form.is_best_seller ? '1' : '0');
      fd.append('is_featured', form.is_featured ? '1' : '0');
      fd.append('is_trending', form.is_trending ? '1' : '0');
      fd.append('is_active', form.is_active ? '1' : '0');
      fd.append('variants', JSON.stringify(form.variants));
      if (form.remove_image_ids.length > 0) {
        fd.append('remove_image_ids', JSON.stringify(form.remove_image_ids));
      }
      const preparedFiles = await Promise.all(Array.from(files).map((f) => compressImageForUpload(f)));
      preparedFiles.forEach((f) => fd.append('images[]', f));

      if (form.id) {
        await api.post(`/api/admin/products/${form.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Product updated successfully!');
      } else {
        const res = await api.post('/api/admin/products', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast(`Product ${res.data?.data?.product_code || ''} added!`);
      }

      setModalOpen(false);
      loadProducts();
      refreshCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to save product.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      const res = await api.patch(`/api/admin/products/${id}/toggle`);
      showToast(res.data?.message || 'Status updated');
      loadProducts();
      refreshCategories();
    } catch {
      showToast('Failed to toggle product status.', 'danger');
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}" (${p.product_code})? Its product code will remain permanently retired.`)) {
      return;
    }
    try {
      const res = await api.delete(`/api/admin/products/${p.id}`);
      showToast(res.data?.message || 'Product deleted');
      loadProducts();
      refreshCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete product.', 'danger');
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Product Management</h2>
          <p className="small text-muted mb-0">
            Auto-generates unique category codes (BA101, ST101, CH101, HC101) safely without reusing deleted codes.
          </p>
        </div>
        <button type="button" className="btn btn-gold d-flex align-items-center gap-2" onClick={openCreateModal}>
          <Plus size={17} /> Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="boutique-panel p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by product name or code (e.g. BA101)..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-select-sm"
              value={catFilter}
              onChange={(e) => {
                setCatFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code_prefix})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3 text-md-end small text-muted">
            Total: <strong>{meta.total}</strong> products
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="boutique-panel p-3">
        <div className="table-responsive">
          <table className="table align-middle small mb-0">
            <thead>
              <tr>
                <th>Image</th>
                <th>Product Code</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Selling Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-4 text-muted">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-4 text-muted">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <img
                        src={resolveMediaUrl(p.primary_image)}
                        alt={p.name}
                        className="rounded border"
                        style={{ width: '48px', height: '48px', objectFit: 'cover' }}
                      />
                    </td>
                    <td>
                      <span className="product-code-pill">{p.product_code}</span>
                    </td>
                    <td>
                      <div className="fw-semibold">{p.name}</div>
                      <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                        {Number(p.is_new_arrival) === 1 && <span className="me-2">★ New</span>}
                        {Number(p.is_best_seller) === 1 && <span className="me-2">★ Best Seller</span>}
                        {Number(p.is_featured) === 1 && <span>★ Featured</span>}
                      </div>
                    </td>
                    <td>{p.category_name}</td>
                    <td>
                      <div className="fw-bold">{formatINR(p.selling_price)}</div>
                      {p.original_price && (
                        <div className="text-muted text-decoration-line-through" style={{ fontSize: '0.72rem' }}>
                          {formatINR(p.original_price)}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          Number(p.stock_quantity) === 0
                            ? 'bg-danger-subtle text-danger'
                            : Number(p.stock_quantity) <= Number(p.low_stock_threshold)
                            ? 'bg-warning-subtle text-dark'
                            : 'bg-success-subtle text-success'
                        }`}
                      >
                        {p.stock_quantity} in stock
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm border-0 p-0 d-inline-flex align-items-center gap-1"
                        onClick={() => handleToggleStatus(p.id)}
                      >
                        {Number(p.is_active) === 1 ? (
                          <span className="text-success fw-semibold d-flex align-items-center gap-1">
                            <ToggleRight size={20} /> Active
                          </span>
                        ) : (
                          <span className="text-muted d-flex align-items-center gap-1">
                            <ToggleLeft size={20} /> Inactive
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-brown me-1"
                        onClick={() => openEditModal(p)}
                        title="Edit"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(p)}
                        title="Delete Safely"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta.total_pages > 1 && (
          <div className="d-flex justify-content-center gap-2 mt-3">
            {Array.from({ length: meta.total_pages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`btn btn-sm ${page === idx + 1 ? 'btn-brown' : 'btn-outline-brown'}`}
                onClick={() => setPage(idx + 1)}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1080 }}
          onClick={() => setModalOpen(false)}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header" style={{ backgroundColor: 'var(--my-ivory)' }}>
                <h5 className="modal-title font-serif-luxury fw-bold">
                  {form.id ? `Edit Product (${form.product_code})` : 'Add New Jewellery Product'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>

              <form onSubmit={handleSave} className="modal-body">
                <div className="row g-3">
                  {/* Category & Auto Code */}
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Category *</label>
                    <select
                      required
                      className="form-select"
                      value={form.category_id}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (Prefix: {c.code_prefix})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label small fw-semibold mb-0">
                        Auto-Generated Product Code
                      </label>
                      <div className="form-check form-switch mb-0">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="editCodeSwitch"
                          checked={allowCodeEdit}
                          onChange={(e) => setAllowCodeEdit(e.target.checked)}
                        />
                        <label className="form-check-label small text-muted" htmlFor="editCodeSwitch">
                          Edit manually
                        </label>
                      </div>
                    </div>
                    <input
                      type="text"
                      className="form-control fw-bold text-uppercase"
                      readOnly={!allowCodeEdit}
                      style={!allowCodeEdit ? { backgroundColor: 'var(--my-beige-soft)' } : {}}
                      value={form.product_code}
                      onChange={(e) => setForm({ ...form, product_code: e.target.value.toUpperCase() })}
                    />
                    <div className="form-text">
                      Unique per item. Concurrency-safe; deleted codes are never reused.
                    </div>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">Product Name *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="e.g. Kemp Lakshmi Temple Bangles"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      rows={3}
                      className="form-control"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>

                  {/* Pricing */}
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Purchase Price (Admin Only ₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={form.purchase_price}
                      onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Selling Price (₹) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      className="form-control"
                      value={form.selling_price}
                      onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Original / MRP Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={form.original_price}
                      onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="95"
                      className="form-control"
                      placeholder="Auto from MRP"
                      value={form.discount_percent}
                      onChange={(e) => setForm({ ...form, discount_percent: e.target.value })}
                    />
                  </div>

                  {/* Stock & Material */}
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Available Stock *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="form-control"
                      value={form.stock_quantity}
                      onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-semibold">Low Stock Threshold</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={form.low_stock_threshold}
                      onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">Material</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Copper Alloy & Kemp"
                      value={form.material}
                      onChange={(e) => setForm({ ...form, material: e.target.value })}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold">Finish</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Antique Matte Gold"
                      value={form.finish}
                      onChange={(e) => setForm({ ...form, finish: e.target.value })}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Design Details</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.design_details}
                      onChange={(e) => setForm({ ...form, design_details: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Size / Dimensions Info</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 2.2, 2.4, 2.6, 2.8 or Length: 24 Inches"
                      value={form.size_info}
                      onChange={(e) => setForm({ ...form, size_info: e.target.value })}
                    />
                  </div>

                  {/* Bangle Size Variants */}
                  <div className="col-12">
                    <div className="p-3 rounded border bg-light">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="small fw-bold">Product Sizes / Variants (Optional — Ideal for Bangles)</span>
                        <div className="d-flex gap-2">
                          <button type="button" className="btn btn-outline-brown btn-sm" onClick={addBanglePresetSizes}>
                            + Preset Bangle Sizes (2.2–2.8)
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                variants: [...prev.variants, { variant_type: 'Size', variant_value: '', stock_quantity: 5 }],
                              }))
                            }
                          >
                            + Add Row
                          </button>
                        </div>
                      </div>
                      {form.variants.map((v, idx) => (
                        <div key={idx} className="row g-2 mb-2 align-items-center">
                          <div className="col-4">
                            <input
                              className="form-control form-control-sm"
                              placeholder="Type (Size)"
                              value={v.variant_type}
                              onChange={(e) => {
                                const next = [...form.variants];
                                next[idx].variant_type = e.target.value;
                                setForm({ ...form, variants: next });
                              }}
                            />
                          </div>
                          <div className="col-4">
                            <input
                              className="form-control form-control-sm"
                              placeholder="Value (2.4)"
                              value={v.variant_value}
                              onChange={(e) => {
                                const next = [...form.variants];
                                next[idx].variant_value = e.target.value;
                                setForm({ ...form, variants: next });
                              }}
                            />
                          </div>
                          <div className="col-3">
                            <input
                              type="number"
                              min="0"
                              className="form-control form-control-sm"
                              placeholder="Stock"
                              value={v.stock_quantity}
                              onChange={(e) => {
                                const next = [...form.variants];
                                next[idx].stock_quantity = Number(e.target.value);
                                setForm({ ...form, variants: next });
                              }}
                            />
                          </div>
                          <div className="col-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  variants: form.variants.filter((_, i) => i !== idx),
                                })
                              }
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Images Upload */}
                  <div className="col-12">
                    <label className="form-label small fw-semibold d-flex align-items-center gap-2">
                      <Upload size={15} /> Upload Multiple Product Images (JPG, PNG, WEBP up to 5MB)
                    </label>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="form-control"
                      onChange={(e) => setFiles(e.target.files)}
                    />
                    {form.existing_images.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mt-2">
                        {form.existing_images.map((img) => {
                          const markedRemove = form.remove_image_ids.includes(img.id);
                          return (
                            <div key={img.id} className="position-relative border rounded p-1 bg-white">
                              <img
                                src={resolveMediaUrl(img.image_url)}
                                alt=""
                                style={{
                                  width: '68px',
                                  height: '68px',
                                  objectFit: 'cover',
                                  opacity: markedRemove ? 0.35 : 1,
                                }}
                              />
                              <button
                                type="button"
                                className="btn btn-danger btn-sm position-absolute top-0 end-0 py-0 px-1"
                                style={{ fontSize: '0.65rem' }}
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    remove_image_ids: markedRemove
                                      ? prev.remove_image_ids.filter((id) => id !== img.id)
                                      : [...prev.remove_image_ids, img.id],
                                  }))
                                }
                              >
                                {markedRemove ? 'Undo' : '×'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Flags */}
                  <div className="col-12 d-flex flex-wrap gap-4 pt-2 border-top">
                    {[
                      { key: 'is_new_arrival', label: 'Mark as New Arrival' },
                      { key: 'is_best_seller', label: 'Mark as Best Seller' },
                      { key: 'is_featured', label: 'Mark as Featured Product' },
                      { key: 'is_trending', label: 'Mark as Trending' },
                      { key: 'is_active', label: 'Active in Storefront' },
                    ].map((flag) => (
                      <div key={flag.key} className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`flag_${flag.key}`}
                          checked={!!form[flag.key]}
                          onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                        />
                        <label className="form-check-label small" htmlFor={`flag_${flag.key}`}>
                          {flag.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="modal-footer mt-3 px-0 pb-0">
                  <button type="button" className="btn btn-light" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold px-4" disabled={saving}>
                    {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
