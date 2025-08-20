// ===== CHAT =====
export type ChatMessage = {
  _id: string;
  conv: string;
  from: string | { _id: string };
  text?: string;
  recipe?:
    | null
    | string
    | {
        _id: string;
        title: string;
        imageUrl?: string | null;
        difficulty?: string | null;
        author?: { _id: string; username: string } | null;
      };
  createdAt: string;
  updatedAt?: string;
};
