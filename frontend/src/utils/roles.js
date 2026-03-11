export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Администратор',
  [ROLES.MANAGER]: 'Менеджер',
  [ROLES.USER]: 'Пользователь',
};

const hierarchy = { [ROLES.ADMIN]: 3, [ROLES.MANAGER]: 2, [ROLES.USER]: 1 };

export function hasRole(user, role) {
  if (!user?.role) return false;
  return hierarchy[user.role] >= hierarchy[role];
}

export function isAdmin(user) {
  return hasRole(user, ROLES.ADMIN);
}

export function isManagerOrAbove(user) {
  return hasRole(user, ROLES.MANAGER);
}
