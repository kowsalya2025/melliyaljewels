import React, { useEffect, useState } from 'react';
import { Edit3, Eye, Plus, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import api, { compressImageForUpload, formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminCategories() {
  const { refreshCategories, showToast } = useStore();
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    name: '',
    code_prefix: '',
    description: '',
    sort_order: 0,
    is_active: true,
    image_url: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [categoryProducts, setCategoryProducts] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/api/admin/categories');
      setCategories(res.data?.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (cat = null) => {
    if (cat) {
      setForm({
        id: cat.id,
        name: cat.name,
        code_prefix: cat.code_prefix,
        description: cat.description || '',
        sort_order: cat.sort_order || 0,
        is_active: Number(cat.is_active) === 1,
        image_url: cat.image_url || '',
      });
    } else {
      setForm({ id: null, name: '', code_prefix: '', description: '', sort_order: 0, is_active: true, image_url: '' });
    }
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('code_prefix', form.code_prefix.toUpperCase());
      fd.append('description', form.description);
      fd.append('sort_order', String(form.sort_order || 0));
      fd.append('is_active', form.is_active ? '1' : '0');
      if (form.image_url) fd.append('image_url', form.image_url);
      if (imageFile) {
        const prepared = await compressImageForUpload(imageFile);
        fd.append('image', prepared);
      }

      if (form.id) {
        await api.post(`/api/admin/categories/${form.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Category updated');
      } else {
        await api.post('/api/admin/categories', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Category created');
      }
      setModalOpen(false);
      load();
      refreshCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save category', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = async (id) => {
    try {
      const res = await api.patch(`/api/admin/categories/${id}/toggle`);
      showToast(res.data?.message || 'Updated');
      load();
      refreshCategories();
    } catch {
      showToast('Failed to update status', 'danger');
    }
  };

  const deleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const res = await api.delete(`/api/admin/categories/${cat.id}`);
      showToast(res.data?.message || 'Deleted');
      load();
      refreshCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete category', 'danger');
    }
  };

  const viewProductsInCategory = async (cat) => {
    try {
      const res = await api.get(`/api/admin/products?category_id=${cat.id}&limit=50`);
      setCategoryProducts({ category: cat, items: res.data?.data || [] });
    } catch {
      showToast('Unable to load category products', 'danger');
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Category Management</h2>
          <p className="small text-muted mb-0">Manage jewellery categories, prefixes (BA, ST, CH, HC), and visibility.</p>
        </div>
        <button type="button" className="btn btn-gold d-flex align-items-center gap-2" onClick={() => openModal()}>
          <Plus size={17} /> Add Category
        </button>
      </div>

      <div className="row g-4">
        {categories.map((cat) => (
          <div key={cat.id} className="col-md-6 col-xl-3">
            <div className="boutique-panel overflow-hidden h-100 d-flex flex-column">
              <div style={{ aspectRatio: '4 / 3', backgroundColor: 'var(--my-ivory)', overflow: 'hidden' }}>
                <img
                  src={resolveMediaUrl(cat.image_url)}
                  alt={cat.name}
                  className="w-100 h-100"
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div className="p-3 d-flex flex-column flex-grow-1">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="product-code-pill">Prefix: {cat.code_prefix}</span>
                  <button
                    type="button"
                    className="btn btn-sm border-0 p-0"
                    onClick={() => toggleCategory(cat.id)}
                  >
                    {Number(cat.is_active) === 1 ? (
                      <span className="text-success small fw-semibold d-flex align-items-center gap-1">
                        <ToggleRight size={18} /> Active
                      </span>
                    ) : (
                      <span className="text-muted small d-flex align-items-center gap-1">
                        <ToggleLeft size={18} /> Inactive
                      </span>
                    )}
                  </button>
                </div>

                <h5 className="font-serif-luxury fw-bold mb-1">{cat.name}</h5>
                <p className="small text-muted mb-2 flex-grow-1">{cat.description}</p>
                <div className="small fw-semibold mb-3">
                  {cat.total_products} products • Next code: {cat.code_prefix}{Number(cat.last_code_number || 100) + 1}
                </div>

                <div className="d-flex gap-1">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-brown flex-grow-1"
                    onClick={() => viewProductsInCategory(cat)}
                  >
                    <Eye size={14} className="me-1" /> Products
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-brown" onClick={() => openModal(cat)}>
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteCategory(cat)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Category Products Drawer/Panel */}
      {categoryProducts && (
        <div className="boutique-panel p-4 mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="font-serif-luxury fw-bold mb-0">
              Products in {categoryProducts.category.name} ({categoryProducts.items.length})
            </h5>
            <button type="button" className="btn btn-sm btn-light" onClick={() => setCategoryProducts(null)}>
              Close
            </button>
          </div>
          <div className="table-responsive">
            <table className="table table-sm align-middle small mb-0">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {categoryProducts.items.map((p) => (
                  <tr key={p.id}>
                    <td><span className="product-code-pill">{p.product_code}</span></td>
                    <td>{p.name}</td>
                    <td>{formatINR(p.selling_price)}</td>
                    <td>{p.stock_quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080 }}
          onClick={() => setModalOpen(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-serif-luxury fw-bold">
                  {form.id ? 'Edit Category' : 'Add Category'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Category Name *</label>
                    <input
                      required
                      className="form-control"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Product Code Prefix *</label>
                      <input
                        required
                        maxLength={6}
                        className="form-control text-uppercase"
                        placeholder="e.g. BA, ST, CH, HC"
                        value={form.code_prefix}
                        onChange={(e) => setForm({ ...form, code_prefix: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Display Order</label>
                      <input
                        type="number"
                        className="form-control"
                        value={form.sort_order}
                        onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      rows={2}
                      className="form-control"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Category Image</label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="form-control"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="catActive"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    <label className="form-check-label small" htmlFor="catActive">
                      Active on Storefront
                    </label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Category'}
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
