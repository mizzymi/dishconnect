import type { UserLite } from "./user";

// ===== COMMENTS (CON HILOS) =====
export interface RecipeComment {
  _id?: string;
  user: UserLite | string;
  text: string;
  createdAt?: string;
}

export interface CommentNode extends RecipeComment {
  _id: string; 
  replies?: CommentNode[];
  parent?: string | null;
}
