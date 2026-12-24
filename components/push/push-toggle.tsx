"use client";

import { Bell, BellOff, BellRing } from "lucide-react";
import { useState } from "react";

import { ipmaAreaShortName, type District } from "@/data/districts";
import { useStoredValue, writeStorage } from "@/lib/hooks/external";
import { useI18n } from "@/lib/i18n/client";
import { chosenAreas, withAreas, type PushChoice } from "@/lib/push/choice";

import { Chip, ChipGroup } from "@/components/status/chip";
import { Section } from "@/components/status/section";
import {
  currentSubscription,
  parseChoice,
  PUBLIC_KEY,
  STORAGE_KEY,
  THRESHOLDS,
  usePushSupport,
} from "./browser";

/*
 * Notificações de avisos de um distrito (web push). Uma subscrição por
 * browser, com a lista de distritos e o limiar; nas ilhas, também com as
 * zonas do IPMA (ver lib/push/choice.ts), que se escolhem na página da região
 * ou vêm do concelho na página dele. A escolha fica também no
 * localStorage para a página saber o estado sem perguntar ao servidor.
 * Sem chave VAPID no build, ou num browser sem push, não aparece o botão.
 */

interface PushProps {
  district: District;
  /** Na página de um concelho: as áreas de aviso dele. Sem isto, escolhem-se as do distrito. */
  zone?: string[];
}

export function PushToggle({ district, zone }: PushProps) {
  const { t, locale } = useI18n();
  const support = usePushSupport();
  const choice = parseChoice(useStoredValue(STORAGE_KEY));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [denied, setDenied] = useState(false);
  const [testResult, setTestResult] = useState<"testSent" | "testWait" | "testFailed" | null>(null);

  // Notificação de teste para este browser (o servidor só envia a uma subscrição que já existe).
  const sendTest = async () => {
    setTestResult(null);
    try {
      const subscription = await currentSubscription(false);
      if (!subscription) throw new Error("Sem subscrição");
      const response = await fetch("/api/push/test", {
        method: "POST",
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      setTestResult(
        response.status === 204 ? "testSent" : response.status === 429 ? "testWait" : "testFailed",
      );
    } catch {
      setTestResult("testFailed");
    }
  };
  const current: PushChoice = {
    districts: choice?.districts ?? [],
    ...(choice?.areas ? { areas: choice.areas } : {}),
    min: choice?.min ?? "yellow",
    fires: choice?.fires ?? false,
    quakes: choice?.quakes ?? false,
  };
  // As áreas com avisos ligados neste distrito. Antes de ligar, as que se vão ligar.
  const chosen = chosenAreas(current, district.slug);
  const [picked, setPicked] = useState<string[]>(district.ipmaAreas);
  const on = zone ? zone.every((a) => chosen.includes(a)) : chosen.length > 0;
  const target = zone ?? (on ? chosen : picked);
  const place = t.inZone(district, target);

  if (!PUBLIC_KEY || support === null) return null;

  const save = async (next: PushChoice) => {
    setBusy(true);
    setError(false);
    try {
      if (next.districts.length === 0) {
        const subscription = await currentSubscription(false);
        if (subscription) {
          await fetch("/api/push", {
            method: "DELETE",
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
          await subscription.unsubscribe();
        }
        writeStorage(STORAGE_KEY, "");
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") {
        setDenied(true);
        return;
      }
      const subscription = await currentSubscription(true);
      if (!subscription) throw new Error("Sem subscrição");
      const response = await fetch("/api/push", {
        method: "POST",
        body: JSON.stringify({ subscription: subscription.toJSON(), ...next, locale }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      writeStorage(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  // Mudar uma opção: com alguma notificação ligada, guarda-se já; senão, fica para quando ligar.
  const change = (patch: Partial<PushChoice>) => {
    const next = { ...current, ...patch };
    if (next.districts.length === 0) writeStorage(STORAGE_KEY, JSON.stringify(next));
    else void save(next);
  };
  const toggle = () =>
    void save(
      withAreas(
        current,
        district.slug,
        on ? chosen.filter((a) => zone && !zone.includes(a)) : [...chosen, ...target],
      ),
    );
  // Tirar a última zona com as notificações ligadas é desligá-las.
  const toggleZone = (area: string) => {
    const next = target.includes(area) ? target.filter((a) => a !== area) : [...target, area];
    if (on) void save(withAreas(current, district.slug, next));
    else setPicked(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-base text-ink-2">{on ? t.push.on(place) : t.push.intro(place)}</p>
      {support === "no" ? (
        <p className="text-base">{t.push.unsupported}</p>
      ) : support === "denied" || denied ? (
        <p className="text-base">{t.push.denied}</p>
      ) : (
        <>
          {!zone && district.ipmaAreas.length > 1 ? (
            <div
              role="group"
              aria-label={t.push.zones}
              className="flex flex-wrap items-center gap-2"
            >
              <span className="mr-1 text-base text-ink-2">{t.push.zones}</span>
              {district.ipmaAreas.map((area) => (
                <Chip
                  key={area}
                  pressed={target.includes(area)}
                  disabled={busy}
                  onClick={() => toggleZone(area)}
                >
                  {ipmaAreaShortName(t.areaName(area))}
                </Chip>
              ))}
            </div>
          ) : null}
          <ChipGroup
            label={t.push.threshold}
            showLabel
            value={current.min}
            onChange={(level) => change({ min: level })}
            options={THRESHOLDS.map((level) => ({ value: level, label: t.levels[level] }))}
            disabled={busy}
          />
          <div
            role="group"
            aria-label={t.push.extras}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-base text-ink-2">{t.push.extras}</span>
            <Chip
              pressed={current.fires === true}
              disabled={busy}
              onClick={() => change({ fires: !current.fires })}
            >
              {t.push.extraFires}
            </Chip>
            <Chip
              pressed={current.quakes === true}
              disabled={busy}
              onClick={() => change({ quakes: !current.quakes })}
            >
              {t.push.extraQuakes}
            </Chip>
          </div>
          <p className="text-sm text-ink-2">{t.push.extrasNote}</p>
          <button
            type="button"
            disabled={busy || target.length === 0}
            aria-pressed={on}
            onClick={toggle}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-ink px-5 font-display text-base font-semibold text-bg disabled:opacity-60"
          >
            {on ? (
              <BellOff aria-hidden className="size-4" />
            ) : (
              <Bell aria-hidden className="size-4" />
            )}
            {busy ? t.push.working : on ? t.push.disable : t.push.enable}
          </button>
          {on ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendTest()}
              className="inline-flex min-h-11 items-center gap-2 self-start rounded-full glass-button px-5 font-display text-base font-semibold disabled:opacity-60"
            >
              <BellRing aria-hidden className="size-4" />
              {t.push.test}
            </button>
          ) : null}
          {testResult ? (
            <p role="status" className="text-base">
              {t.push[testResult]}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-base">
              {t.push.error}
            </p>
          ) : null}
        </>
      )}
      <p className="text-sm text-ink-2">{t.push.privacy}</p>
    </div>
  );
}

/** A secção "Notificações" da página de avisos de um distrito e da de um concelho (nada sem chave VAPID). */
export function PushSection({ district, zone }: PushProps) {
  const { t } = useI18n();
  if (!PUBLIC_KEY) return null;
  return (
    <Section id="notificacoes" title={t.push.heading} size="md">
      <PushToggle district={district} zone={zone} />
    </Section>
  );
}
