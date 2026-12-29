export type HomeFirstStepIcon =
  | "settings"
  | "avatar"
  | "members"
  | "invites"
  | "repertoire"
  | "events"
  | "agenda"
  | "notifications";

export type HomeFirstStepsRole =
  "master" | "admin" | "leader" | "minister" | "member";

export type HomeFirstStep = {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: HomeFirstStepIcon;
};

export const FIRST_STEPS_IGNORED_STORAGE_PREFIX =
  "cantico-primeiros-passos-ignorados:";

export function firstStepsStorageKey(userId: string): string {
  return `${FIRST_STEPS_IGNORED_STORAGE_PREFIX}${userId}`;
}

export function hasIgnoredFirstSteps(
  storage: Pick<Storage, "getItem">,
  userId: string,
): boolean {
  try {
    return storage.getItem(firstStepsStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function ignoreFirstSteps(
  storage: Pick<Storage, "setItem">,
  userId: string,
): void {
  try {
    storage.setItem(firstStepsStorageKey(userId), "1");
  } catch {
    // Armazenamento indisponível.
  }
}

export function clearAllFirstStepsIgnored(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(FIRST_STEPS_IGNORED_STORAGE_PREFIX)) keys.push(key);
    }
    for (const key of keys) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Sem armazenamento local não existe estado para limpar.
  }
}

export function buildHomeFirstSteps({
  modules,
  role,
}: {
  modules: string[];
  role: HomeFirstStepsRole;
}): HomeFirstStep[] {
  const steps: HomeFirstStep[] = [];
  const isAdmin = role === "admin" || role === "master";
  const canManage = isAdmin || role === "leader";

  if (role === "master") {
    steps.push({
      id: "organizations",
      label: "Gerir organizações",
      description:
        "Crie e configure organizações principais, suborganizações e módulos.",
      href: "/admin/organizacoes",
      icon: "settings",
    });
  } else if (role === "admin") {
    steps.push({
      id: "settings",
      label: "Configurar a organização",
      description:
        "Confirme a identidade, os horários, os dízimos e as tags do repertório.",
      href: "/admin/configuracoes",
      icon: "settings",
    });
  }

  if (isAdmin) {
    steps.push({
      id: "members",
      label: "Gerir membros",
      description:
        "Convide pessoas, defina papéis e associe membros às suborganizações.",
      href: "/admin/membros",
      icon: "members",
    });
  } else if (role === "leader") {
    steps.push({
      id: "invites",
      label: "Convidar membros",
      description:
        "Convide a equipa por email ou link e aprove pedidos pendentes.",
      href: "/admin/convites",
      icon: "invites",
    });
  }

  steps.push({
    id: "avatar",
    label: "Personalizar o avatar",
    description: "Escolha instrumento, roupa e estilo para aparecer na equipa.",
    href: "/perfil/avatar",
    icon: "avatar",
  });

  if (modules.includes("repertoire")) {
    steps.push({
      id: "repertoire",
      label: "Consultar o repertório",
      description: "Veja músicas, versões, tons e links de escuta.",
      href: "/repertorio",
      icon: "repertoire",
    });
  }

  if (modules.includes("events")) {
    steps.push({
      id: "events",
      label: canManage
        ? "Criar o primeiro evento"
        : role === "minister"
          ? "Ver as minhas escalas"
          : "Ver os próximos eventos",
      description: canManage
        ? "Agende um culto ou encontro e comece a montar a escala."
        : role === "minister"
          ? "Consulte os eventos em que está escalado e proponha alterações ao setlist."
          : "Consulte os próximos cultos e as escalas publicadas.",
      href: canManage ? "/eventos/novo" : "/eventos",
      icon: "events",
    });
  } else if (modules.includes("agenda")) {
    steps.push({
      id: "agenda",
      label: "Abrir a agenda",
      description: "Acompanhe os eventos e as escalas do mês.",
      href: "/agenda",
      icon: "agenda",
    });
  }

  if (modules.includes("notifications")) {
    steps.push({
      id: "notifications",
      label: "Ativar notificações",
      description: "Receba lembretes das escalas e avisos da organização.",
      href: "/notificacoes",
      icon: "notifications",
    });
  }

  return steps;
}
