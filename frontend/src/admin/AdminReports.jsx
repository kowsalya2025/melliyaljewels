import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import api, { API_BASE_URL, formatINR } from '../services/api';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Sales' },
  { id: 'weekly', label: 'Weekly Sales' },
  { id: 'monthly', label: 'Monthly Sales' },
  { id: 'yearly', label: 'Yearly Sales' },
  { id: 'product_wise', label: 'Product-Wise Sales' },
  { id: 'category_wise', label: 'Category-Wise Sales' },
  { id: 'best_sellers', label: 'Best-Selling Products' },
  { id: 'inventory', label: 'Inventory Valuation Report' },
];

export default function AdminReports() {
  const [type, setType] = useState('monthly');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/api/admin/reports?type=${type}`)
      .then((res) => setRows(res.data?.data?.rows || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [type]);

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  const formatCell = (col, val) => {
    if (
      ['gross_sales', 'discounts', 'shipping_collected', 'net_revenue', 'total_revenue', 'estimated_profit', 'purchase_price', 'selling_price', 'cost_valuation', 'retail_valuation'].includes(col)
    ) {
      return formatINR(val);
    }
    return String(val ?? '-');
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2 no-print">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Business Reports & Exports</h2>
          <p className="small text-muted mb-0">Generate sales, product, category, best-seller, and inventory reports with CSV export & print support.</p>
        </div>
        <div className="d-flex gap-2">
          <a
            href={`${API_BASE_URL}/api/admin/reports?type=${type}&format=csv`}
            className="btn btn-gold btn-sm d-flex align-items-center gap-1"
          >
            <Download size={15} /> Export CSV
          </a>
          <button
            type="button"
            className="btn btn-outline-brown btn-sm d-flex align-items-center gap-1"
            onClick={() => window.print()}
          >
            <Printer size={15} /> Print Report
          </button>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-4 no-print">
        {REPORT_TYPES.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`btn btn-sm ${type === r.id ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => setType(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="boutique-panel p-4 print-area">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="font-serif-luxury fw-bold mb-0">
            MelliYaal Boutique — {REPORT_TYPES.find((r) => r.id === type)?.label}
          </h5>
          <span className="small text-muted">Generated: {new Date().toLocaleString('en-IN')}</span>
        </div>

        {loading ? (
          <div className="text-muted small py-4">Generating report...</div>
        ) : rows.length === 0 ? (
          <div className="text-muted small py-4">No records found for this report.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle small mb-0">
              <thead className="table-light">
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="text-capitalize">
                      {c.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx}>
                    {columns.map((col) => (
                      <td key={col}>{formatCell(col, row[col])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
