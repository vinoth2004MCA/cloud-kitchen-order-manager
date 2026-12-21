import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Search } from 'lucide-react';
import api from '../api/client';

export default function MenuManager({ menuItems, brands, onRefresh, notify }) {
  const [brandFilter, setBrandFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [form, setForm] = useState({
    brand_id: '',
    name: '',
    category: 'Main Course',
    price: '',
    is_veg: true,
    is_available: true,
    prep_time_mins: 15,
  });

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      brand_id: brands[0]?.id || '',
      name: '',
      category: 'Main Course',
      price: '',
      is_veg: true,
      is_available: true,
      prep_time_mins: 15,
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      brand_id: item.brand_id,
      name: item.name,
      category: item.category,
      price: item.price,
      is_veg: item.is_veg,
      is_available: item.is_available,
      prep_time_mins: item.prep_time_mins,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      brand_id: Number(form.brand_id),
      price: Number(form.price),
      prep_time_mins: Number(form.prep_time_mins),
    };
    try {
      if (editingItem) {
        await api.put(`/menu/${editingItem.id}`, payload);
        notify('Menu item updated');
      } else {
        await api.post('/menu', payload);
        notify('New dish added to menu');
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to save menu item');
    }
  };

  const toggleAvailability = async (item) => {
    try {
      await api.put(`/menu/${item.id}`, { is_available: !item.is_available });
      notify(`${item.name} marked ${!item.is_available ? 'Available' : 'Sold Out'}`);
      onRefresh();
    } catch {
      notify('Error toggling stock');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.delete(`/menu/${item.id}`);
      notify('Dish deleted');
      onRefresh();
    } catch (err) {
      notify(err.response?.data?.detail || 'Cannot delete item');
    }
  };

  const filtered = menuItems.filter((item) => {
    const matchBrand = brandFilter === 'All' || item.brand_id === Number(brandFilter);
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchBrand && matchSearch;
  });

  return (
    <div>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem' }}>
        <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '220px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-secondary)' }} />
            <input
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Search dishes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" style={{ maxWidth: '210px' }} value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
            <option value="All">All Virtual Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Menu Item
        </button>
      </div>

      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Dish Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Prep</th>
              <th>Price</th>
              <th>Stock Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td>
                  <span className={`veg-dot ${item.is_veg ? 'veg' : 'non-veg'}`} title={item.is_veg ? 'Veg' : 'Non-Veg'} />
                </td>
                <td style={{ fontWeight: 600 }}>{item.name}</td>
                <td>
                  <span
                    className="badge"
                    style={{
                      background: `${item.brand_color}22`,
                      color: item.brand_color,
                      border: `1px solid ${item.brand_color}55`,
                    }}
                  >
                    {item.brand_name}
                  </span>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{item.category}</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>{item.prep_time_mins}m</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₹{item.price.toFixed(2)}</td>
                <td>
                  <button
                    className={`btn btn-sm ${item.is_available ? 'status-Delivered' : 'status-Cancelled'}`}
                    onClick={() => toggleAvailability(item)}
                  >
                    {item.is_available ? 'In Stock' : 'Sold Out'}
                  </button>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}><Edit3 size={14} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
              {editingItem ? '// EDIT DISH' : '// ADD NEW DISH'}
            </h3>
            <form onSubmit={handleSubmit} className="form-grid">
              <div>
                <label className="label">Virtual Brand</label>
                <select className="select" required value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
                  <option value="">-- Choose Brand --</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Dish Name</label>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Paneer Tikka Bowl" />
              </div>
              <div className="form-row-2">
                <div>
                  <label className="label">Category</label>
                  <input className="input" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </div>
                <div>
                  <label className="label">Price (₹)</label>
                  <input type="number" step="0.01" min="1" className="input" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
              </div>
              <div className="form-row-2">
                <div>
                  <label className="label">Prep Time (mins)</label>
                  <input type="number" min="1" className="input" value={form.prep_time_mins} onChange={(e) => setForm({ ...form, prep_time_mins: e.target.value })} />
                </div>
                <div>
                  <label className="label">Dietary Tag</label>
                  <select className="select" value={form.is_veg ? 'veg' : 'nonveg'} onChange={(e) => setForm({ ...form, is_veg: e.target.value === 'veg' })}>
                    <option value="veg">Pure Veg</option>
                    <option value="nonveg">Non-Veg</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Update Dish' : 'Save Dish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
