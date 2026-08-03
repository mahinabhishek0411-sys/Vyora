import fs from 'fs';
import path from 'path';
import { sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import * as schema from './src/db/schema.ts';

type AnyRecord = Record<string, any>;

type OldDB = {
  users?: Record<string, AnyRecord>;
  transactions?: Record<string, AnyRecord>;
  budgets?: Record<string, AnyRecord>;
  goals?: Record<string, AnyRecord>;
  categories?: Record<string, AnyRecord>;
  reminders?: Record<string, AnyRecord>;
  achievements?: Record<string, AnyRecord[]>;
  notifications?: Record<string, AnyRecord>;
  reports?: Record<string, AnyRecord>;
  settings?: Record<string, AnyRecord>;
};

const DB_FILE = path.join(process.cwd(), 'vyora.db');

function asArray(value: any): AnyRecord[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return Object.values(value);
  return [];
}

function asString(value: any, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value);
}

function asNumber(value: any, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asBool(value: any, fallback = false): boolean {
  if (value === undefined || value === null) return fallback;
  return Boolean(value);
}

function asDate(value: any, fallback = new Date()): Date {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

async function ensureExtraTables() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reminders (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title text NOT NULL,
      amount double precision NOT NULL,
      due_date text NOT NULL,
      type text NOT NULL,
      is_paid boolean NOT NULL DEFAULT false,
      is_recurring boolean NOT NULL DEFAULT false,
      created_at timestamp NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS achievements (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title text NOT NULL,
      description text NOT NULL,
      icon text NOT NULL,
      date_earned text NOT NULL,
      created_at timestamp NOT NULL DEFAULT now()
    );
  `);
}

async function main() {
  if (!fs.existsSync(DB_FILE)) {
    throw new Error(`Could not find ${DB_FILE}`);
  }

  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const oldDb = JSON.parse(raw) as OldDB;

  await ensureExtraTables();

  let usersCount = 0;
  let txCount = 0;
  let budgetCount = 0;
  let goalCount = 0;
  let categoryCount = 0;
  let reminderCount = 0;
  let achievementCount = 0;
  let notificationCount = 0;
  let reportCount = 0;
  let monthlySavingsCount = 0;
  let settingsCount = 0;

  await db.transaction(async (tx) => {
    // Users
    for (const user of Object.values(oldDb.users ?? {})) {
      if (!user?.id || !user?.email) continue;

      await tx
        .insert(schema.users)
        .values({
          id: asString(user.id),
          email: asString(user.email).toLowerCase().trim(),
          name: asString(user.name, asString(user.email).split('@')[0]),
          securityQuestion: user.securityQuestion ?? null,
          securityAnswer: user.securityAnswer ?? null,
          passwordHash: user.passwordHash ?? null,
          theme: asString(user.theme, 'light'),
          financialScore: asNumber(user.financialScore, 65),
        })
        .onConflictDoUpdate({
          target: schema.users.id,
          set: {
            email: asString(user.email).toLowerCase().trim(),
            name: asString(user.name, asString(user.email).split('@')[0]),
            securityQuestion: user.securityQuestion ?? null,
            securityAnswer: user.securityAnswer ?? null,
            passwordHash: user.passwordHash ?? null,
            theme: asString(user.theme, 'light'),
            financialScore: asNumber(user.financialScore, 65),
          },
        });

      usersCount++;

      // Monthly savings history stored inside user in the old JSON file
      const history = Array.isArray(user.monthlySavingsHistory) ? user.monthlySavingsHistory : [];
      for (const entry of history) {
        if (!entry?.month) continue;

        const msId = `ms_${user.id}_${entry.month}`;

        await tx
          .insert(schema.monthlySavings)
          .values({
            id: msId,
            userId: asString(user.id),
            month: asString(entry.month),
            amount: asNumber(entry.amount, 0),
          })
          .onConflictDoUpdate({
            target: schema.monthlySavings.id,
            set: {
              userId: asString(user.id),
              month: asString(entry.month),
              amount: asNumber(entry.amount, 0),
            },
          });

        monthlySavingsCount++;
      }
    }

    // Transactions
    for (const item of Object.values(oldDb.transactions ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx
        .insert(schema.transactions)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          amount: asNumber(item.amount, 0),
          type: asString(item.type, 'expense'),
          category: asString(item.category, 'Other'),
          description: asString(item.description, ''),
          paymentMethod: asString(item.paymentMethod, 'UPI'),
          date: asString(item.date, new Date().toISOString().split('T')[0]),
          notes: item.notes ?? null,
          isRecurring: asBool(item.isRecurring, false),
          recurrenceInterval: asString(item.recurrenceInterval, 'none'),
          upiRef: item.upiRef ?? null,
          isOffline: asBool(item.isOffline, false),
          syncStatus: asString(item.syncStatus, 'synced'),
          createdAt: item.createdAt ? asDate(item.createdAt) : new Date(),
          updatedAt: item.updatedAt ? asDate(item.updatedAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: schema.transactions.id,
          set: {
            userId: asString(item.userId),
            amount: asNumber(item.amount, 0),
            type: asString(item.type, 'expense'),
            category: asString(item.category, 'Other'),
            description: asString(item.description, ''),
            paymentMethod: asString(item.paymentMethod, 'UPI'),
            date: asString(item.date, new Date().toISOString().split('T')[0]),
            notes: item.notes ?? null,
            isRecurring: asBool(item.isRecurring, false),
            recurrenceInterval: asString(item.recurrenceInterval, 'none'),
            upiRef: item.upiRef ?? null,
            isOffline: asBool(item.isOffline, false),
            syncStatus: asString(item.syncStatus, 'synced'),
            updatedAt: item.updatedAt ? asDate(item.updatedAt) : new Date(),
          },
        });

      txCount++;
    }

    // Budgets
    for (const item of Object.values(oldDb.budgets ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx
        .insert(schema.budgets)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          category: asString(item.category, 'Other'),
          amount: asNumber(item.amount, 0),
          month: asString(item.month, ''),
        })
        .onConflictDoUpdate({
          target: schema.budgets.id,
          set: {
            userId: asString(item.userId),
            category: asString(item.category, 'Other'),
            amount: asNumber(item.amount, 0),
            month: asString(item.month, ''),
          },
        });

      budgetCount++;
    }

    // Goals
    for (const item of Object.values(oldDb.goals ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx
        .insert(schema.goals)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          name: asString(item.name, 'Goal'),
          targetAmount: asNumber(item.targetAmount, 0),
          currentAmount: asNumber(item.currentAmount, 0),
          dateCreated: asString(item.dateCreated, new Date().toISOString().split('T')[0]),
          targetDate: item.targetDate ?? null,
        })
        .onConflictDoUpdate({
          target: schema.goals.id,
          set: {
            userId: asString(item.userId),
            name: asString(item.name, 'Goal'),
            targetAmount: asNumber(item.targetAmount, 0),
            currentAmount: asNumber(item.currentAmount, 0),
            dateCreated: asString(item.dateCreated, new Date().toISOString().split('T')[0]),
            targetDate: item.targetDate ?? null,
          },
        });

      goalCount++;
    }

    // Categories
    for (const item of Object.values(oldDb.categories ?? {})) {
      if (!item?.id) continue;

      await tx
        .insert(schema.categories)
        .values({
          id: asString(item.id),
          userId: item.userId ?? null,
          name: asString(item.name, 'Category'),
          type: asString(item.type, 'expense'),
          icon: asString(item.icon, 'Tag'),
          color: asString(item.color, '#3B82F6'),
        })
        .onConflictDoUpdate({
          target: schema.categories.id,
          set: {
            userId: item.userId ?? null,
            name: asString(item.name, 'Category'),
            type: asString(item.type, 'expense'),
            icon: asString(item.icon, 'Tag'),
            color: asString(item.color, '#3B82F6'),
          },
        });

      categoryCount++;
    }

    // Notifications
    for (const item of Object.values(oldDb.notifications ?? {})) {
      if (!item?.id || !item?.userId) continue;
      if (!item.text || !item.timestamp) continue;

      await tx
        .insert(schema.notifications)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          text: asString(item.text, ''),
          isRead: asBool(item.isRead, false),
          timestamp: asString(item.timestamp, new Date().toISOString()),
          parsed: item.parsed ?? null,
        })
        .onConflictDoUpdate({
          target: schema.notifications.id,
          set: {
            userId: asString(item.userId),
            text: asString(item.text, ''),
            isRead: asBool(item.isRead, false),
            timestamp: asString(item.timestamp, new Date().toISOString()),
            parsed: item.parsed ?? null,
          },
        });

      notificationCount++;
    }

    // Reports
    for (const item of Object.values(oldDb.reports ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx
        .insert(schema.reports)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          title: asString(item.title, 'Report'),
          type: asString(item.type, 'custom'),
          content: asString(item.content, ''),
        })
        .onConflictDoUpdate({
          target: schema.reports.id,
          set: {
            userId: asString(item.userId),
            title: asString(item.title, 'Report'),
            type: asString(item.type, 'custom'),
            content: asString(item.content, ''),
          },
        });

      reportCount++;
    }

    // Settings
    for (const item of Object.values(oldDb.settings ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx
        .insert(schema.settings)
        .values({
          id: asString(item.id),
          userId: asString(item.userId),
          key: asString(item.key, 'unknown'),
          value: asString(item.value, ''),
        })
        .onConflictDoUpdate({
          target: schema.settings.id,
          set: {
            userId: asString(item.userId),
            key: asString(item.key, 'unknown'),
            value: asString(item.value, ''),
          },
        });

      settingsCount++;
    }

    // Reminders (table created above so nothing is lost)
    for (const item of Object.values(oldDb.reminders ?? {})) {
      if (!item?.id || !item?.userId) continue;

      await tx.execute(sql`
        INSERT INTO reminders (id, user_id, title, amount, due_date, type, is_paid, is_recurring)
        VALUES (
          ${asString(item.id)},
          ${asString(item.userId)},
          ${asString(item.title, 'Reminder')},
          ${asNumber(item.amount, 0)},
          ${asString(item.dueDate, '')},
          ${asString(item.type, 'expense')},
          ${asBool(item.isPaid, false)},
          ${asBool(item.isRecurring, false)}
        )
        ON CONFLICT (id) DO UPDATE SET
          user_id = EXCLUDED.user_id,
          title = EXCLUDED.title,
          amount = EXCLUDED.amount,
          due_date = EXCLUDED.due_date,
          type = EXCLUDED.type,
          is_paid = EXCLUDED.is_paid,
          is_recurring = EXCLUDED.is_recurring;
      `);

      reminderCount++;
    }

    // Achievements (table created above so nothing is lost)
    for (const [userId, list] of Object.entries(oldDb.achievements ?? {})) {
      for (const item of Array.isArray(list) ? list : []) {
        const achievementId = asString(
          item.id,
          `ach_${userId}_${asString(item.title, 'achievement').replace(/\s+/g, '_').toLowerCase()}`
        );

        await tx.execute(sql`
          INSERT INTO achievements (id, user_id, title, description, icon, date_earned)
          VALUES (
            ${achievementId},
            ${asString(userId)},
            ${asString(item.title, 'Achievement')},
            ${asString(item.description, '')},
            ${asString(item.icon, 'Award')},
            ${asString(item.dateEarned, new Date().toISOString().split('T')[0])}
          )
          ON CONFLICT (id) DO UPDATE SET
            user_id = EXCLUDED.user_id,
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            icon = EXCLUDED.icon,
            date_earned = EXCLUDED.date_earned;
        `);

        achievementCount++;
      }
    }
  });

  console.log('\nMigration complete.');
  console.log(`Users: ${usersCount}`);
  console.log(`Transactions: ${txCount}`);
  console.log(`Budgets: ${budgetCount}`);
  console.log(`Goals: ${goalCount}`);
  console.log(`Categories: ${categoryCount}`);
  console.log(`Notifications: ${notificationCount}`);
  console.log(`Reports: ${reportCount}`);
  console.log(`Settings: ${settingsCount}`);
  console.log(`Monthly savings: ${monthlySavingsCount}`);
  console.log(`Reminders: ${reminderCount}`);
  console.log(`Achievements: ${achievementCount}`);
}

main().catch((err) => {
  console.error('\nMigration failed:');
  console.error(err);
  process.exit(1);
});