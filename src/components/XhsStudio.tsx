import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Download,
  Check,
  Quote,
  BookOpen,
  LayoutGrid,
  BarChart3,
  Star,
  Shuffle,
  Search,
} from 'lucide-react';
import type {
  Book,
  FontStyle,
  LibraryStats,
  XhsPalette,
  XhsRatio,
  XhsStudioPreset,
  XhsTemplate,
} from '../types';
import {
  getBookCoverSrc,
  getPrimaryQuoteForBook,
  getTopHighlightsForBook,
} from '../utils/library';

interface XhsStudioProps {
  books: Book[];
  stats: LibraryStats;
  studioName: string;
  onStudioNameChange: (name: string) => void;
  preset: XhsStudioPreset | null;
}

const PALETTES: Record<
  XhsPalette,
  {
    name: string;
    bg: string;
    card: string;
    ink: string;
    muted: string;
    accent: string;
    accentSoft: string;
    border: string;
    swatch: string;
  }
> = {
  xuanzhi: {
    name: '宣纸暖白',
    bg: '#F6F1E7',
    card: '#FBF9F4',
    ink: '#23201C',
    muted: '#786F63',
    accent: '#B5533C',
    accentSoft: 'rgba(181, 83, 60, 0.10)',
    border: '#E5DDD0',
    swatch: '#F6F1E7',
  },
  cream: {
    name: '奶油象牙',
    bg: '#FAF8F5',
    card: '#FFFFFF',
    ink: '#1F1E1C',
    muted: '#7B766E',
    accent: '#8E643B',
    accentSoft: 'rgba(142, 100, 59, 0.10)',
    border: '#EAE4DC',
    swatch: '#FFFFFF',
  },
  sage: {
    name: '松烟墨绿',
    bg: '#23322B',
    card: '#2B3D35',
    ink: '#F3EFE7',
    muted: '#B4C1B8',
    accent: '#DDA96B',
    accentSoft: 'rgba(221, 169, 107, 0.15)',
    border: '#3C5147',
    swatch: '#23322B',
  },
  midnight: {
    name: '深夜书房',
    bg: '#1D2027',
    card: '#252932',
    ink: '#F2EFE9',
    muted: '#A3A8B3',
    accent: '#DC7D64',
    accentSoft: 'rgba(220, 125, 100, 0.16)',
    border: '#343946',
    swatch: '#1D2027',
  },
};

export function XhsStudio({
  books,
  stats,
  studioName,
  onStudioNameChange,
  preset,
}: XhsStudioProps) {
  const posterRef = useRef<HTMLDivElement>(null);

  const [template, setTemplate] = useState<XhsTemplate>(preset?.template || 'quote');
  const [paletteKey, setPaletteKey] = useState<XhsPalette>('xuanzhi');
  const [ratio, setRatio] = useState<XhsRatio>('3:4');
  const [fontStyle, setFontStyle] = useState<FontStyle>('sans');
  const [xhsHandle, setXhsHandle] = useState(() => {
    return localStorage.getItem('weread_xhs_handle') || '@拾页书房';
  });

  // Single book selection for quote / review templates
  const defaultBook = useMemo(() => {
    return books.find((b) => b.review && b.highlightsCount >= 5) || books[0];
  }, [books]);

  const [selectedBookId, setSelectedBookId] = useState<string>(
    preset?.bookId || defaultBook?.id || ''
  );

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) || defaultBook,
    [books, selectedBookId, defaultBook]
  );

  // Editable quote & thought
  const [quoteText, setQuoteText] = useState('');
  const [thoughtText, setThoughtText] = useState('');
  const [chapterLabel, setChapterLabel] = useState('');

  // Editable review card fields
  const [reviewText, setReviewText] = useState('');
  const [reviewBullets, setReviewBullets] = useState<string[]>([]);

  // Booklist poster state
  const [listTitle, setListTitle] = useState('读完 186 本书后，最想私藏的 6 本好书');
  const [listSubtitle, setListSubtitle] = useState('文学 · 哲学 · 社科｜私人阅读清单');
  const [listCount, setListCount] = useState<4 | 6 | 9>(6);
  const [listBookIds, setListBookIds] = useState<string[]>(() =>
    books
      .filter((b) => b.rating === 5 && b.review)
      .slice(0, 9)
      .map((b) => b.id)
  );
  const [bookSearch, setBookSearch] = useState('');

  // Export state
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Persist handle
  useEffect(() => {
    localStorage.setItem('weread_xhs_handle', xhsHandle);
  }, [xhsHandle]);

  // Apply incoming preset
  useEffect(() => {
    if (!preset) return;
    setTemplate(preset.template);
    if (preset.bookId) {
      setSelectedBookId(preset.bookId);
    }
    if (preset.quoteText !== undefined || preset.thoughtText !== undefined) {
      setQuoteText(preset.quoteText || '');
      setThoughtText(preset.thoughtText || '');
      setChapterLabel(preset.chapter || '');
    }
  }, [preset]);

  // Sync fields when selectedBook changes (unless preset explicitly provided quote)
  useEffect(() => {
    if (!selectedBook) return;
    if (!preset || preset.bookId !== selectedBook.id || preset.quoteText === undefined) {
      const primary = getPrimaryQuoteForBook(selectedBook);
      setQuoteText(primary.quote);
      setThoughtText(primary.thought);
      setChapterLabel(primary.chapter);
    }
    setReviewText(selectedBook.review || selectedBook.abstract || '');
    setReviewBullets(getTopHighlightsForBook(selectedBook, 2));
  }, [selectedBook, preset]);

  const palette = PALETTES[paletteKey];
  const fontClass = fontStyle === 'serif' ? 'font-serif-cn' : 'font-sans-cn';

  const selectedListBooks = useMemo(() => {
    const map = new Map(books.map((b) => [b.id, b]));
    return listBookIds
      .map((id) => map.get(id))
      .filter((b): b is Book => Boolean(b))
      .slice(0, listCount);
  }, [books, listBookIds, listCount]);

  const searchableBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return books.slice(0, 30);
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [books, bookSearch]);

  const applyListPreset = (tag: string) => {
    const pool =
      tag === '五星私藏'
        ? books.filter((b) => b.rating === 5 && b.review)
        : books.filter((b) => b.tags.includes(tag));
    const picks = pool.slice(0, 9).map((b) => b.id);
    setListBookIds(picks);
    if (tag === '五星私藏') {
      setListTitle(`读完 ${stats.totalBooks} 本书后，最想私藏的 ${listCount} 本好书`);
      setListSubtitle('个人五星书单｜值得反复重读');
    } else {
      setListTitle(`我的「${tag}」私藏书单 · 精选 ${listCount} 本`);
      setListSubtitle(`从 ${stats.totalBooks} 本藏书中挑出的高分读物`);
    }
  };

  const toggleBookInList = (id: string) => {
    setListBookIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 9) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const shuffleBookQuote = () => {
    if (!selectedBook) return;
    const all = selectedBook.chapters.flatMap((ch) =>
      ch.items.map((item) => ({ ...item, chapter: ch.name }))
    );
    if (all.length === 0) return;
    const pick = all[Math.floor(Math.random() * all.length)];
    setQuoteText(pick.quote || pick.thought);
    setThoughtText(pick.quote ? pick.thought : '');
    setChapterLabel(pick.chapter);
  };

  const handleExportPng = async () => {
    if (!posterRef.current || exporting) return;
    setExporting(true);
    setExportSuccess(false);
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: ratio === '3:4' ? 2.4 : 2.16,
        backgroundColor: palette.bg,
      });
      const link = document.createElement('a');
      const templateLabel =
        template === 'quote'
          ? '金句签'
          : template === 'review'
            ? '书评卡'
            : template === 'booklist'
              ? '书单海报'
              : '阅读年鉴';
      const suffix =
        template === 'quote' || template === 'review'
          ? `-${selectedBook?.title.slice(0, 14) || ''}`
          : '';
      link.download = `${studioName}-${templateLabel}${suffix}.png`;
      link.href = dataUrl;
      link.click();
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2600);
    } catch (err) {
      console.error('Export PNG failed:', err);
      alert('导出图片时出现异常，请重试。');
    } finally {
      setExporting(false);
    }
  };

  // Annual chart helpers
  const top5Tags = stats.topTags.slice(0, 5);
  const maxTagCount = top5Tags[0]?.count || 1;
  const yearEntries = Object.entries(stats.yearCounts).sort((a, b) => a[0].localeCompare(b[0]));
  const maxYearCount = Math.max(...yearEntries.map(([, v]) => v), 1);
  const annualCovers = useMemo(
    () => books.filter((b) => b.rating === 5).slice(0, 4),
    [books]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Live Poster Preview */}
      <div className="lg:col-span-7 flex flex-col items-center space-y-4">
        <div className="w-full flex items-center justify-between text-xs text-[#8D8275] px-1">
          <span>
            小红书高清预览（导出尺寸：
            <strong className="text-[#23201C]">
              {ratio === '3:4' ? '1080 × 1440 px' : '1080 × 1080 px'}
            </strong>
            ）
          </span>
          <span className="text-[11px] text-[#4F6457]">封面已本地缓存 · 导出稳定无跨域</span>
        </div>

        {/* Poster Stage */}
        <div className="w-full rounded-2xl border border-[#E6DFD3] bg-[#EAE3D7]/60 p-4 sm:p-8 flex justify-center overflow-x-auto">
          <div
            ref={posterRef}
            className={`relative shrink-0 overflow-hidden shadow-2xl flex flex-col justify-between ${fontClass}`}
            style={{
              width: ratio === '3:4' ? 450 : 480,
              height: ratio === '3:4' ? 600 : 480,
              backgroundColor: palette.bg,
              color: palette.ink,
              padding: ratio === '3:4' ? '34px 32px 28px' : '28px 30px 24px',
            }}
          >
            {/* Subtle decorative top border line */}
            <div
              className="absolute top-0 inset-x-0 h-1"
              style={{ backgroundColor: palette.accent }}
            />

            {/* TEMPLATE 1: QUOTE BOOKMARK */}
            {template === 'quote' && selectedBook && (
              <>
                <div
                  className="flex items-center justify-between text-[10px] tracking-[0.2em] uppercase pb-3 border-b"
                  style={{ color: palette.muted, borderColor: palette.border }}
                >
                  <span>READING BOOKMARK</span>
                  <span>{selectedBook.lastNote || `${stats.minYear}–${stats.maxYear}`}</span>
                </div>

                <div className="my-auto py-4 space-y-4">
                  <div
                    className="text-4xl leading-none font-serif-cn select-none opacity-45"
                    style={{ color: palette.accent }}
                  >
                    “
                  </div>

                  {quoteText ? (
                    <p
                      className="text-[17px] leading-[1.85] tracking-[0.02em] whitespace-pre-line"
                      style={{ color: palette.ink }}
                    >
                      {quoteText}
                    </p>
                  ) : (
                    <p className="text-sm opacity-60">请在右侧输入或选择一条划线金句</p>
                  )}

                  {thoughtText && (
                    <div
                      className="rounded-xl px-4 py-3 text-[12.5px] leading-relaxed whitespace-pre-line border"
                      style={{
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.muted,
                      }}
                    >
                      <span
                        className="text-[10px] font-semibold tracking-wider uppercase mr-2"
                        style={{ color: palette.accent }}
                      >
                        批注
                      </span>
                      <span style={{ color: palette.ink }}>{thoughtText}</span>
                    </div>
                  )}
                </div>

                {/* Footer Book Meta */}
                <div
                  className="pt-4 border-t flex items-center justify-between gap-3"
                  style={{ borderColor: palette.border }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getBookCoverSrc(selectedBook)}
                      alt={selectedBook.title}
                      className="w-10 h-14 object-cover rounded-[3px] shadow shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">《{selectedBook.title}》</div>
                      <div className="text-[11px] truncate mt-0.5" style={{ color: palette.muted }}>
                        {selectedBook.author}
                        {chapterLabel ? ` · ${chapterLabel}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className="inline-block px-1.5 py-0.5 rounded-[3px] text-[9px] font-semibold border"
                      style={{
                        borderColor: palette.accent,
                        color: palette.accent,
                      }}
                    >
                      {studioName}
                    </div>
                    <div className="text-[10px] mt-1" style={{ color: palette.muted }}>
                      {xhsHandle}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TEMPLATE 2: SINGLE BOOK REVIEW CARD */}
            {template === 'review' && selectedBook && (
              <>
                <div className="flex items-start gap-4">
                  <img
                    src={getBookCoverSrc(selectedBook)}
                    alt={selectedBook.title}
                    className="w-24 h-36 object-cover rounded-[4px] shadow-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                    <div
                      className="text-[10px] tracking-[0.18em] uppercase"
                      style={{ color: palette.accent }}
                    >
                      BOOK REVIEW · 私藏好书
                    </div>
                    <h3 className="text-lg font-semibold leading-snug line-clamp-2">
                      {selectedBook.title}
                    </h3>
                    <div className="text-xs" style={{ color: palette.muted }}>
                      {selectedBook.author}
                    </div>
                    {selectedBook.rating && (
                      <div className="flex items-center gap-0.5 pt-0.5">
                        {Array.from({ length: selectedBook.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5"
                            style={{ fill: palette.accent, color: palette.accent }}
                          />
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {selectedBook.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-full text-[10px]"
                          style={{
                            backgroundColor: palette.accentSoft,
                            color: palette.accent,
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Personal Review Box */}
                <div className="my-auto space-y-3.5 py-3">
                  {reviewText && (
                    <div
                      className="rounded-xl p-4 border"
                      style={{
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      }}
                    >
                      <div
                        className="text-[10px] font-semibold tracking-widest uppercase mb-1.5"
                        style={{ color: palette.accent }}
                      >
                        一句话短评
                      </div>
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-line">
                        {reviewText}
                      </p>
                    </div>
                  )}

                  {reviewBullets.length > 0 && (
                    <div className="space-y-2">
                      <div
                        className="text-[10px] font-semibold tracking-widest uppercase"
                        style={{ color: palette.muted }}
                      >
                        精选原书划线
                      </div>
                      {reviewBullets.map((b, i) => (
                        <div
                          key={i}
                          className="pl-3 border-l-2 text-[12px] leading-relaxed line-clamp-3"
                          style={{ borderColor: palette.accent, color: palette.ink }}
                        >
                          {b}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div
                  className="pt-3 border-t flex items-center justify-between text-[10.5px]"
                  style={{ borderColor: palette.border, color: palette.muted }}
                >
                  <span>
                    {selectedBook.highlightsCount} 条划线 · {selectedBook.thoughtsCount} 条想法
                  </span>
                  <span>
                    {studioName} · {xhsHandle}
                  </span>
                </div>
              </>
            )}

            {/* TEMPLATE 3: BOOKLIST POSTER (4 / 6 / 9 GRID) */}
            {template === 'booklist' && (
              <>
                <div className="space-y-1.5">
                  <div
                    className="text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: palette.accent }}
                  >
                    CURATED BOOKLIST · 私人书单
                  </div>
                  <h3 className="text-[19px] font-semibold leading-snug">{listTitle}</h3>
                  <p className="text-[11.5px]" style={{ color: palette.muted }}>
                    {listSubtitle}
                  </p>
                </div>

                <div
                  className={`my-auto py-3 grid gap-x-3.5 gap-y-3 ${
                    listCount === 4
                      ? 'grid-cols-2'
                      : listCount === 6
                        ? 'grid-cols-3'
                        : 'grid-cols-3'
                  }`}
                >
                  {selectedListBooks.map((b) => (
                    <div key={b.id} className="flex flex-col items-center text-center">
                      <img
                        src={getBookCoverSrc(b)}
                        alt={b.title}
                        className={`object-cover rounded-[3px] shadow-md ${
                          listCount === 4
                            ? 'w-24 h-36'
                            : listCount === 6
                              ? 'w-20 h-28'
                              : 'w-16 h-24'
                        }`}
                      />
                      <div className="text-[10.5px] font-medium mt-1.5 line-clamp-1 w-full">
                        {b.title.replace(/（.*?）/g, '')}
                      </div>
                      <div
                        className="text-[9.5px] line-clamp-1 w-full"
                        style={{ color: palette.muted }}
                      >
                        {b.author}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between text-[10.5px]"
                  style={{ borderColor: palette.border, color: palette.muted }}
                >
                  <span>藏书 {stats.totalBooks} 册 · 精选推荐</span>
                  <span>
                    {studioName} · {xhsHandle}
                  </span>
                </div>
              </>
            )}

            {/* TEMPLATE 4: ANNUAL READING ARCHIVE CARD */}
            {template === 'annual' && (
              <>
                <div className="space-y-1">
                  <div
                    className="text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: palette.accent }}
                  >
                    READING ARCHIVE · {stats.minYear}—{stats.maxYear}
                  </div>
                  <h3 className="text-xl font-semibold leading-snug">
                    我的微信读书九年阅读档案
                  </h3>
                </div>

                {/* Big 4 stats */}
                <div className="grid grid-cols-4 gap-2 my-3">
                  {[
                    [stats.totalBooks, '读过的书'],
                    [stats.totalHighlights, '原书划线'],
                    [stats.totalThoughts, '个人想法'],
                    [stats.totalReviews, '亲笔书评'],
                  ].map(([val, label]) => (
                    <div
                      key={String(label)}
                      className="rounded-xl p-2.5 border text-center"
                      style={{ backgroundColor: palette.card, borderColor: palette.border }}
                    >
                      <div
                        className="text-lg font-semibold tabular-nums"
                        style={{ color: palette.accent }}
                      >
                        {val}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: palette.muted }}>
                        {label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Top 5 themes */}
                <div
                  className="rounded-xl p-3.5 border space-y-2"
                  style={{ backgroundColor: palette.card, borderColor: palette.border }}
                >
                  <div
                    className="text-[10px] font-semibold tracking-widest uppercase"
                    style={{ color: palette.muted }}
                  >
                    阅读光谱 TOP 5
                  </div>
                  {top5Tags.map((t) => (
                    <div key={t.name} className="flex items-center gap-2 text-[11px]">
                      <span className="w-12 shrink-0">{t.name}</span>
                      <div
                        className="flex-1 h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: palette.border }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(12, (t.count / maxTagCount) * 100)}%`,
                            backgroundColor: palette.accent,
                          }}
                        />
                      </div>
                      <span className="w-7 text-right tabular-nums" style={{ color: palette.muted }}>
                        {t.count}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Yearly rhythm + sample covers */}
                <div className="grid grid-cols-12 gap-3 items-end my-auto pt-2">
                  <div className="col-span-7 space-y-1.5">
                    <div
                      className="text-[10px] font-semibold tracking-widest uppercase"
                      style={{ color: palette.muted }}
                    >
                      年度足迹
                    </div>
                    <div className="flex items-end gap-1.5 h-16 pt-2">
                      {yearEntries.map(([yr, cnt]) => (
                        <div key={yr} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full rounded-t-[3px]"
                            style={{
                              height: `${Math.max(8, (cnt / maxYearCount) * 44)}px`,
                              backgroundColor: palette.accent,
                              opacity: 0.85,
                            }}
                          />
                          <span className="text-[8.5px]" style={{ color: palette.muted }}>
                            {yr.slice(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-5 flex items-end justify-end -space-x-3">
                    {annualCovers.map((b) => (
                      <img
                        key={b.id}
                        src={getBookCoverSrc(b)}
                        alt={b.title}
                        className="w-11 h-16 object-cover rounded-[3px] shadow-md border border-white/30"
                      />
                    ))}
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between text-[10.5px]"
                  style={{ borderColor: palette.border, color: palette.muted }}
                >
                  <span>每一页划线，都是思想的刻度</span>
                  <span>
                    {studioName} · {xhsHandle}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Export Primary CTA */}
        <button
          onClick={handleExportPng}
          disabled={exporting}
          className="w-full max-w-md py-3.5 px-6 rounded-full bg-[#B5533C] hover:bg-[#9E4530] disabled:opacity-60 text-white font-medium text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {exportSuccess ? (
            <>
              <Check className="w-4 h-4" />
              已保存高清 PNG，可直接上传小红书
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              {exporting ? '正在渲染高清图片…' : '一键导出小红书高清 PNG'}
            </>
          )}
        </button>
      </div>

      {/* Right: Studio Controls */}
      <div className="lg:col-span-5 rounded-2xl border border-[#E6DFD3] bg-[#FBF9F5] p-5 sm:p-6 space-y-6">
        {/* 1. Template Switcher */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-[#6E655A] uppercase tracking-wider">
            1. 选择爆款模板
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['quote', '纸本金句签', Quote],
                ['review', '单书书评卡', BookOpen],
                ['booklist', '私藏书单海报', LayoutGrid],
                ['annual', '阅读年鉴卡', BarChart3],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTemplate(id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                  template === id
                    ? 'bg-[#23201C] text-[#FBF9F5] border-[#23201C]'
                    : 'bg-[#F7F3EC] text-[#574F45] border-[#E6DFD3] hover:border-[#C9BEA9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Paper Palette, Ratio, Font */}
        <div className="space-y-3">
          <label className="text-xs font-semibold text-[#6E655A] uppercase tracking-wider">
            2. 纸张色调与版式
          </label>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(PALETTES) as XhsPalette[]).map((key) => {
              const p = PALETTES[key];
              return (
                <button
                  key={key}
                  onClick={() => setPaletteKey(key)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-[11px] transition-all cursor-pointer ${
                    paletteKey === key
                      ? 'border-[#B5533C] bg-[#B5533C]/8 font-medium text-[#23201C]'
                      : 'border-[#E6DFD3] bg-[#F7F3EC] text-[#6E655A]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-black/15 shadow-inner"
                    style={{ backgroundColor: p.swatch }}
                  />
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex rounded-xl border border-[#E6DFD3] bg-[#F7F3EC] p-1 text-xs">
              {(['3:4', '1:1'] as XhsRatio[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRatio(r)}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    ratio === r
                      ? 'bg-[#23201C] text-white font-medium'
                      : 'text-[#6E655A]'
                  }`}
                >
                  {r === '3:4' ? '3:4 竖图' : '1:1 方图'}
                </button>
              ))}
            </div>
            <div className="flex rounded-xl border border-[#E6DFD3] bg-[#F7F3EC] p-1 text-xs">
              {(
                [
                  ['sans', '无衬线'],
                  ['serif', '出版宋体'],
                ] as [FontStyle, string][]
              ).map(([f, label]) => (
                <button
                  key={f}
                  onClick={() => setFontStyle(f)}
                  className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    fontStyle === f
                      ? 'bg-[#23201C] text-white font-medium'
                      : 'text-[#6E655A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Template-specific Content Controls */}
        {(template === 'quote' || template === 'review') && (
          <div className="space-y-3 pt-2 border-t border-[#EFE9DE]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#6E655A] uppercase tracking-wider">
                3. 选书与内容微调
              </label>
              {template === 'quote' && (
                <button
                  onClick={shuffleBookQuote}
                  className="inline-flex items-center gap-1 text-xs text-[#B5533C] hover:underline cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  换一条本书划线
                </button>
              )}
            </div>

            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-[#F7F3EC] border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C]"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  《{b.title}》 — {b.author} ({b.highlightsCount}划/{b.thoughtsCount}想)
                </option>
              ))}
            </select>

            {template === 'quote' ? (
              <>
                <textarea
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  rows={4}
                  placeholder="原书划线金句…"
                  className="w-full p-3 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] leading-relaxed focus:outline-none focus:border-[#B5533C]"
                />
                <textarea
                  value={thoughtText}
                  onChange={(e) => setThoughtText(e.target.value)}
                  rows={2}
                  placeholder="我的批注 / 想法（留空则不显示）…"
                  className="w-full p-3 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] leading-relaxed focus:outline-none focus:border-[#B5533C]"
                />
              </>
            ) : (
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={3}
                placeholder="编辑你的一句话书评…"
                className="w-full p-3 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] leading-relaxed focus:outline-none focus:border-[#B5533C]"
              />
            )}
          </div>
        )}

        {template === 'booklist' && (
          <div className="space-y-3 pt-2 border-t border-[#EFE9DE]">
            <label className="text-xs font-semibold text-[#6E655A] uppercase tracking-wider">
              3. 书单标题与选书（已选 {selectedListBooks.length}/{listCount} 本）
            </label>

            <input
              value={listTitle}
              onChange={(e) => setListTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C]"
              placeholder="书单主标题"
            />
            <input
              value={listSubtitle}
              onChange={(e) => setListSubtitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C]"
              placeholder="书单副标题"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              {([4, 6, 9] as const).map((n) => (
                <button
                  key={n}
                  onClick={() => setListCount(n)}
                  className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                    listCount === n
                      ? 'bg-[#23201C] text-white border-[#23201C]'
                      : 'bg-[#F7F3EC] text-[#6E655A] border-[#E6DFD3]'
                  }`}
                >
                  {n} 宫格
                </button>
              ))}
              <span className="text-[11px] text-[#8D8275] mx-1">|</span>
              {['五星私藏', '文学', '哲学', '心理学', '历史'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => applyListPreset(tag)}
                  className="px-2 py-1 rounded-lg text-[11px] bg-[#B5533C]/10 text-[#B5533C] hover:bg-[#B5533C] hover:text-white transition-colors cursor-pointer"
                >
                  一键选{tag}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8D8275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="搜书名加入或移出书单…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white border border-[#E6DFD3]"
              />
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {searchableBooks.map((b) => {
                const active = listBookIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    onClick={() => toggleBookInList(b.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B5533C]/12 text-[#B5533C] font-medium'
                        : 'hover:bg-[#F2ECE1] text-[#574F45]'
                    }`}
                  >
                    <span className="truncate">{b.title}</span>
                    <span className="text-[10px] shrink-0 ml-2">
                      {active ? '已选 ✓' : '+ 加入'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Watermark Settings */}
        <div className="space-y-2.5 pt-2 border-t border-[#EFE9DE]">
          <label className="text-xs font-semibold text-[#6E655A] uppercase tracking-wider">
            4. 个人落款与小红书水印
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={studioName}
              onChange={(e) => onStudioNameChange(e.target.value)}
              placeholder="书房名称"
              className="px-3 py-2 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C]"
            />
            <input
              value={xhsHandle}
              onChange={(e) => setXhsHandle(e.target.value)}
              placeholder="小红书号（如 @你的昵称）"
              className="px-3 py-2 text-xs rounded-xl bg-white border border-[#E6DFD3] text-[#23201C] focus:outline-none focus:border-[#B5533C]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
