# ИС Командировок

Веб-приложение для учёта командировок: заявки, расходы, чеки, отчёты и аудит.

- **Backend:** Django + DRF + PostgreSQL
- **Frontend:** React + Vite + Tailwind CSS
- **Запуск:** Docker Compose

---

## Запуск через Docker Compose

### Требования

- Установленные [Docker](https://docs.docker.com/get-docker/) и [Docker Compose](https://docs.docker.com/compose/install/)
- Порты **3000**, **8000**, **5432** свободны на машине

### Шаг 1. Перейти в папку проекта

В терминале (PowerShell или cmd):

```powershell
cd "c:\Users\miles\Desktop\учеба\4 rehc\пп"
```

Либо укажите свой путь к папке с проектом (где лежит `docker-compose.yml`).

### Шаг 2. Собрать и запустить контейнеры

Одна команда поднимает базу PostgreSQL, бэкенд (Django) и фронтенд (React):

```powershell
docker-compose up --build
```

- **`--build`** — при первом запуске (и после смены Dockerfile/requirements) пересобрать образы.
- Окно терминала не закрывайте — в нём будут логи всех сервисов.

Дождитесь сообщений в логах:

- по Postgres: что-то вроде `database system is ready to accept connections`;
- по backend: `Starting development server at http://0.0.0.0:8000/`;
- по frontend: `Local: http://localhost:3000/` (или Vite выведет свой URL).

### Шаг 3. Применить миграции и создать тестовые данные

В **новом** окне терминала, в той же папке проекта:

```powershell
cd "c:\Users\miles\Desktop\учеба\4 rehc\пп"
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py seed_data
```

- **migrate** — создаёт/обновляет таблицы в БД.
- **seed_data** — создаёт справочники, тестовых пользователей и командировки.

### Шаг 4. Открыть сайт

В браузере:

| Что              | Адрес                      |
|------------------|----------------------------|
| Сайт (интерфейс) | http://localhost:3000      |
| API (Swagger)    | http://localhost:8000/api/docs/ |

**Тестовый вход (после `seed_data`):**

- Логин: **admin**
- Пароль: **testpass123**

---

## Остановка и повторный запуск

- Остановить все сервисы: в окне, где запущен `docker-compose up`, нажмите **Ctrl+C**.
- Запустить снова (без пересборки):

  ```powershell
  docker-compose up
  ```

- Запустить в фоне (без логов в консоли):

  ```powershell
  docker-compose up -d
  ```

- Остановить фоновые контейнеры:

  ```powershell
  docker-compose down
  ```

---

## Полезные команды

- Пересоздать контейнеры и тома (полный сброс, включая данные БД):

  ```powershell
  docker-compose down -v
  docker-compose up --build
  ```

  После этого снова выполните **migrate** и при необходимости **seed_data**.

- Зайти в оболочку бэкенда:

  ```powershell
  docker-compose exec backend python manage.py shell
  ```

- Создать суперпользователя Django (для входа в админку `/admin/`):

  ```powershell
  docker-compose exec backend python manage.py createsuperuser
  ```

- Очистить тестовые данные и заполнить заново:

  ```powershell
  docker-compose exec backend python manage.py seed_data --clear
  docker-compose exec backend python manage.py seed_data
  ```

---

## Переменные окружения

Их можно задать в файле **`.env`** в корне проекта (рядом с `docker-compose.yml`):

| Переменная           | Описание                    | По умолчанию        |
|----------------------|-----------------------------|---------------------|
| `POSTGRES_DB`        | Имя базы PostgreSQL         | `trips_db`          |
| `POSTGRES_USER`      | Пользователь БД             | `trips_user`        |
| `POSTGRES_PASSWORD`  | Пароль БД                   | `trips_pass`        |
| `SECRET_KEY`         | Секретный ключ Django       | `dev-secret-key`    |
| `DEBUG`              | Режим отладки (True/False)  | `True`              |
| `CORS_ALLOWED_ORIGINS` | Разрешённые origins для CORS | `http://localhost:3000` |

После изменения `.env` перезапустите контейнеры: `docker-compose down` и `docker-compose up -d`.

---

## Структура проекта

```
пп/
├── docker-compose.yml   # описание сервисов (postgres, backend, frontend)
├── .env                 # переменные окружения (создаётся при необходимости)
├── backend/             # Django-приложение
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── config/          # настройки проекта
│   └── trips/           # приложение командировок (модели, API, сигналы аудита)
└── frontend/            # React + Vite + Tailwind
    ├── package.json
    ├── vite.config.js
    └── src/
```

Если что-то не запускается или падает с ошибкой — скопируйте вывод терминала (или сообщение об ошибке) и проверьте, что порты 3000, 8000, 5432 не заняты другими программами.
