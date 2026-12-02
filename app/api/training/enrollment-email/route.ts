import { trainingEnrollmentRecipient } from "@/lib/training/enrollment-email";

type EnrollmentEmailRequest = {
  courseTitle: string;
  preferredDate: string;
  participants: number;
  name: string;
  email: string;
  phone: string;
  additionalInfo: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(
  value: unknown,
  maxLength: number,
  required = true,
): string | null {
  if (typeof value !== "string") return required ? null : "";
  const text = value.trim();
  if ((required && !text) || text.length > maxLength) return null;
  return text;
}

function parseEnrollmentRequest(value: unknown): EnrollmentEmailRequest | null {
  if (!isRecord(value)) return null;

  const courseTitle = readText(value.courseTitle, 180);
  const preferredDate = readText(value.preferredDate, 10);
  const name = readText(value.name, 120);
  const email = readText(value.email, 254);
  const phone = readText(value.phone, 40);
  const additionalInfo = readText(value.additionalInfo, 2000, false);
  const participants = value.participants;

  if (
    !courseTitle ||
    !preferredDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
    !name ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    additionalInfo === null ||
    typeof participants !== "number" ||
    !Number.isInteger(participants) ||
    participants < 1 ||
    participants > 50
  ) {
    return null;
  }

  return {
    courseTitle: courseTitle.replace(/[\r\n]+/g, " "),
    preferredDate,
    participants,
    name,
    email,
    phone,
    additionalInfo,
  };
}

function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host.split(",")[0].trim();
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const enrollment = parseEnrollmentRequest(body);
  if (!enrollment) {
    return Response.json(
      { error: "Enrollment details are missing or invalid." },
      { status: 400 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    console.error("Enrollment email delivery is missing Resend configuration.");
    return Response.json(
      { error: "Enrollment email delivery is not configured." },
      { status: 503 },
    );
  }

  const subject = `Barista Training Enrollment - ${enrollment.courseTitle}`;
  const text = [
    "Barista training enrollment request",
    `Course: ${enrollment.courseTitle}`,
    `Preferred date: ${enrollment.preferredDate}`,
    `Participants: ${enrollment.participants}`,
    `Name: ${enrollment.name}`,
    `Email: ${enrollment.email}`,
    `Phone: ${enrollment.phone}`,
    enrollment.additionalInfo
      ? `Additional information: ${enrollment.additionalInfo}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [trainingEnrollmentRecipient],
        reply_to: enrollment.email,
        subject,
        text,
      }),
    });
  } catch (error) {
    console.error("Unable to reach Resend for an enrollment email.", error);
    return Response.json(
      { error: "The enrollment notification email could not be delivered." },
      { status: 502 },
    );
  }

  if (!providerResponse.ok) {
    console.error("Resend rejected an enrollment email.", {
      status: providerResponse.status,
    });
    return Response.json(
      { error: "The enrollment notification email could not be delivered." },
      { status: 502 },
    );
  }

  return Response.json({ sent: true });
}
