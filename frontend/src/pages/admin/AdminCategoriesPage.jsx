import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit2, FolderKanban, Plus, Trash2 } from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminCategoriesPage() {
  const { t, translateCategory } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminCategories();
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function startEdit(cat) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIsActive(cat.isActive);
    setError('');
    setSuccess('');
  }

  function resetForm() {
    setEditing(null);
    setName('');
    setDescription('');
    setIsActive(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateAdminCategory(editing._id, {
          name: name.trim(),
          description: description.trim(),
          isActive,
        });
        setSuccess('Category updated successfully.');
      } else {
        await createAdminCategory({
          name: name.trim(),
          description: description.trim(),
          isActive,
        });
        setSuccess('Category added successfully.');
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await deleteAdminCategory(cat._id);
      setSuccess(`Deleted category "${cat.name}".`);
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category.');
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Taxonomy Management"
        title={t('admin.categoriesTitle')}
        subtitle="Organize and manage publication categories across the platform"
        icon={FolderKanban}
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-navy-900/10 bg-white p-5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="font-serif text-lg font-bold text-navy-900">
            {editing ? 'Edit Category' : 'Add Category'}
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-navy-800">
              Category Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tamil Literature"
              className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-navy-800">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description of this publication category"
              className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-navy-900 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-navy-900/30"
            />
            Active (visible on public website)
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-gold-400" />
              {saving ? 'Saving...' : editing ? 'Update Category' : 'Add Category'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md border border-navy-900/20 px-3 py-2 text-sm font-medium text-navy-800 hover:bg-ivory cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 rounded-lg border border-navy-900/10 bg-white shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-navy-800/65">
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-8 text-center text-sm text-navy-800/65">
              No categories found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-navy-900/10 bg-ivory text-xs uppercase text-navy-800/70">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Books</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-900/10">
                  {categories.map((cat) => (
                    <tr key={cat._id} className="hover:bg-ivory/50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{translateCategory(cat.name)}</p>
                        {cat.description && (
                          <p className="text-xs text-navy-800/65 line-clamp-1">
                            {cat.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{cat.bookCount || 0}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            cat.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {cat.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="rounded p-1.5 text-navy-800 hover:bg-navy-900/10 cursor-pointer"
                            title="Edit category"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            className="rounded p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete category"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
