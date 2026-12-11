"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { command, errorText } from "@/lib/client";
import { art, byId } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Art } from "@/components/art";
import { useSound } from "@/components/sound";

export function RefreshAt({ at }: { at: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setTimeout(
      () => router.refresh(),
      Math.max(250, Date.parse(at) - Date.now() + 250),
    );
    return () => window.clearTimeout(timer);
  }, [router, at]);
  return null;
}

type Receipt = { message: string; item?: string };
export function Action({
  data,
  children,
  disabled = false,
  variant = "primary",
}: {
  data: object;
  children: ReactNode;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const router = useRouter();
  const { tone } = useSound();
  const reduced = useReducedMotion();
  const [saving, setSaving] = useState(false),
    [pending, transition] = useTransition(),
    [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const locked = useRef(false);
  async function run() {
    if (locked.current || saving || pending || disabled) return;
    locked.current = true;
    setSaving(true);
    setError("");
    setReceipt(null);
    try {
      const reply = await command<Receipt>(data);
      setReceipt(reply);
      tone("win");
      transition(() => router.refresh());
    } catch (e) {
      setError(errorText(e));
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }
  const item = receipt?.item && byId[receipt.item];
  return (
    <div className="collect-action">
      <Button
        type="button"
        variant={variant}
        disabled={disabled || saving || pending}
        onClick={run}
      >
        {(saving || pending) && <LoaderCircle className="spin" />}
        {children}
      </Button>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {receipt && (
        <motion.div
          className="claim-receipt"
          role="status"
          initial={{ opacity: 0, y: reduced ? 0 : 4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {item ? (
            <Art src={art(item)} className="receipt-art" />
          ) : (
            <Check size={16} />
          )}
          <span>{receipt.message}</span>
        </motion.div>
      )}
    </div>
  );
}
