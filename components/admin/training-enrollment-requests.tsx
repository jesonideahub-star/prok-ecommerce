"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type EnrollmentRequest = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string;
  created_at: string;
};

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Unable to load training enrollment requests.";
}

function formatSubmittedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export function TrainingEnrollmentRequests() {
  const [requests, setRequests] = useState<EnrollmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await createClient()
          .from("inquiries")
          .select("id, name, email, phone, message, created_at")
          .like("message", "Barista training enrollment request%")
          .order("created_at", { ascending: false });

        if (queryError) throw queryError;
        if (active) setRequests(data ?? []);
      } catch (loadError: unknown) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRequests();
    return () => {
      active = false;
    };
  }, [reloadVersion]);

  return (
    <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-[#35151c]">
            Enrollment requests
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {requests.length} request{requests.length === 1 ? "" : "s"} recorded
          </p>
        </div>
        <Button
          disabled={loading}
          onClick={() => setReloadVersion((version) => version + 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </header>

      {error ? (
        <p className="m-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : loading ? (
        <p className="px-5 py-6 text-sm text-muted-foreground" role="status">
          Loading enrollment requests...
        </p>
      ) : requests.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">
          No enrollment requests have been submitted yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#faf7f3] text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Submitted</th>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Phone</th>
                <th className="px-5 py-3 font-medium">Request details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {requests.map((request) => (
                <tr className="align-top" key={request.id}>
                  <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                    {formatSubmittedAt(request.created_at)}
                  </td>
                  <td className="px-5 py-4 font-medium text-[#35151c]">
                    {request.name || "—"}
                  </td>
                  <td className="px-5 py-4">
                    {request.email ? (
                      <a
                        className="text-[#9b1020] hover:underline"
                        href={`mailto:${request.email}`}
                      >
                        {request.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {request.phone ? (
                      <a
                        className="text-[#9b1020] hover:underline"
                        href={`tel:${request.phone}`}
                      >
                        {request.phone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="max-w-sm px-5 py-4">
                    <details>
                      <summary className="cursor-pointer font-medium text-[#9b1020]">
                        View details
                      </summary>
                      <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-muted-foreground">
                        {request.message.replace(
                          /^Barista training enrollment request\s*/,
                          "",
                        )}
                      </pre>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
