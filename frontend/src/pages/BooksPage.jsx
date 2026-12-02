import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import BookCard from '../components/BookCard';
import { EditorialPageBanner } from '../components/PublishingGraphics';
import { useLanguage } from '../context/LanguageContext';
import { getPublicCategories, getPublishedBooks } from '../services/publicService';

export default function BooksPage() {
  const { t, translateCategory } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPublicCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPublishedBooks({
        search: search.trim(),
        category,
        language,
        sort,
        page,
        limit: 9,
      });
      setBooks(res.books || []);
      setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, language, sort, page]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  function updateFilters(next) {
    const merged = {
      search: next.search ?? search,
      category: next.category ?? category,
      language: next.language ?? language,
      sort: next.sort ?? sort,
      page: next.page ?? 1,
    };
    setSearch(merged.search);
    setCategory(merged.category);
    setLanguage(merged.language);
    setSort(merged.sort);
    setPage(merged.page);

    const params = {};
    if (merged.search) params.search = merged.search;
    if (merged.category) params.category = merged.category;
    if (merged.language) params.language = merged.language;
    if (merged.sort && merged.sort !== 'newest') params.sort = merged.sort;
    if (merged.page > 1) params.page = String(merged.page);
    setSearchParams(params);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 animate-fade-in">
      <EditorialPageBanner
        eyebrow={t('books.eyebrow')}
        title={t('books.title')}
        subtitle={t('books.subtitle')}
        icon={BookOpen}
      />

      {/* Search, Filter & Sort Controls */}
      <div className="mt-6 grid gap-3 rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => updateFilters({ search: e.target.value, page: 1 })}
            placeholder={t('books.searchPlaceholder')}
            className="w-full rounded-md border border-navy-900/15 bg-ivory/60 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>

        <select
          value={category}
          onChange={(e) => updateFilters({ category: e.target.value, page: 1 })}
          aria-label={t('books.allCategories')}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">{t('books.allCategories')}</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>
              {translateCategory(c.name)}
            </option>
          ))}
        </select>

        <select
          value={language}
          onChange={(e) => updateFilters({ language: e.target.value, page: 1 })}
          aria-label={t('books.allLanguages')}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">{t('books.allLanguages')}</option>
          <option value="English">{t('books.englishEdition')}</option>
          <option value="Tamil">{t('books.tamilEdition')}</option>
        </select>

        <select
          value={sort}
          onChange={(e) => updateFilters({ sort: e.target.value, page: 1 })}
          aria-label={t('books.sortNewest')}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="newest">{t('books.sortNewest')}</option>
          <option value="most_downloaded">{t('books.sortDownloads')}</option>
          <option value="highest_rated">{t('books.sortRating')}</option>
        </select>
      </div>

      {/* Quick Category Pills */}
      {categories.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateFilters({ category: '', page: 1 })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              !category
                ? 'bg-gold-500 text-navy-950 shadow-sm'
                : 'border border-navy-900/15 bg-white text-navy-900 hover:border-gold-500'
            }`}
          >
            {t('books.allCategories')}
          </button>
          {categories.map((c) => {
            const active = category === c.name;
            return (
              <button
                key={c._id}
                type="button"
                onClick={() => updateFilters({ category: active ? '' : c.name, page: 1 })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gold-500 text-navy-950 shadow-sm'
                    : 'border border-navy-900/15 bg-white text-navy-800/80 hover:border-gold-500 hover:text-navy-900'
                }`}
              >
                {translateCategory(c.name)}
              </button>
            );
          })}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-xl border border-navy-900/10 bg-white"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-navy-900/20 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-gold-600/80" />
          <h2 className="mt-3 font-serif text-xl font-bold text-navy-900">
            {t('books.noBooksTitle')}
          </h2>
          <p className="mt-1.5 text-sm text-navy-800/70">
            {t('books.noBooksDesc')}
          </p>
          {(search || category || language) && (
            <button
              type="button"
              onClick={() =>
                updateFilters({ search: '', category: '', language: '', sort: 'newest', page: 1 })
              }
              className="mt-4 rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 cursor-pointer"
            >
              {t('books.resetFilters')}
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="mt-5 text-xs font-medium text-navy-800/65">
            {t('books.showingPrefix')} {books.length} {t('books.of')} {pagination.total}{' '}
            {t('books.publishedBooksSuffix')}
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book, idx) => (
              <BookCard key={book._id} book={book} index={idx} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilters({ page: page - 1 })}
                className="inline-flex items-center gap-1 rounded-md border border-navy-900/20 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 disabled:opacity-45 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                {t('books.prev')}
              </button>
              <span className="text-sm font-medium text-navy-800">
                {t('books.page')} {pagination.page} {t('books.of')} {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => updateFilters({ page: page + 1 })}
                className="inline-flex items-center gap-1 rounded-md border border-navy-900/20 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 disabled:opacity-45 cursor-pointer"
              >
                {t('books.next')}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
