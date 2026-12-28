export type InstallPlatform = "ios" | "android" | "desktop";
export type InstallBrowser = "safari" | "chrome" | "samsung" | "other";

export type InstallContext = {
  platform: InstallPlatform;
  browser: InstallBrowser;
  standalone: boolean;
};

export type InstallProbe = {
  userAgent: string;
  platformHint: string;
  maxTouchPoints: number;
  standalone: boolean;
};

export type InstallStepId =
  | "ios-open-safari"
  | "ios-share"
  | "ios-add-to-home"
  | "ios-confirm-add"
  | "ios-open-app"
  | "android-chrome-menu"
  | "android-install-app"
  | "android-samsung-menu"
  | "android-samsung-add-home"
  | "android-confirm-install"
  | "android-open-app";

export type InstallStep = {
  id: InstallStepId;
  title: string;
  description: string;
};

function detectPlatform(probe: InstallProbe): InstallPlatform {
  const platformHint = probe.platformHint.toLowerCase();
  const isIPadDesktopMode =
    (platformHint === "macos" || platformHint === "macintel") &&
    probe.maxTouchPoints > 1;
  if (
    /iPad|iPhone|iPod/i.test(probe.userAgent) ||
    isIPadDesktopMode
  ) {
    return "ios";
  }
  if (/Android/i.test(probe.userAgent) || platformHint === "android") {
    return "android";
  }
  return "desktop";
}

function detectBrowser(
  probe: InstallProbe,
  platform: InstallPlatform,
): InstallBrowser {
  const ua = probe.userAgent;
  if (platform === "ios") {
    const isOtherBrowser =
      /CriOS|FxiOS|EdgiOS|OPiOS|GSA|DuckDuckGo/i.test(ua);
    return /Safari/i.test(ua) && !isOtherBrowser ? "safari" : "other";
  }
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Chrome|Chromium|EdgA|OPR/i.test(ua)) return "chrome";
  return "other";
}

export function detectInstallContext(probe: InstallProbe): InstallContext {
  const platform = detectPlatform(probe);
  return {
    platform,
    browser: detectBrowser(probe, platform),
    standalone: probe.standalone,
  };
}

export function readInstallProbe(): InstallProbe | null {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return null;
  }
  const uaData = (
    navigator as Navigator & { userAgentData?: { platform?: string } }
  ).userAgentData;
  return {
    userAgent: navigator.userAgent,
    platformHint: uaData?.platform || navigator.platform || "",
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    standalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  };
}

export function shouldShowInstallTour(context: InstallContext): boolean {
  return context.platform !== "desktop" && !context.standalone;
}

const IOS_SHARE_STEPS: InstallStep[] = [
  {
    id: "ios-share",
    title: "Toque em Compartilhar",
    description:
      "Na barra do Safari, toque no ícone de compartilhar: um quadrado com uma seta para cima.",
  },
  {
    id: "ios-add-to-home",
    title: "Escolha Adicionar à Tela de Início",
    description:
      "Se a opção não aparecer, deslize a lista de ações para baixo até encontrá-la.",
  },
  {
    id: "ios-confirm-add",
    title: "Toque em Adicionar",
    description:
      "O ícone do Cântico passa a ficar na tela de início do seu iPhone ou iPad.",
  },
  {
    id: "ios-open-app",
    title: "Abra o Cântico pelo ícone",
    description:
      "O app abre em tela cheia, sem a barra do navegador. Depois, ative as notificações para receber os lembretes das escalas.",
  },
];

const ANDROID_CONFIRM_STEP: InstallStep = {
  id: "android-confirm-install",
  title: "Confirme em Instalar",
  description: "O Android adiciona o ícone do Cântico à tela inicial.",
};

const ANDROID_OPEN_STEP: InstallStep = {
  id: "android-open-app",
  title: "Abra o Cântico pelo ícone",
  description:
    "O app abre em tela cheia, sem a barra do navegador. Depois, ative as notificações para receber os lembretes das escalas.",
};

export function getInstallTourSteps(context: InstallContext): InstallStep[] {
  if (context.platform === "desktop") return [];

  if (context.platform === "ios") {
    if (context.browser === "safari") return IOS_SHARE_STEPS;
    return [
      {
        id: "ios-open-safari",
        title: "Abra o Cântico no Safari",
        description:
          "No iPhone e no iPad, o app só pode ser instalado pelo Safari. Copie o endereço e abra-o no Safari para seguir os próximos passos.",
      },
      ...IOS_SHARE_STEPS,
    ];
  }

  if (context.browser === "samsung") {
    return [
      {
        id: "android-samsung-menu",
        title: "Toque no menu do navegador",
        description:
          "No Samsung Internet, o menu fica no canto inferior direito, no ícone de três linhas.",
      },
      {
        id: "android-samsung-add-home",
        title: "Escolha Adicionar página à tela inicial",
        description:
          "Se aparecer Instalar aplicativo, também funciona: escolha essa opção.",
      },
      ANDROID_CONFIRM_STEP,
      ANDROID_OPEN_STEP,
    ];
  }

  return [
    {
      id: "android-chrome-menu",
      title: "Toque no menu do Chrome",
      description:
        "O menu fica no canto superior direito, no ícone de três pontos.",
    },
    {
      id: "android-install-app",
      title: "Escolha Instalar aplicativo",
      description:
        "Se a opção não aparecer, procure por Adicionar à tela inicial.",
    },
    ANDROID_CONFIRM_STEP,
    ANDROID_OPEN_STEP,
  ];
}
