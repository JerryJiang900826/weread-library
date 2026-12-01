import { useEffect, useState } from 'react';
import {
  X,
  Star,
  Sparkles,
  BookOpen,
  Highlighter,
  MessageSquareText,
  ListTree,
  ChevronDown,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import type { Book, XhsStudioPreset } from '../types';
import { getBookCoverSrc } from '../utils/library';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  onOpenStudio: (preset: XhsStudioPreset) => void;
}

type DetailTab = 'notes' | 'summary' | 'outline';

export function BookDetailModal({ book, onClose, onOpenStudio }: BookDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('notes');
  const [expandedOutline, setExpandedOutline] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!book) return;
    // Default to notes if book has notes, otherwise summary
    const hasNotes = book.chapters.some((c) => c.items.length > 0);
    setActiveTab(hasNotes ? 'notes' : 'summary');
    setExpandedOutline({ 0: true, 1: true });
  }, [book]);

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const totalNoteItems = book.chapters.reduce((sum, ch) => sum + ch.items.length, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#23201C]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#F7F3EC] h-full overflow-y-auto shadow-2xl border-l border-[#E6DFD3] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-3.5 bg-[#FBF9F5]/92 backdrop-blur-md border-b border-[#E6DFD3]">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[#B5533C] shrink-0" />
            <span className="text-sm font-medium text-[#23201C] truncate">{book.title}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenStudio({ template: 'review', bookId: book.id })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#B5533C] text-white text-xs font-medium hover:bg-[#9E4530] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              生成小红书书评卡
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-[#6E655A] hover:bg-[#EFE9DE] hover:text-[#23201C] cursor-pointer"
              title="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6 flex-1">
          {/* Book Hero */}
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="w-32 sm:w-36 shrink-0 mx-auto sm:mx-0">
              <BookCover
                src={getBookCoverSrc(book)}
                title={book.title}
                author={book.author}
                className="aspect-[2/3] w-full"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#23201C] leading-snug">
                  {book.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[#6E655A]">
                  <span>{book.author}</span>
                  {book.rating && (
                    <span className="inline-flex items-center gap-0.5 text-[#C28B3C] font-medium">
                      {Array.from({ length: book.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-[#C28B3C]" />
                      ))}
                      <span className="ml-1">{book.rating} 星</span>
                    </span>
                  )}
                  {book.lastNote && (
                    <span className="inline-flex items-center gap-1 text-[#8D8275]">
                      <Calendar className="w-3 h-3" />
                      {book.lastNote}
                    </span>
                  )}
                </div>
              </div>

              {book.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {book.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-[#EFE9DE] text-[#5C5349] text-xs"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {book.abstract && (
                <p className="text-sm text-[#574F45] leading-relaxed">{book.abstract}</p>
              )}

              <div className="flex items-center gap-4 pt-1 text-xs text-[#8D8275]">
                <span className="inline-flex items-center gap-1">
                  <Highlighter className="w-3.5 h-3.5 text-[#B5533C]" />
                  {book.highlightsCount} 条划线
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquareText className="w-3.5 h-3.5 text-[#4F6457]" />
                  {book.thoughtsCount} 条想法
                </span>
              </div>
            </div>
          </div>

          {/* Personal Review Highlight */}
          {book.review && (
            <div className="rounded-2xl border border-[#B5533C]/25 bg-[#FBF9F5] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-widest text-[#B5533C]">
                  我的书评 · Personal Review
                </span>
                <button
                  onClick={() =>
                    onOpenStudio({
                      template: 'quote',
                      bookId: book.id,
                      quoteText: book.review,
                      thoughtText: '',
                      chapter: '个人书评',
                    })
                  }
                  className="text-[11px] text-[#B5533C] hover:underline cursor-pointer"
                >
                  做成金句签 →
                </button>
              </div>
              <p className="text-sm sm:text-base text-[#23201C] leading-relaxed whitespace-pre-line">
                “{book.review}”
              </p>
            </div>
          )}

          {/* Inner Tabs */}
          <div className="flex items-center gap-1 border-b border-[#E6DFD3]">
            <button
              onClick={() => setActiveTab('notes')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === 'notes'
                  ? 'border-[#B5533C] text-[#23201C]'
                  : 'border-transparent text-[#8D8275] hover:text-[#23201C]'
              }`}
            >
              划线与想法 ({totalNoteItems})
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === 'summary'
                  ? 'border-[#B5533C] text-[#23201C]'
                  : 'border-transparent text-[#8D8275] hover:text-[#23201C]'
              }`}
            >
              重点与概览
            </button>
            {book.outline.length > 0 && (
              <button
                onClick={() => setActiveTab('outline')}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'outline'
                    ? 'border-[#B5533C] text-[#23201C]'
                    : 'border-transparent text-[#8D8275] hover:text-[#23201C]'
                }`}
              >
                <ListTree className="w-3.5 h-3.5" />
                全书脉络 ({book.outline.length})
              </button>
            )}
          </div>

          {/* Tab Panel: Notes */}
          {activeTab === 'notes' && (
            <div className="space-y-6">
              {book.chapters.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D8CFC2] bg-[#FBF9F5] p-8 text-center text-sm text-[#8D8275]">
                  本书暂无划线与想法记录，可切换至「重点与概览」查看整理内容。
                </div>
              ) : (
                book.chapters.map((ch, idx) => (
                  <div key={`${ch.name}-${idx}`} className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#23201C] flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B5533C]" />
                      {ch.name}
                    </h3>

                    {ch.tips.length > 0 && (
                      <div className="rounded-xl bg-[#F2ECE1]/70 px-4 py-2.5 text-xs text-[#6E655A] space-y-1">
                        {ch.tips.map((tip, ti) => (
                          <p key={ti}>· {tip}</p>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      {ch.items.map((item) => (
                        <div
                          key={item.id}
                          className="group rounded-xl border border-[#E6DFD3] bg-[#FBF9F5] p-4 space-y-2.5 hover:border-[#C9BEA9] transition-colors"
                        >
                          {item.quote && (
                            <blockquote className="pl-3.5 border-l-2 border-[#D2C6B4] text-sm text-[#23201C] leading-relaxed whitespace-pre-line">
                              {item.quote}
                            </blockquote>
                          )}
                          {item.thought && (
                            <div className="rounded-lg bg-[#F4EFE6] px-3.5 py-2.5 text-xs text-[#4F6457] leading-relaxed whitespace-pre-line">
                              <span className="font-semibold mr-1.5">我的想法</span>
                              {item.thought}
                            </div>
                          )}
                          <div className="flex justify-end pt-0.5">
                            <button
                              onClick={() =>
                                onOpenStudio({
                                  template: 'quote',
                                  bookId: book.id,
                                  quoteId: item.id,
                                  quoteText: item.quote,
                                  thoughtText: item.thought,
                                  chapter: ch.name,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-[#B5533C]/10 text-[#B5533C] hover:bg-[#B5533C] hover:text-white transition-colors cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              生成小红书金句签
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab Panel: Summary */}
          {activeTab === 'summary' && (
            <div className="space-y-5">
              {(book.keyTakeaway || book.keyPoints.length > 0) && (
                <section className="rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#4F6457]">我读到的重点</h3>
                  {book.keyTakeaway && (
                    <p className="text-sm text-[#3D3730] leading-relaxed">{book.keyTakeaway}</p>
                  )}
                  {book.keyPoints.length > 0 && (
                    <ul className="space-y-1.5 text-sm text-[#574F45] list-disc pl-5">
                      {book.keyPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {(book.overview || book.overviewPoints.length > 0) && (
                <section className="rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#23201C]">全书概览</h3>
                  {book.overview && (
                    <p className="text-sm text-[#3D3730] leading-relaxed">{book.overview}</p>
                  )}
                  {book.overviewPoints.length > 0 && (
                    <ul className="space-y-1.5 text-sm text-[#574F45] list-disc pl-5">
                      {book.overviewPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {!book.keyTakeaway &&
                book.keyPoints.length === 0 &&
                !book.overview &&
                book.overviewPoints.length === 0 && (
                  <div className="rounded-xl border border-dashed border-[#D8CFC2] bg-[#FBF9F5] p-8 text-center text-sm text-[#8D8275]">
                    暂无全书概览整理。
                  </div>
                )}
            </div>
          )}

          {/* Tab Panel: Outline */}
          {activeTab === 'outline' && (
            <div className="space-y-2.5">
              {book.outline.map((node, i) => {
                const open = !!expandedOutline[i];
                return (
                  <div
                    key={i}
                    className="rounded-xl border border-[#E6DFD3] bg-[#FBF9F5] overflow-hidden"
                  >
                    <button
                      onClick={() =>
                        setExpandedOutline((prev) => ({ ...prev, [i]: !prev[i] }))
                      }
                      className="w-full px-4 py-3 flex items-start gap-2.5 text-left hover:bg-[#F7F3EC]/70 transition-colors cursor-pointer"
                    >
                      {open ? (
                        <ChevronDown className="w-4 h-4 text-[#B5533C] mt-0.5 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#8D8275] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#23201C]">{node.title}</div>
                        {node.summary && (
                          <div className="text-xs text-[#6E655A] mt-0.5 leading-relaxed">
                            {node.summary}
                          </div>
                        )}
                      </div>
                    </button>
                    {open && node.children.length > 0 && (
                      <ul className="px-10 pb-3.5 pt-1 space-y-1.5 text-xs text-[#574F45] list-disc">
                        {node.children.map((child, ci) => (
                          <li key={ci} className="leading-relaxed">
                            {child}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
