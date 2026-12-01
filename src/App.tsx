import { useEffect, useMemo, useState } from 'react';
import { HeaderHero, type ActiveTab } from './components/HeaderHero';
import { BookshelfView } from './components/BookshelfView';
import { QuoteWall } from './components/QuoteWall';
import { BookDetailModal } from './components/BookDetailModal';
import { XhsStudio } from './components/XhsStudio';
import { flattenQuotes, libraryData } from './utils/library';
import type { Book, XhsStudioPreset } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('library');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [studioPreset, setStudioPreset] = useState<XhsStudioPreset | null>(null);
  const [studioName, setStudioName] = useState(() => {
    return localStorage.getItem('weread_studio_name') || '拾页书房';
  });

  useEffect(() => {
    localStorage.setItem('weread_studio_name', studioName);
    document.title = `${studioName} · Personal Library`;
  }, [studioName]);

  const booksById = useMemo(
    () => new Map(libraryData.books.map((b) => [b.id, b])),
    []
  );

  const allQuotes = useMemo(() => flattenQuotes(libraryData.books), []);

  const handleOpenStudio = (preset: XhsStudioPreset) => {
    setSelectedBook(null);
    setStudioPreset(preset);
    setActiveTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderHero
        stats={libraryData.stats}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        studioName={studioName}
        onStudioNameChange={setStudioName}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'library' && (
          <BookshelfView
            books={libraryData.books}
            stats={libraryData.stats}
            studioName={studioName}
            onSelectBook={setSelectedBook}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {activeTab === 'quotes' && (
          <QuoteWall
            quotes={allQuotes}
            booksById={booksById}
            onSelectBook={setSelectedBook}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {activeTab === 'studio' && (
          <XhsStudio
            books={libraryData.books}
            stats={libraryData.stats}
            studioName={studioName}
            onStudioNameChange={setStudioName}
            preset={studioPreset}
          />
        )}
      </main>

      <footer className="border-t border-[#E6DFD3] bg-[#FBF9F5]/70 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8D8275]">
          <span>
            {studioName} · 收录 {libraryData.stats.totalBooks} 册藏书与{' '}
            {libraryData.stats.totalHighlights.toLocaleString()} 条划线
          </span>
          <span>数据来源：微信读书笔记库 · 随时执行 npm run sync 更新</span>
        </div>
      </footer>

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onOpenStudio={handleOpenStudio}
      />
    </div>
  );
}

export default App;
