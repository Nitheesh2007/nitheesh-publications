import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookPlus,
  CheckCircle2,
  Edit2,
  FileText,
  Languages,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  createAdminBook,
  deleteAdminBook,
  getAdminBooks,
  getAdminCategories,
  removeBookEdition,
  updateAdminBook,
  updateAdminBookStatus,
  upsertBookEdition,
} from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

function formatFileSize(bytes = 0) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const EMPTY_FORM = {
  title: '',
  author: '',
  description: '',
  category: '',
  publicationDate: new Date().toISOString().slice(0, 10),
  status: 'draft',
  featured: false,
};

export default function AdminBooksPage() {
  const { t, translateCategory } = useLanguage();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [alert, setAlert] = useState({ type: '', message: '' });

  // Add / Edit Book Modal state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [englishFile, setEnglishFile] = useState(null);
  const [tamilFile, setTamilFile] = useState(null);
  const [savingBook, setSavingBook] = useState(false);

  // Independent Edition Manager Modal state
  const [editionBook, setEditionBook] = useState(null);
  const [editionUploadingLang, setEditionUploadingLang] = useState('');

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [booksRes, catsRes] = await Promise.all([
        getAdminBooks({
          search: search.trim(),
          status: statusFilter,
          category: categoryFilter,
          limit: 50,
        }),
        getAdminCategories(),
      ]);
      setBooks(booksRes.books || []);
      setCategories(catsRes.categories || []);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load books.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setEditingBook(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.name || 'Personal Development',
    });
    setCoverFile(null);
    setCoverPreview('');
    setEnglishFile(null);
    setTamilFile(null);
    setBookModalOpen(true);
  }

  function openEditModal(book) {
    setEditingBook(book);
    setForm({
      title: book.title || '',
      author: book.author || '',
      description: book.description || '',
      category: book.category || '',
      publicationDate: book.publicationDate
        ? new Date(book.publicationDate).toISOString().slice(0, 10)
        : '',
      status: book.status || 'draft',
      featured: Boolean(book.featured),
    });
    setCoverFile(null);
    setCoverPreview(book.coverImage?.url || '');
    setEnglishFile(null);
    setTamilFile(null);
    setBookModalOpen(true);
  }

  function handleCoverSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  async function handleSaveBook(e) {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    if (!form.title.trim() || !form.author.trim() || !form.description.trim() || !form.category) {
      setAlert({
        type: 'error',
        message: 'Title, author, description, and category are required.',
      });
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('author', form.author.trim());
    fd.append('description', form.description.trim());
    fd.append('category', form.category);
    if (form.publicationDate) fd.append('publicationDate', form.publicationDate);
    fd.append('status', form.status);
    fd.append('featured', String(form.featured));
    if (coverFile) fd.append('coverImage', coverFile);
    if (englishFile) fd.append('englishPdf', englishFile);
    if (tamilFile) fd.append('tamilPdf', tamilFile);

    setSavingBook(true);
    try {
      if (editingBook) {
        await updateAdminBook(editingBook._id, fd);
        setAlert({ type: 'success', message: 'Book updated successfully.' });
      } else {
        await createAdminBook(fd);
        setAlert({ type: 'success', message: 'New book created successfully.' });
      }
      setBookModalOpen(false);
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save book.',
      });
    } finally {
      setSavingBook(false);
    }
  }

  async function handleStatusChange(book, nextStatus) {
    setAlert({ type: '', message: '' });
    try {
      await updateAdminBookStatus(book._id, nextStatus);
      setAlert({
        type: 'success',
        message: `"${book.title}" marked as ${nextStatus}.`,
      });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update status.',
      });
    }
  }

  async function handleConfirmDeleteBook() {
    if (!deleteTarget) return;
    setDeleting(true);
    setAlert({ type: '', message: '' });
    try {
      await deleteAdminBook(deleteTarget._id);
      setAlert({
        type: 'success',
        message: `"${deleteTarget.title}" and all associated files deleted.`,
      });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete book.',
      });
    } finally {
      setDeleting(false);
    }
  }

  async function handleEditionUpload(language, file) {
    if (!editionBook || !file) return;
    setEditionUploadingLang(language);
    setAlert({ type: '', message: '' });
    try {
      const res = await upsertBookEdition(editionBook._id, language, file);
      setEditionBook(res.book);
      setAlert({ type: 'success', message: res.message });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || `Failed to upload ${language} edition.`,
      });
    } finally {
      setEditionUploadingLang('');
    }
  }

  async function handleEditionRemove(language) {
    if (!editionBook) return;
    if (
      !window.confirm(
        `Remove the ${language} PDF edition from "${editionBook.title}"? Other language editions will remain untouched.`
      )
    ) {
      return;
    }
    setEditionUploadingLang(language);
    setAlert({ type: '', message: '' });
    try {
      const res = await removeBookEdition(editionBook._id, language);
      setEditionBook(res.book);
      setAlert({ type: 'success', message: res.message });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || `Failed to remove ${language} edition.`,
      });
    } finally {
      setEditionUploadingLang('');
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog & Editions"
        title={t('admin.booksTitle')}
        subtitle="Manage published works, drafts, cover art, and independent English & Tamil PDF editions"
        icon={BookOpen}
        action={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-semibold text-navy-950 shadow-sm transition hover:bg-gold-400 cursor-pointer"
          >
            <BookPlus className="h-4 w-4" />
            {t('admin.addNewBook')}
          </button>
        }
      />

      {alert.message && (
        <div
          className={`flex items-start gap-2.5 rounded-md border p-3.5 text-sm ${
            alert.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {alert.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span className="flex-1">{alert.message}</span>
        </div>
      )}

      {/* Search and Filters */}
      <div className="grid items-center gap-3 rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or author..."
            className="w-full rounded-md border border-navy-900/15 bg-ivory/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>
      </div>

      {/* Books Table */}
      <div className="animate-fade-up rounded-xl border border-navy-900/10 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-navy-800/65">
            Loading catalog...
          </div>
        ) : books.length === 0 ? (
          <div className="p-10 text-center text-sm text-navy-800/65">
            No books found. Click <strong>Add New Book</strong> to publish your first title.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-900/10 bg-ivory text-xs uppercase text-navy-800/70">
                <tr>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">PDF Editions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-900/10">
                {books.map((book) => {
                  const hasEn = book.editions?.some((e) => e.language === 'English');
                  const hasTa = book.editions?.some((e) => e.language === 'Tamil');
                  return (
                    <tr key={book._id} className="hover:bg-ivory/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {book.coverImage?.url ? (
                            <img
                              src={book.coverImage.url}
                              alt={book.title}
                              loading="lazy"
                              decoding="async"
                              className="h-14 w-11 rounded bg-navy-950 object-contain border border-navy-900/15 shrink-0"
                            />
                          ) : (
                            <div className="flex h-14 w-10 items-center justify-center rounded bg-navy-900 text-[10px] font-serif text-gold-400 shrink-0">
                              NP
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-navy-900">
                              <span>{book.title}</span>
                              {book.featured && (
                                <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                              )}
                            </div>
                            <p className="text-xs text-navy-800/70">{book.author}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-navy-800">
                        {book.category}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                              hasEn
                                ? 'bg-navy-900 text-white'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            English {hasEn ? '✓' : '—'}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                              hasTa
                                ? 'bg-gold-500 text-navy-950'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            Tamil {hasTa ? '✓' : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={book.status}
                          onChange={(e) => handleStatusChange(book, e.target.value)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer ${
                            book.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : book.status === 'draft'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                          <option value="unpublished">Unpublished</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditionBook(book)}
                            className="inline-flex items-center gap-1 rounded-md border border-navy-900/15 px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:border-gold-500 cursor-pointer"
                            title="Manage English & Tamil PDF Editions"
                          >
                            <Languages className="h-3.5 w-3.5 text-gold-600" />
                            Editions
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(book)}
                            className="rounded p-1.5 text-navy-800 hover:bg-navy-900/10 cursor-pointer"
                            title="Edit book details"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(book)}
                            className="rounded p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete book"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Book Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="animate-scale-in my-8 w-full max-w-2xl rounded-xl border border-navy-900/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 pb-4">
              <h2 className="font-serif text-xl font-bold text-navy-900">
                {editingBook ? `Edit Book: ${editingBook.title}` : 'Publish New Book'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="rounded p-1 text-navy-800/60 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Book Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. SHE IS HER OWN REVOLUTION"
                    className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Author Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                    placeholder="e.g. Nitheesh Yuvaraj"
                    className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-navy-800">
                  Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Book synopsis and overview for readers"
                  className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Publication Date
                  </label>
                  <input
                    type="date"
                    value={form.publicationDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, publicationDate: e.target.value }))
                    }
                    className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Publication Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm outline-none focus:border-navy-900"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="unpublished">Unpublished</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-navy-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-4 w-4 rounded"
                />
                Feature this book on Homepage
              </label>

              <div className="grid gap-4 border-t border-navy-900/10 pt-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Book Cover (HD JPG/PNG/WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverSelect}
                    className="mt-1 block w-full text-xs text-navy-800"
                  />
                  {coverPreview && (
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="mt-2 h-28 w-20 rounded bg-navy-950 object-contain p-0.5 border border-navy-900/15"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    English PDF Edition
                  </label>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setEnglishFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-navy-800"
                  />
                  <p className="mt-1 text-[11px] text-navy-800/60">
                    {englishFile
                      ? englishFile.name
                      : editingBook?.editions?.some((ed) => ed.language === 'English')
                      ? 'Already uploaded (leave blank to keep)'
                      : 'Optional'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-navy-800">
                    Tamil PDF Edition
                  </label>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setTamilFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-navy-800"
                  />
                  <p className="mt-1 text-[11px] text-navy-800/60">
                    {tamilFile
                      ? tamilFile.name
                      : editingBook?.editions?.some((ed) => ed.language === 'Tamil')
                      ? 'Already uploaded (leave blank to keep)'
                      : 'Optional'}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-navy-900/10 pt-4">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="rounded-md border border-navy-900/20 px-4 py-2 text-sm font-medium text-navy-800 hover:bg-ivory cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingBook
                    ? 'Saving & Uploading...'
                    : editingBook
                    ? 'Save Changes'
                    : 'Create Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Independent English & Tamil Editions Modal */}
      {editionBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 backdrop-blur-xs p-4">
          <div className="animate-scale-in w-full max-w-xl rounded-xl border border-navy-900/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                  Independent Edition Manager
                </p>
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  {editionBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditionBook(null)}
                className="rounded p-1 text-navy-800/60 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {['English', 'Tamil'].map((lang) => {
                const ed = editionBook.editions?.find((e) => e.language === lang);
                const busy = editionUploadingLang === lang;
                return (
                  <div
                    key={lang}
                    className="rounded-md border border-navy-900/15 bg-ivory/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gold-600" />
                        <span className="font-semibold text-navy-900">
                          {lang} PDF Edition
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {ed ? 'Available' : 'Not Uploaded'}
                      </span>
                    </div>

                    {ed && (
                      <p className="mt-2 text-xs text-navy-800/75">
                        File: <strong>{ed.originalName || `${lang}.pdf`}</strong> · Size:{' '}
                        {formatFileSize(ed.fileSize)} · Uploaded:{' '}
                        {new Date(ed.uploadedAt).toLocaleDateString()}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800 cursor-pointer">
                        <Upload className="h-3.5 w-3.5 text-gold-400" />
                        {busy
                          ? 'Uploading...'
                          : ed
                          ? `Replace ${lang} PDF`
                          : `Upload ${lang} PDF`}
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          disabled={Boolean(editionUploadingLang)}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleEditionUpload(lang, f);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>

                      {ed && (
                        <button
                          type="button"
                          disabled={Boolean(editionUploadingLang)}
                          onClick={() => handleEditionRemove(lang)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove {lang} PDF
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Delete Book Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 backdrop-blur-xs p-4">
          <div className="animate-scale-in w-full max-w-md rounded-xl border border-navy-900/10 bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-lg font-bold text-navy-900">
              Confirm Book Deletion
            </h3>
            <p className="mt-2 text-sm text-navy-800/80">
              Are you sure you want to delete <strong>{deleteTarget.title}</strong>? This will permanently remove its cover image, all PDF editions, likes, and reviews.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-navy-900/20 px-4 py-2 text-sm font-medium text-navy-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDeleteBook}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
