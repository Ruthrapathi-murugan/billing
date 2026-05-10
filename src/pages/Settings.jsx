import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';

const Settings = () => {
  const [settings, setSettings] = useState({
    companyName: 'Ruthra Digital Solutions',
    companyEmail: 'ruthradigitalsolutions@outlook.com',
    companyPhone: '',
    companyWebsite: 'www.ruthradigitalsolutions.com',
    companyAddress: '139, Esi hospital backside, Laxmipuram, Palani, Tamil Nadu 624601',
    companyGST: '33CLQPR4595E1ZK',
    logo: '/logo.PNG', // Default to the logo in public folder
    nextInvoiceNumber: 1 // Allow forcing the next sequence number
  });

  useEffect(() => {
    const saved = localStorage.getItem('companySettings');
    if (saved) {
      setSettings(JSON.parse(saved));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    try {
      localStorage.setItem('companySettings', JSON.stringify(settings));
      alert('Settings saved successfully!');
    } catch (e) {
      console.error(e);
      alert('Error saving settings. If you uploaded a logo, the image file might be too large. Try uploading a smaller image (under 1MB).');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h2>Company Settings</h2>
        <button onClick={handleSave} className="btn btn-primary">
          <Save size={18} />
          <span>Save Settings</span>
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', maxWidth: '800px' }}>
        <div className="form-group">
          <label>Company Logo</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {settings.logo && (
              <img src={settings.logo} alt="Logo" style={{ height: '80px', objectFit: 'contain', background: 'white', padding: '5px', borderRadius: '4px' }} />
            )}
            <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ background: 'transparent', border: 'none' }} />
          </div>
          <small className="text-muted">For best results, use a PNG with a transparent background.</small>
        </div>

        <div className="grid-2" style={{ marginTop: '2rem' }}>
          <div className="form-group">
            <label>Company Name</label>
            <input type="text" name="companyName" value={settings.companyName} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Company Email</label>
            <input type="email" name="companyEmail" value={settings.companyEmail} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Company Phone</label>
            <input type="text" name="companyPhone" value={settings.companyPhone} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Company Website</label>
            <input type="text" name="companyWebsite" value={settings.companyWebsite || ''} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Company GST Number</label>
            <input type="text" name="companyGST" value={settings.companyGST} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Next Invoice Sequence Number</label>
            <input type="number" name="nextInvoiceNumber" value={settings.nextInvoiceNumber || 1} onChange={handleChange} />
            <small className="text-muted">Set this to 1 to restart your numbering at 0001.</small>
          </div>
        </div>
        
        <div className="form-group">
          <label>Company Address</label>
          <textarea name="companyAddress" value={settings.companyAddress} onChange={handleChange} rows="3"></textarea>
        </div>
      </div>
    </div>
  );
};

export default Settings;
