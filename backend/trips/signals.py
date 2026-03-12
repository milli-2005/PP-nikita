"""
Сигналы для записи изменений Trip, Expense и других сущностей в AuditLog.
Включая защиту от повторных вызовов и обработку ошибок.
"""
import logging
import json
from django.db.models.signals import pre_save, post_save, m2m_changed
from django.dispatch import receiver
from django.contrib.contenttypes.models import ContentType
from django.http import HttpRequest
from django.core.exceptions import ObjectDoesNotExist

from .models import Trip, Expense, Booking, Report, Document, AuditLog
from .middleware import get_current_user

logger = logging.getLogger(__name__)

def _get_old_instance(sender, instance):
    """Возвращает старую версию объекта из БД."""
    if not instance.pk:
        return None
    try:
        old_model = sender.objects.get(pk=instance.pk)
        # Кэшируем только простые поля
        return {f.name: getattr(old_model, f.name, None) for f in old_model._meta.get_fields() 
                if not (f.many_to_many or f.one_to_many or hasattr(f, 'remote_field') and f.remote_field.on_delete)}
    except ObjectDoesNotExist:
        return None

def _model_to_dict(instance, exclude_fields=None):
    """Конвертирует объект в словарь."""
    if exclude_fields is None:
        exclude_fields = ['id']
    result = {}
    for field in instance._meta.get_fields():
        if field.name in exclude_fields:
            continue
        if field.many_to_many or field.one_to_many:
            continue
        if hasattr(instance, field.name):
            try:
                value = getattr(instance, field.name)
                if hasattr(value, 'pk'):
                    value = value.pk
                elif callable(value):
                    continue
                elif isinstance(value, (list, dict)):
                    value = list(value) if isinstance(value, list) else dict(value)
                result[field.name] = str(value) if value is not None else None
            except Exception as e:
                logger.warning(f"Ошибка чтения поля {field.name}: {e}")
                continue
    return result

@receiver(pre_save, sender=Trip)
def trip_pre_save(sender, instance, **kwargs):
    """Кэшируем старое состояние перед сохранением."""
    old_data = _get_old_instance(sender, instance)
    if old_data:
        instance._trip_old_data = old_data

@receiver(post_save, sender=Trip)
def trip_post_save(sender, instance, created, **kwargs):
    """Записываем в аудит после сохранения."""
    try:
        user = get_current_user()
        request = None
        # Пытаемся получить request из middleware
        import threading
        thread_locals = threading.current_thread().__dict__.get('_thread_request')
        if thread_locals and hasattr(thread_locals, 'request'):
            request = thread_locals.request
            
        content_type = ContentType.objects.get_for_model(sender)
        
        # Определяем действие
        if created:
            action = 'create'
            changes = {k: {'old': None, 'new': v} for k, v in _model_to_dict(instance).items()}
        else:
            old_data = getattr(instance, '_trip_old_data', {})
            new_data = _model_to_dict(instance)
            changes = {}
            for key in set(old_data.keys()) | set(new_data.keys()):
                if old_data.get(key) != new_data.get(key):
                    changes[key] = {'old': old_data.get(key), 'new': new_data.get(key)}
            action = 'update' if changes else None
        
        if action and changes:
            log_entry = AuditLog.objects.create(
                user=user,
                action=action,
                content_type=content_type,
                object_id=instance.pk,
                changes=changes,
                ip_address=getattr(request, 'META', {}).get('REMOTE_ADDR') if request else None,
                user_agent=getattr(request, 'META', {}).get('HTTP_USER_AGENT') if request else None,
            )
            
            # Очищаем кэш старого состояния
            delattr(instance, '_trip_old_data')
    except Exception as e:
        logger.error(f"Ошибка при записи аудита для Trip #{instance.pk}: {e}")

@receiver(post_save, sender=Expense)
def expense_post_save(sender, instance, created, **kwargs):
    """Записываем расходы в аудит."""
    try:
        user = get_current_user()
        content_type = ContentType.objects.get_for_model(sender)
        action = 'create' if created else 'update'
        
        changes = _model_to_dict(instance, exclude_fields=['receipt'])
        
        AuditLog.objects.create(
            user=user,
            action=action,
            content_type=content_type,
            object_id=instance.pk,
            changes=changes,
        )
    except Exception as e:
        logger.error(f"Ошибка при записи аудита для Expense #{instance.pk}: {e}")

@receiver(post_save, sender=Report)
def report_post_save(sender, instance, created, **kwargs):
    """Записываем создание отчётов в аудит."""
    try:
        user = get_current_user()
        if not created:
            return  # Отчёт может создаваться вручную без аудита
            
        content_type = ContentType.objects.get_for_model(sender)
        changes = _model_to_dict(instance, exclude_fields=['id'])
        
        AuditLog.objects.create(
            user=user,
            action='create',
            content_type=content_type,
            object_id=instance.pk,
            changes=changes,
        )
    except Exception as e:
        logger.error(f"Ошибка при записи аудита для Report #{instance.pk}: {e}")

@receiver(m2m_changed, sender=Trip.employees.through)
def employees_m2m_changed(sender, instance, action, reverse, model, pk_set, **kwargs):
    """Аудит изменений участников командировки."""
    if action not in ['post_add', 'post_remove']:
        return
        
    try:
        user = get_current_user()
        content_type = ContentType.objects.get_for_model(Trip)
        
        participants_count = instance.employees.count()
        change_description = f"Изменено участников: {participants_count}"
        
        AuditLog.objects.create(
            user=user,
            action='update',
            content_type=content_type,
            object_id=instance.pk,
            changes={'employees': {'old': None, 'new': participants_count}},
            notes=change_description,
        )
    except Exception as e:
        logger.error(f"Ошибка аудита M2M для Trip #{instance.pk}: {e}")