"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** A password box with a button to show or hide what was typed. */
export default function PasswordInput(
  props: Omit<React.ComponentProps<"input">, "type" | "className">,
) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <span className="relative block">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className="input pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-md text-muted hover:text-ink"
      >
        <Icon size={20} />
      </button>
    </span>
  );
}
