// Stocks Models

import { ReactNode } from "react";

// Basic Dhan Stock Format
export interface DhanStock {
  security_id: string;
  symbol_name: string;
  underlying_symbol: string;
  instrument_type?: string;
  price?: number;
  change?: number;
  percent_change?: number;
  fno_true: boolean;
}

// Trending Stock Format (extended with volume)
export interface TrendingStock {
  security_id: string;
  symbol_name: string;
  underlying_symbol: string;
  instrument_type?: string;
  price: number;
  change: number;
  percentage: number;
  volume: string;
}

// Zerodha-style raw instrument stock
export interface Stock {
  tkr: string;
  atkr: string | null;
  inst: string;
  tk: number;
}

// Bucket (group of stocks)
export interface Bucket {
  id: string;
  name: string;
  stocks: DhanStock[];
}

export interface Order {
  id: number;
  orderId: string;
  stock: string;
  quantity: number;
  time: string;
  orderType: string; // "Buy" | "Sell"
}

export interface SidebarProps {
  addedStocks: DhanStock[];
  stocksData: DhanStock[];
  loadingAddStocks: boolean;
  handleShowAddStocks: () => void;
  removeStock: (securityId: string) => void;
  recentOrders: Order[];
  pendingOrders: Order[];
  failedOrders: Order[];
  setShowSettings: (val: boolean) => void;

  // Buckets
  buckets: Bucket[];
  loadingBuckets: boolean;
  onCreateBucket: (name: string) => void;
  onAddToBucket: (bucketId: string, stocks: DhanStock[]) => void;
  onRemoveFromBucket: (bucketId: string, securityId: string) => void;
  onDeleteBucket: (bucketId: string) => void;

  // Bucket UI state (optional for Sidebar control)
  showAddBucketPopup: boolean;
  setShowAddBucketPopup: (val: boolean) => void;
  expandedBucketId: string | null;
  setExpandedBucketId: (id: string | null) => void;
  openAddToBucketPopup: (bucketId: string, bucketName: string) => void;
}

// Popup Modal Props

export interface AddStocksModalProps {
  show: boolean;
  onClose: () => void;
  searchQuery: string;
  filteredStocks: DhanStock[];
  selectedStocks: DhanStock[];
  onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleStock: (stock: DhanStock) => void;
  onAddStocks: () => void;
  mode?: "watchlist" | "bucket";
  bucketName?: string;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
  loading:boolean
}

export interface ConfirmationModalProps {
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export interface PopupModalProps {
  title: string;
  width?: string;
  onClose: () => void;
  children: ReactNode;
}

export interface BucketAddModalProps {
  show: boolean;
  onClose: () => void;
  onCreate: (bucketName: string) => void;
}
interface NewUser {
  email: string;
  password: string;
  role: string;
}

export interface CreateNewUserModalProps {
  show: boolean;
  onClose: () => void;
  onCreate: (user: NewUser) => void;
}

// Alert System Props
export interface Alert {
  id: string | number;
  type: string;
  message: string;
  timestamp: string;
}

export interface AlertPanelProps {
  show: boolean;
  onClose: () => void;
  alertTypes: string[];
  selectedType: string;
  setSelectedType: (type: string) => void;
  alerts: Alert[];
}

// UI component props
export interface PriceIndicatorProps {
  label: string;
  currentPrice: number;
  priceChange: number;
  percentageChange: number;
}

export interface ProfileMenuProps {
  onLogout: () => void;
}

//   Auth
export interface AuthContextType {
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}
