import React, { useEffect, useState } from 'react';
import { Flame, ClipboardList, UtensilsCrossed, Layers, RefreshCw } from 'lucide-react';
import api from './api/client';
import OrdersBoard from './components/OrdersBoard';
import MenuManager from './components/MenuManager';
import BrandsManager from './components/BrandsManager';

export default function App() {
  const [activeTab, setActiveTab] = useState('orders');
  const [dashboard, setDashboard] = useState({
    total_orders: 0,
    active_orders: 0,
    total_revenue: 0,
    active_brands: 0,
    brand_breakdown: [],
  });
  const [brands, setBrands] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const fetchAllData = async () => {
    try {
      const [dashRes, brandRes, menuRes, orderRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/brands'),
        api.get('/menu'),
        api.get('/orders'),
      ]);
      setDashboard(dashRes.data);
      setBrands(brandRes.data);
      setMenuItems(menuRes.data);
      setOrders(orderRes.data);
    } catch (err) {
      console.error(err);
      notify('Backend connection error — ensure FastAPI is running on port 8000');
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="brand-logo">
            <div className="logo-icon">
              <Flame size={22} color="#03151e" />
            </div>
            <div>
              <h1>NEXUS KITCHEN</h1>
              <span>MULTI-BRAND ORDER OS</span>
            </div>
          </div>

          <nav className="nav-links">
            <button
              className={`nav-btn ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <ClipboardList size={18} /> Live Kitchen Orders
            </button>
            <button
              className={`nav-btn ${activeTab === 'menu' ? 'active' : ''}`}
              onClick={() => setActiveTab('menu')}
            >
              <UtensilsCrossed size={18} /> Unified Menu Catalog
            </button>
            <button
              className={`nav-btn ${activeTab === 'brands' ? 'active' : ''}`}
              onClick={() => setActiveTab('brands')}
            >
              <Layers size={18} /> Virtual Brands
            </button>
          </nav>
        </div>

        <div className="status-pill-footer">
          <span className="pulse-dot" />
          FASTAPI + MYSQL ONLINE
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-area">
        <header className="topbar">
          <div>
            <h2>Cloud Kitchen Command Center</h2>
            <p>Real-time multi-brand order dispatch, menu inventory & revenue telemetry</p>
          </div>
          <button className="btn btn-ghost" onClick={fetchAllData}>
            <RefreshCw size={15} /> Sync Data
          </button>
        </header>

        {/* KPI Cards */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Active Kitchen Queue</div>
            <div className="kpi-value" style={{ color: 'var(--accent-cyan)' }}>{dashboard.active_orders}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Orders Logged</div>
            <div className="kpi-value">{dashboard.total_orders}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Net Kitchen Revenue</div>
            <div className="kpi-value" style={{ color: 'var(--accent-emerald)' }}>
              ₹{dashboard.total_revenue.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Active Virtual Brands</div>
            <div className="kpi-value" style={{ color: 'var(--accent-violet)' }}>{dashboard.active_brands}</div>
          </div>
        </section>

        {/* Active Module */}
        {activeTab === 'orders' && (
          <OrdersBoard orders={orders} menuItems={menuItems} onRefresh={fetchAllData} notify={notify} />
        )}
        {activeTab === 'menu' && (
          <MenuManager menuItems={menuItems} brands={brands} onRefresh={fetchAllData} notify={notify} />
        )}
        {activeTab === 'brands' && (
          <BrandsManager
            brands={brands}
            brandStats={dashboard.brand_breakdown}
            onRefresh={fetchAllData}
            notify={notify}
          />
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
