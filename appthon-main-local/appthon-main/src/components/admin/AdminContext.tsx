import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { AdminData, AuditRow, RegistrationDocumentRole, RegStatus } from "@/lib/admin-types";
import {
  deleteAnnouncement,
  getAdminData,
  getAuditLog,
  getProjectFileUrl,
  getRegistrationDocumentUrl,
  processEmailQueue,
  retryEmail,
  saveAnnouncement,
  saveSettings,
  setAttendance,
  setProjectStatus,
  setRegistrationStatus,
  setRegistrationsStatus,
} from "@/lib/admin-panel.functions";

type AnnouncementInput = {
  id?: string;
  title: string;
  body: string;
  pinned: boolean;
  published: boolean;
};

type Ctx = {
  email: string | null;
  data: AdminData | undefined;
  loading: boolean;
  error: boolean;
  audit: AuditRow[] | undefined;
  actions: {
    setRegStatus: (id: string, s: RegStatus) => Promise<void>;
    setRegStatuses: (ids: string[], s: RegStatus) => Promise<boolean>;
    setProjectStatus: (id: string, s: RegStatus) => Promise<void>;
    setAttendance: (
      id: string,
      who: "leader" | "partner",
      present: boolean | null,
    ) => Promise<void>;
    openFile: (projectId: string, path: string | null) => Promise<void>;
    openRegistrationDocument: (
      registrationId: string,
      role: RegistrationDocumentRole,
    ) => Promise<void>;
    saveSettings: (v: Record<string, string>) => Promise<void>;
    saveAnnouncement: (a: AnnouncementInput) => Promise<void>;
    deleteAnnouncement: (id: string) => Promise<void>;
    retryEmail: (id: string) => Promise<void>;
    processEmailQueue: () => Promise<void>;
  };
};
const AdminCtx = createContext<Ctx | null>(null);
export const useAdmin = () => {
  const c = useContext(AdminCtx);
  if (!c) throw new Error("useAdmin outside AdminProvider");
  return c;
};

const LIVE_KEY = ["admin", "data"];
const AUDIT_KEY = ["admin", "audit"];

export function AdminProvider({ email, children }: { email: string | null; children: ReactNode }) {
  const qc = useQueryClient();
  const fetchData = useServerFn(getAdminData);
  const fetchAudit = useServerFn(getAuditLog);
  const live = useQuery({ queryKey: LIVE_KEY, queryFn: () => fetchData() });
  const liveAudit = useQuery({ queryKey: AUDIT_KEY, queryFn: () => fetchAudit() });

  const fns = {
    reg: useServerFn(setRegistrationStatus),
    regs: useServerFn(setRegistrationsStatus),
    proj: useServerFn(setProjectStatus),
    file: useServerFn(getProjectFileUrl),
    registrationDocument: useServerFn(getRegistrationDocumentUrl),
    settings: useServerFn(saveSettings),
    ann: useServerFn(saveAnnouncement),
    delAnn: useServerFn(deleteAnnouncement),
    retry: useServerFn(retryEmail),
    process: useServerFn(processEmailQueue),
    att: useServerFn(setAttendance),
  };

  const runLive = async (fn: () => Promise<unknown>, ok: string): Promise<boolean> => {
    try {
      const r = (await fn()) as { ok?: boolean; error?: string } | undefined;
      if (r && r.ok === false) {
        toast.error(r.error ?? "That didn't work.");
        return false;
      }
      toast.success(ok);
      await Promise.all([
        qc.invalidateQueries({ queryKey: LIVE_KEY }),
        qc.invalidateQueries({ queryKey: AUDIT_KEY }),
        qc.invalidateQueries({ queryKey: ["settings"] }),
        qc.invalidateQueries({ queryKey: ["announcements"] }),
      ]);
      return true;
    } catch (e) {
      toast.error(
        e instanceof Error && e.message !== "Forbidden"
          ? e.message
          : "You don't have permission to do that.",
      );
      return false;
    }
  };

  const actions: Ctx["actions"] = {
    setRegStatus: async (id, status) => {
      await runLive(() => fns.reg({ data: { id, status } }), `Marked ${status}`);
    },
    setRegStatuses: (ids, status) =>
      runLive(() => fns.regs({ data: { ids, status } }), `Updated ${ids.length} registrations to ${status}`),
    setAttendance: async (id, who, present) => {
      const label =
        present == null ? "Attendance cleared" : present ? "Marked present" : "Marked absent";
      await runLive(() => fns.att({ data: { id, who, present } }), label);
    },
    setProjectStatus: async (id, status) => {
      await runLive(() => fns.proj({ data: { id, status } }), `Project marked ${status}`);
    },
    openFile: async (projectId, path) => {
      if (!path) {
        toast.info("This file is unavailable.");
        return;
      }
      const win = window.open("", "_blank");
      try {
        const r = await fns.file({ data: { projectId, path } });
        if (!r.ok) {
          win?.close();
          toast.error(r.error);
          return;
        }
        if (win) win.location.href = r.url;
        else window.location.href = r.url;
      } catch {
        win?.close();
        toast.error("This file is unavailable.");
      }
    },
    openRegistrationDocument: async (registrationId, role) => {
      const win = window.open("", "_blank");
      try {
        const r = await fns.registrationDocument({ data: { registrationId, role } });
        if (!r.ok) {
          win?.close();
          toast.error(r.error);
          return;
        }
        if (win) win.location.href = r.url;
        else toast.error("Allow pop-ups to open this document.");
      } catch (e) {
        win?.close();
        toast.error(
          e instanceof Error && e.message !== "Forbidden"
            ? e.message
            : "You don't have permission to open this document.",
        );
      }
    },
    saveSettings: async (values) => {
      await runLive(
        () => fns.settings({ data: { values } }),
        "Saved — the public site now shows these details",
      );
    },
    saveAnnouncement: async (announcement) => {
      await runLive(() => fns.ann({ data: announcement }), "Announcement saved");
    },
    deleteAnnouncement: async (id) => {
      await runLive(() => fns.delAnn({ data: { id } }), "Announcement deleted");
    },
    retryEmail: async (id) => {
      await runLive(() => fns.retry({ data: { id } }), "Email queued for the next worker run");
    },
    processEmailQueue: async () => {
      await runLive(() => fns.process(), "Queued email worker completed");
    },
  };

  const value: Ctx = {
    email,
    data: live.data,
    loading: live.isPending,
    error: live.isError,
    audit: liveAudit.data,
    actions,
  };

  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>;
}
