export type ArticleCardVariant = 'featured' | 'compact' | 'row';
export type ArticleImageSource = 'cover' | 'generated';

export interface ArticleCardProps {
  to: string;
  title: string;
  description: string;
  image: string;
  imageSource: ArticleImageSource;
  tags: Array<string>;
  publishedAt: string;
  editedAt: string;
  wordCount: number;
  variant?: ArticleCardVariant;
}
