import { useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Star,
  MessageSquareText,
  Highlighter,
  Sparkles,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import type { Book, LibraryStats, XhsStudioPreset } from '../types';
import { getBookCoverSrc } from '../utils/library';
import { BookCover } from './BookCover';

interface BookshelfViewProps {
  books: Book[];
  stats: LibraryStats;
  studioName: string;
  onSelectBook: (book: Book) => void;
  onOpenStudio: (preset: XhsStudioPreset) => void;
}

type ViewMode = 'shelf' | 'editorial';
type QuickFilter = 'all' | 'five-star' | 'reviewed' | 'thoughts';

export function BookshelfView({
  books,
  stats,
  studioName,
  onSelectBook,
  onOpenStudio,
}: BookshelfViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('shelf');
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('全部');
  const [selectedYear, setSelectedYear] = useState<string>('全部');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [showAllTags, setShowAllTags] = useState(false);

  const years = useMemo(
    () => Object.keys(stats.yearCounts).sort((a, b) => b.localeCompare(a)),
    [stats.yearCounts]
  );

  const visibleTags = showAllTags ? stats.topTags.slice(0, 24) : stats.topTags.slice(0, 10);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedTag !== '全部' && !b.tags.includes(selectedTag)) return false;
      if (selectedYear !== '全部' && b.year !== selectedYear) return false;
      if (quickFilter === 'five-star' && b.rating !== 5) return false;
      if (quickFilter === 'reviewed' && !b.review) return false;
      if (quickFilter === 'thoughts' && b.thoughtsCount === 0) return false;
      if (q) {
        const inMeta =
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.abstract.toLowerCase().includes(q) ||
          b.review.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q));
        if (inMeta) return true;
        const inNotes = b.chapters.some((ch) =>
          ch.items.some(
            (i) => i.quote.toLowerCase().includes(q) || i.thought.toLowerCase().includes(q)
          )
        );
        return inNotes;
      }
      return true;
    });
  }, [books, query, selectedTag, selectedYear, quickFilter]);

  const hasActiveFilter =
    query.trim() !== '' ||
    selectedTag !== '全部' ||
    selectedYear !== '全部' ||
    quickFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setSelectedTag('全部');
    setSelectedYear('全部');
    setQuickFilter('all');
  };

  return (
    <div className="space-y-8">
      {/* Editorial Exhibition Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-6 sm:p-8 paper-grain">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-[#B5533C] font-medium">
              <span className="w-5 h-[1px] bg-[#B5533C]" />
              <span>Private Reading Exhibition · {stats.minYear} — {stats.maxYear}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#23201C] leading-snug">
              把读过的书，折成时间里的书签
            </h2>
            <p className="text-sm text-[#6E655A] leading-relaxed">
              收录「{studioName}」自 {stats.minYear} 年以来的微信读书笔记与批注。点击任意书封翻阅划线与想法，或一键生成 3:4 文艺风小红书分享图。
            </p>
          </div>

          {/* 4-column museum plaque metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl bg-[#F7F3EC] border border-[#E6DFD3] px-4 py-3">
              <div className="text-2xl font-semibold text-[#23201C] tabular-nums">
                {stats.totalBooks}
              </div>
              <div className="text-[11px] text-[#8D8275] mt-0.5">藏书册数</div>
            </div>
            <div className="rounded-xl bg-[#F7F3EC] border border-[#E6DFD3] px-4 py-3">
              <div className="text-2xl font-semibold text-[#23201C] tabular-nums">
                {stats.totalHighlights.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#8D8275] mt-0.5">原书划线</div>
            </div>
            <div className="rounded-xl bg-[#F7F3EC] border border-[#E6DFD3] px-4 py-3">
              <div className="text-2xl font-semibold text-[#B5533C] tabular-nums">
                {stats.totalThoughts}
              </div>
              <div className="text-[11px] text-[#8D8275] mt-0.5">个人想法</div>
            </div>
            <div className="rounded-xl bg-[#F7F3EC] border border-[#E6DFD3] px-4 py-3">
              <div className="text-2xl font-semibold text-[#4F6457] tabular-nums">
                {stats.totalReviews}
              </div>
              <div className="text-[11px] text-[#8D8275] mt-0.5">亲笔书评</div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8D8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索书名、作者、划线金句或我的想法…"
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-[#FBF9F5] border border-[#E6DFD3] text-[#23201C] placeholder:text-[#A3988B] focus:outline-none focus:border-[#B5533C] transition-colors"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8D8275] hover:text-[#23201C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Filter */}
            <div className="flex items-center gap-1 bg-[#FBF9F5] border border-[#E6DFD3] rounded-xl p-1 text-xs">
              {(
                [
                  ['all', '全部'],
                  ['five-star', '五星好书'],
                  ['reviewed', '有书评'],
                  ['thoughts', '有想法'],
                ] as [QuickFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setQuickFilter(id)}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    quickFilter === id
                      ? 'bg-[#23201C] text-[#FBF9F5] font-medium'
                      : 'text-[#6E655A] hover:text-[#23201C]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Year Selector */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[#FBF9F5] border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C] cursor-pointer"
            >
              <option value="全部">全部年份</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y} 年 ({stats.yearCounts[y]})
                </option>
              ))}
            </select>

            {/* View Toggle */}
            <div className="flex items-center bg-[#FBF9F5] border border-[#E6DFD3] rounded-xl p-1">
              <button
                onClick={() => setViewMode('shelf')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'shelf'
                    ? 'bg-[#23201C] text-[#FBF9F5]'
                    : 'text-[#6E655A] hover:text-[#23201C]'
                }`}
                title="书架展台视图"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('editorial')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'editorial'
                    ? 'bg-[#23201C] text-[#FBF9F5]'
                    : 'text-[#6E655A] hover:text-[#23201C]'
                }`}
                title="杂志书摘视图"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tag Ribbon */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs text-[#8D8275] mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            主题
          </span>
          <button
            onClick={() => setSelectedTag('全部')}
            className={`px-3 py-1 rounded-full text-xs transition-all cursor-pointer border ${
              selectedTag === '全部'
                ? 'bg-[#B5533C] text-white border-[#B5533C]'
                : 'bg-[#FBF9F5] text-[#6E655A] border-[#E6DFD3] hover:border-[#C9BEA9]'
            }`}
          >
            全部 ({stats.totalBooks})
          </button>
          {visibleTags.map((t) => (
            <button
              key={t.name}
              onClick={() => setSelectedTag(selectedTag === t.name ? '全部' : t.name)}
              className={`px-3 py-1 rounded-full text-xs transition-all cursor-pointer border ${
                selectedTag === t.name
                  ? 'bg-[#B5533C] text-white border-[#B5533C]'
                  : 'bg-[#FBF9F5] text-[#6E655A] border-[#E6DFD3] hover:border-[#C9BEA9]'
              }`}
            >
              {t.name} <span className="opacity-65 ml-0.5">{t.count}</span>
            </button>
          ))}
          {stats.topTags.length > 10 && (
            <button
              onClick={() => setShowAllTags(!showAllTags)}
              className="px-2.5 py-1 text-xs text-[#8D8275] hover:text-[#B5533C] cursor-pointer"
            >
              {showAllTags ? '收起' : '更多标签…'}
            </button>
          )}
        </div>

        {/* Result Count */}
        <div className="flex items-center justify-between text-xs text-[#8D8275] pt-1">
          <span>
            当前展示 <strong className="text-[#23201C]">{filteredBooks.length}</strong> 本藏书
          </span>
          {hasActiveFilter && (
            <button
              onClick={resetFilters}
              className="text-[#B5533C] hover:underline cursor-pointer"
            >
              重置全部筛选
            </button>
          )}
        </div>
      </section>

      {/* Books Display */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CFC2] bg-[#FBF9F5] py-16 text-center space-y-3">
          <p className="text-sm text-[#6E655A]">没有找到符合条件的藏书</p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 rounded-full text-xs bg-[#23201C] text-[#FBF9F5] cursor-pointer"
          >
            查看全部 {stats.totalBooks} 本书
          </button>
        </div>
      ) : viewMode === 'shelf' ? (
        /* Bookshelf Grid */
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-8">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="group cursor-pointer flex flex-col"
            >
              <div className="relative mb-3 transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
                <BookCover
                  src={getBookCoverSrc(book)}
                  title={book.title}
                  author={book.author}
                  className="aspect-[2/3] w-full"
                />
                {/* Rating badge */}
                {book.rating && (
                  <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-[#23201C]/80 backdrop-blur-sm text-[#F7E5B7] text-[10px] font-medium flex items-center gap-0.5">
                    <Star className="w-2.5 h-2.5 fill-[#F7E5B7]" />
                    <span>{book.rating}</span>
                  </div>
                )}
                {/* Quick hover CTA */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenStudio({ template: 'review', bookId: book.id });
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 p-1.5 rounded-full bg-[#FBF9F5]/95 text-[#B5533C] shadow-md hover:bg-[#B5533C] hover:text-white cursor-pointer"
                  title="生成小红书书评卡"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Subtle shelf divider line */}
              <div className="h-[1px] bg-gradient-to-r from-transparent via-[#DFD6C7] to-transparent mb-2.5" />

              <h3 className="text-[13px] font-medium text-[#23201C] leading-snug line-clamp-2 group-hover:text-[#B5533C] transition-colors">
                {book.title}
              </h3>
              <p className="text-[11px] text-[#8D8275] mt-1 truncate">{book.author}</p>
              <div className="flex items-center gap-2.5 mt-1.5 text-[11px] text-[#9C9286]">
                {book.highlightsCount > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <Highlighter className="w-3 h-3" />
                    {book.highlightsCount}
                  </span>
                )}
                {book.thoughtsCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#4F6457]">
                    <MessageSquareText className="w-3 h-3" />
                    {book.thoughtsCount}
                  </span>
                )}
                {book.year && <span className="ml-auto opacity-75">{book.year}</span>}
              </div>
            </article>
          ))}
        </section>
      ) : (
        /* Editorial Magazine List */
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="group cursor-pointer rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-4 sm:p-5 hover:border-[#C9BEA9] hover:shadow-md transition-all flex gap-4 sm:gap-5"
            >
              <div className="w-24 sm:w-28 shrink-0 transition-transform duration-300 group-hover:-translate-y-1">
                <BookCover
                  src={getBookCoverSrc(book)}
                  title={book.title}
                  author={book.author}
                  className="aspect-[2/3] w-full"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#23201C] group-hover:text-[#B5533C] transition-colors line-clamp-1">
                      {book.title}
                    </h3>
                    {book.rating && (
                      <span className="shrink-0 inline-flex items-center gap-0.5 text-xs text-[#C28B3C] font-medium">
                        <Star className="w-3.5 h-3.5 fill-[#C28B3C]" />
                        {book.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8D8275] mt-0.5">
                    {book.author}
                    {book.lastNote ? ` · ${book.lastNote}` : ''}
                  </p>

                  {book.review ? (
                    <blockquote className="mt-2.5 pl-3 border-l-2 border-[#B5533C]/60 text-xs text-[#3D3730] leading-relaxed line-clamp-2">
                      “{book.review}”
                    </blockquote>
                  ) : book.abstract ? (
                    <p className="mt-2.5 text-xs text-[#6E655A] leading-relaxed line-clamp-2">
                      {book.abstract}
                    </p>
                  ) : null}
                </div>

                <div className="mt-3 pt-3 border-t border-[#EFE9DE] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {book.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-[#F2ECE1] text-[#6E655A] text-[11px]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-[#8D8275]">
                      {book.highlightsCount} 划线 · {book.thoughtsCount} 想法
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenStudio({ template: 'review', bookId: book.id });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#B5533C]/10 text-[#B5533C] hover:bg-[#B5533C] hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      做图
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
