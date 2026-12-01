import libraryJson from '../data/library.json';
import type { Book, FlattenedQuote, LibraryData } from '../types';

export const libraryData = libraryJson as unknown as LibraryData;

export function getBookCoverSrc(book: Pick<Book, 'localCover' | 'coverUrl'>): string {
  return book.localCover || book.coverUrl || '';
}

export function flattenQuotes(books: Book[]): FlattenedQuote[] {
  const result: FlattenedQuote[] = [];
  for (const book of books) {
    const cover = getBookCoverSrc(book);
    for (const ch of book.chapters) {
      for (const item of ch.items) {
        if (!item.quote && !item.thought) continue;
        result.push({
          id: item.id,
          bookId: book.id,
          bookTitle: book.title,
          bookAuthor: book.author,
          bookCover: cover,
          bookTags: book.tags,
          chapter: ch.name,
          quote: item.quote,
          thought: item.thought,
          lastNote: book.lastNote,
        });
      }
    }
  }
  return result;
}

export function getPrimaryQuoteForBook(book: Book): { quote: string; thought: string; chapter: string } {
  for (const ch of book.chapters) {
    const withBoth = ch.items.find((i) => i.quote && i.thought);
    if (withBoth) return { quote: withBoth.quote, thought: withBoth.thought, chapter: ch.name };
  }
  for (const ch of book.chapters) {
    const withQuote = ch.items.find((i) => i.quote);
    if (withQuote) return { quote: withQuote.quote, thought: withQuote.thought, chapter: ch.name };
  }
  for (const ch of book.chapters) {
    const withThought = ch.items.find((i) => i.thought);
    if (withThought) return { quote: '', thought: withThought.thought, chapter: ch.name };
  }
  return {
    quote: book.review || book.abstract || book.overview || '',
    thought: '',
    chapter: '',
  };
}

export function getTopHighlightsForBook(book: Book, limit = 3): string[] {
  const list: string[] = [];
  for (const ch of book.chapters) {
    for (const item of ch.items) {
      const text = item.quote || item.thought;
      if (text && text.length >= 12) {
        list.push(text);
        if (list.length >= limit) return list;
      }
    }
  }
  return list;
}
