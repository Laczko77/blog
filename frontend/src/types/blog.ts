export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'author';
  created_at: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
}

export interface CommentPostSummary {
  id: number;
  title: string;
  slug: string;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number | null;
  author_name: string;
  body: string;
  is_approved: boolean;
  created_at: string | null;
  post?: CommentPostSummary;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  body: string;
  cover_image: string | null;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  author?: User;
  category?: Category | null;
  tags?: Tag[];
  comments?: Comment[];
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ValidationErrors = Record<string, string[]>;
