import type { UserLite } from "./user";

// ===== NOTIFICATIONS =====
export type NotificationType =
  | "comment"
  | "rating"
  | "friend_request"
  | "friend_accept";

export interface NotificationItem {
  _id: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
  recipe?: { _id: string; title?: string };
  fromUser?: { _id: string; username?: string } | string;
}
