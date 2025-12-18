"use client";

import { useEffect, useState } from "react";

function parseHashParams(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");
  const type = params.get("type"); // "invite" | "recovery" | etc.
  return { access_token, refresh_token, type };
}

export function InviteAuthHandler() {
  const [handled, setHandled] = useState(false);

  useEffect(() => {
    if (handled) return;
    const { access_token, refresh_token, type } = parseHashParams(window.location.hash || "");
    if (!access_token || !refresh_token) return;

    const finish = async () => {
      // React StrictMode can mount/unmount twice in dev; dedupe handling per token.
      const tokenKey = `tf_authlink_handled_${type ?? "unknown"}_${access_token.slice(0, 16)}`;
      if (window.sessionStorage.getItem(tokenKey) === "1") {
        return;
      }
      window.sessionStorage.setItem(tokenKey, "1");

      // Clean hash from URL early so refresh/back doesn't reprocess tokens.
      const url = new URL(window.location.href);
      url.hash = "";
      window.history.replaceState({}, "", url.toString());

      await fetch("/api/auth/set-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token, refresh_token }),
      });

      // Ask server where to send the user (respects memberships/roles).
      let next = "/profile";
      try {
        const res = await fetch("/api/auth/next-route", { method: "GET" });
        if (res.ok) {
          const data = await res.json();
          if (data?.nextRoute) next = data.nextRoute as string;
        }
      } catch {
        // ignore
      }

      const target =
        type === "recovery"
          ? `/auth/reset-password?recovery=1&next=${encodeURIComponent(next)}`
          : `/profile?invite=1&next=${encodeURIComponent(next)}`;
      window.location.href = target;
    };

    finish().finally(() => setHandled(true));
  }, [handled]);

  return null;
}
