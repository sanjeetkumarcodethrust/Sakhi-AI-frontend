"use client";

import { useEffect, useState } from "react";
import { learningApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export function useLearningBookmarks() {
  const token = useAuthStore(state => state.token);
  const [saved, setSaved] = useState<Set<string> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setSaved(null);
    setFailed(false);
    if (!token) return;
    async function load(auth: string) {
      const ids = new Set<string>();
      for (let page = 1; active; page++) {
        const result = await learningApi.bookmarks(auth, page);
        for (const item of result.items) ids.add(item.id);
        if (result.items.length < result.page_size) break;
      }
      if (active) setSaved(ids);
    }
    void load(token).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [token]);

  return { saved, failed };
}
