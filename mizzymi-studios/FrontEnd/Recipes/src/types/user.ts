// ===== USERS =====
export interface UserLite {
  _id: string;
  username: string;
}

export interface User extends UserLite {
  email: string;
  favorites?: string[];
  friends?: string[];
  friendRequests?: { from: string; createdAt: string }[];
  savedRecipes?: { recipe: string; createdAt: string }[];
}
