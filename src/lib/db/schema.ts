import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Configurações globais desta instalação independente (sem multi-tenancy).
 * Armazena parâmetros operacionais como fuso horário e horário padrão de eventos.
 */
export const installationSetting = pgTable("installation_setting", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type InstallationSetting = typeof installationSetting.$inferSelect;
export type NewInstallationSetting = typeof installationSetting.$inferInsert;
