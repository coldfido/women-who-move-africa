"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DRAFT_STORAGE_KEY,
  nominatorRelationships,
  type NominationPayload,
} from "@/lib/nomination-schema";
import { TurnstileWidget } from "@/components/turnstile/TurnstileWidget";

const TOTAL_STEPS = 4;

export type CountryOption = { id: string; name: string };
export type CategoryOption = {
  id: string;
  slug: string;
  nameEn: string;
  nameFr: string | null;
};

type FormDraft = {
  step: number;
  fullName: string;
  countryId: string;
  region: string;
  town: string;
  phone: string;
  email: string;
  languages: string;
  photoUrl: string;
  organization: string;
  whatSheDoes: string;
  categoryIds: string[];
  whoBenefits: string;
  yearsActive: string;
  jobsOrIncomeCreated: string;
  whyHer: string;
  specificAchievement: string;
  mediaLinks: string;
  socialOrWebsite: string;
  voucherName: string;
  voucherContact: string;
  nominatorName: string;
  nominatorContact: string;
  relationship: (typeof nominatorRelationships)[number] | "";
  howHeard: string;
  ambassadorCode: string;
  confirmTrue: boolean;
  agreePrivacy: boolean;
  website: string;
};

const emptyDraft = (): FormDraft => ({
  step: 1,
  fullName: "",
  countryId: "",
  region: "",
  town: "",
  phone: "",
  email: "",
  languages: "",
  photoUrl: "",
  organization: "",
  whatSheDoes: "",
  categoryIds: [],
  whoBenefits: "",
  yearsActive: "",
  jobsOrIncomeCreated: "",
  whyHer: "",
  specificAchievement: "",
  mediaLinks: "",
  socialOrWebsite: "",
  voucherName: "",
  voucherContact: "",
  nominatorName: "",
  nominatorContact: "",
  relationship: "",
  howHeard: "",
  ambassadorCode: "",
  confirmTrue: false,
  agreePrivacy: false,
  website: "",
});

function readDraft(): FormDraft {
  if (typeof window === "undefined") return emptyDraft();
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return emptyDraft();
    const parsed = JSON.parse(raw) as Partial<FormDraft>;
    return {
      ...emptyDraft(),
      ...parsed,
      categoryIds: Array.isArray(parsed.categoryIds) ? parsed.categoryIds : [],
      step:
        typeof parsed.step === "number" && parsed.step >= 1 && parsed.step <= TOTAL_STEPS
          ? parsed.step
          : 1,
    };
  } catch {
    return emptyDraft();
  }
}

type NominationFormProps = {
  countries: CountryOption[];
  categories: CategoryOption[];
  locale: string;
};

export function NominationForm({ countries, categories, locale }: NominationFormProps) {
  const t = useTranslations("nominate");
  const [draft, setDraft] = useState<FormDraft>(emptyDraft);
  const [hydrated, setHydrated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoSkipNotice, setPhotoSkipNotice] = useState(false);
  const [draftNotice, setDraftNotice] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  useEffect(() => {
    setDraft(readDraft());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      const { website: _w, ...toSave } = draft;
      void _w;
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(toSave));
      setDraftNotice(true);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);

  useEffect(() => {
    if (!draftNotice) return;
    const hide = window.setTimeout(() => setDraftNotice(false), 2500);
    return () => window.clearTimeout(hide);
  }, [draftNotice]);

  const set = useCallback(<K extends keyof FormDraft>(key: K, value: FormDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }, []);

  const categoryLabel = useCallback(
    (cat: CategoryOption) => (locale === "fr" && cat.nameFr ? cat.nameFr : cat.nameEn),
    [locale],
  );

  const progressPct = useMemo(
    () => Math.round((draft.step / TOTAL_STEPS) * 100),
    [draft.step],
  );

  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};
    const req = t("errors.required");

    if (step === 1) {
      if (!draft.fullName.trim()) errors.fullName = req;
      if (!draft.countryId) errors.countryId = req;
      if (!draft.town.trim()) errors.town = req;
      if (draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
        errors.email = req;
      }
    }
    if (step === 2) {
      if (!draft.whatSheDoes.trim()) errors.whatSheDoes = req;
    }
    if (step === 3) {
      if (!draft.whyHer.trim()) errors.whyHer = req;
    }
    if (step === 4) {
      if (!draft.nominatorName.trim()) errors.nominatorName = req;
      if (!draft.nominatorContact.trim()) errors.nominatorContact = req;
      if (!draft.relationship) errors.relationship = req;
      if (!draft.confirmTrue) errors.confirmTrue = req;
      if (!draft.agreePrivacy) errors.agreePrivacy = req;
      if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
        errors.turnstile = t("errors.captcha");
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const goNext = () => {
    if (!validateStep(draft.step)) return;
    if (draft.step < TOTAL_STEPS) {
      setDraft((prev) => ({ ...prev, step: prev.step + 1 }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const goBack = () => {
    if (draft.step > 1) {
      setDraft((prev) => ({ ...prev, step: prev.step - 1 }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleCategory = (id: string) => {
    setDraft((prev) => {
      const has = prev.categoryIds.includes(id);
      return {
        ...prev,
        categoryIds: has
          ? prev.categoryIds.filter((c) => c !== id)
          : [...prev.categoryIds, id],
      };
    });
  };

  const onPhotoChange = async (file: File | null) => {
    if (!file) return;
    setPhotoSkipNotice(false);
    setPhotoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      if (res.status === 503) {
        setPhotoSkipNotice(true);
        return;
      }
      if (!res.ok) {
        setSubmitError(t("errors.generic"));
        return;
      }
      const data = (await res.json()) as { url?: string };
      if (data.url) set("photoUrl", data.url);
    } catch {
      setSubmitError(t("errors.generic"));
    } finally {
      setPhotoUploading(false);
    }
  };

  const buildPayload = (): NominationPayload => ({
    fullName: draft.fullName.trim(),
    countryId: draft.countryId,
    region: draft.region.trim() || null,
    town: draft.town.trim(),
    phone: draft.phone.trim() || null,
    email: draft.email.trim() || null,
    languages: draft.languages.trim() || null,
    photoUrl: draft.photoUrl.trim() || null,
    organization: draft.organization.trim() || null,
    whatSheDoes: draft.whatSheDoes.trim(),
    categoryIds: draft.categoryIds,
    whoBenefits: draft.whoBenefits.trim() || null,
    yearsActive: draft.yearsActive.trim() || null,
    jobsOrIncomeCreated: draft.jobsOrIncomeCreated.trim() || null,
    whyHer: draft.whyHer.trim(),
    specificAchievement: draft.specificAchievement.trim() || null,
    mediaLinks: draft.mediaLinks.trim() || null,
    socialOrWebsite: draft.socialOrWebsite.trim() || null,
    voucherName: draft.voucherName.trim() || null,
    voucherContact: draft.voucherContact.trim() || null,
    nominatorName: draft.nominatorName.trim(),
    nominatorContact: draft.nominatorContact.trim(),
    relationship: draft.relationship as (typeof nominatorRelationships)[number],
    howHeard: draft.howHeard.trim() || null,
    ambassadorCode: draft.ambassadorCode.trim() || null,
    confirmTrue: true,
    agreePrivacy: true,
    website: draft.website || null,
    turnstileToken,
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(4)) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/nominations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        ok?: boolean;
      };
      if (res.status === 429 || data.error === "rate_limited") {
        setSubmitError(t("errors.rateLimited"));
        return;
      }
      if (data.error === "captcha") {
        setFieldErrors({ turnstile: t("errors.captcha") });
        return;
      }
      if (!res.ok) {
        setSubmitError(t("errors.generic"));
        return;
      }
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setDone(true);
    } catch {
      setSubmitError(t("errors.generic"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-earth/70" aria-busy="true">
        …
      </div>
    );
  }

  if (done) {
    return (
      <article className="mx-auto max-w-xl px-4 py-10">
        <h1 className="font-display text-3xl text-earth">{t("thanksTitle")}</h1>
        <p className="mt-4 text-earth/90">{t("thanksBody", { name: draft.fullName.trim() })}</p>
      </article>
    );
  }

  const stepTitle = (n: number) => {
    const key = `step${n}` as "step1" | "step2" | "step3" | "step4";
    return t(key);
  };

  const err = (name: string) =>
    fieldErrors[name] ? (
      <p className="m-0 text-sm text-terracotta" role="alert">
        {fieldErrors[name]}
      </p>
    ) : null;

  return (
    <form className="mx-auto max-w-xl px-4 py-8 pb-16" onSubmit={onSubmit} noValidate>
      <p className="m-0 text-sm font-semibold text-forest" aria-live="polite">
        {t("progress", { current: draft.step, total: TOTAL_STEPS })}
      </p>
      <div className="progress-track mt-2" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>
      <h2 className="font-display mt-6 text-2xl text-earth">{stepTitle(draft.step)}</h2>
      {draftNotice ? (
        <p className="mt-2 text-sm text-forest/80" aria-live="polite">
          {t("savingDraft")}
        </p>
      ) : null}

      {draft.step === 1 ? (
        <div className="mt-6">
          <div className="field">
            <label htmlFor="fullName">{t("fields.fullName")} *</label>
            <input
              id="fullName"
              name="fullName"
              autoComplete="name"
              required
              value={draft.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
            {err("fullName")}
          </div>
          <div className="field">
            <label htmlFor="countryId">{t("fields.country")} *</label>
            <select
              id="countryId"
              name="countryId"
              required
              value={draft.countryId}
              onChange={(e) => set("countryId", e.target.value)}
            >
              <option value="">—</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {err("countryId")}
          </div>
          <div className="field">
            <label htmlFor="region">{t("fields.region")}</label>
            <input
              id="region"
              name="region"
              value={draft.region}
              onChange={(e) => set("region", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="town">{t("fields.town")} *</label>
            <input
              id="town"
              name="town"
              required
              value={draft.town}
              onChange={(e) => set("town", e.target.value)}
            />
            {err("town")}
          </div>
          <div className="field">
            <label htmlFor="phone">{t("fields.phone")}</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="email">{t("fields.email")}</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
            />
            {err("email")}
          </div>
          <div className="field">
            <label htmlFor="languages">{t("fields.languages")}</label>
            <input
              id="languages"
              name="languages"
              value={draft.languages}
              onChange={(e) => set("languages", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="photo">{t("fields.photo")}</label>
            <input
              id="photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={photoUploading}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                void onPhotoChange(f);
              }}
            />
            {photoUploading ? (
              <p className="m-0 text-sm text-forest">…</p>
            ) : null}
            {draft.photoUrl ? (
              <p className="m-0 text-sm text-forest break-all">{draft.photoUrl}</p>
            ) : null}
            {photoSkipNotice ? (
              <p className="m-0 text-sm text-earth/80">
                {t("fields.photo")} — upload unavailable; continue without.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {draft.step === 2 ? (
        <div className="mt-6">
          <div className="field">
            <label htmlFor="organization">{t("fields.organization")}</label>
            <input
              id="organization"
              name="organization"
              value={draft.organization}
              onChange={(e) => set("organization", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="whatSheDoes">{t("fields.whatSheDoes")} *</label>
            <textarea
              id="whatSheDoes"
              name="whatSheDoes"
              required
              rows={5}
              value={draft.whatSheDoes}
              onChange={(e) => set("whatSheDoes", e.target.value)}
            />
            {err("whatSheDoes")}
          </div>
          <fieldset className="field border-0 p-0 m-0 mb-4">
            <legend className="font-semibold text-[0.95rem] mb-2">{t("fields.categories")}</legend>
            <div className="flex flex-col gap-2">
              {categories.map((cat) => (
                <label key={cat.id} className="flex items-start gap-2 font-normal cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1.5 min-h-0 h-5 w-5 shrink-0"
                    checked={draft.categoryIds.includes(cat.id)}
                    onChange={() => toggleCategory(cat.id)}
                  />
                  <span>{categoryLabel(cat)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="whoBenefits">{t("fields.whoBenefits")}</label>
            <textarea
              id="whoBenefits"
              name="whoBenefits"
              rows={3}
              value={draft.whoBenefits}
              onChange={(e) => set("whoBenefits", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="yearsActive">{t("fields.yearsActive")}</label>
            <input
              id="yearsActive"
              name="yearsActive"
              value={draft.yearsActive}
              onChange={(e) => set("yearsActive", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="jobsOrIncomeCreated">{t("fields.jobsOrIncome")}</label>
            <input
              id="jobsOrIncomeCreated"
              name="jobsOrIncomeCreated"
              value={draft.jobsOrIncomeCreated}
              onChange={(e) => set("jobsOrIncomeCreated", e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {draft.step === 3 ? (
        <div className="mt-6">
          <div className="field">
            <label htmlFor="whyHer">{t("fields.whyHer")} *</label>
            <textarea
              id="whyHer"
              name="whyHer"
              required
              rows={6}
              value={draft.whyHer}
              onChange={(e) => set("whyHer", e.target.value)}
            />
            {err("whyHer")}
          </div>
          <div className="field">
            <label htmlFor="specificAchievement">{t("fields.achievement")}</label>
            <textarea
              id="specificAchievement"
              name="specificAchievement"
              rows={4}
              value={draft.specificAchievement}
              onChange={(e) => set("specificAchievement", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="mediaLinks">{t("fields.mediaLinks")}</label>
            <textarea
              id="mediaLinks"
              name="mediaLinks"
              rows={2}
              value={draft.mediaLinks}
              onChange={(e) => set("mediaLinks", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="socialOrWebsite">{t("fields.social")}</label>
            <input
              id="socialOrWebsite"
              name="socialOrWebsite"
              value={draft.socialOrWebsite}
              onChange={(e) => set("socialOrWebsite", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="voucherName">{t("fields.voucherName")}</label>
            <input
              id="voucherName"
              name="voucherName"
              value={draft.voucherName}
              onChange={(e) => set("voucherName", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="voucherContact">{t("fields.voucherContact")}</label>
            <input
              id="voucherContact"
              name="voucherContact"
              value={draft.voucherContact}
              onChange={(e) => set("voucherContact", e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {draft.step === 4 ? (
        <div className="mt-6">
          <div className="field">
            <label htmlFor="nominatorName">{t("fields.nominatorName")} *</label>
            <input
              id="nominatorName"
              name="nominatorName"
              autoComplete="name"
              required
              value={draft.nominatorName}
              onChange={(e) => set("nominatorName", e.target.value)}
            />
            {err("nominatorName")}
          </div>
          <div className="field">
            <label htmlFor="nominatorContact">{t("fields.nominatorContact")} *</label>
            <input
              id="nominatorContact"
              name="nominatorContact"
              autoComplete="email"
              required
              value={draft.nominatorContact}
              onChange={(e) => set("nominatorContact", e.target.value)}
            />
            {err("nominatorContact")}
          </div>
          <div className="field">
            <label htmlFor="relationship">{t("fields.relationship")} *</label>
            <select
              id="relationship"
              name="relationship"
              required
              value={draft.relationship}
              onChange={(e) =>
                set("relationship", e.target.value as FormDraft["relationship"])
              }
            >
              <option value="">—</option>
              {nominatorRelationships.map((rel) => (
                <option key={rel} value={rel}>
                  {t(`relationship.${rel}`)}
                </option>
              ))}
            </select>
            {err("relationship")}
          </div>
          <div className="field">
            <label htmlFor="howHeard">{t("fields.howHeard")}</label>
            <input
              id="howHeard"
              name="howHeard"
              value={draft.howHeard}
              onChange={(e) => set("howHeard", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ambassadorCode">{t("fields.ambassadorCode")}</label>
            <input
              id="ambassadorCode"
              name="ambassadorCode"
              value={draft.ambassadorCode}
              onChange={(e) => set("ambassadorCode", e.target.value)}
            />
          </div>
          <div className="field flex flex-row gap-2 items-start">
            <input
              id="confirmTrue"
              name="confirmTrue"
              type="checkbox"
              className="mt-1.5 min-h-0 h-5 w-5"
              checked={draft.confirmTrue}
              onChange={(e) => set("confirmTrue", e.target.checked)}
            />
            <label htmlFor="confirmTrue" className="font-normal">
              {t("fields.confirmTrue")} *
            </label>
          </div>
          {err("confirmTrue")}
          <div className="field flex flex-row gap-2 items-start">
            <input
              id="agreePrivacy"
              name="agreePrivacy"
              type="checkbox"
              className="mt-1.5 min-h-0 h-5 w-5"
              checked={draft.agreePrivacy}
              onChange={(e) => set("agreePrivacy", e.target.checked)}
            />
            <label htmlFor="agreePrivacy" className="font-normal">
              {t("fields.agreePrivacy")} *
            </label>
          </div>
          {err("agreePrivacy")}

          <TurnstileWidget onToken={setTurnstileToken} />
          {err("turnstile")}

          <p className="sr-only" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={draft.website}
              onChange={(e) => set("website", e.target.value)}
            />
          </p>
        </div>
      ) : null}

      {submitError ? (
        <p className="mt-4 text-terracotta" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
        {draft.step > 1 ? (
          <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={goBack}>
            {t("back")}
          </button>
        ) : (
          <span />
        )}
        {draft.step < TOTAL_STEPS ? (
          <button type="button" className="btn btn-primary w-full sm:ml-auto sm:w-auto" onClick={goNext}>
            {t("next")}
          </button>
        ) : (
          <button
            type="submit"
            className="btn btn-primary w-full sm:ml-auto sm:w-auto"
            disabled={submitting}
          >
            {submitting ? "…" : t("submit")}
          </button>
        )}
      </div>
    </form>
  );
}