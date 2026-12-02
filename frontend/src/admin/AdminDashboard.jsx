import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, FolderTree, Gem, IndianRupee, ShoppingCart, Users, XCircle } from 'lucide-react';
import api, { formatINR, resolveMediaUrl } from '../services/api';

function MiniBarChart({ data, valueKey = 'revenue', labelKey = 'label', color = '#C5A253' }) {
  if (!data || data.length === 0) {
    return <div className="small text-muted py-4 text-center">No sales records yet for this period.</div>;
  }
  const max = Math.max(...data.map((d) => Number(d[valueKey] || 0)), 1);

  return (
    <div className="d-flex align-items-end gap-2 pt-3" style={{ height: '185px' }}>
      {data.map((d, i) => {
        const val = Number(d[valueKey] || 0);
        const pct = Math.max(8, Math.round((val / max) * 100));
        return (
          <div key={i} className="flex-grow-1 d-flex flex-column align-items-center h-100 justify-content-end">
            <div className="text-muted mb-1" style={{ fontSize: '0.68rem' }}>
              {formatINR(val)}
            </div>
            <div
              className="w-100 rounded-top"
              style={{
                height: `${pct}%`,
                maxWidth: '42px',
                backgroundColor: color,
                transition: 'height 0.35s ease',
              }}
              title={`${d[labelKey]}: ${formatINR(val)} (${d.order_count} orders)`}
            />
            <div className="text-muted mt-1 text-truncate" style={{ fontSize: '0.7rem', maxWidth: '58px' }}>
              {d[labelKey]}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/dashboard')
      .then((res) => setData(res.data?.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-4 text-muted">Loading dashboard metrics...</div>;
  if (!data) return <div className="alert alert-danger">Unable to load dashboard analytics.</div>;

  const k = data.kpis || {};

  const kpiCards = [
    { label: 'Total Revenue', value: formatINR(k.total_revenue), icon: <IndianRupee size={18} />, tone: '#C5A253' },
    { label: 'Total Orders', value: k.total_orders, icon: <ShoppingCart size={18} />, tone: '#49351F' },
    { label: 'Pending / Active', value: k.pending_orders, icon: <Clock size={18} />, tone: '#B7791F' },
    { label: 'Completed Orders', value: k.completed_orders, icon: <CheckCircle2 size={18} />, tone: '#2E6F40' },
    { label: 'Cancelled Orders', value: k.cancelled_orders, icon: <XCircle size={18} />, tone: '#9B2C2C' },
    { label: 'Total Products', value: k.total_products, icon: <Gem size={18} />, tone: '#49351F' },
    { label: 'Categories', value: k.total_categories, icon: <FolderTree size={18} />, tone: '#A68438' },
    { label: 'Customers', value: k.total_customers, icon: <Users size={18} />, tone: '#49351F' },
    { label: 'Low Stock SKUs', value: k.low_stock_products, icon: <AlertTriangle size={18} />, tone: '#B7791F' },
    { label: 'Out of Stock SKUs', value: k.out_of_stock_products, icon: <AlertTriangle size={18} />, tone: '#9B2C2C' },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Boutique Overview</h2>
          <p className="small text-muted mb-0">Live business metrics, sales performance, and inventory alerts.</p>
        </div>
        <Link to="/admin/products" className="btn btn-gold btn-sm px-3">
          + Add Jewellery Product
        </Link>
      </div>

      {/* 10 KPI Cards */}
      <div className="row g-3 mb-4">
        {kpiCards.map((c, i) => (
          <div key={i} className="col-6 col-md-4 col-xl">
            <div className="kpi-card">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-muted fw-medium">{c.label}</span>
                <span style={{ color: c.tone }}>{c.icon}</span>
              </div>
              <div className="fs-4 fw-bold" style={{ color: 'var(--my-brown)' }}>
                {c.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <h5 className="font-serif-luxury fw-bold mb-1">Daily Sales (Last 14 Days)</h5>
            <div className="small text-muted mb-2">Order revenue excluding cancelled & returned orders</div>
            <MiniBarChart data={data.daily_sales} color="#C5A253" />
          </div>
        </div>
        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <h5 className="font-serif-luxury fw-bold mb-1">Monthly Revenue (Last 6 Months)</h5>
            <div className="small text-muted mb-2">Gross boutique order revenue by month</div>
            <MiniBarChart data={data.monthly_revenue} color="#49351F" />
          </div>
        </div>
      </div>

      {/* Recent Orders, Best Sellers, Low Stock Alerts */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="font-serif-luxury fw-bold mb-0">Recent Orders</h5>
              <Link to="/admin/orders" className="small text-decoration-none">
                Manage All →
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle small mb-0">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_orders?.map((o) => (
                    <tr key={o.id}>
                      <td className="fw-bold">{o.order_number}</td>
                      <td>{o.customer_name}</td>
                      <td>{formatINR(o.total_amount)}</td>
                      <td>
                        <span className="badge bg-warning-subtle text-dark">{o.order_status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="font-serif-luxury fw-bold mb-0">Best-Selling Products</h5>
              <Link to="/admin/reports" className="small text-decoration-none">
                Full Report →
              </Link>
            </div>
            <div className="d-flex flex-column gap-2 mb-4">
              {data.best_selling?.map((b, idx) => (
                <div key={idx} className="d-flex justify-content-between align-items-center p-2 rounded bg-light">
                  <div className="d-flex align-items-center gap-2">
                    <img
                      src={resolveMediaUrl(b.product_image)}
                      alt={b.product_name}
                      className="rounded"
                      style={{ width: '38px', height: '38px', objectFit: 'cover' }}
                    />
                    <div className="small">
                      <div className="fw-semibold">{b.product_name}</div>
                      <div className="text-muted">{b.product_code}</div>
                    </div>
                  </div>
                  <div className="text-end small">
                    <div className="fw-bold">{b.units_sold} sold</div>
                    <div className="text-muted">{formatINR(b.total_sales)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-between align-items-center mb-2 pt-2 border-top">
              <h6 className="fw-bold text-danger mb-0 d-flex align-items-center gap-1">
                <AlertTriangle size={15} /> Low & Out-of-Stock Alerts
              </h6>
              <Link to="/admin/inventory" className="small text-decoration-none">
                Restock →
              </Link>
            </div>
            {data.low_stock_alerts?.length === 0 ? (
              <div className="small text-muted">All products have healthy stock levels.</div>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {data.low_stock_alerts.map((ls) => (
                  <span
                    key={ls.id}
                    className={`badge ${
                      Number(ls.stock_quantity) === 0
                        ? 'bg-danger-subtle text-danger'
                        : 'bg-warning-subtle text-dark'
                    }`}
                  >
                    {ls.product_code}: {ls.stock_quantity} left
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
