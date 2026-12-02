export function sanitizeUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    name: user.name,
    mobile: user.mobile || null,
    email: user.email || null,
    username: user.username || null,
    district: user.district || '',
    state: user.state || '',
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
