"""
Права доступа: только администратор может создавать/редактировать/удалять пользователей.
"""
from rest_framework import permissions


class IsAdminOrReadOnly(permissions.BasePermission):
    """Только админ (role=admin) может создавать, изменять и удалять. Остальные — только чтение."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_authenticated and getattr(request.user, 'role', None) == 'admin'

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_authenticated and getattr(request.user, 'role', None) == 'admin'
