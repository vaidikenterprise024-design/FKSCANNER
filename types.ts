
export interface ScanResult {
  product: string;
  qty: number | string;
  tracking: string;
  timestamp: number;
}

export interface ApiError {
  error: string;
}

export interface HistoryItem extends ScanResult {
  id: string;
}
