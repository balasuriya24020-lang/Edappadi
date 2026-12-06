import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  Edit3,
  FolderTree,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Share2,
  Shield,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import {
  prepareAndroidProjectZip,
  sharePreparedZip,
  type PreparedZipArtifact,
} from '../lib/downloadZip';
import type { AuthUser, CategoryItem, LocationItem, OrderRecord, ProductItem } from '../types';
import { ResilientProductImage } from './CategoryIcons';

interface AdminDashboardProps {
  user: AuthUser;
  onExitToStore: () => void;
  onLogout: () => void;
  onCatalogUpdated: () => void;
}

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'locations'
  | 'customers'
  | 'partners'
  | 'team';

interface AdminStats {
  totals: {
    totalOrders: number;
    totalRevenue: number;
    collectedCodRevenue: number;
    activeOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    dailySales: number;
    dailyOrders: number;
    weeklySales: number;
    monthlySales: number;
  };
  counts: {
    products: number;
    lowStockProducts: number;
    categories: number;
    customers: number;
    deliveryPartners: number;
    pendingPartners: number;
    activeLocations: number;
  };
  townBreakdown: Array<{
    id: number;
    name_en: string;
    name_ta: string;
    is_active: number;
    delivery_charge: number;
    order_count: number;
    revenue: number;
  }>;
}

interface AdminCustomer {
  id: number;
  name: string;
  email: string | null;
  mobile: string;
  is_active: number;
  order_count: number;
  total_spent: number;
  created_at: string;
}

interface AdminPartner {
  id: number;
  name: string;
  email: string | null;
  mobile: string;
  vehicle_type: string;
  vehicle_number: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  is_available: number;
  total_deliveries: number;
  total_earnings: number;
  location_name_en: string | null;
  created_at: string;
}

interface AdminAccount {
  id: number;
  name: string;
  email: string | null;
  mobile: string;
  created_at: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onExitToStore,
  onLogout,
  onCatalogUpdated,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [partners, setPartners] = useState<AdminPartner[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);

  const [prodSearch, setProdSearch] = useState('');
  const [prodCategoryFilter, setProdCategoryFilter] = useState<number>(0);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  // Add/Edit Product Modal
  const [editingProduct, setEditingProduct] = useState<Partial<ProductItem> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New Category state
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatTa, setNewCatTa] = useState('');

  // New Admin state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminMobile, setNewAdminMobile] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');

  // Assign partner selection per order
  const [assignPartnerMap, setAssignPartnerMap] = useState<Record<number, number>>({});
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [preparedZip, setPreparedZip] = useState<PreparedZipArtifact | null>(null);

  useEffect(() => {
    return () => {
      if (preparedZip?.blobUrl) {
        URL.revokeObjectURL(preparedZip.blobUrl);
      }
    };
  }, [preparedZip]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [st, ord, prod, cat, loc, cust, part, adm] = await Promise.all([
        apiFetch<AdminStats>('/api/admin/stats'),
        apiFetch<{ orders: OrderRecord[] }>('/api/admin/orders'),
        apiFetch<{ products: ProductItem[] }>('/api/admin/products'),
        apiFetch<{ categories: CategoryItem[] }>('/api/admin/categories'),
        apiFetch<{ locations: LocationItem[] }>('/api/admin/locations'),
        apiFetch<{ customers: AdminCustomer[] }>('/api/admin/customers'),
        apiFetch<{ partners: AdminPartner[] }>('/api/admin/delivery-partners'),
        apiFetch<{ admins: AdminAccount[] }>('/api/admin/admins'),
      ]);
      setStats(st);
      setOrders(ord.orders);
      setProducts(prod.products);
      setCategories(cat.categories);
      setLocations(loc.locations);
      setCustomers(cust.customers);
      setPartners(part.partners);
      setAdmins(adm.admins);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const approvedPartners = partners.filter((p) => p.approval_status === 'approved');

  const handleOrderStatus = async (orderId: number, status: string) => {
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Order status updated to ${status.replace(/_/g, ' ')}.`);
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleAssignPartner = async (orderId: number) => {
    const partnerId = assignPartnerMap[orderId] || approvedPartners[0]?.id;
    if (!partnerId) {
      flash('Approve a delivery partner first before assigning orders.');
      return;
    }
    try {
      await apiFetch(`/api/admin/orders/${orderId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ deliveryPartnerId: partnerId, partnerPayout: 30 }),
      });
      flash('Delivery partner assigned and customer notified.');
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to assign partner.');
    }
  };

  const handlePartnerApproval = async (partnerId: number, approval_status: 'approved' | 'rejected') => {
    try {
      await apiFetch(`/api/admin/delivery-partners/${partnerId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approval_status }),
      });
      flash(`Delivery partner marked as ${approval_status}.`);
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to update approval.');
    }
  };

  const handleLocationSave = async (loc: LocationItem) => {
    try {
      await apiFetch(`/api/admin/locations/${loc.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          delivery_charge: loc.delivery_charge,
          free_delivery_above: loc.free_delivery_above,
          estimated_minutes: loc.estimated_minutes,
          is_active: loc.is_active === 1,
        }),
      });
      flash(`Updated ${loc.name_en} service settings.`);
      onCatalogUpdated();
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to update town.');
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ imageUrl: string }>('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      setEditingProduct((prev) => (prev ? { ...prev, image_url: res.imageUrl } : prev));
      flash('Product image uploaded.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const payload = {
        category_id: Number(editingProduct.category_id || categories[0]?.id),
        name_en: editingProduct.name_en,
        name_ta: editingProduct.name_ta || editingProduct.name_en,
        description_en: editingProduct.description_en || '',
        unit: editingProduct.unit || '1 Pack',
        price: Number(editingProduct.price),
        mrp: Number(editingProduct.mrp || editingProduct.price),
        stock: Number(editingProduct.stock ?? 20),
        is_available: editingProduct.is_available !== 0,
        is_featured: Boolean(editingProduct.is_featured),
        is_demo_price: Boolean(editingProduct.is_demo_price),
        image_url: editingProduct.image_url,
      };
      if (editingProduct.id) {
        await apiFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        flash('Product updated.');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        flash('New product added to catalog.');
      }
      setEditingProduct(null);
      onCatalogUpdated();
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      flash('Product deleted.');
      onCatalogUpdated();
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name_en: newCatEn, name_ta: newCatTa }),
      });
      setNewCatEn('');
      setNewCatTa('');
      flash('Category created.');
      onCatalogUpdated();
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to create category.');
    }
  };

  const handleToggleCategory = async (cat: CategoryItem) => {
    await apiFetch(`/api/admin/categories/${cat.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: cat.is_active !== 1 }),
    });
    onCatalogUpdated();
    loadData();
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify({
          name: newAdminName,
          email: newAdminEmail,
          mobile: newAdminMobile,
          password: newAdminPassword,
        }),
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminMobile('');
      setNewAdminPassword('');
      flash('Additional Admin account created securely.');
      loadData();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Unable to create Admin account.');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = prodCategoryFilter === 0 || p.category_id === prodCategoryFilter;
    const q = prodSearch.trim().toLowerCase();
    const matchSearch =
      !q || p.name_en.toLowerCase().includes(q) || p.name_ta.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const navItems: Array<{ id: AdminTab; label: string; Icon: React.FC<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Sales & Overview', Icon: BarChart3 },
    { id: 'orders', label: 'Orders', Icon: ShoppingBag, badge: stats?.totals.activeOrders },
    { id: 'products', label: 'Products', Icon: Package, badge: stats?.counts.products },
    { id: 'categories', label: 'Categories', Icon: FolderTree },
    { id: 'locations', label: '5 Towns', Icon: MapPin },
    { id: 'customers', label: 'Customers', Icon: Users },
    { id: 'partners', label: 'Delivery Partners', Icon: Truck, badge: stats?.counts.pendingPartners },
    { id: 'team', label: 'Admins & APK', Icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7F4] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="lg:w-64 bg-[#14532D] text-white shrink-0 flex flex-col">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <img
            src="/logo.png"
            alt="EDAPPADI EXPRESS Logo"
            className="w-11 h-11 rounded-xl bg-white p-1 object-contain"
          />
          <div className="min-w-0">
            <div className="font-bold text-sm truncate">EDAPPADI EXPRESS</div>
            <div className="text-[11px] text-[#FEF08A] truncate">Admin · {user.name}</div>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
          {navItems.map(({ id, label, Icon, badge }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#FACC15] text-[#111C14]'
                  : 'text-white/85 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    tab === id ? 'text-[#14532D] font-bold' : 'text-[#FEF08A]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-3 border-t border-white/10 hidden lg:flex flex-col gap-2">
          <button
            type="button"
            onClick={onExitToStore}
            className="min-h-[40px] px-3 rounded-xl bg-white/10 text-xs font-semibold text-white hover:bg-white/20 flex items-center gap-2"
          >
            <Store className="w-4 h-4" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#FECACA] hover:bg-white/10 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-[#DCE6DC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-[#111C14]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-xs text-[#4B5E4F]">
              Signed in as {user.name} ({user.email || user.mobile})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="min-h-[40px] px-3 rounded-xl border border-[#CBD8CB] text-xs font-semibold text-[#233327] flex items-center gap-1.5 hover:bg-[#F4F8F3]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={onExitToStore}
              className="lg:hidden min-h-[40px] px-3 rounded-xl bg-[#14532D] text-white text-xs font-semibold"
            >
              Store
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="lg:hidden min-h-[40px] px-3 rounded-xl border border-[#FECACA] text-[#991B1B] text-xs font-semibold"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="p-5 space-y-6 max-w-6xl mx-auto">
          {toast && (
            <div className="rounded-xl bg-[#14532D] text-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} aria-label="Dismiss notice">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading && !stats ? (
            <div className="py-16 text-center text-sm text-[#4B5E4F]">Loading dashboard...</div>
          ) : (
            <>
              {/* ================= OVERVIEW & SALES ================= */}
              {tab === 'overview' && stats && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Daily Sales (Today)',
                        value: formatINR(stats.totals.dailySales || 0),
                        sub: `${stats.totals.dailyOrders || 0} orders today`,
                      },
                      {
                        label: 'Weekly Sales (7d)',
                        value: formatINR(stats.totals.weeklySales || 0),
                        sub: `Monthly: ${formatINR(stats.totals.monthlySales || 0)}`,
                      },
                      {
                        label: 'Total COD Revenue',
                        value: formatINR(stats.totals.totalRevenue || 0),
                        sub: `Collected: ${formatINR(stats.totals.collectedCodRevenue || 0)}`,
                      },
                      {
                        label: 'Orders & Operations',
                        value: String(stats.totals.totalOrders || 0),
                        sub: `${stats.totals.activeOrders || 0} active · ${stats.totals.deliveredOrders || 0} delivered`,
                      },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="rounded-2xl bg-white border border-[#DCE6DC] p-4 space-y-1"
                      >
                        <div className="text-xs font-medium text-[#4B5E4F]">{kpi.label}</div>
                        <div className="text-2xl font-bold text-[#111C14] font-mono tabular-nums">
                          {kpi.value}
                        </div>
                        <div className="text-[11px] text-[#15803D] font-medium tabular-nums">
                          {kpi.sub}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-3.5">
                      <div className="text-[#4B5E4F]">Total Products</div>
                      <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                        {stats.counts.products}
                      </div>
                      <div className="text-[#B45309]">{stats.counts.lowStockProducts} low stock</div>
                    </div>
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-3.5">
                      <div className="text-[#4B5E4F]">Registered Customers</div>
                      <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                        {stats.counts.customers}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-3.5">
                      <div className="text-[#4B5E4F]">Delivery Partners</div>
                      <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                        {stats.counts.deliveryPartners}
                      </div>
                      <div className="text-[#15803D]">{stats.counts.pendingPartners} pending approval</div>
                    </div>
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-3.5">
                      <div className="text-[#4B5E4F]">Active Service Towns</div>
                      <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                        {stats.counts.activeLocations} / 5
                      </div>
                    </div>
                  </div>

                  {/* Town Breakdown Table */}
                  <div className="rounded-2xl bg-white border border-[#DCE6DC] overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E7EFE7] flex items-center justify-between">
                      <h2 className="font-bold text-sm text-[#111C14]">
                        Sales Report by Service Town
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab('locations')}
                        className="text-xs font-semibold text-[#15803D] hover:underline"
                      >
                        Manage Towns
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F6FAF5] text-[#4B5E4F] border-b border-[#E7EFE7]">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Town</th>
                            <th className="py-2.5 px-4 font-semibold">Status</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Delivery Fee</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Orders</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFF4EF] tabular-nums">
                          {stats.townBreakdown.map((t) => (
                            <tr key={t.id} className="hover:bg-[#FAFDF9]">
                              <td className="py-3 px-4 font-semibold text-[#111C14]">
                                {t.name_en}{' '}
                                <span className="text-[#4B5E4F] font-normal">({t.name_ta})</span>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`font-semibold ${
                                    t.is_active ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                  }`}
                                >
                                  {t.is_active ? 'Active' : 'Disabled'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono">
                                {formatINR(t.delivery_charge)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono">{t.order_count}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-[#14532D]">
                                {formatINR(t.revenue)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= ORDERS & DISPATCH ================= */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-10 text-center text-sm text-[#4B5E4F]">
                      No orders have been placed yet. Customer COD orders will appear here in real time.
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-white border border-[#DCE6DC] p-5 space-y-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFF4EF] pb-3">
                          <div>
                            <div className="font-mono font-bold text-sm text-[#14532D]">
                              {order.order_number} · {order.location_name_en}
                            </div>
                            <div className="text-xs text-[#4B5E4F] mt-0.5">
                              Customer: <strong>{order.customer_name}</strong> (+91{' '}
                              {order.customer_mobile}) ·{' '}
                              {new Date(order.created_at + 'Z').toLocaleString('en-IN')}
                            </div>
                            <div className="text-xs text-[#2D3D31] mt-1">
                              Address: {order.address.streetLine}
                              {order.address.landmark ? `, Near ${order.address.landmark}` : ''} (
                              {order.address.pincode})
                            </div>
                          </div>

                          <div className="text-right tabular-nums">
                            <div className="text-base font-bold text-[#111C14]">
                              {formatINR(order.total_amount)}
                            </div>
                            <div className="text-xs text-[#4B5E4F]">
                              COD · Payment: <strong>{order.payment_status}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="text-xs text-[#2D3D31] space-y-1">
                          {order.items.map((it) => (
                            <div key={it.id} className="flex justify-between tabular-nums">
                              <span>
                                {it.quantity}× {it.product_name_en} ({it.unit})
                              </span>
                              <span className="font-mono">{formatINR(it.line_total)}</span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-[#EFF4EF] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <label className="text-xs font-semibold text-[#4B5E4F]">Status:</label>
                            <select
                              value={order.status}
                              onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                              className="min-h-[38px] rounded-xl border border-[#CBD8CB] px-3 text-xs font-semibold bg-white"
                            >
                              {[
                                'placed',
                                'confirmed',
                                'packing',
                                'assigned',
                                'picked_up',
                                'out_for_delivery',
                                'delivered',
                                'cancelled',
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st.replace(/_/g, ' ').toUpperCase()}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {order.partner_name && (
                              <span className="text-xs text-[#15803D] font-semibold">
                                Assigned: {order.partner_name} (+91 {order.partner_mobile})
                              </span>
                            )}
                            <select
                              value={assignPartnerMap[order.id] || order.delivery_partner_id || ''}
                              onChange={(e) =>
                                setAssignPartnerMap((prev) => ({
                                  ...prev,
                                  [order.id]: Number(e.target.value),
                                }))
                              }
                              className="min-h-[38px] rounded-xl border border-[#CBD8CB] px-3 text-xs bg-white"
                            >
                              <option value="">Select Approved Partner</option>
                              {approvedPartners.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.location_name_en || 'All'})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleAssignPartner(order.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534]"
                            >
                              Assign Partner
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ================= PRODUCTS MANAGEMENT ================= */}
              {tab === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <input
                        type="search"
                        value={prodSearch}
                        onChange={(e) => setProdSearch(e.target.value)}
                        placeholder="Search 300+ products (English or Tamil)..."
                        className="min-h-[42px] flex-1 min-w-[200px] rounded-xl border border-[#CBD8CB] bg-white px-3.5 text-sm"
                      />
                      <select
                        value={prodCategoryFilter}
                        onChange={(e) => setProdCategoryFilter(Number(e.target.value))}
                        className="min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-xs font-semibold"
                      >
                        <option value={0}>All Categories ({products.length})</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name_en} ({c.product_count})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          category_id: categories[0]?.id,
                          name_en: '',
                          name_ta: '',
                          unit: '500 g',
                          price: 50,
                          mrp: 60,
                          stock: 25,
                          is_available: 1,
                          is_featured: 0,
                          is_demo_price: 0,
                        })
                      }
                      className="min-h-[42px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#166534]"
                    >
                      <Plus className="w-4 h-4" />
                      Add New Product
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#DCE6DC] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F6FAF5] text-[#4B5E4F] border-b border-[#E7EFE7]">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Product</th>
                            <th className="py-2.5 px-4 font-semibold">Category</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Price / MRP</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Stock</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFF4EF] tabular-nums">
                          {filteredProducts.slice(0, 80).map((p) => (
                            <tr key={p.id} className="hover:bg-[#FAFDF9]">
                              <td className="py-2.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F4F8F3] shrink-0">
                                    <ResilientProductImage src={p.image_url} alt={p.name_en} />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-[#111C14]">{p.name_en}</div>
                                    <div className="text-[11px] text-[#4B5E4F]">
                                      {p.name_ta} · {p.unit}
                                      {p.is_demo_price === 1 ? ' · Demo Price' : ''}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-4 text-[#374B3B]">{p.category_name_en}</td>
                              <td className="py-2.5 px-4 text-right font-mono">
                                <div className="font-bold text-[#14532D]">{formatINR(p.price)}</div>
                                {p.mrp > p.price && (
                                  <div className="text-[11px] text-[#6B7D6F] line-through">
                                    {formatINR(p.mrp)}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono">
                                <span
                                  className={
                                    p.stock <= 5
                                      ? 'text-[#B91C1C] font-bold'
                                      : 'text-[#111C14] font-semibold'
                                  }
                                >
                                  {p.stock}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingProduct(p)}
                                    className="p-2 rounded-lg text-[#14532D] hover:bg-[#DCFCE7]"
                                    aria-label={`Edit ${p.name_en}`}
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    className="p-2 rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]"
                                    aria-label={`Delete ${p.name_en}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {filteredProducts.length > 80 && (
                      <div className="px-4 py-2.5 text-xs text-[#4B5E4F] bg-[#F6FAF5] border-t border-[#E7EFE7]">
                        Showing first 80 of {filteredProducts.length} matching products. Use search or category filter to narrow down.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ================= CATEGORIES ================= */}
              {tab === 'categories' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddCategory}
                    className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex flex-wrap gap-3 items-end"
                  >
                    <div className="flex-1 min-w-[180px]">
                      <label className="block text-xs font-semibold mb-1">
                        New Category (English)
                      </label>
                      <input
                        type="text"
                        required
                        value={newCatEn}
                        onChange={(e) => setNewCatEn(e.target.value)}
                        placeholder="e.g. Organic Millets"
                        className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <label className="block text-xs font-semibold mb-1">
                        Category Name (Tamil)
                      </label>
                      <input
                        type="text"
                        required
                        value={newCatTa}
                        onChange={(e) => setNewCatTa(e.target.value)}
                        placeholder="e.g. சிறுதானியங்கள்"
                        className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#15803D] text-white text-xs font-bold"
                    >
                      Add Category
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-sm text-[#111C14]">{cat.name_en}</div>
                          <div className="text-xs text-[#15803D]">{cat.name_ta}</div>
                          <div className="text-[11px] text-[#4B5E4F] mt-0.5 tabular-nums">
                            {cat.product_count} products
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(cat)}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold ${
                            cat.is_active === 1
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {cat.is_active === 1 ? 'Active' : 'Hidden'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 5 SERVICE LOCATIONS ================= */}
              {tab === 'locations' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations.map((loc) => (
                    <div
                      key={loc.id}
                      className="rounded-2xl bg-white border border-[#DCE6DC] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-base text-[#111C14]">
                            {loc.name_en} ({loc.name_ta})
                          </h3>
                          <p className="text-xs text-[#4B5E4F] font-mono">Pincode {loc.pincode}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...loc, is_active: loc.is_active === 1 ? 0 : 1 };
                            setLocations((prev) =>
                              prev.map((l) => (l.id === loc.id ? updated : l))
                            );
                            handleLocationSave(updated);
                          }}
                          className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold ${
                            loc.is_active === 1
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {loc.is_active === 1 ? 'Service Enabled' : 'Disabled'}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[#4B5E4F] mb-1">Delivery Fee (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={loc.delivery_charge}
                            onChange={(e) =>
                              setLocations((prev) =>
                                prev.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, delivery_charge: Number(e.target.value) }
                                    : l
                                )
                              )
                            }
                            className="w-full min-h-[38px] rounded-xl border border-[#CBD8CB] px-2.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[#4B5E4F] mb-1">Free Above (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={loc.free_delivery_above}
                            onChange={(e) =>
                              setLocations((prev) =>
                                prev.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, free_delivery_above: Number(e.target.value) }
                                    : l
                                )
                              )
                            }
                            className="w-full min-h-[38px] rounded-xl border border-[#CBD8CB] px-2.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[#4B5E4F] mb-1">Est. Time</label>
                          <input
                            type="text"
                            value={loc.estimated_minutes}
                            onChange={(e) =>
                              setLocations((prev) =>
                                prev.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, estimated_minutes: e.target.value }
                                    : l
                                )
                              )
                            }
                            className="w-full min-h-[38px] rounded-xl border border-[#CBD8CB] px-2.5"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLocationSave(loc)}
                        className="w-full min-h-[40px] rounded-xl bg-[#F4F8F3] border border-[#CBD8CB] text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7]"
                      >
                        Save Town Settings
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* ================= CUSTOMERS ================= */}
              {tab === 'customers' && (
                <div className="rounded-2xl bg-white border border-[#DCE6DC] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F6FAF5] text-[#4B5E4F] border-b border-[#E7EFE7]">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Customer</th>
                          <th className="py-3 px-4 font-semibold">Mobile</th>
                          <th className="py-3 px-4 font-semibold text-right">Orders</th>
                          <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                          <th className="py-3 px-4 font-semibold text-right">Account</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFF4EF] tabular-nums">
                        {customers.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-10 text-center text-[#4B5E4F]">
                              No customers registered yet.
                            </td>
                          </tr>
                        ) : (
                          customers.map((c) => (
                            <tr key={c.id}>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#111C14]">{c.name}</div>
                                <div className="text-[11px] text-[#4B5E4F]">{c.email || '—'}</div>
                              </td>
                              <td className="py-3 px-4 font-mono">+91 {c.mobile}</td>
                              <td className="py-3 px-4 text-right font-mono">{c.order_count}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-[#14532D]">
                                {formatINR(c.total_spent)}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiFetch(`/api/admin/customers/${c.id}`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ is_active: c.is_active !== 1 }),
                                    });
                                    loadData();
                                  }}
                                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                                    c.is_active === 1
                                      ? 'bg-[#DCFCE7] text-[#14532D]'
                                      : 'bg-[#FEE2E2] text-[#991B1B]'
                                  }`}
                                >
                                  {c.is_active === 1 ? 'Active' : 'Suspended'}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ================= DELIVERY PARTNERS ================= */}
              {tab === 'partners' && (
                <div className="space-y-3">
                  {partners.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE6DC] p-10 text-center text-sm text-[#4B5E4F]">
                      No delivery partners registered yet. New applications will appear here for approval.
                    </div>
                  ) : (
                    partners.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white border border-[#DCE6DC] p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 text-xs">
                          <div className="font-bold text-sm text-[#111C14] flex items-center gap-2">
                            <span>{p.name}</span>
                            <span
                              className={`text-[11px] font-bold uppercase ${
                                p.approval_status === 'approved'
                                  ? 'text-[#15803D]'
                                  : p.approval_status === 'rejected'
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#B45309]'
                              }`}
                            >
                              · {p.approval_status}
                            </span>
                          </div>
                          <div className="text-[#4B5E4F] font-mono">
                            +91 {p.mobile} · {p.email || 'No email'}
                          </div>
                          <div className="text-[#2D3D31]">
                            {p.vehicle_type} ({p.vehicle_number || 'Unlisted'}) · Town:{' '}
                            {p.location_name_en || 'Edappadi'} · {p.total_deliveries} deliveries ·{' '}
                            {formatINR(p.total_earnings)} earned
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {p.approval_status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handlePartnerApproval(p.id, 'approved')}
                              className="min-h-[38px] px-4 rounded-xl bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve Partner
                            </button>
                          )}
                          {p.approval_status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handlePartnerApproval(p.id, 'rejected')}
                              className="min-h-[38px] px-3.5 rounded-xl border border-[#FECACA] text-[#991B1B] text-xs font-semibold hover:bg-[#FEF2F2]"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ================= ADMIN TEAM & ANDROID APK ================= */}
              {tab === 'team' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-white border border-[#DCE6DC] p-5 space-y-4">
                    <div>
                      <h2 className="font-bold text-base text-[#111C14]">Authorized Admins</h2>
                      <p className="text-xs text-[#4B5E4F]">
                        Public Admin registration is disabled. Only an existing Admin can create
                        additional Admin accounts.
                      </p>
                    </div>

                    <div className="divide-y divide-[#EFF4EF] text-xs">
                      {admins.map((a) => (
                        <div key={a.id} className="py-2.5 flex justify-between items-center">
                          <div>
                            <div className="font-bold text-[#111C14]">{a.name}</div>
                            <div className="text-[#4B5E4F]">{a.email}</div>
                          </div>
                          <div className="font-mono text-[#14532D]">+91 {a.mobile}</div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleCreateAdmin} className="pt-3 border-t border-[#EFF4EF] space-y-2.5">
                      <div className="text-xs font-bold text-[#14532D]">Add Another Admin</div>
                      <input
                        type="text"
                        required
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Admin Full Name"
                        className="w-full min-h-[40px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Admin Email"
                        className="w-full min-h-[40px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={newAdminMobile}
                        onChange={(e) =>
                          setNewAdminMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="10-Digit Mobile Number"
                        className="w-full min-h-[40px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="Secure Password (8+ characters)"
                        className="w-full min-h-[40px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                      />
                      <button
                        type="submit"
                        className="w-full min-h-[42px] rounded-xl bg-[#15803D] text-white text-xs font-bold"
                      >
                        Create Authorized Admin
                      </button>
                    </form>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#DCE6DC] p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <img
                        src="/pwa-512x512.png"
                        alt="EDAPPADI EXPRESS 512x512 App Icon"
                        className="w-16 h-16 rounded-2xl border border-[#DCE6DC] p-1 bg-white object-contain"
                      />
                      <div>
                        <h2 className="font-bold text-base text-[#111C14] flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-[#15803D]" />
                          Android APK & PWA Export Ready
                        </h2>
                        <p className="text-xs text-[#4B5E4F]">
                          Official EDAPPADI EXPRESS icon assets generated in all required resolutions.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F6FAF5] border border-[#DCE6DC] p-3.5 text-xs space-y-1.5 text-[#233327]">
                      <div className="font-bold text-[#14532D]">Included Official Android Assets</div>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>Pre-generated native <code className="font-mono">android/</code> Capacitor Gradle project (<code className="font-mono">com.edappadiexpress.app</code>)</li>
                        <li>Official EDAPPADI EXPRESS launcher icons (<code className="font-mono">mipmap-mdpi</code> to <code className="font-mono">xxxhdpi</code> + adaptive green foreground) & splash screen</li>
                        <li>Free GitHub Actions workflow (<code className="font-mono">.github/workflows/build-android-apk.yml</code>) to build APK in the cloud without Android Studio</li>
                      </ul>
                    </div>

                    {!preparedZip ? (
                      <button
                        type="button"
                        disabled={downloadingZip}
                        onClick={async () => {
                          setDownloadingZip(true);
                          setZipProgress(0);
                          const res = await prepareAndroidProjectZip(setZipProgress);
                          setDownloadingZip(false);
                          if (res.ok) {
                            setPreparedZip(res.artifact);
                            flash(
                              `ZIP ready (${res.artifact.sizeLabel}). Tap Save ZIP File or Share to Android Files.`
                            );
                          } else {
                            flash(res.error);
                          }
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-[#15803D] text-white font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#166534] disabled:opacity-70 transition-colors"
                      >
                        <Smartphone className="w-4 h-4 text-[#FACC15]" />
                        <span>
                          {downloadingZip
                            ? `Preparing Verified ZIP${zipProgress > 0 ? ` (${zipProgress}%)` : '...'}`
                            : 'Download Complete Android Project (.zip)'}
                        </span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <a
                          href={preparedZip.blobUrl}
                          download={preparedZip.filename}
                          className="w-full min-h-[44px] rounded-xl bg-[#15803D] text-white font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#166534] transition-colors"
                        >
                          <Download className="w-4 h-4 text-[#FACC15]" />
                          <span>Save ZIP File ({preparedZip.sizeLabel})</span>
                        </a>
                        {preparedZip.canNativeShare && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await sharePreparedZip(preparedZip);
                              if (res.ok) {
                                flash(`Shared ${preparedZip.filename} (${preparedZip.sizeLabel})`);
                              } else if (!res.cancelled && res.error) {
                                flash(res.error);
                              }
                            }}
                            className="w-full min-h-[44px] rounded-xl bg-[#FACC15] text-[#111C14] font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#EAB308] transition-colors"
                          >
                            <Share2 className="w-4 h-4" />
                            <span>Save / Share to Android Files</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-[#111C14] text-[#DCFCE7] p-3.5 text-[11px] font-mono space-y-1 overflow-x-auto">
                      <div className="text-[#FACC15]"># Build installable APK locally (JDK 21 + Android SDK)</div>
                      <div>npm install</div>
                      <div>VITE_API_BASE_URL=&quot;https://YOUR-LIVE-URL&quot; npm run build</div>
                      <div>npx cap sync android</div>
                      <div>cd android &amp;&amp; ./gradlew assembleDebug</div>
                      <div className="text-[#94A3B8]"># Output: android/app/build/outputs/apk/debug/app-debug.apk</div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Product Add/Edit Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white border border-[#DCE6DC] p-6 space-y-3.5 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111C14]">
                {editingProduct.id ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-lg text-[#4B5E4F] hover:bg-[#F4F8F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={editingProduct.category_id || categories[0]?.id}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category_id: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en} ({c.name_ta})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Weight / Unit</label>
                <input
                  type="text"
                  required
                  value={editingProduct.unit || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                  placeholder="e.g. 1 kg, 500 ml, 1 Plate"
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Name (English)</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name_en || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name_en: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Name (Tamil)</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name_ta || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name_ta: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editingProduct.price ?? ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">MRP (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editingProduct.mrp ?? ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, mrp: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Count</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingProduct.stock ?? 20}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Product Image Upload</label>
                <label className="min-h-[42px] rounded-xl border border-dashed border-[#15803D] bg-[#F0FDF4] px-3 text-xs font-semibold text-[#14532D] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#DCFCE7]">
                  <Upload className="w-4 h-4" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload PNG/JPG'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#233327]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.is_featured === 1}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, is_featured: e.target.checked ? 1 : 0 })
                  }
                  className="accent-[#15803D]"
                />
                Featured on Home
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.is_demo_price === 1}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, is_demo_price: e.target.checked ? 1 : 0 })
                  }
                  className="accent-[#15803D]"
                />
                Mark as Demo Price
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.is_available !== 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, is_available: e.target.checked ? 1 : 0 })
                  }
                  className="accent-[#15803D]"
                />
                Visible in Store
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[44px] px-4 rounded-xl border border-[#CBD8CB] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingImage}
                className="min-h-[44px] px-5 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
