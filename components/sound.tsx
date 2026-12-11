"use client";
import {
  createContext,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import { command, errorText } from "@/lib/client";
const Sound = createContext({
  on: true,
  tone: (_kind?: "move" | "win" | "hit") => {
    void _kind;
  },
  toggle: () => {},
  error: "",
});
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("sz-sound-change", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("sz-sound-change", notify);
  };
}
export function SoundProvider({
  enabled,
  signed,
  children,
}: {
  enabled: boolean;
  signed: boolean;
  children: React.ReactNode;
}) {
  const guestOn = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("sz-sound") !== "off",
    () => true,
  );
  const [signedOn, setOn] = useState(enabled),
    [error, setError] = useState("");
  const context = useRef<AudioContext | null>(null),
    saving = useRef(false);
  const on = signed ? signedOn : guestOn;
  async function toggle() {
    if (saving.current) return;
    saving.current = true;
    const next = !on;
    setError("");
    try {
      if (signed) {
        setOn(next);
        await command({ action: "sound", enabled: next });
      } else {
        localStorage.setItem("sz-sound", next ? "on" : "off");
        window.dispatchEvent(new Event("sz-sound-change"));
      }
    } catch (e) {
      if (signed) setOn(!next);
      setError(errorText(e));
    } finally {
      saving.current = false;
    }
  }
  function tone(kind: "move" | "win" | "hit" = "move") {
    if (!on) return;
    try {
      const ctx = (context.current ??= new AudioContext());
      void ctx.resume().catch(() => {});
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.setValueAtTime(
        kind === "win" ? 680 : kind === "hit" ? 145 : 410,
        ctx.currentTime,
      );
      osc.frequency.exponentialRampToValueAtTime(
        kind === "win" ? 940 : 180,
        ctx.currentTime + 0.12,
      );
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {
      /* Audio is optional on devices without Web Audio. */
    }
  }
  return (
    <Sound.Provider value={{ on, tone, toggle, error }}>
      {children}
    </Sound.Provider>
  );
}
export const useSound = () => useContext(Sound);
export function SoundButton() {
  const s = useSound();
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label={s.on ? "Выключить звук" : "Включить звук"}
        aria-pressed={s.on}
        onClick={s.toggle}
      >
        {s.on ? <Volume2 /> : <VolumeX />}
      </button>
      {s.error && <small role="alert">{s.error}</small>}
    </>
  );
}
