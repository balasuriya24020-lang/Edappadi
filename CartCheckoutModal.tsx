import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type { AddressItem, AuthUser, CartItem, LocationItem } from '../types';
import { ResilientProductImage } from './CategoryIcons';

interface CartCheckoutModalProps {
  open: boolean;
  user: AuthUser | null;
  cart: CartItem[];
  selectedLocation: LocationItem | null;
  locations: LocationItem[];
  onClose: () => void;
  onUpdateQty: (productId: number, qty: number) => void;
  onClearCart: () => void;
  onOpenAuth: () => void;
  onChangeLocation: () => void;
  onOrderPlaced: (orderNumber: string) => void;
}

export const CartCheckoutModal: React.FC<CartCheckoutModalProps> = ({
  open,
  user,
  cart,
  selectedLocation,
  locations,
  onClose,
  onUpdateQty,
  onClearCart,
  onOpenAuth,
  onChangeLocation,
  onOrderPlaced,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);

  // New address form
  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.mobile || '');
  const [streetLine, setStreetLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState(selectedLocation?.pincode || '637101');
  const [customerNotes, setCustomerNotes] = useState('');

  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [placedOrderNumber, setPlacedOrderNumber] = useState('');
  const [placedTotal, setPlacedTotal] = useState(0);

  useEffect(() => {
    if (!open) return;
    setError('');
    setStep('cart');
    setRecipientName(user?.name || '');
    setPhone(user?.mobile || '');
    setPincode(selectedLocation?.pincode || '637101');

    if (user) {
      apiFetch<{ addresses: AddressItem[] }>('/api/shop/addresses')
        .then((res) => {
          setAddresses(res.addresses);
          const matching = res.addresses.find((a) => a.location_id === selectedLocation?.id);
          if (matching) {
            setSelectedAddressId(matching.id);
            setAddingAddress(false);
          } else if (res.addresses.length > 0) {
            setSelectedAddressId(res.addresses[0].id);
            setAddingAddress(false);
          } else {
            setSelectedAddressId(null);
            setAddingAddress(true);
          }
        })
        .catch(() => null);
    }
  }, [open, user, selectedLocation?.id, selectedLocation?.pincode]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = cart.reduce((sum, item) => sum + item.mrp * item.quantity, 0);
  const savings = Math.max(0, mrpTotal - subtotal);
  const loc = selectedLocation || locations[0];
  const freeThreshold = loc?.free_delivery_above ?? 399;
  const deliveryFee = cart.length === 0 ? 0 : subtotal >= freeThreshold ? 0 : loc?.delivery_charge ?? 20;
  const grandTotal = subtotal + deliveryFee;
  const amountForFree = Math.max(0, freeThreshold - subtotal);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loc) return;
    setError('');
    try {
      const res = await apiFetch<{ id: number }>('/api/shop/addresses', {
        method: 'POST',
        body: JSON.stringify({
          locationId: loc.id,
          label,
          recipientName,
          phone,
          streetLine,
          landmark,
          pincode: pincode || loc.pincode,
          isDefault: true,
        }),
      });
      const refreshed = await apiFetch<{ addresses: AddressItem[] }>('/api/shop/addresses');
      setAddresses(refreshed.addresses);
      setSelectedAddressId(res.id);
      setAddingAddress(false);
      setStreetLine('');
      setLandmark('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  };

  const handlePlaceCodOrder = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!loc || loc.is_active !== 1) {
      setError('Delivery is currently disabled in the selected town. Please choose another town.');
      return;
    }

    setError('');
    setPlacing(true);
    try {
      const payload: Record<string, unknown> = {
        locationId: loc.id,
        items: cart.map((c) => ({ productId: c.product_id, quantity: c.quantity })),
        customerNotes,
      };
      if (selectedAddressId && !addingAddress) {
        payload.addressId = selectedAddressId;
      } else {
        if (streetLine.trim().length < 5) {
          setError('Please enter your complete door number & street address.');
          setPlacing(false);
          return;
        }
        payload.addressInput = {
          label,
          recipientName: recipientName || user.name,
          phone: phone || user.mobile,
          streetLine,
          landmark,
          pincode: pincode || loc.pincode,
        };
      }

      const res = await apiFetch<{ orderNumber: string; totalAmount: number }>('/api/shop/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setPlacedOrderNumber(res.orderNumber);
      setPlacedTotal(res.totalAmount);
      setStep('success');
      onClearCart();
      onOrderPlaced(res.orderNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E3ECE3] flex items-center justify-between bg-[#14532D] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h2 className="text-base font-bold leading-tight">
                {step === 'cart'
                  ? `Your Basket (${cart.reduce((s, c) => s + c.quantity, 0)})`
                  : step === 'checkout'
                  ? 'Cash on Delivery Checkout'
                  : 'Order Confirmed'}
              </h2>
              {loc && (
                <p className="text-[11px] text-[#FEF08A]">
                  Delivering to {loc.name_en} ({loc.name_ta}) · {loc.estimated_minutes}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          {/* STEP 1: CART */}
          {step === 'cart' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#F0FDF4] mx-auto flex items-center justify-center text-[#15803D]">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-[#111C14]">Your basket is empty</h3>
                  <p className="text-sm text-[#4B5E4F] max-w-xs mx-auto">
                    Browse fresh vegetables, Ponni rice, biriyani, snacks, dairy, and daily
                    essentials across 14 categories.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-2 min-h-[44px] px-5 rounded-xl bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534]"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <>
                  {amountForFree > 0 ? (
                    <div className="rounded-xl bg-[#FEFCE8] border border-[#FDE047] px-3.5 py-2.5 text-xs text-[#713F12]">
                      Add <strong>{formatINR(amountForFree)}</strong> more for{' '}
                      <strong>Free Delivery</strong> in {loc?.name_en}.
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 text-xs text-[#166534] font-medium">
                      You unlocked Free Delivery in {loc?.name_en}!
                    </div>
                  )}

                  <div className="divide-y divide-[#E7EFE7] border border-[#E3ECE3] rounded-2xl overflow-hidden">
                    {cart.map((item) => (
                      <div key={item.product_id} className="p-3.5 flex items-center gap-3 bg-white">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F4F8F3] shrink-0">
                          <ResilientProductImage
                            src={item.image_url}
                            alt={item.name_en}
                            iconKey={item.category_icon_key}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-[#111C14] truncate">
                            {item.name_en}
                          </div>
                          <div className="text-xs text-[#4B5E4F] truncate">
                            {item.name_ta} · {item.unit}
                          </div>
                          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                            <span className="text-sm font-bold text-[#14532D]">
                              {formatINR(item.price * item.quantity)}
                            </span>
                            {item.mrp > item.price && (
                              <span className="text-xs text-[#6B7D6F] line-through">
                                {formatINR(item.mrp * item.quantity)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 rounded-xl border border-[#15803D] bg-[#F0FDF4] p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product_id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#14532D] hover:bg-[#DCFCE7] rounded-lg"
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums text-[#14532D]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.stock}
                            onClick={() => onUpdateQty(item.product_id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#14532D] hover:bg-[#DCFCE7] rounded-lg disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bill summary */}
                  <div className="rounded-2xl bg-[#F6FAF5] border border-[#E3ECE3] p-4 space-y-2 text-sm tabular-nums">
                    <div className="flex justify-between text-[#3C4F40]">
                      <span>Items Subtotal</span>
                      <span>{formatINR(subtotal)}</span>
                    </div>
                    {savings > 0 && (
                      <div className="flex justify-between text-[#15803D] font-medium">
                        <span>Total Savings</span>
                        <span>- {formatINR(savings)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#3C4F40]">
                      <span>Delivery Charge ({loc?.name_en})</span>
                      <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
                    </div>
                    <div className="pt-2 border-t border-[#DCE6DC] flex justify-between font-bold text-base text-[#111C14]">
                      <span>Total Payable (COD)</span>
                      <span>{formatINR(grandTotal)}</span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* STEP 2: CHECKOUT */}
          {step === 'checkout' && (
            <div className="space-y-4">
              {/* Town confirmation */}
              <div className="rounded-2xl bg-[#F4F8F3] border border-[#DCE6DC] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-5 h-5 text-[#15803D] shrink-0" />
                  <div>
                    <div className="text-xs text-[#4B5E4F]">Delivery Town</div>
                    <div className="text-sm font-bold text-[#111C14]">
                      {loc?.name_en} ({loc?.name_ta}) · {loc?.pincode}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onChangeLocation}
                  className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                >
                  Change Town
                </button>
              </div>

              {/* Saved addresses */}
              {addresses.length > 0 && !addingAddress && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111C14]">Select Delivery Address</h3>
                    <button
                      type="button"
                      onClick={() => setAddingAddress(true)}
                      className="text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      + Add New Address
                    </button>
                  </div>

                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`block rounded-2xl border p-3.5 cursor-pointer transition-colors ${
                        selectedAddressId === addr.id
                          ? 'border-[#15803D] bg-[#F0FDF4]'
                          : 'border-[#DCE6DC] bg-white hover:bg-[#FAFDF9]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="delivery_address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#15803D]"
                        />
                        <div className="text-xs space-y-0.5">
                          <div className="font-bold text-sm text-[#111C14]">
                            {addr.label} · {addr.recipient_name}
                          </div>
                          <div className="text-[#374B3B]">{addr.street_line}</div>
                          {addr.landmark && (
                            <div className="text-[#4B5E4F]">Landmark: {addr.landmark}</div>
                          )}
                          <div className="text-[#4B5E4F] font-mono tabular-nums">
                            {addr.location_name_en} — {addr.pincode} · +91 {addr.phone}
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {/* Add Address Form */}
              {addingAddress && (
                <form
                  onSubmit={handleSaveAddress}
                  className="rounded-2xl border border-[#DCE6DC] p-4 space-y-3 bg-[#FAFDF9]"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111C14]">Delivery Address Details</h3>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddingAddress(false)}
                        className="text-xs text-[#4B5E4F] hover:underline"
                      >
                        Use Saved
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {['Home', 'Shop', 'Office'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setLabel(tag)}
                        className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                          label === tag
                            ? 'bg-[#14532D] text-white border-[#14532D]'
                            : 'bg-white text-[#2D3D31] border-[#CBD8CB]'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Recipient Name"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-Digit Mobile"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-sm font-mono tabular-nums"
                    />
                  </div>

                  <input
                    type="text"
                    required
                    value={streetLine}
                    onChange={(e) => setStreetLine(e.target.value)}
                    placeholder="Door No, Street Name, Ward / Area"
                    className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-sm"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Nearby Landmark (Optional)"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Pincode"
                      className="min-h-[42px] rounded-xl border border-[#CBD8CB] bg-white px-3 text-sm font-mono tabular-nums"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[42px] rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534]"
                  >
                    Save Address for Future Orders
                  </button>
                </form>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#233327] mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="e.g. Call on arrival, leave near gate"
                  className="w-full min-h-[42px] rounded-xl border border-[#CBD8CB] px-3 text-sm"
                />
              </div>

              {/* Payment Method: Cash on Delivery Only */}
              <div className="rounded-2xl bg-[#FEFCE8] border border-[#FDE047] p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111C14] flex items-center justify-center shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-sm text-[#14532D]">
                    Payment Mode: Cash on Delivery (COD)
                  </div>
                  <p className="text-[#4D3B09]">
                    Pay <strong>{formatINR(grandTotal)}</strong> in cash directly to your EDAPPADI
                    EXPRESS delivery partner when your order arrives at your doorstep.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS */}
          {step === 'success' && (
            <div className="py-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#DCFCE7] text-[#15803D] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#111C14]">Order Placed Successfully!</h3>
                <p className="text-sm text-[#15803D] font-semibold mt-1 font-mono tabular-nums">
                  {placedOrderNumber}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F6FAF5] border border-[#DCE6DC] p-4 text-sm text-left space-y-1.5 max-w-sm mx-auto tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4B5E4F]">Town</span>
                  <span className="font-semibold">{loc?.name_en}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5E4F]">Estimated Delivery</span>
                  <span className="font-semibold">{loc?.estimated_minutes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5E4F]">Payment</span>
                  <span className="font-semibold">Cash on Delivery ({formatINR(placedTotal)})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-6 rounded-xl bg-[#15803D] text-white font-bold text-sm hover:bg-[#166534]"
              >
                Track My Order
              </button>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {step !== 'success' && cart.length > 0 && (
          <div className="p-4 border-t border-[#E3ECE3] bg-white pb-safe">
            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth();
                  } else {
                    setStep('checkout');
                  }
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#15803D] text-white font-bold text-sm flex items-center justify-between px-5 hover:bg-[#166534] transition-colors"
              >
                <span>{user ? 'Proceed to COD Checkout' : 'Sign In to Checkout'}</span>
                <span className="font-mono tabular-nums">{formatINR(grandTotal)}</span>
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="min-h-[48px] px-4 rounded-xl border border-[#CBD8CB] text-sm font-semibold text-[#233327]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={placing}
                  onClick={handlePlaceCodOrder}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#15803D] text-white font-bold text-sm hover:bg-[#166534] disabled:opacity-50 transition-colors"
                >
                  {placing ? 'Placing Order...' : `Confirm COD Order · ${formatINR(grandTotal)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
