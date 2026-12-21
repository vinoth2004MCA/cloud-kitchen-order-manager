import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Layers } from 'lucide-react';
import api from '../api/client';

export default function BrandsManager({ brands, brandStats, onRefresh, notify }) {
  const [name, setName] = useState('');
  const [cuisineType, setCuisineType] = useState('');
  const [accentColor, setAccentColor] = useState('#06b6d4');
  const [editing, setEditing] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/brands', {
        name,
        cuisine_type: cuisineType,
        accent_color: accentColor,
        is_active: true,
      });
      notify(`Virtual brand "${name}" launched!`);
      setName('');
      setCuisineType('');
      onRefresh();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to add brand');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/brands/${editing.id}`, {
        name: editing.name,
        cuisine_type: editing.cuisine_type,
        accent_color: editing.accent_color,
        is_active: editing.is_active,
      });
      notify('Brand updated');
      setEditing(null);
      onRefresh();
    } catch {
      notify('Update failed');
    }
  };

  const handleDelete = async (brand) => {
    if (!window.confirm(`Delete brand "${brand.name}" and its menu items?`)) return;
    try {
      await api.delete(`/brands/${brand.id}`);
      notify('Brand deleted');
      onRefresh();
    } catch {
      notify('Cannot delete brand linked to existing orders');
    }
  };

  const getRevenueForBrand = (id) => {
    const found = brandStats?.find((b) => b.id === id);
    return found ? found.revenue : 0;
  };

  return (
    <div>
      {/* Add New Brand Form */}
      <div className="panel">
        <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', marginBottom: '0.9rem', color: 'var(--accent-cyan)' }}>
          // LAUNCH NEW VIRTUAL KITCHEN BRAND
        </h3>
        <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 110px auto', gap: '0.75rem', alignItems: 'end' }}>
          <div>
            <label className="label">Brand Name</label>
            <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wok & Roll Asia" />
          </div>
          <div>
            <label className="label">Cuisine Specialty</label>
            <input className="input" required value={cuisineType} onChange={(e) => setCuisineType(e.target.value)} placeholder="e.g. Pan-Asian Bowls" />
          </div>
          <div>
            <label className="label">Theme Tag</label>
            <input type="color" className="input" style={{ height: '40px', padding: '4px' }} value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ height: '40px' }}>
            <Plus size={16} /> Launch Brand
          </button>
        </form>
      </div>

      {/* Brand Cards */}
      <div className="cards-grid">
        {brands.map((brand) => (
          <div key={brand.id} className="order-card" style={{ borderTop: `3px solid ${brand.accent_color}` }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1.1rem' }}>
                  <Layers size={18} color={brand.accent_color} /> {brand.name}
                </span>
                <span className={`badge ${brand.is_active ? 'status-Delivered' : 'status-Cancelled'}`}>
                  {brand.is_active ? 'ONLINE' : 'PAUSED'}
                </span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.35rem' }}>
                {brand.cuisine_type}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.8rem', borderTop: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>GROSS REVENUE</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem', color: brand.accent_color }}>
                  ₹{getRevenueForBrand(brand.id).toFixed(2)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ ...brand })}><Edit3 size={14} /></button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(brand)}><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>// EDIT BRAND</h3>
            <form onSubmit={handleUpdate} className="form-grid">
              <div>
                <label className="label">Brand Name</label>
                <input className="input" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Cuisine Type</label>
                <input className="input" required value={editing.cuisine_type} onChange={(e) => setEditing({ ...editing, cuisine_type: e.target.value })} />
              </div>
              <div className="form-row-2">
                <div>
                  <label className="label">Status</label>
                  <select className="select" value={editing.is_active ? 'true' : 'false'} onChange={(e) => setEditing({ ...editing, is_active: e.target.value === 'true' })}>
                    <option value="true">Online / Accepting Orders</option>
                    <option value="false">Paused</option>
                  </select>
                </div>
                <div>
                  <label className="label">Brand Accent</label>
                  <input type="color" className="input" style={{ height: '40px' }} value={editing.accent_color} onChange={(e) => setEditing({ ...editing, accent_color: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Brand</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
