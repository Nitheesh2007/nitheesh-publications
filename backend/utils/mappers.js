export function mapUserRow(row, includePasswordHash = false) {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    mobile: row.mobile || null,
    username: row.username || null,
    email: row.email || null,
    district: row.district || '',
    state: row.state || '',
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePasswordHash) {
    user.passwordHash = row.password_hash;
  }
  return user;
}

export function mapCategoryRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.book_count !== undefined ? { bookCount: Number(row.book_count) } : {}),
  };
}

export function mapEditionRow(row, includePrivateFields = true) {
  const ed = {
    language: row.language,
    fileSize: Number(row.file_size),
    fileFormat: row.file_format || 'pdf',
    uploadedAt: row.uploaded_at,
  };
  if (includePrivateFields) {
    ed.fileUrl = row.file_url;
    ed.publicId = row.public_id;
    ed.originalName = row.original_name || '';
  }
  return ed;
}

export function mapBookRow(row, editions = [], includePrivateFields = true) {
  if (!row) return null;
  const book = {
    _id: row.id,
    id: row.id,
    title: row.title,
    slug: row.slug,
    author: row.author,
    description: row.description,
    category: row.category,
    coverImage: includePrivateFields
      ? {
          url: row.cover_image_url || '',
          publicId: row.cover_image_public_id || '',
        }
      : {
          url: row.cover_image_url || '',
        },
    editions: editions.map((e) => mapEditionRow(e, includePrivateFields)),
    publicationDate: row.publication_date,
    status: row.status,
    featured: Boolean(row.featured),
    downloadCount: Number(row.download_count || 0),
    likeCount: Number(row.like_count || 0),
    averageRating: Number(row.average_rating || 0),
    reviewCount: Number(row.review_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  return book;
}

export function mapEnquiryRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
