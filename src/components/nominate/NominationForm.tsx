"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DRAFT_STORAGE_KEY,
  nominatorRelationships,
  type NominationPayload,
} from "@/lib/nomination-schema";
import { TurnstileWidget } from "@/components/turnstile/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 4;
const fieldControlClass = "min-h-12 w-full text-base";

export type CountryOption = { id: string; name: string };
export type CategoryOption = {
  id: string;
  slug: string;
  nameEn: string;
  nameFr: string | null;
  awardGroup: "main" | "special";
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
  beneficiariesApprox: string;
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
  beneficiariesApprox: "",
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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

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
    beneficiariesApprox: draft.beneficiariesApprox.trim() || null,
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
      <div className="mx-auto max-w-xl px-4 py-10 text-muted-foreground" aria-busy="true">
        …
      </div>
    );
  }

  if (done) {
    return (
      <Card className="mx-auto max-w-xl border-sand bg-card">
        <CardHeader>
          <CardTitle className="font-display text-3xl">{t("thanksTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{t("thanksBody", { name: draft.fullName.trim() })}</p>
        </CardContent>
      </Card>
    );
  }

  const stepTitle = (n: number) => {
    const key = `step${n}` as "step1" | "step2" | "step3" | "step4";
    return t(key);
  };

  return (
    <form className="mx-auto max-w-xl px-4 py-8 pb-16" onSubmit={onSubmit} noValidate>
      <p className="m-0 text-sm font-semibold text-forest" aria-live="polite">
        {t("progress", { current: draft.step, total: TOTAL_STEPS })}
      </p>
      <Progress value={progressPct} className="mt-2 h-2" />
      <h2 className="font-display mt-6 text-2xl text-earth">{stepTitle(draft.step)}</h2>
      {draftNotice ? (
        <p className="mt-2 text-sm text-forest/80" aria-live="polite">
          {t("savingDraft")}
        </p>
      ) : null}

      {draft.step === 1 ? (
        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">{t("fields.fullName")} *</Label>
            <Input
              id="fullName"
              className={fieldControlClass}
              autoComplete="name"
              required
              value={draft.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
            <FieldError message={fieldErrors.fullName} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="countryId">{t("fields.country")} *</Label>
            <select
              id="countryId"
              className={cn(
                "border-input bg-transparent flex w-full rounded-lg border px-2.5 py-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                fieldControlClass,
              )}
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
            <FieldError message={fieldErrors.countryId} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="region">{t("fields.region")}</Label>
            <Input
              id="region"
              className={fieldControlClass}
              value={draft.region}
              onChange={(e) => set("region", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="town">{t("fields.town")} *</Label>
            <Input
              id="town"
              className={fieldControlClass}
              required
              value={draft.town}
              onChange={(e) => set("town", e.target.value)}
            />
            <FieldError message={fieldErrors.town} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t("fields.phone")}</Label>
            <Input
              id="phone"
              type="tel"
              className={fieldControlClass}
              autoComplete="tel"
              value={draft.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t("fields.email")}</Label>
            <Input
              id="email"
              type="email"
              className={fieldControlClass}
              autoComplete="email"
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
            />
            <FieldError message={fieldErrors.email} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="languages">{t("fields.languages")}</Label>
            <Input
              id="languages"
              className={fieldControlClass}
              value={draft.languages}
              onChange={(e) => set("languages", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="photo">{t("fields.photo")}</Label>
            <Input
              id="photo"
              type="file"
              className={fieldControlClass}
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={photoUploading}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                void onPhotoChange(f);
              }}
            />
            {draft.photoUrl ? (
              <p className="text-sm text-forest break-all">{draft.photoUrl}</p>
            ) : null}
            {photoSkipNotice ? (
              <p className="text-sm text-muted-foreground">
                {t("fields.photo")} — upload unavailable; continue without.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {draft.step === 2 ? (
        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="organization">{t("fields.organization")}</Label>
            <Input
              id="organization"
              className={fieldControlClass}
              value={draft.organization}
              onChange={(e) => set("organization", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="whatSheDoes">{t("fields.whatSheDoes")} *</Label>
            <Textarea
              id="whatSheDoes"
              className="min-h-28 text-base"
              required
              value={draft.whatSheDoes}
              onChange={(e) => set("whatSheDoes", e.target.value)}
            />
            <FieldError message={fieldErrors.whatSheDoes} />
          </div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">{t("fields.categories")}</legend>
            {(
              [
                { group: "main" as const, label: t("fields.categoriesMain") },
                { group: "special" as const, label: t("fields.categoriesSpecial") },
              ] as const
            ).map(({ group, label }) => {
              const groupCats = categories.filter((c) => c.awardGroup === group);
              if (!groupCats.length) return null;
              return (
                <div key={group} className="space-y-2">
                  <p className="m-0 text-sm font-semibold text-forest">{label}</p>
                  {groupCats.map((cat) => (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-start gap-3 text-base font-normal"
                    >
                      <Checkbox
                        checked={draft.categoryIds.includes(cat.id)}
                        onCheckedChange={() => toggleCategory(cat.id)}
                        className="mt-1"
                      />
                      <span>{categoryLabel(cat)}</span>
                    </label>
                  ))}
                </div>
              );
            })}
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="whoBenefits">{t("fields.whoBenefits")}</Label>
            <Textarea
              id="whoBenefits"
              className="min-h-24 text-base"
              value={draft.whoBenefits}
              onChange={(e) => set("whoBenefits", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="beneficiariesApprox">{t("fields.beneficiariesApprox")}</Label>
            <Input
              id="beneficiariesApprox"
              className={fieldControlClass}
              value={draft.beneficiariesApprox}
              onChange={(e) => set("beneficiariesApprox", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="yearsActive">{t("fields.yearsActive")}</Label>
            <Input
              id="yearsActive"
              className={fieldControlClass}
              value={draft.yearsActive}
              onChange={(e) => set("yearsActive", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobsOrIncomeCreated">{t("fields.jobsOrIncome")}</Label>
            <Input
              id="jobsOrIncomeCreated"
              className={fieldControlClass}
              value={draft.jobsOrIncomeCreated}
              onChange={(e) => set("jobsOrIncomeCreated", e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {draft.step === 3 ? (
        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="whyHer">{t("fields.whyHer")} *</Label>
            <Textarea
              id="whyHer"
              className="min-h-32 text-base"
              required
              value={draft.whyHer}
              onChange={(e) => set("whyHer", e.target.value)}
            />
            <FieldError message={fieldErrors.whyHer} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="specificAchievement">{t("fields.achievement")}</Label>
            <Textarea
              id="specificAchievement"
              className="min-h-28 text-base"
              value={draft.specificAchievement}
              onChange={(e) => set("specificAchievement", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mediaLinks">{t("fields.mediaLinks")}</Label>
            <Textarea
              id="mediaLinks"
              className="min-h-20 text-base"
              value={draft.mediaLinks}
              onChange={(e) => set("mediaLinks", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="socialOrWebsite">{t("fields.social")}</Label>
            <Input
              id="socialOrWebsite"
              className={fieldControlClass}
              value={draft.socialOrWebsite}
              onChange={(e) => set("socialOrWebsite", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="voucherName">{t("fields.voucherName")}</Label>
            <Input
              id="voucherName"
              className={fieldControlClass}
              value={draft.voucherName}
              onChange={(e) => set("voucherName", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="voucherContact">{t("fields.voucherContact")}</Label>
            <Input
              id="voucherContact"
              className={fieldControlClass}
              value={draft.voucherContact}
              onChange={(e) => set("voucherContact", e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {draft.step === 4 ? (
        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nominatorName">{t("fields.nominatorName")} *</Label>
            <Input
              id="nominatorName"
              className={fieldControlClass}
              autoComplete="name"
              required
              value={draft.nominatorName}
              onChange={(e) => set("nominatorName", e.target.value)}
            />
            <FieldError message={fieldErrors.nominatorName} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nominatorContact">{t("fields.nominatorContact")} *</Label>
            <Input
              id="nominatorContact"
              className={fieldControlClass}
              autoComplete="email"
              required
              value={draft.nominatorContact}
              onChange={(e) => set("nominatorContact", e.target.value)}
            />
            <FieldError message={fieldErrors.nominatorContact} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="relationship">{t("fields.relationship")} *</Label>
            <select
              id="relationship"
              className={cn(
                "border-input bg-transparent flex w-full rounded-lg border px-2.5 py-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                fieldControlClass,
              )}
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
            <FieldError message={fieldErrors.relationship} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="howHeard">{t("fields.howHeard")}</Label>
            <Input
              id="howHeard"
              className={fieldControlClass}
              value={draft.howHeard}
              onChange={(e) => set("howHeard", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ambassadorCode">{t("fields.ambassadorCode")}</Label>
            <Input
              id="ambassadorCode"
              className={fieldControlClass}
              value={draft.ambassadorCode}
              onChange={(e) => set("ambassadorCode", e.target.value)}
            />
          </div>
          <label className="flex items-start gap-3">
            <Checkbox
              checked={draft.confirmTrue}
              onCheckedChange={(v) => set("confirmTrue", v === true)}
              className="mt-1"
            />
            <span className="text-base font-normal">{t("fields.confirmTrue")} *</span>
          </label>
          <FieldError message={fieldErrors.confirmTrue} />
          <label className="flex items-start gap-3">
            <Checkbox
              checked={draft.agreePrivacy}
              onCheckedChange={(v) => set("agreePrivacy", v === true)}
              className="mt-1"
            />
            <span className="text-base font-normal">{t("fields.agreePrivacy")} *</span>
          </label>
          <FieldError message={fieldErrors.agreePrivacy} />

          <TurnstileWidget onToken={setTurnstileToken} />
          <FieldError message={fieldErrors.turnstile} />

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
        <p className="mt-4 text-destructive" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
        {draft.step > 1 ? (
          <Button type="button" variant="outline" className="min-h-12 w-full sm:w-auto" onClick={goBack}>
            {t("back")}
          </Button>
        ) : (
          <span />
        )}
        {draft.step < TOTAL_STEPS ? (
          <Button type="button" className="min-h-12 w-full sm:ml-auto sm:w-auto" onClick={goNext}>
            {t("next")}
          </Button>
        ) : (
          <Button
            type="submit"
            className="min-h-12 w-full sm:ml-auto sm:w-auto"
            disabled={submitting}
          >
            {submitting ? "…" : t("submit")}
          </Button>
        )}
      </div>
    </form>
  );
}
