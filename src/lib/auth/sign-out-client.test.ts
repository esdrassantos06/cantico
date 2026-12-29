import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  removePushSubscriptionByEndpointAction: vi.fn(),
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: { signOut: mocks.signOut },
}));

vi.mock("@/app/notificacoes/actions", () => ({
  removePushSubscriptionByEndpointAction:
    mocks.removePushSubscriptionByEndpointAction,
}));

import { signOutAndRedirect } from "./sign-out-client";

describe("signOutAndRedirect", () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signOut.mockResolvedValue(undefined);
    vi.stubGlobal("window", { location: { replace } });
    vi.stubGlobal("navigator", {
      serviceWorker: {
        getRegistration: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("termina a sessão e faz navegação completa para o login", async () => {
    await signOutAndRedirect();

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("remove os rascunhos locais de avatar antes de sair", async () => {
    const values = new Map<string, string>([
      ["cantico:avatar-draft:user-1", "{}"],
      ["cantico-primeiros-passos-ignorados:user-1", "1"],
      ["cantico:tema", "dark"],
    ]);
    const localStorage = {
      get length() {
        return values.size;
      },
      key: (index: number) => Array.from(values.keys())[index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    vi.stubGlobal("window", { location: { replace }, localStorage });

    await signOutAndRedirect();

    expect(Array.from(values.keys())).toEqual(["cantico:tema"]);
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("remove a inscrição push antes de terminar a sessão", async () => {
    const endpoint = "https://push.example/abc";
    vi.stubGlobal("navigator", {
      serviceWorker: {
        getRegistration: vi.fn().mockResolvedValue({
          pushManager: {
            getSubscription: vi.fn().mockResolvedValue({ endpoint }),
          },
        }),
      },
    });

    await signOutAndRedirect();

    expect(mocks.removePushSubscriptionByEndpointAction).toHaveBeenCalledWith(
      endpoint,
    );
    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
