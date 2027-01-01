"use client";

import { useSyncExternalStore } from "react";

// What Chrome, Edge and Android browsers send when the site can be installed.
interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

export type InstallState = "none" | "ready" | "iphone";

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

// iPhones and iPads can install it too, but only by hand. An iPad says that it is a Mac.
const isApple = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

let offer: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // the button asks instead
    offer = event as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    installed = true;
    notify();
  });
}

function getState(): InstallState {
  if (installed || standalone()) return "none";
  if (offer) return "ready";
  return isApple() ? "iphone" : "none";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useInstall = () =>
  useSyncExternalStore(subscribe, getState, () => "none" as const);

export async function install() {
  const current = offer;
  offer = null; // an offer works once; the browser sends another if it is declined
  notify();
  await current?.prompt();
}
