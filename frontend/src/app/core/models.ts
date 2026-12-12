// Types shared with the backend API (backend/src/lib/*).

export interface ImageRef {
  url: string;
  alt: string;
  colour?: string | null;
}

export interface ColourOption {
  name: string;
  hex: string;
  inStock: boolean;
}

export interface VariantRef {
  id: string;
  colour: string;
  colourHex: string;
  size: string;
  stock: number;
  sku: string;
}

export interface ProductCard {
  id: string;
  slug: string;
  title: string;
  price: number;
  mrp: number;
  discountPercent: number;
  category: string;
  fabric: string;
  occasion: string;
  setType: string;
  images: ImageRef[];
  colours: ColourOption[];
  variants: VariantRef[];
  ratingAvg: number;
  ratingCount: number;
  isNew: boolean;
  isBestseller: boolean;
  soldOut: boolean;
  lowStock: number | null;
}

export interface ProductDetail extends ProductCard {
  description: string;
  sleeve: string;
  neck: string;
  careInfo: string;
  setContents: string;
  fitNotes: string;
  videoUrl: string | null;
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  collections: string[];
}

export interface FacetCount {
  value: string;
  count: number;
}

export interface Facets {
  availability: { in: number; out: number };
  price: { min: number; max: number };
  sizes: string[];
  colours: { value: string; hex: string; count: number }[];
  fabrics: FacetCount[];
  occasions: FacetCount[];
  setTypes: FacetCount[];
}

export interface ProductList {
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  items: ProductCard[];
  facets: Facets;
}

export interface CollectionInfo {
  slug: string;
  title: string;
  description: string;
  image: string;
  showInNav?: boolean;
  isCategory?: boolean;
}

export interface SiteData {
  announcements: string[];
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    address: string;
    hours: string;
    instagram: string;
    facebook: string;
    youtube: string;
  };
  stats: { ratingAvg: number; ratingCount: number };
  collections: CollectionInfo[];
  rules: {
    freeShippingThreshold: number;
    shippingFee: number;
    codFee: number;
    codMaxOrder: number;
    returnWindowDays: number;
  };
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  image: string;
  position: number;
  active: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  tag: string;
  quote: string;
  rating: number;
  photo: string;
  position: number;
  active: boolean;
}

export interface Reel {
  id: string;
  title: string;
  videoUrl: string;
  poster: string;
  productSlug: string;
  position: number;
  active: boolean;
}

export interface HomeData {
  banners: Banner[];
  categories: (CollectionInfo & { id: string })[];
  newArrivals: ProductCard[];
  bestSellers: ProductCard[];
  testimonials: Testimonial[];
  reels: Reel[];
  rating: { ratingAvg: number; ratingCount: number };
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  photos: string[];
  verified: boolean;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  breakdown: { stars: number; count: number }[];
  canReview: boolean;
  reviews: Review[];
}

export interface CartLine {
  variantId: string;
  qty: number;
}

export interface PricedLine {
  variantId: string;
  productId: string;
  productSlug: string;
  sku: string;
  title: string;
  colour: string;
  size: string;
  price: number;
  mrp: number;
  qty: number;
  stock: number;
  image: string;
  lineTotal: number;
  available: boolean;
}

export interface Totals {
  itemCount: number;
  mrpTotal: number;
  subtotal: number;
  productSavings: number;
  discount: number;
  shipping: number;
  codFee: number;
  total: number;
  gstIncluded: number;
  freeShippingRemaining: number;
  couponApplied: string | null;
  couponError: string | null;
  codAllowed: boolean;
  codReason: string | null;
}

export interface PricedCart {
  lines: PricedLine[];
  totals: Totals;
  problems: string[];
}

export interface PincodeInfo {
  pincode: string;
  serviceable: boolean;
  state: string | null;
  city: string | null;
  codAvailable: boolean;
  minDays: number;
  maxDays: number;
  estimatedFrom: string;
  estimatedTo: string;
}

export interface User {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: 'CUSTOMER' | 'ADMIN';
}

export interface Address {
  id?: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id: string;
  productId: string;
  productSlug: string;
  variantId: string;
  sku: string;
  title: string;
  colour: string;
  size: string;
  price: number;
  mrp: number;
  qty: number;
  image: string;
}

export interface OrderEvent {
  id?: string;
  status: string;
  note: string;
  createdAt: string;
}

export interface ReturnRequest {
  id: string;
  type: 'RETURN' | 'EXCHANGE';
  reason: string;
  details: string;
  photos: string[];
  status: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNo: string;
  email: string;
  phone: string;
  shipName: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  gstIncluded: number;
  total: number;
  couponCode: string | null;
  paymentMethod: 'COD' | 'RAZORPAY';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  razorpayPaymentId?: string | null;
  status: OrderStatus;
  courier: string | null;
  awb: string | null;
  deliveredAt: string | null;
  createdAt: string;
  items: OrderItem[];
  events: OrderEvent[];
  returns: ReturnRequest[];
  canRequestReturn?: boolean;
  user?: { id: string; name: string | null; email: string | null; phone: string | null } | null;
}

export interface PlaceOrderResponse {
  orderNo: string;
  accessKey: string;
  payment:
    | { method: 'COD' }
    | { method: 'RAZORPAY'; mock: true; amount: number }
    | {
        method: 'RAZORPAY';
        mock: false;
        keyId: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        prefill: { name: string; email: string; contact: string };
      };
}

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];
export const FABRICS = ['Cotton', 'Mul Mul', 'Chanderi', 'Banarasi', 'Pure Silk', 'Tissue', 'Georgette', 'Rayon'];
export const OCCASIONS = ['Daily', 'Office', 'Festive', 'Wedding', 'Party'];
export const SET_TYPES = ['Kurta only', '2-piece', '3-piece with dupatta'];
export const ORDER_FLOW: OrderStatus[] = ['PLACED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
