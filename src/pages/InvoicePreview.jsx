import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getInvoiceById } from '../services/db';
import { Download, ArrowLeft, Edit, Printer, Phone, MapPin, Mail, Globe } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const InvoicePreview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const invoiceRef = useRef(null);

  useEffect(() => {
    const fetchInvoice = async () => {
      const data = await getInvoiceById(id);
      if (data) {
        setInvoice(data);
      } else {
        alert('Invoice not found');
        navigate('/');
      }
      
      const defaultSettings = {
        companyName: 'Ruthra Digital Solutions',
        companyEmail: 'ruthradigitalsolutions@outlook.com',
        companyWebsite: 'www.ruthradigitalsolutions.com',
        companyAddress: '139, Esi hospital backside, Laxmipuram, Palani, Tamil Nadu 624601',
        companyGST: '33CLQPR4595E1ZK',
        logo: '/logo.PNG'
      };

      const savedSettings = localStorage.getItem('companySettings');
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...defaultSettings, ...parsed, logo: parsed.logo || '/logo.PNG' });
      } else {
        setSettings(defaultSettings);
      }
      
      setLoading(false);
    };
    fetchInvoice();
  }, [id, navigate]);

  const generatePDF = async () => {
    setGenerating(true);
    const element = invoiceRef.current;
    
    // Temporarily add class for light theme PDF export
    element.classList.add('pdf-export-wrapper');

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice_${invoice.invoiceNumber}.pdf`);
    } catch (error) {
      console.error("Error generating PDF", error);
      alert("Could not generate PDF");
    } finally {
      element.classList.remove('pdf-export-wrapper');
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <div>Loading invoice...</div>;
  if (!invoice) return null;

  return (
    <div className="animate-fade-in">
      <div className="page-header" className="no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="btn btn-secondary" style={{ padding: '0.5rem' }}>
            <ArrowLeft size={20} />
          </Link>
          <h2>Preview Invoice {invoice.invoiceNumber}</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to={`/invoice/edit/${invoice.id}`} className="btn btn-secondary">
            <Edit size={18} /> Edit
          </Link>
          <button onClick={handlePrint} className="btn btn-secondary">
            <Printer size={18} /> Print
          </button>
          <button onClick={generatePDF} className="btn btn-primary" disabled={generating}>
            <Download size={18} /> {generating ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }} className="no-print-margin">
        <div 
          ref={invoiceRef}
          className="glass-panel invoice-container" 
          style={{ 
            width: '100%', 
            maxWidth: '800px', 
            padding: '40px',
            background: 'var(--surface)',
            color: 'var(--text-main)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', borderBottom: '2px solid var(--surface-border)', paddingBottom: '20px', marginBottom: '30px' }}>
            <div>
              {settings?.logo ? (
                <img src={settings.logo} alt="Company Logo" style={{ height: '60px', objectFit: 'contain', marginBottom: '10px' }} />
              ) : null}
              <h1 style={{ color: 'var(--primary)', margin: 0, fontSize: '2rem' }}>INVOICE</h1>
              <p className="text-muted" style={{ marginTop: '5px' }}><strong>Invoice No:</strong> {invoice.invoiceNumber}</p>
            </div>
            <div style={{ textAlign: 'right', maxWidth: '300px' }}>
              <h2 style={{ margin: 0, fontFamily: 'Outfit' }}>{settings?.companyName}</h2>
              {settings?.companyAddress && <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '5px', whiteSpace: 'pre-line' }}>{settings.companyAddress}</p>}
              {settings?.companyEmail && <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '5px' }}>{settings.companyEmail}</p>}
              {settings?.companyPhone && <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '2px' }}>Ph: {settings.companyPhone}</p>}
              {settings?.companyGST && <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '2px', fontWeight: '500', color: 'var(--primary)' }}>GSTIN: {settings.companyGST}</p>}
            </div>
          </div>

          {/* Bill To & Details */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '40px' }}>
            <div>
              <h4 style={{ color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>Bill To:</h4>
              <h3 style={{ margin: '0 0 5px 0' }}>{invoice.clientName}</h3>
              {invoice.clientMobile && <p style={{ margin: '0 0 2px 0', fontSize: '0.875rem' }}>Ph: {invoice.clientMobile}</p>}
              {invoice.clientGST && <p style={{ margin: '0 0 2px 0', fontSize: '0.875rem' }}>GSTIN: {invoice.clientGST}</p>}
              {invoice.clientEmail && <p style={{ margin: '0 0 5px 0', fontSize: '0.875rem' }}>{invoice.clientEmail}</p>}
              {invoice.clientAddress && <p style={{ margin: 0, fontSize: '0.875rem', whiteSpace: 'pre-line' }}>{invoice.clientAddress}</p>}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '5px' }}>
                <span className="text-muted">Invoice Date:</span>
                <span>{new Date(invoice.date).toLocaleDateString('en-GB')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem' }}>
                <span className="text-muted">Due Date:</span>
                <span>{new Date(invoice.dueDate || invoice.date).toLocaleDateString('en-GB')}</span>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="table-container" style={{ marginBottom: '30px' }}>
            <table style={{ width: '100%' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                  <th style={{ padding: '10px 0', textAlign: 'left', width: '15%' }}>HSN/SAC</th>
                  <th style={{ padding: '10px 0', textAlign: 'left' }}>Description</th>
                  <th style={{ padding: '10px 0', textAlign: 'center', width: '10%' }}>Qty</th>
                  <th style={{ padding: '10px 0', textAlign: 'right', width: '15%' }}>Price</th>
                  <th style={{ padding: '10px 0', textAlign: 'right', width: '15%' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                    <td style={{ padding: '15px 0', color: 'var(--text-muted)' }}>{item.hsn || '-'}</td>
                    <td style={{ padding: '15px 0' }}>{item.description}</td>
                    <td style={{ padding: '15px 0', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ padding: '15px 0', textAlign: 'right' }}>₹{Number(item.price).toFixed(2)}</td>
                    <td style={{ padding: '15px 0', textAlign: 'right' }}>₹{(Number(item.quantity) * Number(item.price)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '40px' }}>
            <div style={{ width: '300px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span className="text-muted">Subtotal:</span>
                <span>₹{Number(invoice.subtotal).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span className="text-muted">CGST ({Number(invoice.taxRate) / 2}%):</span>
                <span>₹{(Number(invoice.taxAmount) / 2).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid var(--surface-border)', paddingBottom: '10px' }}>
                <span className="text-muted">SGST ({Number(invoice.taxRate) / 2}%):</span>
                <span>₹{(Number(invoice.taxAmount) / 2).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>Total Due:</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>₹{Number(invoice.grandTotal).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer Section - Pushed to absolute bottom of the page */}
          <div style={{ marginTop: 'auto', pageBreakInside: 'avoid' }}>
            {/* Notes and Signature Row */}
            <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem', alignItems: 'flex-end', marginBottom: '20px' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-muted)', flex: 1, paddingRight: '20px' }}>
                {invoice.notes ? (
                  <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{invoice.notes}</p>
                ) : (
                  <p style={{ margin: 0 }}>Thanks for your business.</p>
                )}
              </div>
              <div style={{ textAlign: 'center', width: '200px' }}>
                <div style={{ height: '60px' }}></div> {/* Space for signature */}
                <div style={{ borderTop: '1px solid #000' }}></div>
                <p style={{ margin: 0, paddingTop: '10px', fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-muted)' }}>Authorised Sign</p>
              </div>
            </div>

            {/* Colored Bar */}
            <div style={{ height: '8px', backgroundColor: '#F49D6E', width: '100%', marginBottom: '15px' }}></div>

            {/* Contact Details Row */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: '15px', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              {settings?.companyPhone && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Phone size={14} />
                    <span>{settings.companyPhone}</span>
                  </div>
                </>
              )}
              {settings?.companyAddress && (
                <>
                  {settings?.companyPhone && <span>|</span>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <MapPin size={14} />
                    <span>{settings.companyAddress.split(',').slice(-2).join(',').trim() || 'Address'}</span>
                  </div>
                </>
              )}
              {settings?.companyEmail && (
                <>
                  {(settings?.companyPhone || settings?.companyAddress) && <span>|</span>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Mail size={14} />
                    <span>{settings.companyEmail}</span>
                  </div>
                </>
              )}
              {settings?.companyWebsite && (
                <>
                  {(settings?.companyPhone || settings?.companyAddress || settings?.companyEmail) && <span>|</span>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Globe size={14} />
                    <span>{settings.companyWebsite.replace(/^https?:\/\//, '')}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* CSS specific for print mode hidden in web view, but applied during window.print() */}
      <style>{`
        .invoice-container {
          min-height: 800px;
        }
        @media print {
          body { background: white; color: black; margin: 0; padding: 0; }
          .no-print { display: none !important; }
          .glass-panel { border: none; box-shadow: none; background: white !important; color: black !important; padding: 20px !important; }
          .invoice-container { 
            min-height: 98vh !important; 
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
            margin: 0 !important;
          }
          .app-container { display: block; }
          .sidebar { display: none; }
          .main-content { padding: 0; }
          .no-print-margin { margin: 0 !important; }
          * { color: black !important; border-color: #ddd !important; }
        }
      `}</style>
    </div>
  );
};

export default InvoicePreview;
