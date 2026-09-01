import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createInvoice, getInvoiceById, updateInvoice, getClients, saveClient, getInvoices } from '../services/db';
import { Plus, Trash2, Save, ArrowLeft, Search } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const formatDateForInput = (date) => {
  if (!date) return '';
  const [year, month, day] = String(date).slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : '';
};

const parseDateInput = (date) => {
  const match = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;

  const [, day, month, year] = match;
  const parsed = new Date(`${year}-${month}-${day}T00:00:00`);
  return !Number.isNaN(parsed.getTime())
    && parsed.getFullYear() === Number(year)
    && parsed.getMonth() + 1 === Number(month)
    && parsed.getDate() === Number(day)
    ? `${year}-${month}-${day}`
    : null;
};

const InvoiceForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    clientName: '',
    clientMobile: '',
    clientEmail: '',
    clientAddress: '',
    clientGST: '',
    taxRate: 18,
    notes: 'Thank you for your business!',
    items: [
      { id: uuidv4(), hsn: '', description: '', quantity: 1, price: 0 }
    ]
  });
  const [dateInput, setDateInput] = useState(formatDateForInput(new Date().toISOString().split('T')[0]));

  useEffect(() => {
    if (isEditing) {
      loadInvoice();
    } else {
      generateNextInvoiceNumber();
    }
  }, [id]);

  const generateNextInvoiceNumber = async () => {
    try {
      const savedSettings = localStorage.getItem('companySettings');
      let nextNumber = 1;
      
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        const savedValue = Number(parsed.nextInvoiceNumber);
        if (!Number.isNaN(savedValue) && savedValue > 0) {
          nextNumber = savedValue;
        }
      }
      
      setFormData(prev => ({ 
        ...prev, 
        invoiceNumber: String(nextNumber).padStart(4, '0') 
      }));
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const loadInvoice = async () => {
    try {
      const data = await getInvoiceById(id);
      if (data) {
        setFormData(data);
        setDateInput(formatDateForInput(data.date));
      } else {
        alert('Invoice not found');
        navigate('/');
      }
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'clientMobile') {
      const clients = getClients();
      const existingClient = clients.find(c => c.clientMobile === value);
      
      if (existingClient) {
        setFormData(prev => ({
          ...prev,
          clientMobile: value,
          clientName: existingClient.clientName || prev.clientName,
          clientEmail: existingClient.clientEmail || prev.clientEmail,
          clientAddress: existingClient.clientAddress || prev.clientAddress,
          clientGST: existingClient.clientGST || prev.clientGST,
        }));
        return;
      }
    }

    setFormData({ ...formData, [name]: value });
  };

  const handleDateChange = (e) => {
    const value = e.target.value;
    setDateInput(value);
    const parsedDate = parseDateInput(value);
    if (parsedDate) {
      setFormData(prev => ({ ...prev, date: parsedDate }));
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;
    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { id: uuidv4(), hsn: '', description: '', quantity: 1, price: 0 }]
    });
  };

  const removeItem = (index) => {
    if (formData.items.length === 1) return;
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData({ ...formData, items: newItems });
  };

  // Calculations
  const calculateSubtotal = () => {
    return formData.items.reduce((acc, item) => acc + (Number(item.quantity) * Number(item.price)), 0);
  };

  const calculateTax = () => {
    return (calculateSubtotal() * Number(formData.taxRate)) / 100;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const parsedDate = parseDateInput(dateInput);
    if (!parsedDate) {
      alert('Enter the invoice date as DD/MM/YYYY.');
      return;
    }
    
    // Add calculated fields before saving
    const invoiceToSave = {
      ...formData,
      date: parsedDate,
      subtotal: calculateSubtotal(),
      taxAmount: calculateTax(),
      grandTotal: calculateTotal()
    };

    // Save client info for auto-fill later
    saveClient(invoiceToSave);

    try {
      if (isEditing) {
        await updateInvoice(id, invoiceToSave);
        navigate(`/invoice/view/${id}`);
      } else {
        const newId = await createInvoice(invoiceToSave);
        
        // Update sequence number in settings
        const savedSettings = localStorage.getItem('companySettings');
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          const currentNum = parseInt(formData.invoiceNumber, 10);
          if (!isNaN(currentNum)) {
            parsed.nextInvoiceNumber = currentNum + 1;
            localStorage.setItem('companySettings', JSON.stringify(parsed));
          }
        }
        
        navigate(`/invoice/view/${newId}`);
      }
    } catch (error) {
      console.error("Error saving invoice", error);
      alert("Failed to save invoice.");
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ padding: '0.5rem' }}>
            <ArrowLeft size={20} />
          </button>
          <h2>{isEditing ? 'Edit Invoice' : 'Create New Invoice'}</h2>
        </div>
        <button onClick={handleSubmit} className="btn btn-primary">
          <Save size={18} />
          <span>Save Invoice</span>
        </button>
      </div>

      <form className="glass-panel" style={{ padding: '2rem' }}>
        <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Invoice Details</h4>
        <div className="grid-2">
          <div className="form-group">
            <label>Invoice Number</label>
            <input type="text" name="invoiceNumber" value={formData.invoiceNumber} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Date</label>
            <input type="text" name="date" value={dateInput} onChange={handleDateChange} placeholder="DD/MM/YYYY" inputMode="numeric" required />
          </div>
        </div>

        <h4 style={{ marginBottom: '1rem', marginTop: '1rem', color: 'var(--primary)' }}>Client Information</h4>
        <div className="grid-2">
          <div className="form-group">
            <label>Client Mobile</label>
            <input type="text" name="clientMobile" value={formData.clientMobile} onChange={handleChange} placeholder="Enter mobile to auto-fill details" />
          </div>
          <div className="form-group">
            <label>Client Name</label>
            <input type="text" name="clientName" value={formData.clientName} onChange={handleChange} required placeholder="Client Company or Name" />
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Client GST Number</label>
            <input type="text" name="clientGST" value={formData.clientGST} onChange={handleChange} placeholder="GSTIN" />
          </div>
          <div className="form-group">
            <label>Client Email</label>
            <input type="email" name="clientEmail" value={formData.clientEmail} onChange={handleChange} placeholder="client@example.com" />
          </div>
        </div>
        <div className="form-group">
          <label>Client Address</label>
          <textarea name="clientAddress" value={formData.clientAddress} onChange={handleChange} rows="2" placeholder="Street, City, State, ZIP"></textarea>
        </div>

        <h4 style={{ marginBottom: '1rem', marginTop: '2rem', color: 'var(--primary)' }}>Line Items</h4>
        <div className="line-items-header">
          <div>HSN/SAC</div>
          <div>Description</div>
          <div>Qty</div>
          <div>Price (₹)</div>
          <div>Total (₹)</div>
          <div></div>
        </div>

        {formData.items.map((item, index) => (
          <div key={item.id} className="line-item-row">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <select
                value={['998311', '998313', '998314', '998315', '9983', '998321', '998322', '998323', ''].includes(item.hsn) ? item.hsn : 'custom'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'custom') {
                    handleItemChange(index, 'hsn', '9983'); // starter custom HSN/SAC
                  } else {
                    handleItemChange(index, 'hsn', val);
                    if (val === '998311') {
                      handleItemChange(index, 'description', 'Management consulting & operational services');
                    } else if (val === '998313') {
                      handleItemChange(index, 'description', 'IT consulting & support services');
                    } else if (val === '998314') {
                      handleItemChange(index, 'description', 'IT design & development services');
                    } else if (val === '998315') {
                      handleItemChange(index, 'description', 'Hosting & IT infrastructure services');
                    } else if (val === '998321') {
                      handleItemChange(index, 'description', 'Website design & development services');
                    } else if (val === '998322') {
                      handleItemChange(index, 'description', 'SEO optimization & digital marketing services');
                    } else if (val === '998323') {
                      handleItemChange(index, 'description', 'Hotel management & hospitality support services');
                    }
                  }
                }}
              >
                <option value="">Select HSN</option>
                <option value="998311">998311 - Management Consulting</option>
                <option value="998313">998313 - IT Consulting & Support</option>
                <option value="998314">998314 - IT Design & Dev</option>
                <option value="998315">998315 - Hosting & Cloud Services</option>
                <option value="998321">998321 - Web Development Services</option>
                <option value="998322">998322 - SEO Services</option>
                <option value="998323">998323 - Hotel Management Services</option>
                <option value="custom">Custom HSN...</option>
              </select>
              {!['998311', '998313', '998314', '998315', '998321', '998322', '998323', ''].includes(item.hsn) && (
                <input
                  type="text"
                  value={item.hsn || ''}
                  onChange={(e) => handleItemChange(index, 'hsn', e.target.value)}
                  placeholder="Enter HSN/SAC"
                  required
                  style={{ marginTop: '0.25rem', padding: '0.5rem' }}
                />
              )}
            </div>
            <input 
              type="text" 
              value={item.description} 
              onChange={(e) => handleItemChange(index, 'description', e.target.value)} 
              placeholder="Item description"
              required
            />
            <input 
              type="number" 
              min="1"
              value={item.quantity} 
              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)} 
              placeholder="Qty"
              required
            />
            <input 
              type="number" 
              min="0"
              step="0.01"
              value={item.price} 
              onChange={(e) => handleItemChange(index, 'price', e.target.value)} 
              placeholder="Price (₹)"
              required
            />
            <div style={{ fontWeight: '500', paddingLeft: '0.5rem' }}>
              ₹{(Number(item.quantity) * Number(item.price)).toFixed(2)}
            </div>
            <button type="button" onClick={() => removeItem(index)} className="btn btn-danger" style={{ padding: '0.5rem', width: '100%' }}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        <div style={{ marginTop: '1rem' }}>
          <button type="button" onClick={addItem} className="btn btn-secondary">
            <Plus size={16} /> Add Item
          </button>
        </div>

        <div className="total-section">
          <div className="total-box">
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <label style={{ margin: 0 }}>Tax Rate (%)</label>
              <input 
                type="number" 
                name="taxRate" 
                value={formData.taxRate} 
                onChange={handleChange} 
                style={{ width: '100px', textAlign: 'right' }} 
              />
            </div>
            <div className="total-row">
              <span>Subtotal:</span>
              <span>₹{calculateSubtotal().toFixed(2)}</span>
            </div>
            <div className="total-row">
              <span>CGST ({Number(formData.taxRate) / 2}%):</span>
              <span>₹{(calculateTax() / 2).toFixed(2)}</span>
            </div>
            <div className="total-row">
              <span>SGST ({Number(formData.taxRate) / 2}%):</span>
              <span>₹{(calculateTax() / 2).toFixed(2)}</span>
            </div>
            <div className="total-row grand-total">
              <span>Total:</span>
              <span>₹{calculateTotal().toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        <div className="form-group" style={{ marginTop: '2rem' }}>
          <label>Notes / Terms</label>
          <textarea name="notes" value={formData.notes} onChange={handleChange} rows="3"></textarea>
        </div>
      </form>
    </div>
  );
};

export default InvoiceForm;
