import type { Tag } from "./tags";

export type Difficulty = 'Fácil' | 'Media' | 'Difícil';

export interface Recipe {
  allergens: any;
  _id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  tags: (string | Tag)[];
  ingredients: string[];
  steps: string[];
  summary?: string;
  imageUrl?: string;
  author?: {
    _id?: string;
    username?: string;
    usernameLower?: string;
  };
  avgRating?: number;
  mineRating?: number;
  ratingsCount?: number;
  commentsCount?: number;
  rating?: number;
}

export type IngredientInput = { name: string };
export type StepInput = { text: string };

export interface RecipeFormValues {
  title: string;
  description: string;
  difficulty: Difficulty;
  tags: string[];
  ingredients: IngredientInput[];
  steps: StepInput[];
  allergens: string[];
}

export interface RecipeLite {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  avgRating?: number;
  createdAt?: string;
  rating?: number;
}
