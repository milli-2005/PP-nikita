"""
Сигналы для записи изменений Trip и Expense в AuditLog.
"""
import json
from django.db.models.signals import pre_save, post_save, post_delete
from django.dispatch import receiver
from django.contrib.contenttypes.models import ContentType

from .models import Trip, Expense, AuditLog
from .middleware import get_current_user


def _get_old_instance(sender, instance):
    """Возвращает старую версию объекта из БД (для определения изменений)."""
    if not instance.pk:
        return None
    try:
        return sender.objects.get(pk=instance.pk)
    except sender.DoesNotExist:
        return None


def _model_to_dict(instance, fields=None):
    """Словарь полей модели для сравнения (только простые и FK, без M2M)."""
    if fields is not None:
        return {f: str(getattr(instance, f, None)) for f in fields if hasattr(instance, f)}
    result = {}
    for f in instance._meta.get_fields():
        if f.many_to_many or f.one_to_many:
            continue
        if hasattr(instance, f.name):
            try:
                val = getattr(instance, f.name)
                if hasattr(f, 'remote_field') and f.remote_field and getattr(f.remote_field, 'model', None):
                    val = getattr(val, 'pk', val)
                result[f.name] = str(val) if val is not None else None
            except Exception:
                pass
    return result


# Кэш старых состояний: (model_class, pk) -> old_dict
_old_state = {}


@receiver(pre_save, sender=Trip)
def trip_pre_save(sender, instance, **kwargs):
    if instance.pk:
        old = _get_old_instance(sender, instance)
        if old:
            _old_state[(Trip, instance.pk)] = _model_to_dict(old)


@receiver(post_save, sender=Trip)
def trip_post_save(sender, instance, created, **kwargs):
    user = get_current_user()
    content_type = ContentType.objects.get_for_model(Trip)
    action = 'create' if created else 'update'
    changes = {}
    if not created:
        key = (Trip, instance.pk)
        old_dict = _old_state.pop(key, None)
        if old_dict:
            new_dict = _model_to_dict(instance)
            for k in new_dict:
                if old_dict.get(k) != new_dict.get(k):
                    changes[k] = {'old': old_dict.get(k), 'new': new_dict.get(k)}
    AuditLog.objects.create(
        user=user,
        action=action,
        content_type=content_type,
        object_id=instance.pk,
        changes=changes,
    )


@receiver(post_delete, sender=Trip)
def trip_post_delete(sender, instance, **kwargs):
    user = get_current_user()
    content_type = ContentType.objects.get_for_model(Trip)
    AuditLog.objects.create(
        user=user,
        action='delete',
        content_type=content_type,
        object_id=instance.pk,
        changes=_model_to_dict(instance),
    )


@receiver(pre_save, sender=Expense)
def expense_pre_save(sender, instance, **kwargs):
    if instance.pk:
        old = _get_old_instance(sender, instance)
        if old:
            _old_state[(Expense, instance.pk)] = _model_to_dict(old)


@receiver(post_save, sender=Expense)
def expense_post_save(sender, instance, created, **kwargs):
    user = get_current_user()
    content_type = ContentType.objects.get_for_model(Expense)
    action = 'create' if created else 'update'
    changes = {}
    if not created:
        key = (Expense, instance.pk)
        old_dict = _old_state.pop(key, None)
        if old_dict:
            new_dict = _model_to_dict(instance)
            for k in new_dict:
                if old_dict.get(k) != new_dict.get(k):
                    changes[k] = {'old': old_dict.get(k), 'new': new_dict.get(k)}
    AuditLog.objects.create(
        user=user,
        action=action,
        content_type=content_type,
        object_id=instance.pk,
        changes=changes,
    )


@receiver(post_delete, sender=Expense)
def expense_post_delete(sender, instance, **kwargs):
    user = get_current_user()
    content_type = ContentType.objects.get_for_model(Expense)
    AuditLog.objects.create(
        user=user,
        action='delete',
        content_type=content_type,
        object_id=instance.pk,
        changes=_model_to_dict(instance),
    )
