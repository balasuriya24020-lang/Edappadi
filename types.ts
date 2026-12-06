export type UserRole = 'admin' | 'customer' | 'delivery';
export type LangMode = 'both' | 'en' | 'ta';

export interface AuthUser {
  id: number;
  name: string;
  email: string | null;
  mobile: string;
  role: UserRole;
  mobile_verified: number;
  is_active: number;
  approval_status?: 'pending' | 'approved' | 'rejected';
  vehicle_type?: string;
  vehicle_number?: string;
  service_location_id?: number | null;
  is_available?: number;
}

export interface LocationItem {
  id: number;
  slug: string;
  name_en: string;
  name_ta: string;
  pincode: string;
  delivery_charge: number;
  free_delivery_above: number;
  estimated_minutes: string;
  is_active: number;
  icon_key: string;
  description_en: string;
  description_ta: string;
}

export interface CategoryItem {
  id: number;
  slug: string;
  name_en: string;
  name_ta: string;
  icon_key: string;
  image_url: string;
  sort_order: number;
  is_active: number;
  product_count: number;
}

export interface ProductItem {
  id: number;
  category_id: number;
  category_slug?: string;
  category_name_en?: string;
  category_name_ta?: string;
  category_icon_key?: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  unit: string;
  price: number;
  mrp: number;
  discount_percent: number;
  stock: number;
  is_available: number;
  is_featured: number;
  is_demo_price: number;
  image_url: string;
  available_locations_json: string;
}

export interface CartItem {
  product_id: number;
  quantity: number;
  name_en: string;
  name_ta: string;
  unit: string;
  price: number;
  mrp: number;
  discount_percent: number;
  stock: number;
  image_url: string;
  category_name_en?: string;
  category_icon_key?: string;
}

export interface AddressItem {
  id: number;
  location_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  street_line: string;
  landmark: string;
  pincode: string;
  is_default: number;
  location_name_en?: string;
  location_name_ta?: string;
  delivery_charge?: number;
  estimated_minutes?: string;
  location_is_active?: number;
}

export interface OrderLineItem {
  id: number;
  product_id: number;
  product_name_en: string;
  product_name_ta: string;
  unit: string;
  price: number;
  mrp: number;
  quantity: number;
  line_total: number;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  user_id: number;
  location_id: number;
  location_name_en?: string;
  location_name_ta?: string;
  customer_name?: string;
  customer_mobile?: string;
  partner_name?: string | null;
  partner_mobile?: string | null;
  delivery_partner_id?: number | null;
  assignment_status?: string | null;
  partner_payout?: number | null;
  subtotal: number;
  delivery_charge: number;
  discount_total: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  status: string;
  customer_notes: string;
  cancellation_reason: string;
  estimated_delivery: string;
  created_at: string;
  updated_at: string;
  address: {
    label?: string;
    recipientName?: string;
    phone?: string;
    streetLine?: string;
    landmark?: string;
    pincode?: string;
    townEn?: string;
    townTa?: string;
  };
  items: OrderLineItem[];
}

export interface OrderNotification {
  id: number;
  order_id: number;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export interface LocalOtpStatus {
  mode: 'local_demo';
  externalApiRequired: false;
}
