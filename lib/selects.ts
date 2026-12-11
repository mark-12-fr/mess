export const publicUserSelect = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  status: true,
  lastSeenAt: true,
} as const;

export const selfUserSelect = {
  ...publicUserSelect,
  email: true,
  bio: true,
  createdAt: true,
} as const;
