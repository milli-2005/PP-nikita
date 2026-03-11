"""
Management-команда для заполнения БД тестовыми данными.
Запуск: python manage.py seed_data
"""
from datetime import timedelta, datetime

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

from trips.models import (
    Status, Destination, Category, Trip, Expense,
    Booking, Report, AuditLog, Document
)

User = get_user_model()


class Command(BaseCommand):
    help = 'Заполняет базу тестовыми данными для ИС Командировок'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Удалить существующие данные перед сидированием',
        )

    def handle(self, *args, **options):
        if options['clear']:
            self._clear_data()
        self._seed_statuses()
        self._seed_destinations()
        self._seed_categories()
        self._seed_users()
        self._seed_trips()
        self._seed_expenses()
        self._seed_bookings()
        self._seed_reports()
        self._seed_audit_logs()
        self.stdout.write(self.style.SUCCESS('Сидирование завершено.'))

    def _clear_data(self):
        Document.objects.all().delete()
        AuditLog.objects.all().delete()
        Report.objects.all().delete()
        Booking.objects.all().delete()
        Expense.objects.all().delete()
        Trip.objects.all().delete()
        Category.objects.all().delete()
        Destination.objects.all().delete()
        Status.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        self.stdout.write('Существующие данные удалены.')

    def _seed_statuses(self):
        statuses = [
            {'code': 'draft', 'name': 'Черновик', 'order': 1},
            {'code': 'pending', 'name': 'На согласовании', 'order': 2},
            {'code': 'approved', 'name': 'Одобрено', 'order': 3},
            {'code': 'rejected', 'name': 'Отклонено', 'order': 4},
            {'code': 'completed', 'name': 'Завершено', 'order': 5},
        ]
        for s in statuses:
            Status.objects.get_or_create(code=s['code'], defaults=s)
        self.stdout.write('  Статусы созданы.')

    def _seed_destinations(self):
        destinations = [
            {'country': 'Россия', 'city': 'Москва', 'timezone': 'Europe/Moscow'},
            {'country': 'Россия', 'city': 'Санкт-Петербург', 'timezone': 'Europe/Moscow'},
            {'country': 'Германия', 'city': 'Берлин', 'timezone': 'Europe/Berlin'},
            {'country': 'Франция', 'city': 'Париж', 'timezone': 'Europe/Paris'},
        ]
        for d in destinations:
            Destination.objects.get_or_create(
                country=d['country'], city=d['city'],
                defaults={'timezone': d.get('timezone', '')}
            )
        self.stdout.write('  Направления созданы.')

    def _seed_categories(self):
        categories = [
            {'code': 'transport', 'name': 'Транспорт'},
            {'code': 'hotel', 'name': 'Проживание'},
            {'code': 'meals', 'name': 'Питание'},
            {'code': 'other', 'name': 'Прочее'},
        ]
        for c in categories:
            Category.objects.get_or_create(code=c['code'], defaults=c)
        self.stdout.write('  Категории расходов созданы.')

    def _seed_users(self):
        users_data = [
            {'username': 'admin', 'email': 'admin@example.com', 'first_name': 'Админ', 'last_name': 'Системы', 'department': 'ИТ', 'role': User.Role.ADMIN},
            {'username': 'ivanov', 'email': 'ivanov@example.com', 'first_name': 'Иван', 'last_name': 'Иванов', 'department': 'ИТ', 'role': User.Role.MANAGER},
            {'username': 'petrova', 'email': 'petrova@example.com', 'first_name': 'Мария', 'last_name': 'Петрова', 'department': 'Продажи', 'role': User.Role.USER},
            {'username': 'sidorov', 'email': 'sidorov@example.com', 'first_name': 'Алексей', 'last_name': 'Сидоров', 'department': 'Логистика', 'role': User.Role.USER},
        ]
        for u in users_data:
            user, created = User.objects.get_or_create(
                username=u['username'],
                defaults={
                    'email': u['email'],
                    'first_name': u['first_name'],
                    'last_name': u['last_name'],
                    'department': u.get('department', ''),
                    'role': u.get('role', User.Role.USER),
                }
            )
            if created:
                user.set_password('testpass123')
                user.save()
        self.stdout.write('  Пользователи созданы.')

    def _seed_trips(self):
        status_draft = Status.objects.get(code='draft')
        status_approved = Status.objects.get(code='approved')
        status_completed = Status.objects.get(code='completed')
        moscow = Destination.objects.get(city='Москва', country='Россия')
        spb = Destination.objects.get(city='Санкт-Петербург', country='Россия')
        berlin = Destination.objects.get(city='Берлин', country='Германия')
        author = User.objects.get(username='ivanov')
        petrova = User.objects.get(username='petrova')
        sidorov = User.objects.get(username='sidorov')

        trips_data = [
            {'title': 'Командировка в Москву', 'destination': moscow, 'status': status_approved, 'start': 5, 'end': 10},
            {'title': 'Встреча в Санкт-Петербурге', 'destination': spb, 'status': status_draft, 'start': 15, 'end': 18},
            {'title': 'Конференция в Берлине', 'destination': berlin, 'status': status_completed, 'start': -30, 'end': -27},
        ]
        base = timezone.now().date()
        for t in trips_data:
            trip, created = Trip.objects.get_or_create(
                title=t['title'],
                author=author,
                defaults={
                    'description': f'Описание: {t["title"]}',
                    'start_date': base + timedelta(days=t['start']),
                    'end_date': base + timedelta(days=t['end']),
                    'purpose': 'Служебная поездка',
                    'destination': t['destination'],
                    'status': t['status'],
                }
            )
            if created:
                trip.employees.add(petrova)
                if t['destination'] == berlin:
                    trip.employees.add(sidorov)
        self.stdout.write('  Командировки созданы.')

    def _seed_expenses(self):
        trip = Trip.objects.filter(title__icontains='Москву').first()
        if not trip:
            return
        transport = Category.objects.get(code='transport')
        hotel = Category.objects.get(code='hotel')
        meals = Category.objects.get(code='meals')
        for i, (cat, amt) in enumerate([(transport, 5000), (hotel, 12000), (meals, 3500)]):
            Expense.objects.get_or_create(
                trip=trip,
                category=cat,
                expense_date=trip.start_date + timedelta(days=i),
                defaults={'amount': amt, 'currency': 'RUB', 'description': f'Расход #{i+1}'}
            )
        self.stdout.write('  Расходы созданы.')

    def _seed_bookings(self):
        trip = Trip.objects.filter(title__icontains='Москву').first()
        if not trip:
            return
        Booking.objects.get_or_create(
            trip=trip,
            booking_type='hotel',
            defaults={
                'reference': 'HOT-12345',
                'provider': 'Отель Центральный',
                'check_in': timezone.make_aware(datetime.combine(trip.start_date, datetime.min.time())),
                'check_out': timezone.make_aware(datetime.combine(trip.end_date, datetime.min.time())),
            }
        )
        Booking.objects.get_or_create(
            trip=trip,
            booking_type='train',
            defaults={'reference': 'TR-67890', 'provider': 'РЖД'}
        )
        self.stdout.write('  Бронирования созданы.')

    def _seed_reports(self):
        trip = Trip.objects.filter(title__icontains='Берлин').first()
        if not trip:
            return
        author = User.objects.get(username='ivanov')
        Report.objects.get_or_create(
            trip=trip,
            title='Отчёт по конференции в Берлине',
            defaults={
                'author': author,
                'content': 'Текст отчёта о поездке и результатах конференции.',
                'submitted_at': timezone.now(),
            }
        )
        self.stdout.write('  Отчёты созданы.')

    def _seed_audit_logs(self):
        from django.contrib.contenttypes.models import ContentType
        user = User.objects.first()
        trip = Trip.objects.first()
        if not user or not trip:
            return
        ct = ContentType.objects.get_for_model(Trip)
        AuditLog.objects.get_or_create(
            user=user,
            action='create',
            content_type=ct,
            object_id=trip.id,
            defaults={'changes': {'title': trip.title}}
        )
        self.stdout.write('  Записи аудита созданы.')
