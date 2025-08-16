// ===== TAGS =====
export interface Tag {
  _id?: string;
  name: string;
}

// ===== USERS =====
export interface UserLite {
  _id: string;
  username: string;
}

export interface User extends UserLite {
  email: string;
  favorites?: string[];
  // Amigos (bidireccional) y solicitudes entrantes
  friends?: string[]; // ids de User
  friendRequests?: { from: string; createdAt: string }[];
  // Guardadas (id de receta y fecha)
  savedRecipes?: { recipe: string; createdAt: string }[];
}

// ===== RECIPES =====
export interface Recipe {
  allergens: any;
  _id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard' | string;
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
  // stats (opcionalmente pobladas)
  avgRating?: number;
  mineRating?: number;
  ratingsCount?: number;
  commentsCount?: number;
  score?: number; 
}

export interface Interaction {
  user: string;
  recipe: string;
  like?: boolean;
  dislike?: boolean;
  saved?: boolean;
  viewedAt?: string;
  rating?: number;
  updatedAt?: string;
}

export type FeedbackAction =
  | 'like'
  | 'dislike'
  | 'neutral'
  | 'save'
  | 'unsave'
  | 'view'
  | 'rate';
export interface NotInterestedPayload {
  recipeId?: string;
  authorId?: string;
  tag?: string;
}

export type ChatMessage = {
  _id: string;
  conv: string;
  from: string;
  text: string;
  createdAt: string; // o Date si lo parseas
};

// Variante para listados simples (por si la usas)
export interface RecipeLite {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  avgRating?: number;
  createdAt?: string;
  score?: number; 
}

// ===== COMMENTS (CON HILOS) =====
export interface RecipeComment {
  _id?: string;
  user: UserLite | string;
  text: string;
  createdAt?: string;
}

export interface CommentNode extends RecipeComment {
  replies?: CommentNode[];
  parent?: string | null;
}

// ===== RATINGS =====
export interface RatingStats {
  avgRating: number;
  ratingsCount: number;
  distribution?: Record<number, number>;
}

// ===== NOTIFICATIONS =====
export type NotificationType =
  | 'comment'
  | 'rating'
  | 'friend_request'
  | 'friend_accept';

export interface NotificationItem {
  _id: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
  // contexto opcional
  recipe?: { _id: string; title?: string };
  fromUser?: { _id: string; username?: string } | string;
}

// ===== FRIENDSHIP / RELATIONSHIP =====
export type RelationshipStatus = 'self' | 'friends' | 'requested' | 'incoming' | 'none';

export interface FriendRequest {
  from: UserLite | string;
  createdAt: string;
}

// ===== API helpers (si tu backend devuelve {items,total}) =====
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// ===== Module Augmentation (si lo necesitas mantener) =====
declare module './recipe' {
  interface Recipe {
    avgRating?: number;
    ratingsCount?: number;
    comments?: RecipeComment[];
  }
}