"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

type Country = { id: string; name: string; code?: string };
type AdminRow = {
  id: string;
  email: string;
  role: "admin" | "coordinator";
  countryId: string | null;
  country: Country | null;
};

export function AdminUsersManager({
  currentUserId,
  countries,
}: {
  currentUserId: string;
  countries: Country[];
}) {
  const t = useTranslations("admin");
  const [users, setUsers] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "coordinator">("admin");
  const [countryId, setCountryId] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const res = await fetch("/api/admin/users");
    if (!res.ok) {
      toast.error(t("errorGeneric"));
      return;
    }
    const data = (await res.json()) as { users: AdminRow[] };
    setUsers(data.users);
  }

  useEffect(() => {
    void (async () => {
      setLoading(true);
      await refresh();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          role,
          countryId: role === "coordinator" ? countryId || null : null,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(
          data.error === "coordinator_needs_country"
            ? t("adminsPickCountry")
            : t("errorGeneric"),
        );
        return;
      }
      toast.success(t("adminsAdded"));
      setEmail("");
      await refresh();
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(
          data.error === "cannot_delete_self"
            ? t("adminsCannotRemoveSelf")
            : t("errorGeneric"),
        );
        return;
      }
      toast.success(t("adminsRemoved"));
      await refresh();
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-muted-foreground">{t("adminsLoading")}</p>;
  }

  return (
    <div className="space-y-8">
      <form onSubmit={onAdd} className="grid max-w-xl gap-3 sm:grid-cols-2">
        <h2 className="font-display m-0 text-xl sm:col-span-2">{t("adminsAddTitle")}</h2>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="admin-email">{t("emailLabel")}</Label>
          <Input
            id="admin-email"
            type="email"
            className="min-h-12"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-role">{t("adminsRole")}</Label>
          <select
            id="admin-role"
            className="border-input flex min-h-12 w-full rounded-lg border bg-transparent px-2.5"
            value={role}
            onChange={(e) => setRole(e.target.value as "admin" | "coordinator")}
          >
            <option value="admin">{t("role_admin")}</option>
            <option value="coordinator">{t("role_coordinator")}</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-country">{t("country")}</Label>
          <select
            id="admin-country"
            className="border-input flex min-h-12 w-full rounded-lg border bg-transparent px-2.5"
            disabled={role !== "coordinator"}
            value={countryId}
            onChange={(e) => setCountryId(e.target.value)}
            required={role === "coordinator"}
          >
            <option value="">{t("adminsPickCountry")}</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="min-h-12 sm:col-span-2" disabled={busy}>
          {t("adminsAdd")}
        </Button>
      </form>

      <div>
        <h2 className="font-display mb-3 text-xl">{t("adminsListTitle")}</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("emailLabel")}</TableHead>
              <TableHead>{t("adminsRole")}</TableHead>
              <TableHead>{t("country")}</TableHead>
              <TableHead>{t("adminsActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell>{u.email}</TableCell>
                <TableCell>
                  {u.role === "admin" ? t("role_admin") : t("role_coordinator")}
                </TableCell>
                <TableCell>{u.country?.name ?? "—"}</TableCell>
                <TableCell>
                  {u.id !== currentUserId ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void onRemove(u.id)}
                    >
                      {t("adminsRemove")}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
