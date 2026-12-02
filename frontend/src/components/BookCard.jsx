import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Download, Heart, Star } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function BookCard({ book, index = 0 }) {
  const { t, translateCategory } = useLanguage();
  const detailPath = `/books/${book.slug || book._id}`;
  const languages = (book.editions || []).map((e) => e.language);
  const delayStyle = { animationDelay: `${Math.min(index, 6) * 70}ms` };

  return (
    <article
      style={delayStyle}
      className="animate-fade-up group flex flex-col overflow-hidden rounded-xl border border-navy-900/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-500/70 hover:shadow-xl"
    >
      <Link
        to={detailPath}
        className="relative block aspect-[3/4] overflow-hidden bg-navy-950"
      >
        {book.coverImage?.url ? (
          <>
            <img
              src={book.coverImage.url}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
            />
            <img
              src={book.coverImage.url}
              alt={book.title}
              loading="lazy"
              decoding="async"
              className="relative z-0 h-full w-full transform-gpu object-contain p-2 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </>
        ) : (
          <div className="book-spine-shadow flex h-full w-full flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-5 text-white">
            <span className="inline-block w-fit rounded-sm border border-gold-400/50 bg-navy-950/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-400">
              {translateCategory(book.category)}
            </span>
            <div className="border-l-2 border-gold-400/70 pl-3.5">
              <BookOpen className="mb-3 h-7 w-7 text-gold-400/90 transition-transform duration-300 group-hover:scale-110" />
              <h3 className="font-serif text-lg font-bold leading-snug text-white line-clamp-3">
                {book.title}
              </h3>
              <p className="mt-2 text-xs text-white/75">
                {t('books.by')} {book.author}
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] uppercase tracking-[0.18em] text-gold-400/85">
              <span>{t('brand.name')}</span>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-navy-950/65 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <span className="absolute left-3 top-3 rounded-md bg-navy-950/85 px-2.5 py-1 text-[11px] font-semibold text-gold-400 backdrop-blur-sm shadow-sm">
          {translateCategory(book.category)}
        </span>

        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-semibold text-navy-950 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
          {t('books.viewEdition')}
          <ArrowRight className="h-3 w-3" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-1.5">
          {languages.length > 0 ? (
            languages.map((lang) => (
              <span
                key={lang}
                className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  lang === 'Tamil'
                    ? 'bg-gold-100 text-navy-900 border border-gold-500/40'
                    : 'bg-navy-900/10 text-navy-900'
                }`}
              >
                {lang === 'Tamil' ? t('books.tamilPdf') : t('books.englishPdf')}
              </span>
            ))
          ) : (
            <span className="rounded-md bg-gray-100 px-2.5 py-0.5 text-[11px] text-gray-600">
              {t('books.comingSoonBadge')}
            </span>
          )}
        </div>

        <Link to={detailPath} className="mt-3 block">
          <h3 className="font-serif text-lg font-bold leading-snug text-navy-900 transition-colors group-hover:text-gold-600 line-clamp-2">
            {book.title}
          </h3>
        </Link>
        <p className="mt-1 text-xs font-medium text-navy-800/70">
          {t('books.by')} {book.author}
        </p>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-navy-800/75 line-clamp-2">
          {book.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-navy-900/10 pt-3 text-xs text-navy-800/75">
          <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
            <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
            {(book.averageRating || 0).toFixed(1)}
            <span className="font-normal text-navy-800/50">({book.reviewCount || 0})</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" title={t('books.likes')}>
              <Heart className="h-3.5 w-3.5 text-navy-700" />
              {book.likeCount || 0}
            </span>
            <span className="inline-flex items-center gap-1" title={t('books.downloads')}>
              <Download className="h-3.5 w-3.5 text-navy-700" />
              {book.downloadCount || 0}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
