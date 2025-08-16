import type { Recipe } from "./recipe";

/** ===== FETCH RECOMMENDATIONS ===== */
export type FetchRecommendationsResponse = Recipe[];

/** ===== FEEDBACK ===== */
export type FeedbackAction =
  | "like"
  | "dislike"
  | "neutral"
  | "save"
  | "unsave"
  | "view"
  | "rate";

export type SendFeedbackRequest =
  | { recipeId: string; action: Exclude<FeedbackAction, "rate"> }
  | { recipeId: string; action: "rate"; rating: number };

export type SendFeedbackResponse = {
  recipeId: string;
  action: FeedbackAction;
};

/** ===== NOT INTERESTED ===== */
export interface NotInterestedPayload {
  recipeId?: string;
  authorId?: string;
  tag?: string;
}

export type AddNotInterestedRequest = NotInterestedPayload;
export type AddNotInterestedResponse = NotInterestedPayload;

export type RemoveNotInterestedRequest = NotInterestedPayload;
export type RemoveNotInterestedResponse = NotInterestedPayload;
