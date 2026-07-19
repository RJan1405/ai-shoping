export interface StorePrice {
  store: string; // e.g., 'Amazon', 'Flipkart', 'Croma', 'Reliance'
  price: number;
  originalPrice: number;
  url: string;
  inStock: boolean;
}

export interface PriceHistoryPoint {
  date: string; // MM-DD
  Amazon?: number;
  Flipkart?: number;
  Croma?: number;
  Reliance?: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  image: string; // URL or keyword
  rating: number;
  reviewCount: number;
  stores: StorePrice[];
  specifications: Record<string, string>;
  pros: string[];
  cons: string[];
  aiSummary: string;
  videoReviews: string[];
  alternatives: string[];
  priceHistory: PriceHistoryPoint[];
}

export interface SearchIntent {
  category: string;
  budget: number;
  purpose: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: string;
  intent: SearchIntent;
  resultsCount: number;
}

export interface AffiliateClick {
  id: string;
  productId: string;
  productName: string;
  store: string;
  timestamp: string;
  originalUrl: string;
  affiliateUrl: string;
  commission: number;
}

export interface PriceAlert {
  id: string;
  productId: string;
  productName: string;
  targetPrice: number;
  currentPrice: number;
  store: string;
  email: string;
  createdAt: string;
  isTriggered: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestions?: string[];
  recommendedProducts?: Product[];
}
