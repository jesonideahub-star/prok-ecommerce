"use client";

import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type AdminUser = {
  user_id: string;
  email: string;
  created_at: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "An unexpected error occurred.";
}

export function AdminUsersManager() {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [confirmingUserId, setConfirmingUserId] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAdminUsers() {
      const supabase = createClient();
      const [adminUsersResult, userResult] = await Promise.all([
        supabase
          .from("admin_users")
          .select("user_id, email, created_at")
          .order("created_at", { ascending: true }),
        supabase.auth.getUser(),
      ]);

      if (adminUsersResult.error) throw adminUsersResult.error;
      if (userResult.error) throw userResult.error;
      if (!userResult.data.user) {
        throw new Error("Your session has expired. Sign in again.");
      }

      if (active) {
        setAdminUsers(adminUsersResult.data ?? []);
        setCurrentUserId(userResult.data.user.id);
      }
    }

    void loadAdminUsers()
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function addAdminUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedUserId = userId.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!uuidPattern.test(normalizedUserId)) {
      setError("Enter a valid Supabase account user ID (UUID).");
      return;
    }
    if (!normalizedEmail || !event.currentTarget.checkValidity()) {
      setError("Enter a valid email address.");
      return;
    }
    if (adminUsers.some((adminUser) => adminUser.user_id === normalizedUserId)) {
      setError("That account already has admin access.");
      return;
    }

    setSaving(true);
    try {
      const { data, error: insertError } = await createClient()
        .from("admin_users")
        .insert({ user_id: normalizedUserId, email: normalizedEmail })
        .select("user_id, email, created_at")
        .single();

      if (insertError) throw insertError;

      setAdminUsers((current) =>
        [...current, data].sort((a, b) => a.created_at.localeCompare(b.created_at)),
      );
      setUserId("");
      setEmail("");
      setNotice(`Admin access added for ${data.email}.`);
    } catch (addError: unknown) {
      setError(errorMessage(addError));
    } finally {
      setSaving(false);
    }
  }

  async function removeAdminUser(adminUser: AdminUser) {
    setError(null);
    setNotice(null);

    if (adminUser.user_id === currentUserId) {
      setError("You cannot remove your own admin access.");
      return;
    }
    if (adminUsers.length <= 1) {
      setError("The last remaining admin cannot be removed.");
      return;
    }

    setDeletingUserId(adminUser.user_id);
    try {
      const { error: deleteError } = await createClient()
        .from("admin_users")
        .delete()
        .eq("user_id", adminUser.user_id)
        .select("user_id")
        .single();

      if (deleteError) throw deleteError;

      setAdminUsers((current) =>
        current.filter((entry) => entry.user_id !== adminUser.user_id),
      );
      setConfirmingUserId(null);
      setNotice(`Admin access removed for ${adminUser.email}.`);
    } catch (removeError: unknown) {
      setError(errorMessage(removeError));
    } finally {
      setDeletingUserId(null);
    }
  }

  const busy = saving || deletingUserId !== null;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-[#35151c]">Admin users</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Manage who can access the admin dashboard. Add only accounts that
          already exist in Supabase Auth; this page does not create accounts.
          Use the account&apos;s exact user ID and email.
        </p>
      </header>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-[#35151c]">
          Grant admin access
        </h2>
        <form
          className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
          onSubmit={addAdminUser}
        >
          <label className="space-y-2 text-sm font-medium">
            <span>Supabase account user ID</span>
            <Input
              autoComplete="off"
              onChange={(event) => setUserId(event.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              required
              value={userId}
            />
          </label>
          <label className="space-y-2 text-sm font-medium">
            <span>Account email</span>
            <Input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <Button disabled={busy || loading} type="submit">
            {saving ? "Adding..." : "Add admin"}
          </Button>
        </form>

        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-4 text-sm text-green-700" role="status">
            {notice}
          </p>
        )}
      </section>

      <section className="rounded-xl border bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold text-[#35151c]">
            Admin access
          </h2>
        </div>
        {loading ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">
            Loading admin users...
          </p>
        ) : adminUsers.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">
            No admin accounts were found.
          </p>
        ) : (
          <ul className="divide-y">
            {adminUsers.map((adminUser) => {
              const isCurrentUser = adminUser.user_id === currentUserId;
              const isConfirming = confirmingUserId === adminUser.user_id;
              const isDeleting = deletingUserId === adminUser.user_id;

              return (
                <li
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  key={adminUser.user_id}
                >
                  <div className="min-w-0 space-y-1">
                    <p className="break-all font-medium text-[#35151c]">
                      {adminUser.email}
                      {isCurrentUser && (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          (you)
                        </span>
                      )}
                    </p>
                    <p className="break-all font-mono text-xs text-muted-foreground">
                      {adminUser.user_id}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Added{" "}
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                      }).format(new Date(adminUser.created_at))}
                    </p>
                  </div>
                  {isConfirming ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        Remove access?
                      </span>
                      <Button
                        disabled={busy}
                        onClick={() => void removeAdminUser(adminUser)}
                        size="sm"
                        variant="destructive"
                      >
                        {isDeleting ? "Removing..." : "Confirm"}
                      </Button>
                      <Button
                        disabled={busy}
                        onClick={() => setConfirmingUserId(null)}
                        size="sm"
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      disabled={
                        busy || isCurrentUser || adminUsers.length <= 1
                      }
                      onClick={() => setConfirmingUserId(adminUser.user_id)}
                      size="sm"
                      variant="outline"
                    >
                      Remove access
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
