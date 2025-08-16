// ===== Module Augmentation =====
declare module "./recipe" {
  interface Recipe {
    avgRating?: number;
    ratingsCount?: number;
    comments?: import("./comments").RecipeComment[];
  }
}
