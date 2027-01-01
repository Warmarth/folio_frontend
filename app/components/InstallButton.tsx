"use client";

import { useRef } from "react";
import { Download } from "lucide-react";
import { install, useInstall } from "@/lib/install";

/** Shown only where Folio can be installed and is not yet. */
export default function InstallButton({
  className,
  labelClassName,
  icon = false,
}: {
  className?: string;
  labelClassName?: string;
  icon?: boolean;
}) {
  const state = useInstall();
  const help = useRef<HTMLDialogElement>(null);
  if (state === "none") return null;

  return (
    <>
      <button
        type="button"
        title={labelClassName ? "Install app" : undefined}
        onClick={() =>
          state === "ready" ? void install() : help.current?.showModal()
        }
        className={className}
      >
        {icon && <Download size={18} />}
        <span className={labelClassName}>Install app</span>
      </button>
      <dialog
        ref={help}
        className="m-auto max-w-sm rounded-lg bg-surface p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 className="text-xl font-bold">Install Folio</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Open this site in Safari.</li>
          <li>Tap the Share button.</li>
          <li>Tap Add to Home Screen, then Add.</li>
        </ol>
        <form method="dialog" className="mt-5">
          <button className="btn btn-primary">Got it</button>
        </form>
      </dialog>
    </>
  );
}
