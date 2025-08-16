// ===== API helpers =====
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
