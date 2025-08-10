export interface Tag {
  name: string;
}

export interface Recipe {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  tags: (string | Tag)[];
  ingredients: string[];
  steps: string[];
  summary?: string;
  imageUrl?: string;
  author?: {
    username?: string;
  };
}
export interface RecipeComment {
  _id?: string;
  user: { username?: string } | string;
  text: string;
  createdAt?: string;
}

export interface RatingStats {
  avgRating: number;
  ratingsCount: number;
  distribution?: Record<number, number>;
}

declare module './recipe' {
  interface Recipe {
    avgRating?: number;
    ratingsCount?: number;
    comments?: RecipeComment[];
  }
}
