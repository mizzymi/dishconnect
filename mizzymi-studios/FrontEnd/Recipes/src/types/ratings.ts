// ===== RATINGS =====
export interface RatingStats {
  avgRating: number;
  ratingsCount: number;
  distribution?: Record<number, number>;
}
