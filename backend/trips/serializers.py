"""
Сериализаторы API для приложения trips.
"""
from datetime import date
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Status, Destination, Category, Trip, Expense,
    Booking, Report, AuditLog, Document
)

User = get_user_model()


def min_age_16(value):
    """Дата рождения: возраст не менее 16 лет (на сегодня)."""
    if value is None:
        return
    today = date.today()
    try:
        min_birth = date(today.year - 16, today.month, today.day)
    except ValueError:
        min_birth = date(today.year - 16, today.month, 28)
    if value > min_birth:
        raise serializers.ValidationError('Возраст должен быть не менее 16 лет.')


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    date_of_birth = serializers.DateField(required=False, allow_null=True, validators=[min_age_16])

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name',
            'department', 'position', 'phone', 'role', 'is_staff', 'password',
            'date_of_birth'
        )
        read_only_fields = ('id', 'is_staff')

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        if not password:
            raise serializers.ValidationError({'password': ['Пароль обязателен при создании пользователя.']})
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password is not None and password != '':
            instance.set_password(password)
        instance.save()
        return instance


class UserMinSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'first_name', 'last_name', 'email', 'role')


class StatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Status
        fields = '__all__'


class DestinationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Destination
        fields = '__all__'


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class TripListSerializer(serializers.ModelSerializer):
    author = UserMinSerializer(read_only=True)
    destination = DestinationSerializer(read_only=True)
    status = StatusSerializer(read_only=True)
    employees = UserMinSerializer(many=True, read_only=True)

    class Meta:
        model = Trip
        fields = (
            'id', 'title', 'description', 'start_date', 'end_date', 'purpose',
            'author', 'destination', 'status', 'employees', 'moderator_comment',
            'created_at', 'updated_at'
        )


class TripSerializer(serializers.ModelSerializer):
    status = serializers.PrimaryKeyRelatedField(queryset=Status.objects.all(), required=False)
    
    class Meta:
        model = Trip
        fields = (
            'id', 'title', 'description', 'start_date', 'end_date', 'purpose',
            'author', 'destination', 'status', 'employees', 'moderator_comment',
            'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'author', 'created_at', 'updated_at')
    
    def create(self, validated_data):
        if validated_data.get('status') is None:
            validated_data['status'] = Status.objects.filter(code='draft').first()
        return super().create(validated_data)
    
    # ↓↓↓ ДОБАВИТЬ ЭТОТ МЕТОД ↓↓↓
    def validate(self, data):
        from datetime import date
        start = data.get('start_date')
        end = data.get('end_date')
        
        # Проверка: даты не в прошлом (только при создании)
        if start and start < date.today():
            raise serializers.ValidationError({
                'start_date': 'Дата начала не может быть в прошлом'
            })
        if end and end < date.today():
            raise serializers.ValidationError({
                'end_date': 'Дата окончания не может быть в прошлом'
            })
        # Проверка: конец не раньше начала
        if start and end and end < start:
            raise serializers.ValidationError({
                'end_date': 'Дата окончания не может быть раньше даты начала'
            })
        return data


class ExpenseSerializer(serializers.ModelSerializer):
    # Явно разрешаем формат datetime из <input type="datetime-local">
    expense_date = serializers.DateTimeField(
        input_formats=[
            '%Y-%m-%dT%H:%M',      # 2026-03-11T15:01 (datetime-local)
            '%Y-%m-%d %H:%M',      # 2026-03-11 15:01
            '%Y-%m-%dT%H:%M:%S',   # с секундами
            '%Y-%m-%d',            # только дата (на всякий случай)
        ]
    )

    class Meta:
        model = Expense
        fields = (
            'id', 'trip', 'category', 'amount', 'currency',
            'description', 'expense_date', 'receipt', 'created_at'
        )
        read_only_fields = ('created_at',)


class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = (
            'id', 'trip', 'booking_type', 'reference', 'provider',
            'check_in', 'check_out', 'notes', 'created_at'
        )


class ReportSerializer(serializers.ModelSerializer):
    author = UserMinSerializer(read_only=True)

    class Meta:
        model = Report
        fields = (
            'id', 'trip', 'author', 'title', 'content',
            'submitted_at', 'created_at', 'updated_at'
        )


from django.db.models import Model
# ... остальные импорты ...

def _get_readable_text(value, model_class=None, id_field='pk'):
    """
    Преобразует ID или значение в читаемый текст.
    Если value - число, пытался найти объект. 
    Если значение строка или другой тип, возвращает как есть.
    """
    if not isinstance(value, int):
        return str(value) if value is not None else '—'
    
    # Попытаемся найти объект по ID
    try:
        if model_class:
            obj = model_class.objects.get(pk=value)
            return obj.name if hasattr(obj, 'name') else str(obj)
    except (ValueError, Model.DoesNotExist):
        pass
    
    return str(value)

class AuditLogSerializer(serializers.ModelSerializer):
    user = UserMinSerializer(read_only=True)

    class Meta:
        model = AuditLog
        fields = ('id', 'user', 'action', 'content_type', 'object_id', 'changes', 'created_at', 'readable_changes')
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)
        changes = data.get('changes', {})
        readable = {}

        for key, val in changes.items():
            old_val = val.get('old')
            new_val = val.get('new')
            
            # Определяем контекст для конкретной колонки
            model_cls = None
            field_mapping = {
                'status': Status,      # ← Подключаем модель Status
                'destination': Destination,  # ← Подключаем модель Destination
            }
            
            model_cls = field_mapping.get(key)

            readable[key] = {
                'field': key,
                'old': _get_readable_text(old_val, model_cls),
                'new': _get_readable_text(new_val, model_cls),
            }

        data['readable_changes'] = readable
        return data


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ('id', 'file', 'name', 'trip', 'report', 'uploaded_by', 'created_at')
        read_only_fields = ('uploaded_by',)
