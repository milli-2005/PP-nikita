"""
API ViewSet'ы для приложения trips — CRUD по всем моделям.
"""
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.contrib.auth import get_user_model
from django.http import FileResponse

from .models import (
    Status, Destination, Category, Trip, Expense,
    Booking, Report, AuditLog, Document
)
from .serializers import (
    UserSerializer, UserMinSerializer,
    StatusSerializer, DestinationSerializer, CategorySerializer,
    TripListSerializer, TripSerializer,
    ExpenseSerializer, BookingSerializer, ReportSerializer,
    AuditLogSerializer, DocumentSerializer
)
from .filters import UserFilter, TripFilter, ExpenseFilter, BookingFilter, ReportFilter, DocumentFilter
from .permissions import IsAdminOrReadOnly

User = get_user_model()

from .models import Status, Destination, Category

def get_readable_status_id(status_code):
    """Преобразует код статуса в его название."""
    if not status_code:
        return "—"
    try:
        status_obj = Status.objects.get(code=status_code)
        return status_obj.name
    except Status.DoesNotExist:
        return str(status_code)


def get_readable_destination(dest_id):
    """Преобразует ID направления в 'город, страна'."""
    if not dest_id:
        return "—"
    try:
        dest_obj = Destination.objects.get(id=dest_id)
        return f"{dest_obj.city}, {dest_obj.country}"
    except Destination.DoesNotExist:
        return str(dest_id)
    


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('id')
    serializer_class = UserSerializer
    filterset_class = UserFilter
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    ordering_fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'department', 'date_of_birth']
    ordering = ['id']
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class StatusViewSet(viewsets.ModelViewSet):
    queryset = Status.objects.all()
    serializer_class = StatusSerializer
    filterset_fields = ['code']


class DestinationViewSet(viewsets.ModelViewSet):
    queryset = Destination.objects.all()
    serializer_class = DestinationSerializer
    filterset_fields = ['country', 'city']


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    filterset_fields = ['code']


class TripViewSet(viewsets.ModelViewSet):
    queryset = Trip.objects.all().select_related('author', 'destination', 'status').prefetch_related('employees')
    filterset_class = TripFilter
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    ordering_fields = ['id', 'title', 'start_date', 'end_date', 'created_at']
    ordering = ['-start_date']

    def get_serializer_class(self):
        if self.action in ('list', 'retrieve'):
            return TripListSerializer
        return TripSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all().select_related('trip', 'category')
    serializer_class = ExpenseSerializer
    filterset_class = ExpenseFilter
    
    # Добавьте этот метод для проверки статуса перед созданием/изменением
    def perform_create(self, serializer):
        trip = serializer.validated_data.get('trip')
        self._check_trip_status(trip)
        super().perform_create(serializer)
    
    def perform_update(self, serializer):
        trip = self.get_object().trip
        self._check_trip_status(trip)
        super().perform_update(serializer)

    def _check_trip_status(self, trip):
        """Проверка доступа к заявке по статусу"""
        STATUS_ALLOWED_FOR_EXPENSES = ['approved', 'completed']
        if trip.status.code not in STATUS_ALLOWED_FOR_EXPENSES:
            raise serializers.ValidationError({
                'expense': f'Расходы можно добавлять только когда заявка {STATUS_ALLOWED_FOR_EXPENSES}.'
            })
        
        # Дополнительная проверка: если админ отклонил заявку
        if trip.status.code == 'rejected':
            if trip.moderator_comment:
                raise serializers.ValidationError({
                    'expense': f'Администратор отклонил заявку: "{trip.moderator_comment}". Попросите менеджера пересоздать заявку.',
                    'rejection_reason': trip.moderator_comment
                })


class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all().select_related('trip')
    serializer_class = BookingSerializer
    filterset_class = BookingFilter


class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.all().select_related('trip', 'author')
    serializer_class = ReportSerializer
    filterset_class = ReportFilter

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


from rest_framework import viewsets
from .models import AuditLog
from .serializers import AuditLogSerializer

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all().select_related('user').order_by('-created_at')
    serializer_class = AuditLogSerializer
    filterset_fields = ['user', 'action']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.role != 'admin':
            queryset = queryset.filter(user=self.request.user)
        
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
        return queryset
    
    @action(detail=False, methods=['get'], url_path='with-readables')
    def with_readables(self, request):
        """Получить логи с превью изменений в читаемом виде."""
        logs = self.get_queryset()
        
        result = []
        for log in logs:
            # Создаём копию изменений с расшифровкой
            readable_changes = {}
            
            if log.changes:
                for key, value in log.changes.items():
                    if isinstance(value, dict):
                        # Это объект типа {'old': ..., 'new': ...}
                        new_val = value.get('new', value.get('old', '—'))
                        
                        # Расшифровываем значения
                        if key == 'status':
                            new_val = get_readable_status_id(new_val)
                            value['new'] = new_val
                            
                        elif key == 'destination':
                            new_val = get_readable_destination(new_val)
                            value['new'] = new_val
                        
                    readable_changes[key] = value
            
            result.append({
                'id': log.id,
                'user': log.user.username if log.user else '—',
                'first_name': log.user.first_name if log.user else '',
                'last_name': log.user.last_name if log.user else '',
                'action': log.action.upper(),
                'content_type': log.content_type.model,
                'object_id': log.object_id,
                'changes': readable_changes,
                'created_at': log.created_at.strftime('%d.%m.%Y %H:%M'),
            })
        
        return Response(result)


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all().select_related('trip', 'report', 'uploaded_by')
    serializer_class = DocumentSerializer
    filterset_class = DocumentFilter

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


# для отчетов
# Добавить в конец файла trips/views.py

# from django.db.models import Sum, Count, Avg, F, Q
# from django.db.models.functions import TruncMonth, TruncDate
# from datetime import datetime, timedelta
# from rest_framework.views import APIView
# from rest_framework.response import Response

# class DashboardStatsView(APIView):
#     """Общая статистика для дашборда"""
#     def get(self, request):
#         # Фильтры по датам
#         start_date = request.query_params.get('start_date')
#         end_date = request.query_params.get('end_date')
        
#         trips_qs = Trip.objects.all()
#         expenses_qs = Expense.objects.all()
        
#         if start_date:
#             trips_qs = trips_qs.filter(start_date__gte=start_date)
#             expenses_qs = expenses_qs.filter(expense_date__gte=start_date)
#         if end_date:
#             trips_qs = trips_qs.filter(end_date__lte=end_date)
#             expenses_qs = expenses_qs.filter(expense_date__lte=end_date)
        
#         # Если не админ, показываем только свои данные
#         if request.user.role != 'admin':
#             trips_qs = trips_qs.filter(author=request.user)
#             expenses_qs = expenses_qs.filter(trip__author=request.user)
        
#         # Основные метрики
#         total_trips = trips_qs.count()
#         approved_trips = trips_qs.filter(status__code='approved').count()
#         pending_trips = trips_qs.filter(status__code='pending').count()
#         total_expenses = expenses_qs.aggregate(total=Sum('amount'))['total'] or 0
#         avg_expense = expenses_qs.aggregate(avg=Avg('amount'))['avg'] or 0
        
#         # Расходы по категориям
#         expenses_by_category = expenses_qs.values('category__name').annotate(
#             total=Sum('amount'),
#             count=Count('id')
#         ).order_by('-total')[:5]
        
#         # Расходы по месяцам (последние 6 месяцев)
#         six_months_ago = datetime.now() - timedelta(days=180)
#         expenses_by_month = expenses_qs.filter(
#             expense_date__gte=six_months_ago
#         ).annotate(
#             month=TruncMonth('expense_date')
#         ).values('month').annotate(
#             total=Sum('amount'),
#             count=Count('id')
#         ).order_by('month')
        
#         # По статусам
#         trips_by_status = trips_qs.values('status__name', 'status__code').annotate(
#             count=Count('id'),
#             total_expenses=Sum('expenses__amount')
#         ).order_by('status__order')
        
#         # Топ направлений
#         top_destinations = trips_qs.values(
#             'destination__city', 
#             'destination__country'
#         ).annotate(
#             count=Count('id'),
#             total_expenses=Sum('expenses__amount')
#         ).order_by('-count')[:5]
        
#         # Средняя длительность командировки
#         avg_duration = trips_qs.annotate(
#             duration=F('end_date') - F('start_date')
#         ).aggregate(
#             avg_duration=Avg('duration')
#         )['avg_duration']
#         avg_duration_days = avg_duration.days if avg_duration else 0
        
#         return Response({
#             'metrics': {
#                 'total_trips': total_trips,
#                 'approved_trips': approved_trips,
#                 'pending_trips': pending_trips,
#                 'total_expenses': float(total_expenses),
#                 'avg_expense': float(avg_expense),
#                 'avg_duration_days': avg_duration_days,
#             },
#             'expenses_by_category': list(expenses_by_category),
#             'expenses_by_month': [
#                 {
#                     'month': item['month'].strftime('%Y-%m'),
#                     'total': float(item['total']),
#                     'count': item['count']
#                 }
#                 for item in expenses_by_month
#             ],
#             'trips_by_status': [
#                 {
#                     'name': item['status__name'],
#                     'code': item['status__code'],
#                     'count': item['count'],
#                     'total_expenses': float(item['total_expenses'] or 0)
#                 }
#                 for item in trips_by_status
#             ],
#             'top_destinations': [
#                 {
#                     'city': item['destination__city'],
#                     'country': item['destination__country'],
#                     'count': item['count'],
#                     'total_expenses': float(item['total_expenses'] or 0)
#                 }
#                 for item in top_destinations
#             ],
#         })


# class DetailedReportView(APIView):
#     """Детальный отчёт с таблицей"""
#     def get(self, request):
#         start_date = request.query_params.get('start_date')
#         end_date = request.query_params.get('end_date')
#         status = request.query_params.get('status')
        
#         trips_qs = Trip.objects.select_related(
#             'author', 'destination', 'status'
#         ).prefetch_related('expenses', 'employees')
        
#         if start_date:
#             trips_qs = trips_qs.filter(start_date__gte=start_date)
#         if end_date:
#             trips_qs = trips_qs.filter(end_date__lte=end_date)
#         if status:
#             trips_qs = trips_qs.filter(status_id=status)
        
#         if request.user.role != 'admin':
#             trips_qs = trips_qs.filter(author=request.user)
        
#         trips_qs = trips_qs.order_by('-start_date')[:50]  # Последние 50
        
#         data = []
#         for trip in trips_qs:
#             trip_expenses = trip.expenses.aggregate(total=Sum('amount'))['total'] or 0
#             data.append({
#                 'id': trip.id,
#                 'title': trip.title,
#                 'author': f"{trip.author.first_name} {trip.author.last_name}",
#                 'destination': f"{trip.destination.city}, {trip.destination.country}",
#                 'status': trip.status.name,
#                 'status_code': trip.status.code,
#                 'start_date': trip.start_date.isoformat(),
#                 'end_date': trip.end_date.isoformat(),
#                 'duration': (trip.end_date - trip.start_date).days + 1,
#                 'total_expenses': float(trip_expenses),
#                 'employees_count': trip.employees.count(),
#             })
        
#         return Response({
#             'count': len(data),
#             'results': data
#         })



# ============================================================================
# ПОСТРЕС-ВЕРСИЯ (использует django.db.models.functions.TruncMonth)
# ============================================================================
# Раскомментируйте этот блок перед защитой, закомментируйте SQLite-версию
# from django.db.models import Sum, Count, Avg, F, Q
# from django.db.models.functions import TruncMonth  # ← Только для Postgres
# from datetime import datetime, timedelta
# from rest_framework.views import APIView
# from rest_framework.response import Response

# class DashboardStatsView(APIView):
#     """Общая статистика для дашборда — Постгрес версия"""
#     def get(self, request):
#         start_date = request.query_params.get('start_date')
#         end_date = request.query_params.get('end_date')
        
#         trips_qs = Trip.objects.all()
#         expenses_qs = Expense.objects.all()
        
#         if start_date:
#             trips_qs = trips_qs.filter(start_date__gte=start_date)
#             expenses_qs = expenses_qs.filter(expense_date__gte=start_date)
#         if end_date:
#             trips_qs = trips_qs.filter(end_date__lte=end_date)
#             expenses_qs = expenses_qs.filter(expense_date__lte=end_date)
        
#         # Если не админ, показываем только свои данные
#         if request.user.role != 'admin':
#             trips_qs = trips_qs.filter(author=request.user)
#             expenses_qs = expenses_qs.filter(trip__author=request.user)
        
#         # Основные метрики
#         total_trips = trips_qs.count()
#         approved_trips = trips_qs.filter(status__code='approved').count()
#         pending_trips = trips_qs.filter(status__code='pending').count()
#         total_expenses = expenses_qs.aggregate(total=Sum('amount'))['total'] or 0
#         avg_expense = expenses_qs.aggregate(avg=Avg('amount'))['avg'] or 0
        
#         # Расходы по категориям
#         expenses_by_category = expenses_qs.values('category__name').annotate(
#             total=Sum('amount'),
#             count=Count('id')
#         ).order_by('-total')[:5]
        
#         # Расходы по месяцам — TRUNC_MONTH для PostgreSQL ⭐
#         six_months_ago = datetime.now() - timedelta(days=180)
#         expenses_by_month = expenses_qs.filter(
#             expense_date__gte=six_months_ago
#         ).annotate(
#             month=TruncMonth('expense_date')
#         ).values('month').annotate(
#             total=Sum('amount'),
#             count=Count('id')
#         ).order_by('month')
        
#         # По статусам
#         trips_by_status = trips_qs.values('status__name', 'status__code').annotate(
#             count=Count('id'),
#             total_expenses=Sum('expenses__amount')
#         ).order_by('status__order')
        
#         # Топ направлений
#         top_destinations = trips_qs.values(
#             'destination__city', 
#             'destination__country'
#         ).annotate(
#             count=Count('id'),
#             total_expenses=Sum('expenses__amount')
#         ).order_by('-count')[:5]
        
#         # Средняя длительность командировки
#         avg_duration = trips_qs.annotate(
#             duration=F('end_date') - F('start_date')
#         ).aggregate(
#             avg_duration=Avg('duration')
#         )['avg_duration']
#         avg_duration_days = avg_duration.days if avg_duration else 0
        
#         return Response({
#             'metrics': {
#                 'total_trips': total_trips,
#                 'approved_trips': approved_trips,
#                 'pending_trips': pending_trips,
#                 'total_expenses': float(total_expenses),
#                 'avg_expense': float(avg_expense),
#                 'avg_duration_days': avg_duration_days,
#             },
#             'expenses_by_category': list(expenses_by_category),
#             'expenses_by_month': [
#                 {
#                     'month': item['month'].strftime('%Y-%m'),
#                     'total': float(item['total']),
#                     'count': item['count']
#                 }
#                 for item in expenses_by_month
#             ],
#             'trips_by_status': [
#                 {
#                     'name': item['status__name'],
#                     'code': item['status__code'],
#                     'count': item['count'],
#                     'total_expenses': float(item['total_expenses'] or 0)
#                 }
#                 for item in trips_by_status
#             ],
#             'top_destinations': [
#                 {
#                     'city': item['destination__city'],
#                     'country': item['destination__country'],
#                     'count': item['count'],
#                     'total_expenses': float(item['total_expenses'] or 0)
#                 }
#                 for item in top_destinations
#             ],
#         })




# ===========================================================================
# SQLITE-ВЕРСИЯ (ручная группировка месяцев без TruncMonth)
# ===========================================================================
# Используйте эту версию для локальной разработки на SQLite
# Закомментируйте или удалите PostgreSQL-версию выше
from django.db.models import Sum, Count, Avg, F, Q
from datetime import datetime, timedelta
from rest_framework.views import APIView
from rest_framework.response import Response

class DashboardStatsView(APIView):
    """Общая статистика для дашборда"""
    def get(self, request):
        # Фильтры по датам
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        status = request.query_params.get('status')  # ← ДОБАВИТЬ ЭТО
        
        trips_qs = Trip.objects.all()
        expenses_qs = Expense.objects.all()
        
        if start_date:
            trips_qs = trips_qs.filter(start_date__gte=start_date)
            expenses_qs = expenses_qs.filter(expense_date__gte=start_date)
        if end_date:
            trips_qs = trips_qs.filter(end_date__lte=end_date)
            expenses_qs = expenses_qs.filter(expense_date__lte=end_date)
        
        # ✅ ИСПРАВЛЕННАЯ ФИЛЬТРАЦИЯ ПО СТАТУСУ
        if status:
            # Пытаемся найти статус по коду
            try:
                status_obj = Status.objects.get(code=status)
                trips_qs = trips_qs.filter(status_id=status_obj.id)
                expenses_qs = expenses_qs.filter(trip__status_id=status_obj.id)
            except Status.DoesNotExist:
                pass  # Если статус не найден — игнорируем фильтр
        
        # Если не админ, показываем только свои данные
        if request.user.role != 'admin':
            trips_qs = trips_qs.filter(author=request.user)
            expenses_qs = expenses_qs.filter(trip__author=request.user)
        
        # Основные метрики
        total_trips = trips_qs.count()
        approved_trips = trips_qs.filter(status__code='approved').count()
        pending_trips = trips_qs.filter(status__code='pending').count()
        total_expenses = expenses_qs.aggregate(total=Sum('amount'))['total'] or 0
        avg_expense = expenses_qs.aggregate(avg=Avg('amount'))['avg'] or 0
        
        # Расходы по категориям
        expenses_by_category = expenses_qs.values('category__name').annotate(
            total=Sum('amount'),
            count=Count('id')
        ).order_by('-total')[:5]
        
        # Расходы по месяцам — ГРУППИРОВКА ВНУТРИ PYTHON вместо TruncMonth ⭐
        six_months_ago = datetime.now() - timedelta(days=180)
        all_expenses = list(expenses_qs.filter(expense_date__gte=six_months_ago))
        
        expenses_by_month = {}
        for expense in all_expenses:
            try:
                exp_dt = expense.expense_date
                # Работаем с датой вручную
                if hasattr(exp_dt, 'date'):
                    date_only = exp_dt.date()
                else:
                    date_only = exp_dt
                    
                month_key = f"{date_only.year}-{str(date_only.month).zfill(2)}"
                
                if month_key not in expenses_by_month:
                    expenses_by_month[month_key] = {
                        'month': month_key,
                        'total': 0,
                        'count': 0
                    }
                
                amount = getattr(expense, 'amount', 0)
                if hasattr(amount, '__float__'):
                    amount = float(amount)
                
                expenses_by_month[month_key]['total'] += amount
                expenses_by_month[month_key]['count'] += 1
            
            except Exception as e:
                continue  # Пропускаем расходы с ошибками даты
        
        expenses_by_month = sorted(
            list(expenses_by_month.values()),
            key=lambda x: x['month']
        )
        
        # По статусам
        trips_by_status = trips_qs.values('status__name', 'status__code').annotate(
            count=Count('id'),
            total_expenses=Sum('expenses__amount')
        ).order_by('status__order')
        
        # Топ направлений
        top_destinations = trips_qs.values(
            'destination__city', 
            'destination__country'
        ).annotate(
            count=Count('id'),
            total_expenses=Sum('expenses__amount')
        ).order_by('-count')[:5]
        
        # Средняя длительность командировки
        avg_duration = trips_qs.annotate(
            duration=F('end_date') - F('start_date')
        ).aggregate(
            avg_duration=Avg('duration')
        )['avg_duration']
        avg_duration_days = avg_duration.days if avg_duration else 0
        
        return Response({
            'metrics': {
                'total_trips': total_trips,
                'approved_trips': approved_trips,
                'pending_trips': pending_trips,
                'total_expenses': float(total_expenses),
                'avg_expense': float(avg_expense),
                'avg_duration_days': avg_duration_days,
            },
            'expenses_by_category': list(expenses_by_category),
            'expenses_by_month': [
                {
                    'month': item['month'],
                    'total': float(item['total']),
                    'count': item['count']
                }
                for item in expenses_by_month
            ],
            'trips_by_status': [
                {
                    'name': item['status__name'],
                    'code': item['status__code'],
                    'count': item['count'],
                    'total_expenses': float(item['total_expenses'] or 0)
                }
                for item in trips_by_status
            ],
            'top_destinations': [
                {
                    'city': item['destination__city'],
                    'country': item['destination__country'],
                    'count': item['count'],
                    'total_expenses': float(item['total_expenses'] or 0)
                }
                for item in top_destinations
            ],
        })


class DetailedReportView(APIView):
    """Детальный отчёт с таблицей — подходит для SQLite и PostgreSQL"""
    def get(self, request):
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        status = request.query_params.get('status')
        
        trips_qs = Trip.objects.select_related(
            'author', 'destination', 'status'
        ).prefetch_related('expenses', 'employees')
        
        if start_date:
            trips_qs = trips_qs.filter(start_date__gte=start_date)
        if end_date:
            trips_qs = trips_qs.filter(end_date__lte=end_date)
        if status:
            trips_qs = trips_qs.filter(status_id=status)
        
        if request.user.role != 'admin':
            trips_qs = trips_qs.filter(author=request.user)
        
        trips_qs = trips_qs.order_by('-start_date')[:50]
        
        data = []
        for trip in trips_qs:
            trip_expenses = trip.expenses.aggregate(total=Sum('amount'))['total'] or 0
            data.append({
                'id': trip.id,
                'title': trip.title,
                'author': f"{trip.author.first_name} {trip.author.last_name}",
                'destination': f"{trip.destination.city}, {trip.destination.country}",
                'status': trip.status.name,
                'status_code': trip.status.code,
                'start_date': trip.start_date.isoformat(),
                'end_date': trip.end_date.isoformat(),
                'duration': (trip.end_date - trip.start_date).days + 1,
                'total_expenses': float(trip_expenses),
                'employees_count': trip.employees.count(),
            })
        
        return Response({
            'count': len(data),
            'results': data
        })

