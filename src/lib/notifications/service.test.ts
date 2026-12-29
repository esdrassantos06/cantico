import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));

import { event, organizationMember, user } from "@/lib/db/schema";
import {
  notifyMeetingSummaryWritten,
  notifyMemberApprovalRequested,
  notifyMemberSubstituted,
  notifySetlistReviewDecision,
  notifySongSuggestionAdded,
  notifySongSuggestionCreated,
  notifySongSuggestionRemoved,
} from "./service";

const eventId = "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f";
const now = new Date("2026-12-30T12:00:00.000Z");

function setupDb(rows: Map<unknown, unknown[]>) {
  const inserted: Record<string, unknown>[] = [];
  const query = (table: unknown) => {
    const result = rows.get(table) ?? [];
    return {
      limit: async (limit: number) => result.slice(0, limit),
      then: (
        onFulfilled?: (value: unknown) => unknown,
        onRejected?: (reason: unknown) => unknown,
      ) => Promise.resolve(result).then(onFulfilled, onRejected),
    };
  };
  const select = () => ({
    from: (table: unknown) => ({
      where: () => query(table),
    }),
  });
  const tx = {
    select,
    selectDistinct: select,
    insert: () => ({
      values: (values: Record<string, unknown>) => ({
        onConflictDoNothing: async () => {
          inserted.push(values);
        },
      }),
    }),
  };
  mocks.getDb.mockReturnValue({
    transaction: async (callback: (client: typeof tx) => Promise<void>) =>
      callback(tx),
  });
  return inserted;
}

describe("serviço de notificações", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("notifica todos os membros quando o sumário da reunião é escrito", async () => {
    const rows = new Map<unknown, unknown[]>([
      [event, [{ organizationId: "org-1", suborganizationId: "sub-1" }]],
      [organizationMember, [{ userId: "member-1" }, { userId: "member-2" }]],
      [user, [{ userId: "master-1" }]],
    ]);
    const inserted = setupDb(rows);

    await notifyMeetingSummaryWritten({
      eventId,
      blocks: [{ type: "paragraph", text: "Resumo da reunião." }],
      now,
    });

    expect(inserted).toHaveLength(3);
    expect(inserted.map((item) => item.userId)).toEqual(
      expect.arrayContaining(["member-1", "member-2", "master-1"]),
    );
    for (const item of inserted) {
      expect(item).toMatchObject({
        eventId,
        notificationType: "event_meeting_summary",
        scheduledAt: now,
      });
      expect(String(item.idempotencyKey)).toContain(
        `event_meeting_summary:${eventId}:`,
      );
    }
  });

  it("não cria notificação quando o sumário está vazio", async () => {
    const inserted = setupDb(new Map());
    await notifyMeetingSummaryWritten({ eventId, blocks: [], now });
    expect(inserted).toHaveLength(0);
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("cria notificações imediatas para ações de setlist, sugestões e substituição", async () => {
    const inserted = setupDb(new Map());

    await notifySetlistReviewDecision({
      eventId,
      requestedBy: "user-1",
      approved: true,
      now,
    });
    expect(inserted[0]).toMatchObject({
      userId: "user-1",
      notificationType: "setlist_review_approved",
    });

    await notifyMemberSubstituted({ eventId, userId: "user-2", now });
    expect(inserted[1]).toMatchObject({
      userId: "user-2",
      notificationType: "member_substituted",
    });

    await notifySongSuggestionAdded({
      organizationId: "org-1",
      suggestionId: "suggestion-1",
      recipientUserId: "user-3",
      actorUserId: "user-1",
      now,
    });
    expect(inserted[2]).toMatchObject({
      organizationId: "org-1",
      userId: "user-3",
      notificationType: "song_suggestion_added",
    });
    expect(
      await notifySongSuggestionAdded({
        organizationId: "org-1",
        suggestionId: "suggestion-1",
        recipientUserId: "user-1",
        actorUserId: "user-1",
        now,
      }),
    ).toBeUndefined();
    expect(inserted).toHaveLength(3);

    await notifySongSuggestionRemoved({
      organizationId: "org-1",
      recipientUserId: "user-4",
      actorUserId: "user-1",
      now,
    });
    expect(inserted[3]).toMatchObject({
      userId: "user-4",
      notificationType: "song_suggestion_removed",
    });
  });

  it("notifica líderes e administradores de sugestões e pedidos de adesão", async () => {
    const rows = new Map<unknown, unknown[]>([
      [organizationMember, [{ userId: "admin-1" }, { userId: "leader-1" }]],
      [user, [{ userId: "master-1" }]],
    ]);
    const inserted = setupDb(rows);

    await notifySongSuggestionCreated({
      organizationId: "org-1",
      actorUserId: "admin-1",
      now,
    });
    expect(
      inserted.filter(
        (item) => item.notificationType === "song_suggestion_created",
      ),
    ).toHaveLength(2);

    inserted.length = 0;
    await notifyMemberApprovalRequested({
      organizationId: "org-1",
      pendingId: "pending-1",
      now,
    });
    expect(inserted).toHaveLength(3);
    expect(
      inserted.every(
        (item) => item.notificationType === "member_approval_requested",
      ),
    ).toBe(true);
  });
});
