export function mapUserRow(row, includePasswordHash = false) {
  if (!row) return null;
  const src = typeof row.toObject === 'function' ? row.toObject() : row;
  const id = src._id ?? src.id;
  const user = {
    _id: id,
    id,
    name: src.name,
    mobile: src.mobile || null,
    username: src.username || null,
    email: src.email || null,
    district: src.district || '',
    state: src.state || '',
    role: src.role,
    status: src.status,
    createdAt: src.createdAt ?? src.created_at,
    updatedAt: src.updatedAt ?? src.updated_at,
  };
  if (includePasswordHash) {
    user.passwordHash = src.passwordHash ?? src.password_hash;
  }
  return user;
}

export function mapCategoryRow(row) {
  if (!row) return null;
  const src = typeof row.toObject === 'function' ? row.toObject() : row;
  const id = src._id ?? src.id;
  const count = src.bookCount ?? src.book_count;
  return {
    _id: id,
    id,
    name: src.name,
    slug: src.slug,
    description: src.description || '',
    isActive: Boolean(src.isActive ?? src.is_active ?? true),
    createdAt: src.createdAt ?? src.created_at,
    updatedAt: src.updatedAt ?? src.updated_at,
    ...(count !== undefined ? { bookCount: Number(count) } : {}),
  };
}

export function mapEditionRow(row, includePrivateFields = true) {
  const ed = {
    language: row.language,
    fileSize: Number(row.fileSize ?? row.file_size),
    fileFormat: row.fileFormat ?? row.file_format ?? 'pdf',
    uploadedAt: row.uploadedAt ?? row.uploaded_at,
  };
  if (includePrivateFields) {
    ed.fileUrl = row.fileUrl ?? row.file_url;
    ed.publicId = row.publicId ?? row.public_id;
    ed.originalName = row.originalName ?? row.original_name ?? '';
  }
  return ed;
}

export function mapBookRow(row, editionsOverride = null, includePrivateFields = true) {
  if (!row) return null;
  const src = typeof row.toObject === 'function' ? row.toObject() : row;
  const id = src._id ?? src.id;
  const rawEditions = editionsOverride ?? src.editions ?? [];
  const sortedEditions = [...rawEditions].sort((a, b) =>
    String(a.language || '').localeCompare(String(b.language || ''))
  );
  const coverUrl = src.coverImage?.url ?? src.cover_image_url ?? '';
  const coverPublicId = src.coverImage?.publicId ?? src.cover_image_public_id ?? '';

  return {
    _id: id,
    id,
    title: src.title,
    slug: src.slug,
    author: src.author,
    description: src.description,
    category: src.category,
    coverImage: includePrivateFields
      ? { url: coverUrl, publicId: coverPublicId }
      : { url: coverUrl },
    editions: sortedEditions.map((e) => mapEditionRow(e, includePrivateFields)),
    publicationDate: src.publicationDate ?? src.publication_date,
    status: src.status,
    featured: Boolean(src.featured),
    downloadCount: Number(src.downloadCount ?? src.download_count ?? 0),
    likeCount: Number(src.likeCount ?? src.like_count ?? 0),
    averageRating: Number(src.averageRating ?? src.average_rating ?? 0),
    reviewCount: Number(src.reviewCount ?? src.review_count ?? 0),
    createdAt: src.createdAt ?? src.created_at,
    updatedAt: src.updatedAt ?? src.updated_at,
  };
}

export function mapEnquiryRow(row) {
  if (!row) return null;
  const src = typeof row.toObject === 'function' ? row.toObject() : row;
  const id = src._id ?? src.id;
  return {
    _id: id,
    id,
    name: src.name,
    mobile: src.mobile,
    email: src.email,
    subject: src.subject,
    message: src.message,
    status: src.status,
    createdAt: src.createdAt ?? src.created_at,
    updatedAt: src.updatedAt ?? src.updated_at,
  };
}
