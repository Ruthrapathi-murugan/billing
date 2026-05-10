import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getInvoices, deleteInvoice } from '../services/db';
import { Plus, FileText, Trash2, Edit, Eye } from 'lucide-react';

const Dashboard = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      // Sort by date descending
      data.sort((a, b) => new Date(b.date) - new Date(a.date));
      setInvoices(data);
    } catch (error) {
      console.error("Failed to load invoices", error);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
      await deleteInvoice(id);
      loadInvoices();
    }
  };

  const calculateTotalBilled = () => {
    return invoices.reduce((acc, curr) => acc + (Number(curr.grandTotal) || 0), 0);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p className="text-muted" style={{ marginTop: '0.25rem' }}>Welcome back to Ruthra Digital Solutions Billing</p>
        </div>
        <Link to="/invoice/new" className="btn btn-primary">
          <Plus size={18} />
          <span>New Invoice</span>
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card glass-panel">
          <div className="stat-label">Total Invoices</div>
          <div className="stat-value">{invoices.length}</div>
        </div>
        <div className="stat-card glass-panel">
          <div className="stat-label">Total Billed</div>
          <div className="stat-value">₹{calculateTotalBilled().toFixed(2)}</div>
        </div>
        <div className="stat-card glass-panel">
          <div className="stat-label">Recent Activity</div>
          <div className="stat-value" style={{ fontSize: '1.25rem', marginTop: 'auto' }}>
            {invoices.length > 0 ? new Date(invoices[0].date).toLocaleDateString() : 'No activity'}
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={20} className="text-muted" />
          Recent Invoices
        </h3>

        {loading ? (
          <p>Loading invoices...</p>
        ) : invoices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
            <FileText size={48} style={{ opacity: 0.2, margin: '0 auto 1rem auto' }} />
            <p>No invoices found. Create your first invoice!</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 500 }}>{inv.invoiceNumber}</td>
                    <td>{inv.clientName}</td>
                    <td>{new Date(inv.date).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 600 }}>₹{Number(inv.grandTotal).toFixed(2)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link to={`/invoice/view/${inv.id}`} className="btn btn-secondary" style={{ padding: '0.5rem' }} title="View">
                          <Eye size={16} />
                        </Link>
                        <Link to={`/invoice/edit/${inv.id}`} className="btn btn-secondary" style={{ padding: '0.5rem' }} title="Edit">
                          <Edit size={16} />
                        </Link>
                        <button onClick={() => handleDelete(inv.id)} className="btn btn-danger" style={{ padding: '0.5rem' }} title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
