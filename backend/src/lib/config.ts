// Store-wide commercial rules. Change these in one place.
export const STORE = {
  name: 'Kayal Clothing',
  currency: 'INR',
  freeShippingThreshold: 999, // subtotal (before coupon) at or above this ships free
  shippingFee: 79,
  codFee: 49,
  codMaxOrder: 10000, // COD not offered above this total
  returnWindowDays: 7,
  lowStockThreshold: 3, // "Only N left" badge at or below this
  newArrivalDays: 30, // "New" badge for products created within this many days
  // GST on apparel (prices are GST-inclusive). Items up to the threshold use the
  // low rate, above it the high rate. Confirm current rates with your accountant.
  gst: { thresholdPerItem: 2500, lowRate: 5, highRate: 18 },
  whatsappNumber: process.env.WHATSAPP_NUMBER || '919876543210',
} as const;

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'] as const;
export const FABRICS = ['Cotton', 'Mul Mul', 'Chanderi', 'Banarasi', 'Pure Silk', 'Tissue', 'Georgette', 'Rayon'] as const;
export const OCCASIONS = ['Daily', 'Office', 'Festive', 'Wedding', 'Party'] as const;
export const SET_TYPES = ['Kurta only', '2-piece', '3-piece with dupatta'] as const;
export const ORDER_STATUSES = ['PLACED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
