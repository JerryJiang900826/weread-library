import { useMemo, useState } from 'react';
import { Shuffle, Sparkles, Search, BookOpen, MessageSquareText, X } from 'lucide-react';
import type { Book, FlattenedQuote, XhsStudioPreset } from '../types';

interface QuoteWallProps {
  quotes: FlattenedQuote[];
  booksById: Map<string, Book>;
  onSelectBook: (book: Book) => void;
  onOpenStudio: (preset: XhsStudioPreset) => void;
}

export function QuoteWall({
  quotes,
  booksById,
  onSelectBook,
  onOpenStudio,
}: QuoteWallProps) {
  const [query, setQuery] = useState('');
  const [onlyWithThought, setOnlyWithThought] = useState(true);
  const [visibleCount, setVisibleCount] = useState(36);

  // Pick a high-quality default daily quote (with both quote and thought)
  const richQuotes = useMemo(
    () => quotes.filter((q) => q.quote && q.thought && q.quote.length <= 200),
    [quotes]
  );

  const [featuredIndex, setFeaturedIndex] = useState(() => {
    const todaySeed = new Date().getDate() + new Date().getMonth() * 31;
    return richQuotes.length > 0 ? todaySeed % richQuotes.length : 0;
  });

  const featured = richQuotes[featuredIndex] || quotes[0];

  const shuffleFeatured = () => {
    if (richQuotes.length <= 1) return;
    let next = Math.floor(Math.random() * richQuotes.length);
    if (next === featuredIndex) next = (next + 1) % richQuotes.length;
    setFeaturedIndex(next);
  };

  const filteredQuotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quotes.filter((item) => {
      if (onlyWithThought && !item.thought) return false;
      if (!q) return true;
      return (
        item.quote.toLowerCase().includes(q) ||
        item.thought.toLowerCase().includes(q) ||
        item.bookTitle.toLowerCase().includes(q) ||
        item.bookAuthor.toLowerCase().includes(q)
      );
    });
  }, [quotes, query, onlyWithThought]);

  const displayed = filteredQuotes.slice(0, visibleCount);

  return (
    <div className="space-y-8">
      {/* Daily Bookmark ("今日一签") */}
      {featured && (
        <section className="rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-6 sm:p-8 paper-grain relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-[#B5533C] font-medium">
              <span className="w-5 h-[1px] bg-[#B5533C]" />
              <span>今日一签 · Daily Serendipity</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={shuffleFeatured}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border border-[#DFD6C7] bg-[#F7F3EC] text-[#574F45] hover:border-[#B5533C] hover:text-[#B5533C] transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                换一签
              </button>
              <button
                onClick={() =>
                  onOpenStudio({
                    template: 'quote',
                    bookId: featured.bookId,
                    quoteId: featured.id,
                    quoteText: featured.quote,
                    thoughtText: featured.thought,
                    chapter: featured.chapter,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs bg-[#B5533C] text-white hover:bg-[#9E4530] transition-colors cursor-pointer shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                做成小红书金句签
              </button>
            </div>
          </div>

          <div className="max-w-3xl space-y-4">
            {featured.quote && (
              <blockquote className="text-lg sm:text-xl text-[#23201C] leading-relaxed font-normal pl-4 border-l-2 border-[#B5533C]">
                “{featured.quote}”
              </blockquote>
            )}
            {featured.thought && (
              <div className="rounded-xl bg-[#F4EFE6] border border-[#E6DFD3] px-4 py-3 text-sm text-[#4F6457] leading-relaxed">
                <span className="text-[11px] font-medium uppercase tracking-wider opacity-75 mr-2">
                  我的想法
                </span>
                {featured.thought}
              </div>
            )}
            <div className="flex items-center gap-3 pt-1 text-xs text-[#8D8275]">
              <button
                onClick={() => {
                  const b = booksById.get(featured.bookId);
                  if (b) onSelectBook(b);
                }}
                className="inline-flex items-center gap-1.5 text-[#23201C] hover:text-[#B5533C] font-medium cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                《{featured.bookTitle}》
              </button>
              <span>· {featured.bookAuthor}</span>
              {featured.chapter && <span className="hidden sm:inline">· {featured.chapter}</span>}
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8D8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(36);
            }}
            placeholder="在 1,850 条划线与想法中检索关键词…"
            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-[#FBF9F5] border border-[#E6DFD3] text-[#23201C] placeholder:text-[#A3988B] focus:outline-none focus:border-[#B5533C]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8D8275] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setOnlyWithThought(!onlyWithThought);
              setVisibleCount(36);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
              onlyWithThought
                ? 'bg-[#4F6457] text-white border-[#4F6457]'
                : 'bg-[#FBF9F5] text-[#6E655A] border-[#E6DFD3]'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            只看带我的想法
          </button>
          <span className="text-xs text-[#8D8275]">
            共 <strong className="text-[#23201C]">{filteredQuotes.length}</strong> 条
          </span>
        </div>
      </div>

      {/* Quote Masonry Grid */}
      <div className="columns-1 md:columns-2 lg:columns-3 gap-5 space-y-5">
        {displayed.map((item) => (
          <article
            key={item.id}
            className="break-inside-avoid rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-5 hover:border-[#C9BEA9] transition-all space-y-3.5"
          >
            {item.quote && (
              <p className="text-sm text-[#23201C] leading-relaxed whitespace-pre-line">
                {item.quote}
              </p>
            )}
            {item.thought && (
              <div className="rounded-xl bg-[#F4EFE6] px-3.5 py-2.5 text-xs text-[#4F6457] leading-relaxed whitespace-pre-line">
                <span className="font-medium mr-1.5">想法 ·</span>
                {item.thought}
              </div>
            )}

            <div className="pt-2 border-t border-[#EFE9DE] flex items-center justify-between gap-2">
              <button
                onClick={() => {
                  const b = booksById.get(item.bookId);
                  if (b) onSelectBook(b);
                }}
                className="text-xs text-[#6E655A] hover:text-[#B5533C] truncate text-left cursor-pointer"
              >
                《{item.bookTitle}》
              </button>
              <button
                onClick={() =>
                  onOpenStudio({
                    template: 'quote',
                    bookId: item.bookId,
                    quoteId: item.id,
                    quoteText: item.quote,
                    thoughtText: item.thought,
                    chapter: item.chapter,
                  })
                }
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#B5533C]/10 text-[#B5533C] hover:bg-[#B5533C] hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                出图
              </button>
            </div>
          </article>
        ))}
      </div>

      {visibleCount < filteredQuotes.length && (
        <div className="text-center pt-2">
          <button
            onClick={() => setVisibleCount((c) => c + 36)}
            className="px-6 py-2.5 rounded-full text-xs font-medium bg-[#FBF9F5] border border-[#DFD6C7] text-[#23201C] hover:border-[#B5533C] hover:text-[#B5533C] transition-colors cursor-pointer"
          >
            继续加载更多（剩余 {filteredQuotes.length - visibleCount} 条）
          </button>
        </div>
      )}
    </div>
  );
}
