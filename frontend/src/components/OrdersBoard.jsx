import React, { useState } from 'react';
import { Plus, Trash2, ArrowRight, Phone, Store, Edit3 } from 'lucide-react';
import api from '../api/client';

const STATUS_FLOW = ['New', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export default function OrdersBoard({ orders, menuItems, onRefresh, notify }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [showNewModal, setShowNewModal] = useState(false);
  const [editOrder, setEditOrder] = useState(null);

  // Create Order Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [platform, setPlatform] = useState('Direct');
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState([{ menu_item_id: '', quantity: 1 }]);

  const availableMenu = menuItems.filter((m) => m.is_available);

  const filteredOrders = orders.filter((o) =>
    statusFilter === 'All' ? true : o.status === statusFilter
  );

  const handleAddLine = () => {
    setCart([...cart, { menu_item_id: '', quantity: 1 }]);
  };

  const handleCartChange = (idx, field, value) => {
    const copy = [...cart];
    copy[idx][field] = field === 'quantity' ? Number(value) : Number(value);
    setCart(copy);
  };

  const handleRemoveLine = (idx) => {
    if (cart.length > 1) {
      setCart(cart.filter((_, i) => i !== idx));
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const validItems = cart.filter((c) => c.menu_item_id);
    if (validItems.length === 0) {
      notify('Please select at least one dish');
      return;
    }
    try {
      await api.post('/orders', {
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_platform: platform,
        notes,
        items: validItems,
      });
      notify('New kitchen order created!');
      setShowNewModal(false);
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setCart([{ menu_item_id: '', quantity: 1 }]);
      onRefresh();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create order');
    }
  };

  const advanceStatus = async (order) => {
    const idx = STATUS_FLOW.indexOf(order.status);
    if (idx >= 0 && idx < 4) {
      const nextStatus = STATUS_FLOW[idx + 1];
      try {
        await api.put(`/orders/${order.id}`, { status: nextStatus });
        notify(`Order ${order.order_code} moved to ${nextStatus}`);
        onRefresh();
      } catch {
        notify('Error updating order status');
      }
    }
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/orders/${editOrder.id}`, {
        customer_name: editOrder.customer_name,
        customer_phone: editOrder.customer_phone,
        delivery_platform: editOrder.delivery_platform,
        status: editOrder.status,
        notes: editOrder.notes,
      });
      notify(`Updated ${editOrder.order_code}`);
      setEditOrder(null);
      onRefresh();
    } catch {
      notify('Update failed');
    }
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Delete order ${order.order_code}?`)) return;
    try {
      await api.delete(`/orders/${order.id}`);
      notify(`Order ${order.order_code} removed`);
      onRefresh();
    } catch {
      notify('Failed to delete order');
    }
  };

  return (
    <div>
      {/* Filter Bar */}
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem' }}>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {['All', ...STATUS_FLOW].map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>
          <Plus size={16} /> New Kitchen Order
        </button>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2.5rem' }}>
          No orders found under "{statusFilter}" status.
        </div>
      ) : (
        <div className="cards-grid">
          {filteredOrders.map((order) => {
            const statusClass = `status-${order.status.split(' ')[0]}`;
            return (
              <div key={order.id} className="order-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-cyan)', fontSize: '1rem' }}>
                      {order.order_code}
                    </span>
                    <span className={`badge ${statusClass}`}>{order.status}</span>
                  </div>

                  <div style={{ fontWeight: 600, fontSize: '0.98rem' }}>{order.customer_name}</div>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Phone size={13} /> {order.customer_phone}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Store size={13} /> {order.delivery_platform}
                    </span>
                  </div>

                  {/* Line Items */}
                  <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-subtle)', display: 'grid', gap: '0.4rem' }}>
                    {order.items.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                        <span>
                          <strong style={{ color: 'var(--accent-cyan)' }}>{item.quantity}x</strong> {item.item_name}{' '}
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>({item.brand_name})</span>
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>₹{item.subtotal.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <div style={{ marginTop: '0.6rem', fontSize: '0.78rem', color: '#fbbf24', background: 'rgba(245,158,11,0.08)', padding: '0.35rem 0.6rem', borderRadius: '6px' }}>
                      Note: {order.notes}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.05rem' }}>
                    ₹{order.total_amount.toFixed(2)}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {['New', 'Preparing', 'Packed', 'Out for Delivery'].includes(order.status) && (
                      <button className="btn btn-primary btn-sm" onClick={() => advanceStatus(order)} title="Advance Stage">
                        Next <ArrowRight size={14} />
                      </button>
                    )}
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditOrder({ ...order })} title="Edit Order">
                      <Edit3 size={14} />
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteOrder(order)} title="Delete Order">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE ORDER MODAL */}
      {showNewModal && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>// DISPATCH NEW ORDER</h3>
            <form onSubmit={handleCreateOrder} className="form-grid">
              <div className="form-row-2">
                <div>
                  <label className="label">Customer Name</label>
                  <input className="input" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Karthik Raja" />
                </div>
                <div>
                  <label className="label">Phone Number</label>
                  <input className="input" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="9876543210" />
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="label">Channel / Platform</label>
                  <select className="select" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                    <option value="Direct">Direct Web/Call</option>
                    <option value="Swiggy">Swiggy</option>
                    <option value="Zomato">Zomato</option>
                    <option value="ONDC">ONDC</option>
                  </select>
                </div>
                <div>
                  <label className="label">Kitchen Notes</label>
                  <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Spice level, cutlery..." />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label className="label" style={{ margin: 0 }}>Order Items (Multi-Brand Supported)</label>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleAddLine}>+ Add Dish</button>
                </div>
                {cart.map((row, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 36px', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <select
                      className="select"
                      required
                      value={row.menu_item_id}
                      onChange={(e) => handleCartChange(idx, 'menu_item_id', e.target.value)}
                    >
                      <option value="">-- Select Available Dish --</option>
                      {availableMenu.map((m) => (
                        <option key={m.id} value={m.id}>
                          [{m.brand_name}] {m.name} — ₹{m.price}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="25"
                      className="input"
                      value={row.quantity}
                      onChange={(e) => handleCartChange(idx, 'quantity', e.target.value)}
                    />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveLine(idx)}>×</button>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ORDER MODAL */}
      {editOrder && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>// EDIT {editOrder.order_code}</h3>
            <form onSubmit={handleUpdateOrder} className="form-grid">
              <div>
                <label className="label">Order Status</label>
                <select className="select" value={editOrder.status} onChange={(e) => setEditOrder({ ...editOrder, status: e.target.value })}>
                  {STATUS_FLOW.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-row-2">
                <div>
                  <label className="label">Customer Name</label>
                  <input className="input" value={editOrder.customer_name} onChange={(e) => setEditOrder({ ...editOrder, customer_name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" value={editOrder.customer_phone} onChange={(e) => setEditOrder({ ...editOrder, customer_phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <input className="input" value={editOrder.notes} onChange={(e) => setEditOrder({ ...editOrder, notes: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditOrder(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
