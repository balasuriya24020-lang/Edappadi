import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Phone,
  RefreshCw,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type { AuthUser, OrderRecord } from '../types';

interface DeliveryDashboardProps {
  user: AuthUser;
  onExitToStore: () => void;
  onLogout: () => void;
}

interface PartnerProfile {
  id: number;
  name: string;
  mobile: string;
  vehicle_type: string;
  vehicle_number: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  is_available: number;
  total_deliveries: number;
  total_earnings: number;
  location_name_en: string | null;
  location_name_ta: string | null;
}

export const DeliveryDashboard: React.FC<DeliveryDashboardProps> = ({
  onExitToStore,
  onLogout,
}) => {
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [assignedOrders, setAssignedOrders] = useState<OrderRecord[]>([]);
  const [availableOrders, setAvailableOrders] = useState<OrderRecord[]>([]);
  const [completedOrders, setCompletedOrders] = useState<OrderRecord[]>([]);
  const [tab, setTab] = useState<'active' | 'available' | 'history'>('active');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        partner: PartnerProfile;
        assignedOrders: OrderRecord[];
        availableOrders: OrderRecord[];
        completedOrders: OrderRecord[];
      }>('/api/delivery/dashboard');
      setPartner(res.partner);
      setAssignedOrders(res.assignedOrders);
      setAvailableOrders(res.availableOrders);
      setCompletedOrders(res.completedOrders);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to load delivery dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const toggleAvailability = async () => {
    if (!partner) return;
    const next = partner.is_available === 1 ? 0 : 1;
    await apiFetch('/api/delivery/availability', {
      method: 'PATCH',
      body: JSON.stringify({ is_available: next === 1 }),
    });
    setPartner({ ...partner, is_available: next });
  };

  const handleAcceptOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/delivery/orders/${orderId}/accept`, { method: 'POST' });
      setNotice('Order accepted! Head to store pickup.');
      setTab('active');
      loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to accept order.');
    }
  };

  const handleUpdateStatus = async (
    orderId: number,
    status: 'picked_up' | 'out_for_delivery' | 'delivered'
  ) => {
    try {
      await apiFetch(`/api/delivery/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(
        status === 'delivered'
          ? 'Delivery confirmed and COD collection recorded! Earnings credited.'
          : `Order updated to ${status.replace(/_/g, ' ')}.`
      );
      loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F4] pb-16">
      {/* Header */}
      <header className="bg-[#14532D] text-white px-4 sm:px-6 py-4 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="EDAPPADI EXPRESS Logo"
              className="w-11 h-11 rounded-xl bg-white p-1 object-contain"
            />
            <div>
              <h1 className="font-bold text-base leading-tight">Delivery Partner Console</h1>
              <p className="text-xs text-[#FEF08A]">
                {partner?.name || 'Partner'} · {partner?.location_name_en || 'Edappadi Zone'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs font-semibold hover:bg-white/20 inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={onExitToStore}
              className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs font-semibold hover:bg-white/20 inline-flex items-center gap-1"
            >
              <Store className="w-3.5 h-3.5" />
              Store
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[38px] px-3 rounded-xl bg-[#FACC15] text-[#111C14] text-xs font-bold inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs font-semibold text-[#166534]">
            {notice}
          </div>
        )}

        {loading && !partner ? (
          <div className="py-16 text-center text-sm text-[#4B5E4F]">Loading partner console...</div>
        ) : partner && partner.approval_status !== 'approved' ? (
          /* Pending or Rejected Approval State */
          <div className="rounded-3xl bg-white border border-[#DCE6DC] p-8 max-w-lg mx-auto text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FEFCE8] border border-[#FDE047] text-[#A16207] mx-auto flex items-center justify-center">
              <Clock className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#111C14]">
                {partner.approval_status === 'rejected'
                  ? 'Application Not Approved'
                  : 'Admin Approval Pending'}
              </h2>
              <p className="text-sm text-[#4B5E4F] mt-1.5">
                {partner.approval_status === 'rejected'
                  ? 'Your delivery partner application was declined by Admin. Please contact EDAPPADI EXPRESS office.'
                  : 'Your delivery partner registration is under review by EDAPPADI EXPRESS Admin. Once approved, live delivery orders will unlock automatically.'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6FAF5] p-4 text-xs text-left space-y-1">
              <div>
                <strong>Partner:</strong> {partner.name} (+91 {partner.mobile})
              </div>
              <div>
                <strong>Vehicle:</strong> {partner.vehicle_type} ({partner.vehicle_number || '—'})
              </div>
              <div>
                <strong>Preferred Town:</strong> {partner.location_name_en || 'Edappadi'}
              </div>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="min-h-[44px] px-5 rounded-xl bg-[#15803D] text-white text-xs font-bold"
            >
              Check Approval Status
            </button>
          </div>
        ) : (
          partner && (
            <>
              {/* Earnings & Availability Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#4B5E4F]">Duty Status</div>
                    <div className="text-base font-bold text-[#111C14] mt-0.5">
                      {partner.is_available === 1 ? 'Online for Deliveries' : 'Offline'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAvailability}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors ${
                      partner.is_available === 1
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#E5ECE5] text-[#2D3D31]'
                    }`}
                  >
                    {partner.is_available === 1 ? 'Go Offline' : 'Go Online'}
                  </button>
                </div>

                <div className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#DCFCE7] text-[#14532D] flex items-center justify-center">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[#4B5E4F]">Completed Deliveries</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#111C14]">
                      {partner.total_deliveries}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#FEF08A] text-[#713F12] flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[#4B5E4F]">Total Earnings</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#14532D]">
                      {formatINR(partner.total_earnings)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1.5 bg-[#E6EFE6] p-1 rounded-2xl">
                {[
                  { id: 'active', label: `Active (${assignedOrders.length})` },
                  { id: 'available', label: `Available (${availableOrders.length})` },
                  { id: 'history', label: `History (${completedOrders.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as 'active' | 'available' | 'history')}
                    className={`min-h-[42px] rounded-xl text-xs font-bold transition-colors ${
                      tab === t.id ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* ACTIVE ASSIGNED DELIVERIES */}
              {tab === 'active' && (
                <div className="space-y-4">
                  {assignedOrders.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-10 text-center space-y-2">
                      <Package className="w-9 h-9 text-[#15803D] mx-auto" />
                      <div className="font-bold text-[#111C14]">No active deliveries assigned</div>
                      <p className="text-xs text-[#4B5E4F]">
                        Check the Available tab to claim new orders or wait for Admin assignment.
                      </p>
                    </div>
                  ) : (
                    assignedOrders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-3xl bg-white border border-[#DCE6DC] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFF4EF] pb-3">
                          <div>
                            <div className="font-mono font-bold text-base text-[#14532D]">
                              {order.order_number} · {order.location_name_en}
                            </div>
                            <div className="text-xs text-[#4B5E4F] mt-0.5">
                              Status:{' '}
                              <strong className="text-[#111C14]">
                                {(order.assignment_status || order.status).replace(/_/g, ' ').toUpperCase()}
                              </strong>{' '}
                              · Payout {formatINR(order.partner_payout || 30)}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#FEFCE8] border border-[#FDE047] px-3 py-1.5 text-right tabular-nums">
                            <div className="text-[10px] font-semibold text-[#713F12]">
                              Collect Cash (COD)
                            </div>
                            <div className="text-base font-bold text-[#14532D] font-mono">
                              {formatINR(order.total_amount)}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-[#F6FAF5] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="font-bold text-sm text-[#111C14] flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-[#15803D]" />
                              {order.address.recipientName || order.customer_name}
                            </div>
                            <div className="text-[#233327]">
                              {order.address.streetLine}
                              {order.address.landmark ? ` (Near ${order.address.landmark})` : ''}
                            </div>
                            <div className="text-[#4B5E4F]">
                              {order.address.townEn} — {order.address.pincode}
                            </div>
                          </div>
                          <a
                            href={`tel:+91${order.address.phone || order.customer_mobile}`}
                            className="min-h-[42px] px-4 rounded-xl bg-[#14532D] text-white font-bold inline-flex items-center gap-1.5"
                          >
                            <Phone className="w-4 h-4" />
                            Call +91 {order.address.phone || order.customer_mobile}
                          </a>
                        </div>

                        <div className="text-xs space-y-1">
                          {order.items.map((it) => (
                            <div key={it.id} className="flex justify-between tabular-nums">
                              <span>
                                <strong>{it.quantity}×</strong> {it.product_name_en} ({it.unit})
                              </span>
                              <span className="font-mono">{formatINR(it.line_total)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                          {order.assignment_status === 'assigned' && (
                            <button
                              type="button"
                              onClick={() => handleAcceptOrder(order.id)}
                              className="sm:col-span-3 min-h-[46px] rounded-xl bg-[#15803D] text-white font-bold text-sm"
                            >
                              Accept Assigned Delivery
                            </button>
                          )}
                          {order.assignment_status === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(order.id, 'picked_up')}
                              className="sm:col-span-3 min-h-[46px] rounded-xl bg-[#15803D] text-white font-bold text-sm flex items-center justify-center gap-2"
                            >
                              <Package className="w-4 h-4" />
                              Confirm Order Picked Up
                            </button>
                          )}
                          {order.assignment_status === 'picked_up' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(order.id, 'out_for_delivery')}
                              className="sm:col-span-3 min-h-[46px] rounded-xl bg-[#EAB308] text-[#111C14] font-bold text-sm flex items-center justify-center gap-2"
                            >
                              <Navigation className="w-4 h-4" />
                              Start Out for Delivery
                            </button>
                          )}
                          {order.assignment_status === 'out_for_delivery' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(order.id, 'delivered')}
                              className="sm:col-span-3 min-h-[48px] rounded-xl bg-[#15803D] text-white font-bold text-sm flex items-center justify-center gap-2"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Confirm Delivered & COD Collected ({formatINR(order.total_amount)})
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* AVAILABLE ORDERS TO CLAIM */}
              {tab === 'available' && (
                <div className="space-y-3.5">
                  {availableOrders.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-10 text-center text-sm text-[#4B5E4F]">
                      No unassigned orders available right now.
                    </div>
                  ) : (
                    availableOrders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="text-xs space-y-1">
                          <div className="font-mono font-bold text-sm text-[#14532D]">
                            {order.order_number} · {order.location_name_en} ({order.location_name_ta})
                          </div>
                          <div className="text-[#233327]">
                            {order.address.streetLine} · {order.items.length} items
                          </div>
                          <div className="font-semibold text-[#111C14] flex items-center gap-1.5">
                            <Banknote className="w-4 h-4 text-[#15803D]" />
                            COD {formatINR(order.total_amount)} · Delivery Payout ₹30
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAcceptOrder(order.id)}
                          className="min-h-[42px] px-5 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
                        >
                          Accept Delivery
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* COMPLETED DELIVERY HISTORY */}
              {tab === 'history' && (
                <div className="rounded-2xl bg-white border border-[#DCE6DC] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F6FAF5] text-[#4B5E4F] border-b border-[#E7EFE7]">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Order</th>
                          <th className="py-3 px-4 font-semibold">Town & Customer</th>
                          <th className="py-3 px-4 font-semibold text-right">COD Collected</th>
                          <th className="py-3 px-4 font-semibold text-right">Your Earnings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFF4EF] tabular-nums">
                        {completedOrders.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-10 text-center text-[#4B5E4F]">
                              No completed deliveries yet.
                            </td>
                          </tr>
                        ) : (
                          completedOrders.map((o) => (
                            <tr key={o.id}>
                              <td className="py-3 px-4 font-mono font-bold text-[#14532D]">
                                {o.order_number}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#111C14]">
                                  {o.customer_name}
                                </div>
                                <div className="text-[11px] text-[#4B5E4F]">
                                  {o.location_name_en}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono">
                                {formatINR(o.total_amount)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-[#15803D]">
                                +{formatINR(o.partner_payout || 30)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )
        )}
      </div>
    </div>
  );
};
