export interface CartSelection {
  nftId: string;
  editionId: string;
  quantity: number;
}

export interface CollectorSession {
  id: string;
  email: string;
  expiresAt: number;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface CartLine extends CartSelection {
  title: string;
  image: string | null;
  edition: string;
  available: number;
  unitPrice: string;
  total: string;
  marketVersion: number;
}

export interface CartQuote {
  items: CartLine[];
  coupon: string | null;
  subtotal: string;
  discount: string;
  networkFee: string;
  total: string;
}

export interface ShoppingError {
  message: string;
}

