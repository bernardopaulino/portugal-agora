"use client";

import { useSyncExternalStore } from "react";

import type { PushChoice } from "@/lib/push/choice";

/*
 * O lado do browser das notificações: se as suporta, a subscrição no serviço
 * de push e a escolha guardada no localStorage. Os botões estão em push-toggle.tsx.
 */

export const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
export const STORAGE_KEY = "pa:push";
export const THRESHOLDS = ["yellow", "orange", "red"] as const;

const noop = () => () => {};
type Support = "yes" | "no" | "denied";
export function usePushSupport(): Support | null {
  return useSyncExternalStore(
    noop,
    (): Support => {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      )
        return "no";
      return Notification.permission === "denied" ? "denied" : "yes";
    },
    () => null,
  );
}

export function parseChoice(value: string | null): PushChoice | null {
  try {
    const c = value ? (JSON.parse(value) as PushChoice) : null;
    const valid =
      c &&
      Array.isArray(c.districts) &&
      (c.areas === undefined || Array.isArray(c.areas)) &&
      THRESHOLDS.includes(c.min);
    return valid ? c : null;
  } catch {
    return null;
  }
}

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Nem o service worker nem o serviço de push podem deixar o botão preso em "A tratar…". */
function withTimeout<T>(promise: Promise<T>, ms = 15_000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Tempo esgotado")), ms)),
  ]);
}

export async function currentSubscription(create: boolean): Promise<PushSubscription | null> {
  // Sem service worker registado (ex.: em desenvolvimento), "ready" nunca resolve.
  const registration = await withTimeout(navigator.serviceWorker.ready);
  const existing = await registration.pushManager.getSubscription();
  if (existing || !create || !PUBLIC_KEY) return existing;
  return withTimeout(
    registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(PUBLIC_KEY),
    }),
  );
}
