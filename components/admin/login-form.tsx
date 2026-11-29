"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    searchParams.get("error") === "setup"
      ? "Admin tables are not installed yet. Paste supabase/admin.sql into the Supabase SQL editor, run it, then sign in again."
      : searchParams.get("error") === "not-admin"
        ? "This Supabase account is not linked to an admin_users entry. Add its Auth user ID to admin_users, then sign in again."
        : ""
  );
  const [busy, setBusy] = useState(false);
  const requestedNext = searchParams.get("next");
  const next =
    requestedNext === "/admin" || requestedNext?.startsWith("/admin/")
      ? requestedNext
      : "/admin";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data: signIn, error: signError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signError) {
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) {
        setBusy(false);
        setError(signError.message);
        return;
      }
      const again = await supabase.auth.signInWithPassword({ email, password });
      if (again.error) {
        setBusy(false);
        setError("Account created. Confirm the email in Supabase Auth if required, then sign in.");
        return;
      }
      if (!again.data.user) {
        setBusy(false);
        setError("Supabase Auth did not return a signed-in user. Please try signing in again.");
        return;
      }
    }

    const user = signIn.user ?? (await supabase.auth.getUser()).data.user;
    if (!user) {
      setBusy(false);
      setError("Could not verify the signed-in Supabase account. Please try again.");
      return;
    }

    const { data: admin, error: adminLookupError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (adminLookupError) {
      setBusy(false);
      setError(
        "Admin tables are not installed yet. Paste supabase/admin.sql into the Supabase SQL editor, run it, then sign in again."
      );
      return;
    }

    if (!admin) {
      const { data: claimed, error: claimError } = await supabase.rpc(
        "claim_first_admin"
      );
      if (claimError) {
        setBusy(false);
        setError(
          "Admin tables are not installed yet. Paste supabase/admin.sql into the Supabase SQL editor, run it, then sign in again."
        );
        return;
      }
      if (!claimed) {
        const { error: signOutError } = await supabase.auth.signOut();
        setBusy(false);
        setError(
          `This Supabase account is not linked to an admin_users entry. Add user ID ${user.id} with email ${user.email ?? email} to public.admin_users.${signOutError ? ` Sign-out failed: ${signOutError.message}` : ""}`
        );
        return;
      }
    }

    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-4">
      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <label className="block space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-10"
        />
      </label>
      <label className="block space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-10"
        />
      </label>
      <Button type="submit" className="h-10 w-full bg-[#d0122d] text-white hover:bg-[#9b1020]" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-xs leading-5 text-zinc-500">
        Sign-in uses Supabase Auth. If <code>admin_users</code> is empty, the first signed-in
        account can be registered as the initial admin. Otherwise, your Auth user must already
        be linked in <code>admin_users</code>.
      </p>
    </form>
  );
}
