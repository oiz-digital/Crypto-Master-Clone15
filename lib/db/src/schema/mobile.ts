import { pgTable, text, boolean, timestamp, uuid, jsonb, integer, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const mobileDevicesTable = pgTable("mobile_devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  deviceToken: text("device_token").notNull().unique(),
  pushToken: text("push_token"),
  deviceName: text("device_name"),
  deviceModel: text("device_model"),
  manufacturer: text("manufacturer"),
  osType: text("os_type").notNull().default("unknown"),
  osVersion: text("os_version"),
  appVersion: text("app_version"),
  isTrusted: boolean("is_trusted").notNull().default(false),
  isBlocked: boolean("is_blocked").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at"),
  lastIp: text("last_ip"),
  lastLocation: text("last_location"),
  fcmToken: text("fcm_token"),
  apnsToken: text("apns_token"),
  registeredAt: timestamp("registered_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => ({
  userIdx: index("mobile_devices_user_idx").on(t.userId),
  tokenIdx: index("mobile_devices_token_idx").on(t.deviceToken),
}));

export const appVersionsTable = pgTable("app_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  platform: text("platform").notNull(),
  version: text("version").notNull(),
  minVersion: text("min_version"),
  isLatest: boolean("is_latest").notNull().default(false),
  isForceUpdate: boolean("is_force_update").notNull().default(false),
  isMaintenanceMode: boolean("is_maintenance_mode").notNull().default(false),
  isBeta: boolean("is_beta").notNull().default(false),
  releaseNotes: text("release_notes"),
  storeUrl: text("store_url"),
  downloadUrl: text("download_url"),
  buildNumber: integer("build_number"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pushNotificationLogsTable = pgTable("push_notification_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  deviceToken: text("device_token"),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  data: jsonb("data"),
  targetPlatform: text("target_platform"),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, t => ({
  userIdx: index("push_logs_user_idx").on(t.userId),
  typeIdx: index("push_logs_type_idx").on(t.type),
}));

export const qrLoginSessionsTable = pgTable("qr_login_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  token: text("token").notNull().unique(),
  userId: uuid("user_id"),
  status: text("status").notNull().default("pending"),
  deviceInfo: jsonb("device_info"),
  expiresAt: timestamp("expires_at").notNull(),
  confirmedAt: timestamp("confirmed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, t => ({
  tokenIdx: index("qr_sessions_token_idx").on(t.token),
}));

export const mobileSettingsTable = pgTable("mobile_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().unique().references(() => usersTable.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("dark"),
  language: text("language").notNull().default("en"),
  currency: text("currency").notNull().default("USD"),
  timezone: text("timezone").notNull().default("UTC"),
  biometricEnabled: boolean("biometric_enabled").notNull().default(false),
  pinEnabled: boolean("pin_enabled").notNull().default(false),
  autoLockMinutes: integer("auto_lock_minutes").notNull().default(5),
  hideBalance: boolean("hide_balance").notNull().default(false),
  pushOrderFilled: boolean("push_order_filled").notNull().default(true),
  pushDeposit: boolean("push_deposit").notNull().default(true),
  pushWithdrawal: boolean("push_withdrawal").notNull().default(true),
  pushPriceAlert: boolean("push_price_alert").notNull().default(true),
  pushSecurity: boolean("push_security").notNull().default(true),
  pushMarketing: boolean("push_marketing").notNull().default(false),
  favoriteCoins: text("favorite_coins").array().notNull().default([]),
  favoriteMarkets: text("favorite_markets").array().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
