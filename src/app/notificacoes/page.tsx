import { Suspense } from "react";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import { buildOrganizationPageMetadata } from "@/lib/organization-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { NotificationsClient } from "@/components/notifications/notifications-client";
import { ProfilePageSkeleton } from "@/components/ui/skeletons";
import { requireModule } from "@/lib/auth/session";
import {
  getUserNotifications,
  getUserPushSubscriptions,
} from "@/lib/notifications/queries";

export async function generateMetadata(): Promise<Metadata> {
  return buildOrganizationPageMetadata(
    "Notificações",
    "Gerencie notificações push de publicação de escalas e lembretes.",
  );
}

async function NotificationsContent() {
  "use cache: private";
  cacheLife("minutes");

  const currentUser = await requireModule("notifications");
  const [subscriptions, notifications] = await Promise.all([
    getUserPushSubscriptions(currentUser.id),
    getUserNotifications(currentUser.id),
  ]);
  return (
    <NotificationsClient
      initialNotifications={notifications}
      initialSubscriptions={subscriptions.map((item) => ({
        id: item.id,
        deviceLabel: item.deviceLabel,
        userAgent: item.userAgent,
        createdAt: item.createdAt.toISOString(),
        lastUsedAt: item.lastUsedAt ? item.lastUsedAt.toISOString() : null,
      }))}
    />
  );
}

export const instant = false;

export default function NotificationsPage() {
  return (
    <AppShell>
      <Suspense fallback={<ProfilePageSkeleton />}>
        <NotificationsContent />
      </Suspense>
    </AppShell>
  );
}
