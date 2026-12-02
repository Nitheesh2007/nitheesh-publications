import slugify from 'slugify';
import { isValidUuid } from '../config/db.js';
import { Book, Category } from '../models/index.js';
import { ensureDefaultCategories } from '../services/categorySeedService.js';
import { mapCategoryRow } from '../utils/mappers.js';
import { caseInsensitiveExactRegex } from '../utils/regex.js';
import { isCeremonyPendingLaunch } from './ceremonyController.js';

function countBooksByCategory(books) {
  const counts = new Map();
  for (const book of books) {
    counts.set(book.category, (counts.get(book.category) || 0) + 1);
  }
  return counts;
}

export async function getPublicCategories(req, res, next) {
  try {
    await ensureDefaultCategories();
    const pendingLaunch = await isCeremonyPendingLaunch();
    const [categories, publishedBooks] = await Promise.all([
      Category.find({ isActive: true }).sort({ name: 1 }).lean(),
      pendingLaunch
        ? Promise.resolve([])
        : Book.find({ status: 'published' }).select('category').lean(),
    ]);

    const counts = countBooksByCategory(publishedBooks);

    return res.json({
      success: true,
      categories: categories.map((cat) =>
        mapCategoryRow({
          ...cat,
          bookCount: pendingLaunch ? 0 : counts.get(cat.name) || 0,
        })
      ),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminCategories(req, res, next) {
  try {
    await ensureDefaultCategories();
    const [categories, allBooks] = await Promise.all([
      Category.find({}).sort({ name: 1 }).lean(),
      Book.find({}).select('category').lean(),
    ]);

    const counts = countBooksByCategory(allBooks);

    return res.json({
      success: true,
      categories: categories.map((cat) =>
        mapCategoryRow({
          ...cat,
          bookCount: counts.get(cat.name) || 0,
        })
      ),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const name = req.body.name.trim();
    const description = (req.body.description || '').trim();
    const slug = slugify(name, { lower: true, strict: true });
    const isActive = req.body.isActive !== false;

    const existing = await Category.findOne({
      $or: [{ name: caseInsensitiveExactRegex(name) }, { slug }],
    })
      .select('_id')
      .lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists.',
      });
    }

    const created = await Category.create({
      name,
      slug,
      description,
      isActive,
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category: mapCategoryRow(created),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const current = await Category.findById(req.params.id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const oldName = current.name;
    const nextName = req.body.name ? req.body.name.trim() : current.name;
    const nextSlug = slugify(nextName, { lower: true, strict: true });
    const nextDesc =
      req.body.description !== undefined
        ? req.body.description.trim()
        : current.description;
    const nextActive =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : current.isActive;

    if (nextName.toLowerCase() !== oldName.toLowerCase()) {
      const conflict = await Category.findOne({
        _id: { $ne: current._id },
        $or: [{ name: caseInsensitiveExactRegex(nextName) }, { slug: nextSlug }],
      })
        .select('_id')
        .lean();
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: 'Another category with this name already exists.',
        });
      }
    }

    const updated = await Category.findByIdAndUpdate(
      current._id,
      {
        $set: {
          name: nextName,
          slug: nextSlug,
          description: nextDesc,
          isActive: nextActive,
        },
      },
      { new: true }
    );

    if (nextName !== oldName) {
      await Book.updateMany({ category: oldName }, { $set: { category: nextName } });
    }

    return res.json({
      success: true,
      message: 'Category updated successfully.',
      category: mapCategoryRow(updated),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const category = await Category.findById(req.params.id).lean();
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const booksUsing = await Book.countDocuments({ category: category.name });
    if (booksUsing > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${category.name}" because ${booksUsing} book(s) use this category. Reassign those books or deactivate the category instead.`,
      });
    }

    await Category.findByIdAndDelete(category._id);
    return res.json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}
