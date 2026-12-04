"use client";

import { useEffect, useRef } from "react";
import { signOut, useSession } from "next-auth/react";

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 1000;
const ACTIVITY_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  "mousemove",
  "keydown",
  "click",
  "scroll",
  "touchstart",
];

/**
 * Monitors user interaction in authenticated views and triggers automatic
 * sign-out after 30 minutes of inactivity.
 */
export function IdleTimeoutGuard() {
  const { status } = useSession();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const hasSignedOutRef = useRef<boolean>(false);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    hasSignedOutRef.current = false;
    lastActivityRef.current = Date.now();

    const clearTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const triggerSignOut = () => {
      if (hasSignedOutRef.current) {
        return;
      }
      hasSignedOutRef.current = true;
      clearTimer();
      void signOut({ callbackUrl: "/login" });
    };

    const scheduleTimeout = (delayMs: number) => {
      clearTimer();
      timerRef.current = setTimeout(triggerSignOut, Math.max(0, delayMs));
    };

    const handleActivity = () => {
      if (hasSignedOutRef.current) {
        return;
      }
      const now = Date.now();
      if (now - lastActivityRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }
      lastActivityRef.current = now;
      scheduleTimeout(IDLE_TIMEOUT_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible" || hasSignedOutRef.current) {
        return;
      }
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= IDLE_TIMEOUT_MS) {
        triggerSignOut();
      } else {
        scheduleTimeout(IDLE_TIMEOUT_MS - elapsed);
      }
    };

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    scheduleTimeout(IDLE_TIMEOUT_MS);

    return () => {
      clearTimer();
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [status]);

  return null;
}
