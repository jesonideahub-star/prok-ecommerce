import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TrainingEnrollmentPage } from "@/components/training/training-enrollment-page";

export const metadata: Metadata = {
  title: "Enroll in Barista Training | Prokrate International",
  description: "Choose a preferred training date and send a barista course enrollment request.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ course?: string | string[] }>;
}) {
  const { course } = await searchParams;
  const courseId = Array.isArray(course) ? course[0] : course;
  if (!courseId) notFound();

  return <TrainingEnrollmentPage courseId={courseId} />;
}
