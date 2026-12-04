import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DEFAULT_SETTINGS, SETTING_FIELDS } from "./content";
import type { AdminData, AuditRow } from "./admin-types";
import { uuidShapeSchema } from "./id-validation";
import { phpAppthonRequest } from "./php-api.server";

const statusEnum = z.enum(["pending", "approved", "rejected"]);
const registrationDocumentRole = z.enum(["leader-photo", "leader-id", "partner-photo", "partner-id"]);
type ApiOk = { ok: boolean; error?: string };
type DocumentList = { documents: Array<{ role: "leader-photo" | "leader-id" | "partner-photo" | "partner-id"; label: string; available: boolean }> };
type FileUrl = { ok: true; url: string } | { ok: false; error: string };

export const registrationStatusInputSchema = z.object({ id: uuidShapeSchema, status: statusEnum });
export const registrationsStatusInputSchema = z.object({
  ids: z.array(uuidShapeSchema).min(1).max(100).refine((ids) => new Set(ids).size === ids.length, "Registration IDs must be unique."),
  status: statusEnum,
});

export const adminWhoAmI = createServerFn({ method: "GET" })
  .handler(() => phpAppthonRequest<{ isAdmin: boolean }>("/admin/whoami"));

export const getAdminData = createServerFn({ method: "GET" })
  .handler(async (): Promise<AdminData> => {
    const data = await phpAppthonRequest<AdminData>("/admin/data");
    return {
      registrations: data.registrations,
      projects: data.projects,
      emails: data.emails,
      announcements: data.announcements,
      settings: { ...DEFAULT_SETTINGS, ...data.settings },
      emailDelivery: data.emailDelivery,
    };
  });

export const getAuditLog = createServerFn({ method: "GET" })
  .handler(() => phpAppthonRequest<AuditRow[]>("/admin/audit"));

export const setRegistrationStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => registrationStatusInputSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/registration-status", "POST", data));

export const setRegistrationsStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => registrationsStatusInputSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/registrations-status", "POST", data));

export const getRegistrationDocuments = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ registrationId: uuidShapeSchema }).parse(d))
  .handler(({ data }) => phpAppthonRequest<DocumentList>("/admin/registration-documents", "POST", data));

export const getRegistrationDocumentUrl = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ registrationId: uuidShapeSchema, role: registrationDocumentRole }).parse(d))
  .handler(({ data }) => phpAppthonRequest<FileUrl>("/admin/registration-document-url", "POST", data));

export const setAttendance = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: uuidShapeSchema, who: z.enum(["leader", "partner"]), present: z.boolean().nullable() }).parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/attendance", "POST", data));

export const setProjectStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: uuidShapeSchema, status: statusEnum }).parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/project-status", "POST", data));

export const getProjectFileUrl = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ projectId: uuidShapeSchema, path: z.string().min(1).max(400) }).parse(d))
  .handler(({ data }) => phpAppthonRequest<FileUrl>("/admin/project-file-url", "POST", data));

const settingKeys = SETTING_FIELDS.map((field) => field.key) as [string, ...string[]];
export const saveSettingsInputSchema = z.object({
  values: z.partialRecord(z.enum(settingKeys), z.string().trim().max(500)),
});
export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => saveSettingsInputSchema.parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/settings", "POST", data));

export const saveAnnouncement = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({
    id: uuidShapeSchema.optional(),
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().max(4000),
    pinned: z.boolean(),
    published: z.boolean(),
  }).parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/announcements", "POST", data));

export const deleteAnnouncement = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: uuidShapeSchema }).parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>(`/admin/announcements/${data.id}`, "DELETE"));

export const retryEmail = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: uuidShapeSchema }).parse(d))
  .handler(({ data }) => phpAppthonRequest<ApiOk>("/admin/email/retry", "POST", data));

export const processEmailQueue = createServerFn({ method: "POST" })
  .handler(() => phpAppthonRequest<ApiOk & { processed?: number; sent?: number; failed?: number }>("/admin/email/process", "POST", {}));
