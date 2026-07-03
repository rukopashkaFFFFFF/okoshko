# BOOKLY — SaaS-платформа онлайн-записи для сферы услуг

Функциональный аналог DIKIDI (Basic + PRO аналитика).  
Платформа для салонов красоты, барбершопов, мастеров маникюра, массажистов, фитнес-студий.

## Стек

| Компонент          | Технология                                    |
| ------------------ | --------------------------------------------- |
| Frontend           | Next.js 15 (App Router), React 19, TypeScript |
| Стили              | Tailwind CSS v4, shadcn/ui                    |
| База данных        | PostgreSQL 16 + Prisma ORM                    |
| Аутентификация     | NextAuth v5 (Auth.js)                         |
| Очереди            | BullMQ + Redis 7                              |
| Графики            | Recharts                                      |
| Drag & Drop        | dnd-kit                                       |
| Формы/Валидация    | react-hook-form + zod                         |
| Email              | Resend / Nodemailer                           |
| Telegram Bot       | grammY / node-telegram-bot-api                |
| Платёжный шлюз     | ЮKassa / ЮMoney                               |

## Локальный запуск

### 1. Зависимости

```bash
npm install
```

### 2. База данных (Docker)

```bash
docker compose up -d
```

Запустит PostgreSQL (порт 5432) и Redis (порт 6379).

### 3. Переменные окружения

```bash
cp .env.example .env
```

Отредактируйте `.env`, заполнив необходимые значения (см. комментарии в файле).

### 4. Prisma

```bash
npx prisma migrate dev --name init
npx prisma db seed
```

### 5. Запуск

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

## Структура проекта

```
.
├── app/
│   ├── (marketing)/        # Публичный лендинг BOOKLY
│   ├── (dashboard)/        # Личный кабинет салона/мастера
│   ├── (booking)/[slug]/   # Публичная страница записи салона
│   └── api/                # API routes
├── components/
│   ├── ui/                 # shadcn/ui компоненты
│   └── shared/             # Переиспользуемые компоненты
├── lib/
│   ├── services/           # Бизнес-логика (server actions / сервисы)
│   ├── telegram/           # Telegram Bot интеграция
│   ├── payments/           # Платёжные интеграции
│   ├── generated/prisma/   # Prisma Client (сгенерированный)
│   └── utils.ts            # Утилиты
├── prisma/
│   ├── schema.prisma       # Схема данных
│   └── seed.ts             # Демо-данные
└── docker-compose.yml      # Локальная инфраструктура
```
