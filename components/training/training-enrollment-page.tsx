"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Send } from "lucide-react";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

type TrainingCourse = {
  id: string;
  title: string;
  description: string | null;
  duration: string | null;
  schedule: string | null;
  price: number | string | null;
};

function localDateValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export function TrainingEnrollmentPage({ courseId }: { courseId: string }) {
  const preferredDateInput = useRef<HTMLInputElement>(null);
  const [course, setCourse] = useState<TrainingCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (preferredDateInput.current) {
      preferredDateInput.current.min = localDateValue();
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCourse() {
      try {
        const { data, error } = await createClient()
          .from("training_courses")
          .select("id,title,description,duration,schedule,price")
          .eq("id", courseId)
          .eq("status", "published")
          .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error("This training course is no longer available.");
        if (active) setCourse(data);
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load this training course."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCourse();
    return () => {
      active = false;
    };
  }, [courseId]);

  async function submitEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!course || saving) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const preferredDate = String(formData.get("preferredDate") ?? "");
    const participants = String(formData.get("participants") ?? "1");
    const additionalInfo = String(formData.get("additionalInfo") ?? "").trim();

    setSaving(true);
    setSubmitError("");
    setMessage("");

    try {
      const { error } = await createClient()
        .from("inquiries")
        .insert({
          name,
          email,
          phone,
          message: [
            "Barista training enrollment request",
            `Course: ${course.title}`,
            `Preferred date: ${preferredDate}`,
            `Participants: ${participants}`,
            additionalInfo ? `Additional information: ${additionalInfo}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        });

      if (error) throw error;

      form.reset();
      setMessage(
        "Your enrollment request has been sent. Our team will contact you to confirm the training date."
      );
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to send your enrollment request. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex-1 bg-[#fff7f7] px-4 py-8 text-[#292226] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/training"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#9f1d2c] hover:underline"
        >
          <ArrowLeft className="size-4" />
          Back to Barista Training
        </Link>

        <section className="overflow-hidden rounded-2xl border border-[#f2d6d7] bg-white shadow-[0_8px_28px_rgba(115,38,44,.08)]">
          <div className="bg-[linear-gradient(105deg,#fff8f8_0%,#ffe8eb_55%,#f7b7c1_100%)] px-6 py-7 sm:px-8">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#d7182e] uppercase">
              Barista Training
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#432725] sm:text-4xl">
              Course enrollment
            </h1>
            <p className="mt-2 text-sm text-[#51484a]">
              Choose a preferred date and share your contact details. Our team will confirm
              availability.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {loading ? (
              <p role="status" className="py-8 text-center text-sm text-zinc-500">
                Loading course…
              </p>
            ) : loadError ? (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {loadError}
              </p>
            ) : course ? (
              <>
                <div className="mb-6 rounded-xl bg-[#fff7f7] p-4">
                  <h2 className="font-serif text-xl font-bold text-[#432725]">
                    {course.title}
                  </h2>
                  {course.description ? (
                    <p className="mt-1 text-sm text-[#5e5553]">{course.description}</p>
                  ) : null}
                  {course.duration || course.schedule || course.price ? (
                    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5e5553]">
                      {course.duration ? (
                        <div>
                          <dt className="inline font-semibold">Duration: </dt>
                          <dd className="inline">{course.duration}</dd>
                        </div>
                      ) : null}
                      {course.schedule ? (
                        <div>
                          <dt className="inline font-semibold">Schedule: </dt>
                          <dd className="inline">{course.schedule}</dd>
                        </div>
                      ) : null}
                      {course.price ? (
                        <div>
                          <dt className="inline font-semibold">Price: </dt>
                          <dd className="inline">₱{Number(course.price).toLocaleString("en-PH")}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                </div>

                <form className="space-y-5" onSubmit={(event) => void submitEnrollment(event)}>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#432725]">
                      Preferred training date
                    </span>
                    <span className="relative block">
                      <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9f1d2c]" />
                      <input
                        ref={preferredDateInput}
                        type="date"
                        name="preferredDate"
                        required
                        className="h-11 w-full rounded-lg border border-[#eadfce] bg-white pl-10 pr-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                      />
                    </span>
                    <span className="block text-xs text-zinc-500">
                      This is a requested date, not a confirmed booking.
                    </span>
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-[#432725]">Full name</span>
                      <input
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        className="h-11 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-[#432725]">Email address</span>
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        className="h-11 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-[#432725]">Phone number</span>
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        className="h-11 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-[#432725]">
                        Number of participants
                      </span>
                      <input
                        name="participants"
                        type="number"
                        min="1"
                        max="50"
                        defaultValue="1"
                        required
                        className="h-11 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#432725]">
                      Additional information <span className="font-normal text-zinc-500">(optional)</span>
                    </span>
                    <textarea
                      name="additionalInfo"
                      rows={4}
                      className="w-full resize-y rounded-lg border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                    />
                  </label>

                  {submitError ? (
                    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                      {submitError}
                    </p>
                  ) : null}
                  {message ? (
                    <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
                      {message}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e50925] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#bd1024] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    <Send className="size-4" />
                    {saving ? "Sending request…" : "Request enrollment"}
                    <ArrowRight className="size-4" />
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
