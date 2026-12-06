import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Heart,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type {
  AddressItem,
  AuthUser,
  LocationItem,
  OrderNotification,
  OrderRecord,
  ProductItem,
} from '../types';
import { ResilientProductImage } from './CategoryIcons';

interface CustomerOrdersViewProps {
  user: AuthUser;
  locations: LocationItem[];
  initialTab?: 'orders' | 'wishlist' | 'addresses' | 'notifications';
  onAddToCart: (product: ProductItem) => void;
  onRefreshWishlist: () => void;
  onLogout: () => void;
}

const ORDER_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packing', label: 'Packing' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'out_for_delivery', label: 'On the Way' },
  { key: 'delivered', label: 'Delivered' },
];

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({
  user,
  locations,
  initialTab = 'orders',
  onAddToCart,
  onRefreshWishlist,
  onLogout,
}) => {
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'notifications'>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wishlist, setWishlist] = useState<ProductItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // New Address state
  const [showAddForm, setShowAddForm] = useState(false);
  const [addrLocationId, setAddrLocationId] = useState(locations[0]?.id || 1);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user.name);
  const [addrPhone, setAddrPhone] = useState(user.mobile);
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrPincode, setAddrPincode] = useState(locations[0]?.pincode || '637101');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [oRes, wRes, aRes, nRes] = await Promise.all([
        apiFetch<{ orders: OrderRecord[] }>('/api/shop/orders'),
        apiFetch<{ items: ProductItem[] }>('/api/shop/wishlist'),
        apiFetch<{ addresses: AddressItem[] }>('/api/shop/addresses'),
        apiFetch<{ notifications: OrderNotification[] }>('/api/shop/notifications'),
      ]);
      setOrders(oRes.orders);
      setWishlist(wRes.items);
      setAddresses(aRes.addresses);
      setNotifications(nRes.notifications);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    loadAll();
  }, []);

  const handleCancelOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/shop/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      });
      setMessage('Order cancelled and stock restored.');
      loadAll();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to cancel order.');
    }
  };

  const handleToggleWishlist = async (productId: number) => {
    await apiFetch('/api/shop/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
    onRefreshWishlist();
    loadAll();
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/shop/addresses', {
        method: 'POST',
        body: JSON.stringify({
          locationId: addrLocationId,
          label: addrLabel,
          recipientName: addrName,
          phone: addrPhone,
          streetLine: addrStreet,
          landmark: addrLandmark,
          pincode: addrPincode,
          isDefault: addresses.length === 0,
        }),
      });
      setShowAddForm(false);
      setAddrStreet('');
      setAddrLandmark('');
      setMessage('Delivery address saved.');
      loadAll();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save address.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    await apiFetch(`/api/shop/addresses/${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-24 space-y-6">
      {/* Account Summary Header */}
      <div className="rounded-3xl bg-white border border-[#DCE6DC] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#14532D] flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#111C14]">{user.name}</h1>
            <div className="text-xs text-[#4B5E4F] flex flex-wrap items-center gap-x-2">
              <span className="font-mono tabular-nums">+91 {user.mobile}</span>
              {user.email && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{user.email}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-[#15803D] font-semibold">Customer Account</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#CBD8CB] text-xs font-semibold text-[#233327] flex items-center gap-1.5 hover:bg-[#F4F8F3]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-[#EEF4ED] p-1 rounded-2xl">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, Icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlist.length})`, Icon: Heart },
            { id: 'addresses', label: `Addresses (${addresses.length})`, Icon: MapPin },
            { id: 'notifications', label: `Updates (${notifications.length})`, Icon: Bell },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === id ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F] hover:text-[#111C14]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {message && (
        <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2.5 text-xs font-medium text-[#166534]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#4B5E4F]">Loading your account data...</div>
      ) : (
        <>
          {/* ORDERS & TRACKING */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#DCE6DC] p-10 text-center space-y-2">
                  <Package className="w-10 h-10 text-[#15803D] mx-auto" />
                  <h2 className="font-bold text-[#111C14]">No orders yet</h2>
                  <p className="text-sm text-[#4B5E4F]">
                    Place your first Cash on Delivery order and track every step live here.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const stepIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
                  const isCancelled = order.status === 'cancelled';
                  const canCancel = ['placed', 'confirmed'].includes(order.status);

                  return (
                    <div
                      key={order.id}
                      className="rounded-3xl bg-white border border-[#DCE6DC] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EBF2EB] pb-3.5">
                        <div>
                          <div className="font-mono font-bold text-base text-[#14532D] tabular-nums">
                            {order.order_number}
                          </div>
                          <div className="text-xs text-[#4B5E4F] mt-0.5">
                            {order.location_name_en} ({order.location_name_ta}) · Cash on Delivery ·{' '}
                            {new Date(order.created_at + 'Z').toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-base font-bold text-[#111C14]">
                            {formatINR(order.total_amount)}
                          </div>
                          <div
                            className={`text-xs font-semibold ${
                              isCancelled
                                ? 'text-[#B91C1C]'
                                : order.status === 'delivered'
                                ? 'text-[#15803D]'
                                : 'text-[#A16207]'
                            }`}
                          >
                            Status: {order.status.replace(/_/g, ' ').toUpperCase()}
                          </div>
                        </div>
                      </div>

                      {/* Order Tracking Progress */}
                      {!isCancelled ? (
                        <div className="overflow-x-auto no-scrollbar py-1">
                          <div className="flex items-center justify-between min-w-[520px] gap-1">
                            {ORDER_STEPS.map((st, idx) => {
                              const done = idx <= stepIdx;
                              return (
                                <div key={st.key} className="flex-1 flex flex-col items-center">
                                  <div className="w-full flex items-center">
                                    <div
                                      className={`h-1 flex-1 ${
                                        idx === 0
                                          ? 'bg-transparent'
                                          : idx <= stepIdx
                                          ? 'bg-[#15803D]'
                                          : 'bg-[#DCE6DC]'
                                      }`}
                                    />
                                    <div
                                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                        done
                                          ? 'bg-[#15803D] text-white'
                                          : 'bg-[#EDF3EC] text-[#6B7D6F]'
                                      }`}
                                    >
                                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                                    </div>
                                    <div
                                      className={`h-1 flex-1 ${
                                        idx === ORDER_STEPS.length - 1
                                          ? 'bg-transparent'
                                          : idx < stepIdx
                                          ? 'bg-[#15803D]'
                                          : 'bg-[#DCE6DC]'
                                      }`}
                                    />
                                  </div>
                                  <span
                                    className={`text-[10px] mt-1.5 font-medium whitespace-nowrap ${
                                      done ? 'text-[#14532D] font-semibold' : 'text-[#6B7D6F]'
                                    }`}
                                  >
                                    {st.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B] flex items-center gap-2">
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>Order cancelled: {order.cancellation_reason || 'Cancelled'}</span>
                        </div>
                      )}

                      {/* Delivery Partner + Address */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-[#F6FAF5] rounded-2xl p-3.5">
                        <div>
                          <div className="font-semibold text-[#14532D] mb-0.5">
                            Delivery Address
                          </div>
                          <div className="text-[#233327]">
                            {order.address.recipientName} ({order.address.label}) ·{' '}
                            {order.address.streetLine}
                          </div>
                          <div className="text-[#4B5E4F]">
                            {order.address.townEn} — {order.address.pincode} · +91{' '}
                            {order.address.phone}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-[#14532D] mb-0.5">
                            Delivery Partner
                          </div>
                          {order.partner_name ? (
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-semibold text-[#111C14]">
                                  {order.partner_name}
                                </div>
                                <div className="font-mono text-[#4B5E4F]">
                                  +91 {order.partner_mobile}
                                </div>
                              </div>
                              <a
                                href={`tel:+91${order.partner_mobile}`}
                                className="min-h-[36px] px-3 rounded-xl bg-[#15803D] text-white font-semibold inline-flex items-center gap-1"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                Call
                              </a>
                            </div>
                          ) : (
                            <div className="text-[#4B5E4F]">
                              Assigning nearest delivery partner in {order.location_name_en}...
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Items */}
                      <div className="space-y-1.5 text-xs">
                        {order.items.map((it) => (
                          <div
                            key={it.id}
                            className="flex items-center justify-between py-1 border-b border-[#F1F5F0] last:border-0 tabular-nums"
                          >
                            <span>
                              <strong>{it.quantity}×</strong> {it.product_name_en}{' '}
                              <span className="text-[#4B5E4F]">({it.unit})</span>
                            </span>
                            <span className="font-semibold">{formatINR(it.line_total)}</span>
                          </div>
                        ))}
                      </div>

                      {canCancel && (
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            className="min-h-[40px] px-4 rounded-xl border border-[#FECACA] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* WISHLIST */}
          {tab === 'wishlist' && (
            <div>
              {wishlist.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#DCE6DC] p-10 text-center space-y-2">
                  <Heart className="w-10 h-10 text-[#15803D] mx-auto" />
                  <h2 className="font-bold text-[#111C14]">Your wishlist is empty</h2>
                  <p className="text-sm text-[#4B5E4F]">
                    Tap the heart icon on any product to save it for quick repeat shopping.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {wishlist.map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-2xl bg-white border border-[#DCE6DC] overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[4/3] bg-[#F4F8F3] relative">
                        <ResilientProductImage
                          src={prod.image_url}
                          alt={prod.name_en}
                          iconKey={prod.category_icon_key}
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleWishlist(prod.id)}
                          aria-label="Remove from wishlist"
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-[#DC2626] flex items-center justify-center shadow-xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#111C14] line-clamp-2">
                            {prod.name_en}
                          </div>
                          <div className="text-xs text-[#4B5E4F]">{prod.unit}</div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#14532D] tabular-nums">
                            {formatINR(prod.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddToCart(prod)}
                            className="min-h-[36px] px-3 rounded-xl bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SAVED ADDRESSES */}
          {tab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-bold text-[#111C14]">Saved Delivery Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddForm((s) => !s)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add Address
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="rounded-2xl bg-white border border-[#DCE6DC] p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Delivery Town</label>
                      <select
                        value={addrLocationId}
                        onChange={(e) => {
                          const id = Number(e.target.value);
                          setAddrLocationId(id);
                          const found = locations.find((l) => l.id === id);
                          if (found) setAddrPincode(found.pincode);
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm bg-white"
                      >
                        {locations.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name_en} ({l.name_ta}) — {l.pincode}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Address Label</label>
                      <input
                        type="text"
                        required
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Home / Shop / Office"
                        className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      placeholder="Recipient Name"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-Digit Mobile"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Door Number, Street Name, Area"
                    className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={addrLandmark}
                      onChange={(e) => setAddrLandmark(e.target.value)}
                      placeholder="Landmark (Optional)"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                    />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={addrPincode}
                      onChange={(e) => setAddrPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Pincode"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold"
                  >
                    Save Delivery Address
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-sm text-[#111C14]">
                        {a.label} · {a.recipient_name}
                      </div>
                      <div className="text-[#2D3D31]">{a.street_line}</div>
                      {a.landmark && <div className="text-[#4B5E4F]">Near {a.landmark}</div>}
                      <div className="text-[#15803D] font-medium">
                        {a.location_name_en} ({a.location_name_ta}) · {a.pincode}
                      </div>
                      <div className="font-mono text-[#4B5E4F]">+91 {a.phone}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      aria-label="Delete address"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#991B1B] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {tab === 'notifications' && (
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#DCE6DC] p-10 text-center text-sm text-[#4B5E4F]">
                  No delivery status notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl bg-white border border-[#DCE6DC] p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-[#14532D]">{n.title}</div>
                      <div className="text-[11px] text-[#6B7D6F] tabular-nums">
                        {new Date(n.created_at + 'Z').toLocaleString('en-IN')}
                      </div>
                    </div>
                    <p className="text-xs text-[#2D3D31]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
