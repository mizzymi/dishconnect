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
