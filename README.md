# Ownit

מרקטפלייס לקנייה ומכירה של עסקים בישראל. Next.js 16 + TypeScript + Tailwind CSS v4 + Prisma 7 + PostgreSQL (Neon) + Auth.js v5.

## הרצה מקומית

1. העתיקו `.env.example` ל-`.env` ומלאו את `DATABASE_URL` ו-`DIRECT_URL` מה-Neon dashboard (Project → Connection Details — יש לבחור גם את הגרסה המאוחדת עם `-pooler` וגם את הישירה), ו-`AUTH_SECRET`.
2. `npm install`
3. `npx prisma migrate dev --name init` — יוצר את הטבלאות ב-DB.
4. `npx prisma db seed` — מכניס נתוני דמו (קטגוריות, ערים, משתמשים, עסקים).
5. `npm run dev` — מריץ את השרת בכתובת http://localhost:3000

## משתמשי דמו (אחרי seed)

כל המשתמשים עם הסיסמה: `Password123!`

- אדמין: `admin@ownit.solutions`
- מוכרים: `danny@example.com`, `michal@example.com`, `yossi@example.com`
- קונה: `buyer@example.com`

## מבנה

- `prisma/schema.prisma` — מודל הדאטה
- `prisma/seed.ts` — נתוני דמו
- `src/app` — עמודי Next.js App Router
- `src/components` — קומפוננטות UI
- `src/actions` — Server Actions (יצירת עסק, הרשמה, מועדפים, יצירת קשר)
- `src/lib` — Prisma client, auth config, ולידציות, שאילתות
