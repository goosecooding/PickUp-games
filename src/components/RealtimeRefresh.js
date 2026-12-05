"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

/**
 * Re-renders the current server page when registrations change, so a
 * server-rendered list never goes stale while you look at it.
 * Renders nothing.
 */
export function RealtimeRefresh({ channelName }) {
  const router = useRouter();

  useEffect(() => {
    const channel = supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "registrations" }, () => router.refresh())
      .subscribe();

    const onVisible = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [channelName, router]);

  return null;
}
