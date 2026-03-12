"""
Модели приложения trips — ИС Командировок.
"""
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType


class User(AbstractUser):
    """Кастомная модель пользователя (сотрудник)."""
    class Role(models.TextChoices):
        USER = 'user', 'User'
        MANAGER = 'manager', 'Manager'
        ADMIN = 'admin', 'Admin'

    email = models.EmailField('Email', unique=True)
    department = models.CharField('Подразделение', max_length=255, blank=True)
    position = models.CharField('Должность', max_length=255, blank=True)
    phone = models.CharField('Телефон', max_length=20, blank=True)
    role = models.CharField(
        'Роль',
        max_length=20,
        choices=Role.choices,
        default=Role.USER
    )
    date_of_birth = models.DateField('Дата рождения', null=True, blank=True)

    class Meta:
        verbose_name = 'Пользователь'
        verbose_name_plural = 'Пользователи'

    def __str__(self):
        return self.get_full_name() or self.username


class Status(models.Model):
    """Справочник статусов заявки: черновик, на согласовании, одобрено, отклонено, завершено."""
    code = models.SlugField('Код', max_length=50, unique=True)
    name = models.CharField('Название', max_length=100)
    order = models.PositiveSmallIntegerField('Порядок', default=0)

    class Meta:
        verbose_name = 'Статус'
        verbose_name_plural = 'Статусы'
        ordering = ['order']

    def __str__(self):
        return self.name


class Destination(models.Model):
    """Город/страна назначения командировки."""
    country = models.CharField('Страна', max_length=100)
    city = models.CharField('Город', max_length=100)
    timezone = models.CharField('Часовой пояс', max_length=50, blank=True)

    class Meta:
        verbose_name = 'Направление'
        verbose_name_plural = 'Направления'
        unique_together = [('country', 'city')]
        ordering = ['country', 'city']

    def __str__(self):
        return f'{self.city}, {self.country}'


class Category(models.Model):
    """Справочник категорий расходов."""
    name = models.CharField('Название', max_length=150)
    code = models.SlugField('Код', max_length=50, unique=True)

    class Meta:
        verbose_name = 'Категория расходов'
        verbose_name_plural = 'Категории расходов'
        ordering = ['name']

    def __str__(self):
        return self.name


class Trip(models.Model):
    """Заявка на командировку."""
    title = models.CharField('Название', max_length=255)
    description = models.TextField('Описание', blank=True)
    start_date = models.DateField('Дата начала')
    end_date = models.DateField('Дата окончания')
    purpose = models.CharField('Цель поездки', max_length=500, blank=True)

    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='authored_trips',
        verbose_name='Инициатор'
    )
    destination = models.ForeignKey(
        Destination,
        on_delete=models.PROTECT,
        related_name='trips',
        verbose_name='Направление'
    )
    status = models.ForeignKey(
        Status,
        on_delete=models.PROTECT,
        related_name='trips',
        verbose_name='Статус'
    )
    employees = models.ManyToManyField(
        User,
        related_name='trips_as_participant',
        blank=True,
        verbose_name='Участники командировки'
    )
    moderator_comment = models.TextField('Комментарий модератора', blank=True)

    created_at = models.DateTimeField('Создано', auto_now_add=True)
    updated_at = models.DateTimeField('Обновлено', auto_now=True)

    class Meta:
        verbose_name = 'Командировка'
        verbose_name_plural = 'Командировки'
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class Expense(models.Model):
    """Расходы по командировке."""
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='expenses',
        verbose_name='Командировка'
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='expenses',
        verbose_name='Категория'
    )
    amount = models.DecimalField('Сумма', max_digits=12, decimal_places=2)
    currency = models.CharField('Валюта', max_length=3, default='RUB')
    description = models.CharField('Описание', max_length=500, blank=True)
    expense_date = models.DateTimeField('Дата и время расхода')
    receipt = models.FileField(
        'Чек (PDF/JPG)',
        upload_to='expense_receipts/%Y/%m/',
        null=True,
        blank=True
    )

    created_at = models.DateTimeField('Создано', auto_now_add=True)

    class Meta:
        verbose_name = 'Расход'
        verbose_name_plural = 'Расходы'
        ordering = ['-expense_date']

    def __str__(self):
        return f'{self.category} — {self.amount} {self.currency}'


class Booking(models.Model):
    """Бронирование (отель, билеты и т.д.)."""
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='bookings',
        verbose_name='Командировка'
    )
    booking_type = models.CharField('Тип', max_length=50)  # hotel, flight, train, etc.
    reference = models.CharField('Номер брони', max_length=100, blank=True)
    provider = models.CharField('Поставщик', max_length=200, blank=True)
    check_in = models.DateTimeField('Дата заезда/вылета', null=True, blank=True)
    check_out = models.DateTimeField('Дата выезда/прилёта', null=True, blank=True)
    notes = models.TextField('Примечания', blank=True)

    created_at = models.DateTimeField('Создано', auto_now_add=True)

    class Meta:
        verbose_name = 'Бронирование'
        verbose_name_plural = 'Бронирования'
        ordering = ['check_in']

    def __str__(self):
        return f'{self.booking_type} — {self.reference or self.provider}'


class Report(models.Model):
    """Отчёт по командировке."""
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='reports',
        verbose_name='Командировка'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='reports',
        verbose_name='Автор'
    )
    title = models.CharField('Заголовок', max_length=255)
    content = models.TextField('Содержание')
    submitted_at = models.DateTimeField('Дата сдачи', null=True, blank=True)

    created_at = models.DateTimeField('Создано', auto_now_add=True)
    updated_at = models.DateTimeField('Обновлено', auto_now=True)

    class Meta:
        verbose_name = 'Отчёт'
        verbose_name_plural = 'Отчёты'
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class AuditLog(models.Model):
    """Аудит изменений (кто, что изменил, когда, как)."""
    ACTION_CHOICES = [
        ('create', 'Создание'),
        ('update', 'Изменение'),
        ('delete', 'Удаление'),
        ('approve', 'Согласование'),
        ('reject', 'Отклонение'),
    ]
    
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs',
        verbose_name='Пользователь'
    )
    action = models.CharField('Действие', max_length=50, choices=ACTION_CHOICES)
    # Объект (командировка, расход и т.д.)
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    changes = models.JSONField('Изменения', default=dict, blank=True)
    # Новая информация
    ip_address = models.GenericIPAddressField('IP адрес', null=True, blank=True)
    user_agent = models.CharField('User Agent', max_length=255, null=True, blank=True)
    created_at = models.DateTimeField('Дата', auto_now_add=True)
    notes = models.TextField('Примечание', blank=True, help_text='Дополнительный комментарий к действию')

    class Meta:
        verbose_name = 'Запись аудита'
        verbose_name_plural = 'Аудит'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['action', 'created_at']),
            models.Index(fields=['content_type', 'object_id']),
        ]
        constraints = [
            models.UniqueConstraint(fields=['content_type', 'object_id', 'created_at'], name='unique_change_per_time')
        ]

    def __str__(self):
        obj_repr = str(self.content_object) if self.content_object else f"{self.content_type.name} #{self.object_id}"
        return f'{self.action.capitalize()} {obj_repr} by {self.user.username if self.user else "Unknown"} at {self.created_at}'


class Document(models.Model):
    """Файлы (документы), привязанные к командировке или отчёту."""
    file = models.FileField('Файл', upload_to='documents/%Y/%m/')
    name = models.CharField('Название', max_length=255, blank=True)
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='documents',
        null=True,
        blank=True,
        verbose_name='Командировка'
    )
    report = models.ForeignKey(
        Report,
        on_delete=models.CASCADE,
        related_name='documents',
        null=True,
        blank=True,
        verbose_name='Отчёт'
    )
    uploaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='uploaded_documents',
        verbose_name='Загрузил'
    )
    created_at = models.DateTimeField('Создано', auto_now_add=True)

    class Meta:
        verbose_name = 'Документ'
        verbose_name_plural = 'Документы'
        ordering = ['-created_at']

    def __str__(self):
        return self.name or self.file.name
