export interface NoteItem {
  id: string;
  chapter: string;
  quote: string;
  thought: string;
}

export interface BookChapter {
  name: string;
  tips: string[];
  items: NoteItem[];
}

export interface OutlineNode {
  title: string;
  summary: string;
  children: string[];
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  localCover: string;
  tags: string[];
  highlightsCount: number;
  thoughtsCount: number;
  rating: number | null;
  lastNote: string;
  year: string;
  abstract: string;
  overview: string;
  overviewPoints: string[];
  keyTakeaway: string;
  keyPoints: string[];
  outline: OutlineNode[];
  review: string;
  chapters: BookChapter[];
  myNotes: string;
}

export interface LibraryStats {
  totalBooks: number;
  totalHighlights: number;
  totalThoughts: number;
  totalReviews: number;
  totalRated: number;
  minYear: string;
  maxYear: string;
  yearCounts: Record<string, number>;
  topTags: { name: string; count: number }[];
}

export interface LibraryData {
  generatedAt: string;
  stats: LibraryStats;
  books: Book[];
}

export interface FlattenedQuote {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover: string;
  bookTags: string[];
  chapter: string;
  quote: string;
  thought: string;
  lastNote: string;
}

export type XhsTemplate = 'quote' | 'review' | 'booklist' | 'annual';
export type XhsPalette = 'xuanzhi' | 'cream' | 'sage' | 'midnight';
export type XhsRatio = '3:4' | '1:1';
export type FontStyle = 'sans' | 'serif';

export interface XhsStudioPreset {
  template: XhsTemplate;
  bookId?: string;
  quoteId?: string;
  quoteText?: string;
  thoughtText?: string;
  chapter?: string;
}
