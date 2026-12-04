import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { DEFAULT_SETTINGS, type Settings } from "./content";
import { phpAppthonRequest } from "./php-api.server";

const getSettings = createServerFn({ method: "GET" })
  .handler(async () => (await phpAppthonRequest<{ settings: Record<string, string> }>("/public/settings")).settings);

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<Settings> => {
    return { ...DEFAULT_SETTINGS, ...await getSettings() };
  },
  staleTime: 60_000,
});

export type Announcement = { id: string; title: string; body: string; pinned: boolean; created_at: string };

const getAnnouncements = createServerFn({ method: "GET" })
  .handler(async () => (await phpAppthonRequest<{ items: Announcement[] }>("/public/announcements")).items);

export const announcementsQuery = queryOptions({
  queryKey: ["announcements", "public"],
  queryFn: () => getAnnouncements(),
  staleTime: 30_000,
});
