import {
  Baby,
  BookOpen,
  Church,
  HandHeart,
  HeartHandshake,
  Mic2,
  Music2,
  Sparkles,
  Users,
} from "lucide-react";
import {
  parseMinistryIconKey,
  type MinistryIconKey,
} from "@/lib/organizations/ministry-icons";
import { cn } from "@/lib/utils";

const MINISTRY_ICON_COMPONENTS: Record<MinistryIconKey, typeof Users> = {
  music: Music2,
  heart: HeartHandshake,
  kids: Baby,
  users: Users,
  book: BookOpen,
  mic: Mic2,
  sparkles: Sparkles,
  handheart: HandHeart,
  church: Church,
};

export function MinistryIcon({
  icon,
  className,
}: {
  icon: unknown;
  className?: string;
}) {
  const Icon = MINISTRY_ICON_COMPONENTS[parseMinistryIconKey(icon)];
  return <Icon className={cn("size-4.5", className)} aria-hidden="true" />;
}
