import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FilePlus, Settings, PieChart } from 'lucide-react';

const Sidebar = () => {
  return (
    <div className="sidebar glass-panel">
      <div className="brand" style={{ marginBottom: '2rem' }}>
        <PieChart size={28} color="var(--primary)" />
        <span>Ruthra Digital</span>
      </div>
      
      <div className="nav-links">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>
        
        <NavLink to="/invoice/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <FilePlus size={20} />
          <span>Create Invoice</span>
        </NavLink>

        <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
    </div>
  );
};

export default Sidebar;
