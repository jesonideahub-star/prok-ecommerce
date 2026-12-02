"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Send } from "lucide-react";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";
import { trainingEnrollmentRecipient } from "@/lib/training/enrollment-email";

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
  const [course, setCourse] = useState<TrainingCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [message, setMessage] = useState("");
  const [deliveryWarning, setDeliveryWarning] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");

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
    const participants = String(formData.get("participants") ?? "1");
    const additionalInfo = String(formData.get("additionalInfo") ?? "").trim();

    setSaving(true);
    setSubmitError("");
    setMessage("");
    setDeliveryWarning("");

    try {
      const requestDetails = [
        "Barista training enrollment request",
        `Course: ${course.title}`,
        `Preferred date: ${selectedDate}`,
        `Participants: ${participants}`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone}`,
        additionalInfo ? `Additional information: ${additionalInfo}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      const { error } = await createClient()
        .from("inquiries")
        .insert({
          name,
          email,
          phone,
          message: requestDetails,
        });

      if (error) throw error;

      form.reset();
      let emailResponse: Response;
      try {
        emailResponse = await fetch("/api/training/enrollment-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseTitle: course.title,
            preferredDate: selectedDate,
            participants: Number(participants),
            name,
            email,
            phone,
            additionalInfo,
          }),
        });
      } catch (emailError) {
        console.error(
          "Enrollment request was recorded, but the notification email failed.",
          emailError,
        );
        setDeliveryWarning(
          `Your request was recorded, but we could not email the training team at ${trainingEnrollmentRecipient}.`,
        );
        return;
      }

      if (!emailResponse.ok) {
        const reason =
          emailResponse.status === 503
            ? "Email delivery is not configured yet."
            : "The email provider could not deliver the notification.";
        setDeliveryWarning(
          `Your request was recorded, but the training team at ${trainingEnrollmentRecipient} was not notified. ${reason}`,
        );
        return;
      }

      setMessage(
        `Your enrollment request was sent to ${trainingEnrollmentRecipient}.`,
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

                <div className="space-y-1.5">
                  <label htmlFor="preferred-training-date" className="block text-sm font-medium text-[#432725]">
                    Choose a preferred training date
                  </label>
                  <span className="relative block">
                    <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9f1d2c]" />
                    <input
                      id="preferred-training-date"
                      type="date"
                      min={localDateValue()}
                      value={selectedDate}
                      onChange={(event) => {
                        setSelectedDate(event.currentTarget.value);
                        setSubmitError("");
                        setMessage("");
                      }}
                      className="h-11 w-full rounded-lg border border-[#eadfce] bg-white pl-10 pr-3 text-sm outline-none focus:border-[#d7182e] focus:ring-2 focus:ring-[#d7182e]/15"
                    />
                  </span>
                  <p className="text-xs text-zinc-500">
                    This is a requested date, not a confirmed booking.
                  </p>
                </div>

                {selectedDate ? (
                  <form
                    className="mt-6 space-y-5 border-t border-[#eadfce] pt-6"
                    onSubmit={(event) => void submitEnrollment(event)}
                  >
                    <p className="text-sm font-medium text-[#432725]">
                      Your details for {new Date(`${selectedDate}T00:00:00`).toLocaleDateString()}
                    </p>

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
                        Additional information{" "}
                        <span className="font-normal text-zinc-500">(optional)</span>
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
                    {deliveryWarning ? (
                      <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        {deliveryWarning}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e50925] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#bd1024] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      <Send className="size-4" />
                      {saving ? "Preparing request…" : "Send enrollment request"}
                      <ArrowRight className="size-4" />
                    </button>
                  </form>
                ) : (
                  <p role="status" className="mt-6 rounded-lg bg-[#fff7f7] px-4 py-3 text-sm text-[#5e5553]">
                    Select a date from the calendar to enter your details.
                  </p>
                )}
              </>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
