import { Tag } from './tag.model';
import { User } from './user.model';

export interface Recipe {
  _id: string;
  title: string;
  description?: string;
  ingredients: string[];
  steps: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  imageUrl?: string;
  tags: string[] | Tag[];
  author: User;
  summary?: string;
}