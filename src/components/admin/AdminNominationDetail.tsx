"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { NominationStatus, NominatorRelationship } from "@prisma/client";

export type AdminNominationDetailProps = {
  nomination: {
    id: string;
    status: NominationStatus;
    fullName: string;
    region: string | null;
    town: string;
    phone: string | null;
    email: string | null;
    languages: string | null;
    photoUrl: string | null;
    organization: string | null;
    whatSheDoes: string;
    whoBenefits: string | null;
    beneficiariesApprox: string | null;
    yearsActive: string | null;
    jobsOrIncomeCreated: string | null;
    whyHer: string;
    specificAchievement: string | null;
    mediaLinks: string | null;
    socialOrWebsite: string | null;
    adminNotes: string | null;
    consentAt: string | null;
    consentToken: string | null;
    createdAt: string;
    nominatorName: string;
    nominatorContact: string;
    relationship: NominatorRelationship;
    country: { name: string };
    categories: { category: { nameEn: string } }[];
    nominee: { id: string; slug: string; published: boolean } | null;
  };
};

const STATUSES: NominationStatus[] = [
  "new",
  "shortlisted",
  "consent_pending",
  "verified",
  "rejected",
];

export function AdminNominationDetail({ nomination: initial }: AdminNominationDetailProps) {
  const t = useTranslations("admin");
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState(initial.status);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [consentUrl, setConsentUrl] = useState<string | null>(null);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function patch(body: Record<string, unknown>) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/nominations/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? t("errorGeneric"));
        return;
      }
      if (data.nomination) {
        setForm((prev) => ({
          ...prev,
          ...data.nomination,
          consentAt: data.nomination.consentAt
            ? new Date(data.nomination.consentAt).toISOString()
            : prev.consentAt,
          createdAt: prev.createdAt,
          country: prev.country,
          categories: prev.categories,
          nominee: data.nomination.nominee ?? prev.nominee,
        }));
        setStatus(data.nomination.status);
      }
      if (data.consent?.consentUrl) setConsentUrl(data.consent.consentUrl);
      setMessage(t("saved"));
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function saveFields() {
    await patch({
      adminNotes: form.adminNotes,
      status,
      fullName: form.fullName,
      region: form.region,
      town: form.town,
      phone: form.phone,
      email: form.email ?? "",
      languages: form.languages,
      photoUrl: form.photoUrl ?? "",
      organization: form.organization,
      whatSheDoes: form.whatSheDoes,
      whoBenefits: form.whoBenefits,
      beneficiariesApprox: form.beneficiariesApprox,
      yearsActive: form.yearsActive,
      jobsOrIncomeCreated: form.jobsOrIncomeCreated,
      whyHer: form.whyHer,
      specificAchievement: form.specificAchievement,
      mediaLinks: form.mediaLinks,
      socialOrWebsite: form.socialOrWebsite,
    });
  }

  async function requestConsent() {
    await patch({ requestConsent: true, status: "consent_pending" });
  }

  async function createNominee() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/nominations/${form.id}/create-nominee`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? t("errorGeneric"));
        return;
      }
      setForm((prev) => ({
        ...prev,
        nominee: {
          id: data.nominee.id,
          slug: data.nominee.slug,
          published: data.nominee.published,
        },
      }));
      setMessage(t("nomineeCreated"));
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(published: boolean) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/nominations/${form.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? t("errorGeneric"));
        return;
      }
      setForm((prev) =>
        prev.nominee
          ? {
              ...prev,
              nominee: { ...prev.nominee, published: data.nominee.published },
            }
          : prev,
      );
      setMessage(published ? t("publishedOn") : t("publishedOff"));
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const canCreateNominee =
    form.status === "verified" && form.consentAt && !form.nominee;
  const canPublish =
    form.status === "verified" && form.consentAt && form.nominee;

  return (
    <div>
      <p className="mb-4">
        <Link href="/admin/nominations" className="text-sm font-semibold">
          ← {t("backToQueue")}
        </Link>
      </p>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="mt-0 text-3xl text-[var(--forest)]">{form.fullName}</h1>
          <p className="text-sm text-[color-mix(in_srgb,var(--earth)_65%,transparent)]">
            {form.country.name} · {t(`status_${form.status}`)} ·{" "}
            {form.categories.map((c) => c.category.nameEn).join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`rounded border px-3 py-1 text-sm font-semibold ${
                status === s
                  ? "border-[var(--forest)] bg-[var(--forest)] text-white"
                  : "border-[var(--sand)] bg-white"
              }`}
              onClick={() => setStatus(s)}
            >
              {t(`status_${s}`)}
            </button>
          ))}
        </div>
      </div>

      {message ? (
        <p
          className="mb-4 rounded border border-[var(--sand)] bg-[color-mix(in_srgb,var(--sand)_40%,white)] px-3 py-2 text-sm"
          role="status"
        >
          {message}
        </p>
      ) : null}

      {consentUrl ? (
        <p className="mb-4 text-sm">
          <span className="font-semibold">{t("consentLink")}:</span>{" "}
          <a href={consentUrl} className="break-all">
            {consentUrl}
          </a>
        </p>
      ) : null}

      <section className="mb-6 rounded-lg border border-[var(--sand)] bg-white p-4">
        <h2 className="mt-0 text-xl">{t("nominator")}</h2>
        <p className="m-0 text-sm">
          {form.nominatorName} · {form.nominatorContact} · {form.relationship}
        </p>
      </section>

      <section className="mb-6 grid gap-4 md:grid-cols-2">
        <EditableField label={t("field_fullName")} value={form.fullName} onChange={(v) => setField("fullName", v)} />
        <EditableField label={t("field_town")} value={form.town} onChange={(v) => setField("town", v)} />
        <EditableField label={t("field_region")} value={form.region ?? ""} onChange={(v) => setField("region", v || null)} />
        <EditableField label={t("field_email")} value={form.email ?? ""} onChange={(v) => setField("email", v || null)} />
        <EditableField label={t("field_phone")} value={form.phone ?? ""} onChange={(v) => setField("phone", v || null)} />
        <EditableField label={t("field_organization")} value={form.organization ?? ""} onChange={(v) => setField("organization", v || null)} />
        <EditableField label={t("field_languages")} value={form.languages ?? ""} onChange={(v) => setField("languages", v || null)} />
        <EditableField label={t("field_photoUrl")} value={form.photoUrl ?? ""} onChange={(v) => setField("photoUrl", v || null)} />
        <EditableField label={t("field_social")} value={form.socialOrWebsite ?? ""} onChange={(v) => setField("socialOrWebsite", v || null)} className="md:col-span-2" />
        <EditableArea label={t("field_whatSheDoes")} value={form.whatSheDoes} onChange={(v) => setField("whatSheDoes", v)} className="md:col-span-2" />
        <EditableArea label={t("field_whyHer")} value={form.whyHer} onChange={(v) => setField("whyHer", v)} className="md:col-span-2" />
        <EditableArea label={t("field_whoBenefits")} value={form.whoBenefits ?? ""} onChange={(v) => setField("whoBenefits", v || null)} className="md:col-span-2" />
        <EditableArea label={t("field_achievement")} value={form.specificAchievement ?? ""} onChange={(v) => setField("specificAchievement", v || null)} className="md:col-span-2" />
        <EditableArea label={t("field_media")} value={form.mediaLinks ?? ""} onChange={(v) => setField("mediaLinks", v || null)} className="md:col-span-2" />
      </section>

      <div className="field">
        <label htmlFor="admin-notes">{t("notes")}</label>
        <textarea
          id="admin-notes"
          value={form.adminNotes ?? ""}
          onChange={(e) => setField("adminNotes", e.target.value || null)}
        />
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveFields()}>
          {t("save")}
        </button>
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => void requestConsent()}>
          {t("requestConsent")}
        </button>
        {canCreateNominee ? (
          <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => void createNominee()}>
            {t("createNominee")}
          </button>
        ) : null}
        {canPublish && form.nominee ? (
          <button
            type="button"
            className="btn btn-hibiscus"
            disabled={saving}
            onClick={() => void togglePublish(!form.nominee!.published)}
          >
            {form.nominee.published ? t("unpublish") : t("publish")}
          </button>
        ) : null}
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold">{t("consentAt")}</dt>
          <dd>{form.consentAt ? new Date(form.consentAt).toLocaleString() : "—"}</dd>
        </div>
        <div>
          <dt className="font-semibold">{t("nomineeProfile")}</dt>
          <dd>
            {form.nominee
              ? `${form.nominee.slug} (${form.nominee.published ? t("publishedLabel") : t("unpublishedLabel")})`
              : "—"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function EditableField({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={`field mb-0 ${className}`}>
      <label>{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function EditableArea({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={`field mb-0 ${className}`}>
      <label>{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={4} />
    </div>
  );
}