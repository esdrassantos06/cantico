import type { AvatarConfig } from "@/lib/avatar/config";
import type { MeetingSummaryBlock } from "@/lib/events/policy";
import type { EventSongSnapshot } from "@/lib/events/types";
import { MINISTRY_ICON_KEYS } from "@/lib/organizations/ministry-icons";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const organization = pgTable(
  "organization",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    kind: text("kind", {
      enum: ["church", "band", "other", "suborganization"],
    })
      .default("church")
      .notNull(),
    ministryType: text("ministry_type", {
      enum: ["none", "worship", "diaconate", "kids", "other"],
    })
      .default("none")
      .notNull(),
    ministryIcon: text("ministry_icon", { enum: MINISTRY_ICON_KEYS })
      .default("users")
      .notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => organization.id, {
      onDelete: "cascade",
    }),
    logoSmallUrl: text("logo_url"),
    logoLargeUrl: text("logo_large_url"),
    faviconUrl: text("favicon_url"),
    logoSmallInvertTheme: text("logo_invert_theme", {
      enum: ["none", "dark", "light", "both"],
    })
      .default("none")
      .notNull(),
    logoLargeInvertTheme: text("logo_large_invert_theme", {
      enum: ["none", "dark", "light", "both"],
    })
      .default("none")
      .notNull(),
    hideBrandName: boolean("hide_brand_name").default(false).notNull(),
    enabledModules: text("enabled_modules")
      .array()
      .$type<
        (
          | "home"
          | "repertoire"
          | "events"
          | "rehearsals"
          | "agenda"
          | "history"
          | "notifications"
        )[]
      >()
      .notNull()
      .default([
        "home",
        "repertoire",
        "events",
        "rehearsals",
        "agenda",
        "history",
        "notifications",
      ]),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("organization_parent_id_idx").on(table.parentId)],
);

export const organizationMember = pgTable(
  "organization_member",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", {
      enum: ["admin", "leader", "minister", "member"],
    })
      .default("member")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.userId] }),
    index("organization_member_user_id_idx").on(table.userId),
  ],
);

/**
 * Configurações por organização (tenant). Armazena parâmetros operacionais
 * como fuso horário e horário padrão de eventos.
 */
export const installationSetting = pgTable(
  "installation_setting",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: text("value").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("installation_setting_organization_key_idx").on(
      table.organizationId,
      table.key,
    ),
  ],
);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  bio: text("bio"),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role", { enum: ["admin", "user"] })
    .default("user")
    .notNull(),
  isMasterAdmin: boolean("is_master_admin").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const invitation = pgTable(
  "invitation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role", { enum: ["admin", "user"] })
      .default("user")
      .notNull(),
    token: text("token").notNull().unique(),
    invitedBy: text("invited_by").references(() => user.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("invitation_email_idx").on(table.email)],
);

export const userPresence = pgTable("user_presence", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userAvatar = pgTable("user_avatar", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  config: jsonb("config").$type<AvatarConfig>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const songSuggestion = pgTable(
  "song_suggestion",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    artist: text("artist"),
    link: text("link"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("song_suggestion_organization_id_idx").on(table.organizationId),
    index("song_suggestion_user_id_idx").on(table.userId),
  ],
);

export const inviteLink = pgTable(
  "invite_link",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("invite_link_organization_id_idx").on(table.organizationId),
  ],
);

export const pendingMember = pgTable(
  "pending_member",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("pending_member_organization_email_idx").on(
      table.organizationId,
      table.email,
    ),
  ],
);

export const song = pgTable(
  "song",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    bank: text("bank", { enum: ["official", "external"] }).notNull(),
    title: text("title").notNull(),
    mainArtist: text("main_artist").notNull(),
    originalKey: text("original_key"),
    bpm: integer("bpm"),
    chordsUrl: text("chords_url"),
    chordsVerified: boolean("chords_verified").default(false).notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("song_bank_idx").on(table.bank),
    index("song_organization_id_idx").on(table.organizationId),
  ],
);

export const songVersion = pgTable(
  "song_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    songId: uuid("song_id")
      .notNull()
      .references(() => song.id, { onDelete: "cascade" }),
    label: text("label"),
    performer: text("performer"),
    url: text("url").notNull(),
    youtubeUrl: text("youtube_url"),
    youtubeMusicUrl: text("youtube_music_url"),
    spotifyUrl: text("spotify_url"),
    originalKey: text("original_key"),
    bpm: integer("bpm"),
    musicalKey: text("musical_key"),
    chordsUrl: text("chords_url"),
    chordsVerified: boolean("chords_verified").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("song_version_song_id_idx").on(table.songId)],
);

export const userSongPreference = pgTable(
  "user_song_preference",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    songId: uuid("song_id")
      .notNull()
      .references(() => song.id, { onDelete: "cascade" }),
    preferredKey: text("preferred_key").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.songId] }),
    index("user_song_preference_song_id_idx").on(table.songId),
  ],
);

export const userInstrumentTag = pgTable(
  "user_instrument_tag",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.tag] })],
);

export const event = pgTable(
  "event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    suborganizationId: uuid("suborganization_id").references(
      () => organization.id,
      { onDelete: "set null" },
    ),
    name: text("name").notNull(),
    eventDate: date("event_date", { mode: "string" }).notNull(),
    startTime: text("start_time"),
    responsibleId: text("responsible_id").references(() => user.id, {
      onDelete: "set null",
    }),
    status: text("status", { enum: ["draft", "finalized", "cancelled"] })
      .default("draft")
      .notNull(),
    eventType: text("event_type", { enum: ["service", "meeting"] })
      .default("service")
      .notNull(),
    meetingType: text("meeting_type"),
    meetingSummary: jsonb("meeting_summary").$type<MeetingSummaryBlock[]>(),
    calendarSequence: integer("calendar_sequence").default(0).notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("event_date_idx").on(table.eventDate),
    index("event_organization_id_idx").on(table.organizationId),
    index("event_suborganization_id_idx").on(table.suborganizationId),
    index("event_status_date_idx").on(table.status, table.eventDate),
  ],
);

export const eventMinister = pgTable(
  "event_minister",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    isGuest: boolean("is_guest").default(false).notNull(),
    assignment: text("assignment").notNull(),
    isMinister: boolean("is_minister").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("event_minister_event_user_idx").on(
      table.eventId,
      table.userId,
    ),
    index("event_minister_user_id_idx").on(table.userId),
  ],
);

export const memberUnavailability = pgTable(
  "member_unavailability",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    substitutedAt: timestamp("substituted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("member_unavailability_event_user_idx").on(
      table.eventId,
      table.userId,
    ),
    index("member_unavailability_event_id_idx").on(table.eventId),
    index("member_unavailability_user_id_idx").on(table.userId),
  ],
);

export const rehearsal = pgTable(
  "rehearsal",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    suborganizationId: uuid("suborganization_id").references(
      () => organization.id,
      { onDelete: "set null" },
    ),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["fixed", "extraordinary"] }).notNull(),
    weekday: integer("weekday"),
    date: date("date", { mode: "string" }),
    startTime: text("start_time").notNull(),
    description: text("description"),
    replacesRehearsalId: uuid("replaces_rehearsal_id").references(
      (): AnyPgColumn => rehearsal.id,
      { onDelete: "set null" },
    ),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("rehearsal_organization_id_idx").on(table.organizationId),
    index("rehearsal_kind_idx").on(table.kind),
    index("rehearsal_date_idx").on(table.date),
  ],
);

export const rehearsalParticipant = pgTable(
  "rehearsal_participant",
  {
    rehearsalId: uuid("rehearsal_id")
      .notNull()
      .references(() => rehearsal.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.rehearsalId, table.userId] }),
    index("rehearsal_participant_user_id_idx").on(table.userId),
  ],
);

export const eventSong = pgTable(
  "event_song",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    slot: text("slot").notNull(),
    category: text("category", {
      enum: ["numbered", "offering", "communion", "post_word"],
    }).notNull(),
    position: integer("position"),
    songId: uuid("song_id").references(() => song.id, {
      onDelete: "set null",
    }),
    versionId: uuid("version_id").references(() => songVersion.id, {
      onDelete: "set null",
    }),
    songBank: text("song_bank", { enum: ["official", "external"] }).notNull(),
    title: text("title").notNull(),
    mainArtist: text("main_artist").notNull(),
    versionLabel: text("version_label"),
    versionPerformer: text("version_performer"),
    versionUrl: text("version_url").notNull(),
    musicalKey: text("musical_key"),
    bpm: integer("bpm"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("event_song_event_slot_idx").on(table.eventId, table.slot),
    index("event_song_event_id_idx").on(table.eventId),
    index("event_song_song_id_idx").on(table.songId),
  ],
);

export const eventSetlistReview = pgTable(
  "event_setlist_review",
  {
    eventId: uuid("event_id")
      .primaryKey()
      .references(() => event.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    requestedAt: timestamp("requested_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    snapshot: jsonb("snapshot").$type<EventSongSnapshot[]>().notNull(),
  },
  (table) => [
    index("event_setlist_review_organization_id_idx").on(table.organizationId),
  ],
);

export const ministry = pgTable("ministry", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userMinistry = pgTable(
  "user_ministry",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ministryId: uuid("ministry_id")
      .notNull()
      .references(() => ministry.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.ministryId] }),
    index("user_ministry_ministry_id_idx").on(table.ministryId),
  ],
);

export const songTag = pgTable(
  "song_tag",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("song_tag_organization_name_idx").on(
      table.organizationId,
      table.name,
    ),
  ],
);

export const songTagLink = pgTable(
  "song_tag_link",
  {
    songId: uuid("song_id")
      .notNull()
      .references(() => song.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => songTag.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.songId, table.tagId] }),
    index("song_tag_link_tag_id_idx").on(table.tagId),
  ],
);

export const eventShare = pgTable(
  "event_share",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    token: text("token").unique(),
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [index("event_share_event_id_idx").on(table.eventId)],
);

export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    deviceLabel: text("device_label"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [index("push_subscription_user_id_idx").on(table.userId)],
);

export const notificationJob = pgTable(
  "notification_job",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id").references(() => event.id, {
      onDelete: "cascade",
    }),
    rehearsalId: uuid("rehearsal_id").references(
      (): AnyPgColumn => rehearsal.id,
      { onDelete: "cascade" },
    ),
    organizationId: uuid("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    notificationType: text("notification_type", {
      enum: [
        "event_published",
        "reminder_24h",
        "reminder_day",
        "event_updated",
        "event_cancelled",
        "member_unavailable",
        "member_available",
        "rehearsal_created",
        "rehearsal_replaced",
        "rehearsal_updated",
        "rehearsal_cancelled",
        "rehearsal_reminder_24h",
        "setlist_review_requested",
        "setlist_review_approved",
        "setlist_review_rejected",
        "song_suggestion_created",
        "song_suggestion_added",
        "song_suggestion_removed",
        "member_approval_requested",
        "member_substituted",
        "event_meeting_summary",
      ],
    }).notNull(),
    subjectUserId: text("subject_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    status: text("status", {
      enum: ["pending", "processing", "sent", "failed", "cancelled", "skipped"],
    })
      .default("pending")
      .notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    attempts: integer("attempts").default(0).notNull(),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("notification_job_event_id_idx").on(table.eventId),
    index("notification_job_user_read_idx").on(table.userId, table.readAt),
    index("notification_job_status_scheduled_idx").on(
      table.status,
      table.scheduledAt,
    ),
    index("notification_job_updated_status_idx").on(
      table.updatedAt,
      table.status,
    ),
  ],
);

export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => event.id, {
      onDelete: "cascade",
    }),
    rehearsalId: uuid("rehearsal_id").references(
      (): AnyPgColumn => rehearsal.id,
      { onDelete: "cascade" },
    ),
    notificationType: text("notification_type", {
      enum: [
        "event_published",
        "reminder_24h",
        "reminder_day",
        "event_updated",
        "event_cancelled",
        "member_unavailable",
        "member_available",
        "rehearsal_created",
        "rehearsal_replaced",
        "rehearsal_updated",
        "rehearsal_cancelled",
        "rehearsal_reminder_24h",
        "setlist_review_requested",
        "setlist_review_approved",
        "setlist_review_rejected",
        "song_suggestion_created",
        "song_suggestion_added",
        "song_suggestion_removed",
        "member_approval_requested",
        "member_substituted",
        "event_meeting_summary",
      ],
    }).notNull(),
    subscriptionId: uuid("subscription_id").references(
      () => pushSubscription.id,
      { onDelete: "set null" },
    ),
    status: text("status", { enum: ["sent", "failed"] }).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notification_log_event_id_idx").on(table.eventId),
    index("notification_log_user_id_idx").on(table.userId),
    index("notification_log_created_at_idx").on(table.createdAt),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_log_created_at_idx").on(table.createdAt),
    index("audit_log_organization_idx").on(
      table.organizationId,
      table.createdAt,
    ),
    index("audit_log_entity_idx").on(table.entityType, table.entityId),
  ],
);

export type Organization = typeof organization.$inferSelect;
export type NewOrganization = typeof organization.$inferInsert;
export type OrganizationMember = typeof organizationMember.$inferSelect;
export type NewOrganizationMember = typeof organizationMember.$inferInsert;
export type InstallationSetting = typeof installationSetting.$inferSelect;
export type NewInstallationSetting = typeof installationSetting.$inferInsert;
export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
export type Invitation = typeof invitation.$inferSelect;
export type NewInvitation = typeof invitation.$inferInsert;
export type Song = typeof song.$inferSelect;
export type NewSong = typeof song.$inferInsert;
export type SongVersion = typeof songVersion.$inferSelect;
export type NewSongVersion = typeof songVersion.$inferInsert;
export type UserSongPreference = typeof userSongPreference.$inferSelect;
export type UserInstrumentTag = typeof userInstrumentTag.$inferSelect;
export type Event = typeof event.$inferSelect;
export type NewEvent = typeof event.$inferInsert;
export type EventMinister = typeof eventMinister.$inferSelect;
export type MemberUnavailability = typeof memberUnavailability.$inferSelect;
export type Rehearsal = typeof rehearsal.$inferSelect;
export type EventSong = typeof eventSong.$inferSelect;
export type EventShare = typeof eventShare.$inferSelect;
export type InviteLink = typeof inviteLink.$inferSelect;
export type PendingMember = typeof pendingMember.$inferSelect;
export type SongSuggestion = typeof songSuggestion.$inferSelect;
export type UserPresence = typeof userPresence.$inferSelect;
export type SongTag = typeof songTag.$inferSelect;
export type SongTagLink = typeof songTagLink.$inferSelect;
export type Ministry = typeof ministry.$inferSelect;
export type UserMinistry = typeof userMinistry.$inferSelect;
export type PushSubscription = typeof pushSubscription.$inferSelect;
export type NotificationJob = typeof notificationJob.$inferSelect;
export type NotificationLog = typeof notificationLog.$inferSelect;
export type AuditLog = typeof auditLog.$inferSelect;
export type NewAuditLog = typeof auditLog.$inferInsert;

export type EventSetlistReview = typeof eventSetlistReview.$inferSelect;
