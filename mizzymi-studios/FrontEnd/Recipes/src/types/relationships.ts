import type { UserLite } from "./user";

// ===== FRIENDSHIP / RELATIONSHIP =====
export type RelationshipStatus = "self" | "friends" | "requested" | "incoming" | "none";

export interface FriendRequest {
  from: UserLite | string;
  createdAt: string;
}
