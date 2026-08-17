import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import InvoiceForm from './pages/InvoiceForm';
import InvoicePreview from './pages/InvoicePreview';
import QuotationForm from './pages/QuotationForm';
import QuotationPreview from './pages/QuotationPreview';
import Settings from './pages/Settings';

function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/invoice/new" element={<InvoiceForm />} />
          <Route path="/invoice/edit/:id" element={<InvoiceForm />} />
          <Route path="/invoice/view/:id" element={<InvoicePreview />} />
          <Route path="/quotation/new" element={<QuotationForm />} />
          <Route path="/quotation/edit/:id" element={<QuotationForm />} />
          <Route path="/quotation/view/:id" element={<QuotationPreview />} />
          <Route path="/settings" element={<Settings />} />
          {/* Fallback route */}
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
