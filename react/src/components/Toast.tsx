// src/components/Toast.tsx
import { useEffect, useState } from "react";

export type ToastType = "ok" | "err" | "warn" | "info";

interface ToastMsg {
  text: string;
  type: ToastType;
  id: number;
}

const STYLES: Record<ToastType, string> = {
  ok: "bg-[rgba(46,204,138,0.13)]  border-[rgba(46,204,138,0.3)]  text-green2",
  err: "bg-[rgba(255,79,109,0.13)]  border-[rgba(255,79,109,0.3)]  text-red",
  warn: "bg-[rgba(255,186,61,0.13)]  border-[rgba(255,186,61,0.3)]  text-amber",
  info: "bg-[rgba(79,174,255,0.13)]  border-[rgba(79,174,255,0.3)]  text-blue",
};

let _setToast: ((t: ToastMsg) => void) | null = null;

// Fonction globale pour déclencher un toast depuis n'importe où
export function toast(text: string, type: ToastType = "info") {
  _setToast?.({ text, type, id: Date.now() });
}

export default function Toast() {
  const [msg, setMsg] = useState<ToastMsg | null>(null);

  useEffect(() => {
    _setToast = setMsg;
  }, []);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);

  if (!msg) return null;

  return (
    <div
      className={`fixed bottom-6 right-4 z-50 px-4 py-2 rounded
                     border text-xs font-semibold font-mono
                     animate-[slideUp_0.17s_ease]
                     ${STYLES[msg.type]}`}
      style={{ maxWidth: 280 }}
    >
      {msg.text}
    </div>
  );
}
