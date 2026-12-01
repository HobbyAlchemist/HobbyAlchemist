import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

/** Venture lifecycle */
export const ventureStatusEnum = pgEnum('venture_status', [
  'draft',
  'pending_plan',
  'awaiting_approval',
  'active',
  'paused',
  'archived',
])

/** Autonomy levels — agents may propose raise, never self-change */
export const autonomyLevelEnum = pgEnum('autonomy_level', [
  'advisory',
  'approve_required',
  'autopilot_bounded',
])

export const approvalTypeEnum = pgEnum('approval_type', [
  'plan',
  'capital',
  'autonomy',
  'emergency',
])

export const approvalStatusEnum = pgEnum('approval_status', [
  'pending',
  'approved',
  'rejected',
  'cancelled',
])

export const capitalEntryTypeEnum = pgEnum('capital_entry_type', [
  'allocated',
  'reserved',
  'spent',
  'released',
])

export const knowledgeScopeEnum = pgEnum('knowledge_scope', [
  'global',
  'venture',
])

export const actorTypeEnum = pgEnum('actor_type', [
  'owner',
  'system',
  'agent',
])

/**
 * Owner — single-owner model.
 * kill_switch_active and policy_* are OWNER-ONLY mutable (never via agent tools).
 */
export const owners = pgTable('owners', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull().default('Eier'),
  /** Global capital ceiling (units). Agents cannot raise this. */
  capitalCeiling: numeric('capital_ceiling', { precision: 18, scale: 2 }).notNull().default('0'),
  /** OWNER-ONLY: when true, new autonomous actions are rejected */
  killSwitchActive: boolean('kill_switch_active').notNull().default(false),
  /** OWNER-ONLY policy text; agents may read, never write */
  policyText: text('policy_text').notNull().default(
    'Agenter kan ikke øke budsjett, flytte midler, endre autonomi eller oppheve nødstopp. Planaktivering krever eiergodkjenning. Pengebruk eksternt er blokkert i v1.',
  ),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const ventures = pgTable(
  'ventures',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => owners.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    domain: text('domain'),
    status: ventureStatusEnum('status').notNull().default('draft'),
    budget: numeric('budget', { precision: 18, scale: 2 }).notNull().default('0'),
    periodStart: timestamp('period_start', { withTimezone: true }),
    periodEnd: timestamp('period_end', { withTimezone: true }),
    autonomyLevel: autonomyLevelEnum('autonomy_level').notNull().default('approve_required'),
    allowedDomains: jsonb('allowed_domains').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ventures_owner_idx').on(t.ownerId),
    index('ventures_status_idx').on(t.status),
  ],
)

export const mandates = pgTable('mandates', {
  id: uuid('id').defaultRandom().primaryKey(),
  ventureId: uuid('venture_id')
    .notNull()
    .references(() => ventures.id, { onDelete: 'cascade' }),
  mission: text('mission').notNull(),
  constraints: text('constraints'),
  /** Hard rule for Create New Venture: no spend until plan approved */
  noSpendBeforeApproval: boolean('no_spend_before_approval').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ventureId: uuid('venture_id')
      .notNull()
      .references(() => ventures.id, { onDelete: 'cascade' }),
    mandateId: uuid('mandate_id').references(() => mandates.id, { onDelete: 'set null' }),
    version: integer('version').notNull().default(1),
    title: text('title').notNull(),
    summary: text('summary'),
    /** Strategy / team / capital allocation / tasks payload */
    content: jsonb('content').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('plans_venture_idx').on(t.ventureId),
    uniqueIndex('plans_venture_version_uidx').on(t.ventureId, t.version),
  ],
)

export const approvals = pgTable(
  'approvals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => owners.id, { onDelete: 'cascade' }),
    ventureId: uuid('venture_id').references(() => ventures.id, { onDelete: 'set null' }),
    planId: uuid('plan_id').references(() => plans.id, { onDelete: 'set null' }),
    type: approvalTypeEnum('type').notNull(),
    status: approvalStatusEnum('status').notNull().default('pending'),
    title: text('title').notNull(),
    summary: text('summary'),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    decisionNote: text('decision_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('approvals_owner_status_idx').on(t.ownerId, t.status),
    index('approvals_venture_idx').on(t.ventureId),
  ],
)

/**
 * CapitalLedger — bookkeeping only in v1 (no bank).
 * Mutations that increase ceiling / transfer funds: OWNER via Approval `capital` only.
 */
export const capitalLedger = pgTable(
  'capital_ledger',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => owners.id, { onDelete: 'cascade' }),
    ventureId: uuid('venture_id').references(() => ventures.id, { onDelete: 'set null' }),
    entryType: capitalEntryTypeEnum('entry_type').notNull(),
    amount: numeric('amount', { precision: 18, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('NOK'),
    note: text('note'),
    createdByActor: actorTypeEnum('created_by_actor').notNull().default('owner'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('capital_ledger_owner_idx').on(t.ownerId),
    index('capital_ledger_venture_idx').on(t.ventureId),
  ],
)

export const engineRoutes = pgTable(
  'engine_routes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskType: text('task_type').notNull(),
    primaryEngine: text('primary_engine').notNull(),
    backupEngine: text('backup_engine'),
    model: text('model'),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('engine_routes_task_type_uidx').on(t.taskType)],
)

export const knowledgeEntries = pgTable(
  'knowledge_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => owners.id, { onDelete: 'cascade' }),
    scope: knowledgeScopeEnum('scope').notNull().default('global'),
    ventureId: uuid('venture_id').references(() => ventures.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('knowledge_owner_idx').on(t.ownerId),
    index('knowledge_venture_idx').on(t.ventureId),
  ],
)

/** Append-only audit log — UI may read, no delete API */
export const auditEvents = pgTable(
  'audit_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id').references(() => owners.id, { onDelete: 'set null' }),
    ventureId: uuid('venture_id').references(() => ventures.id, { onDelete: 'set null' }),
    actorType: actorTypeEnum('actor_type').notNull(),
    actorId: text('actor_id'),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_events_owner_idx').on(t.ownerId),
    index('audit_events_created_idx').on(t.createdAt),
  ],
)

export type Owner = typeof owners.$inferSelect
export type Venture = typeof ventures.$inferSelect
export type Approval = typeof approvals.$inferSelect
export type AuditEvent = typeof auditEvents.$inferSelect
