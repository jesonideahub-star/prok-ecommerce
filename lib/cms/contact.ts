import { siteContact } from "@/lib/site";

export const contactDetailKinds = [
  "address",
  "phone",
  "email",
  "office_hours",
  "website",
  "other",
] as const;

export type ContactDetailKind = (typeof contactDetailKinds)[number];

export type ContactDetail = {
  id: string;
  label: string;
  value: string;
  kind: ContactDetailKind;
  sort_order: number;
};

export const fallbackContactDetails: ContactDetail[] = [
  {
    id: "fallback-office-address",
    label: "Office address",
    value: siteContact.address,
    kind: "address",
    sort_order: 10,
  },
  {
    id: "fallback-landline",
    label: "Landline",
    value: siteContact.phones[0],
    kind: "phone",
    sort_order: 20,
  },
  {
    id: "fallback-mobile",
    label: "Mobile",
    value: siteContact.phones[1],
    kind: "phone",
    sort_order: 30,
  },
  {
    id: "fallback-email",
    label: "Email",
    value: "info@prokrate.com",
    kind: "email",
    sort_order: 40,
  },
  {
    id: "fallback-office-hours",
    label: "Office hours",
    value: "Contact us for current office hours.",
    kind: "office_hours",
    sort_order: 50,
  },
];

function isContactDetailKind(value: unknown): value is ContactDetailKind {
  return contactDetailKinds.some((kind) => kind === value);
}

export function mapContactDetailRow(
  row: Record<string, unknown>
): ContactDetail | null {
  if (
    typeof row.id !== "string" ||
    typeof row.label !== "string" ||
    typeof row.value !== "string" ||
    !isContactDetailKind(row.kind)
  ) {
    return null;
  }

  return {
    id: row.id,
    label: row.label,
    value: row.value,
    kind: row.kind,
    sort_order:
      typeof row.sort_order === "number" && Number.isFinite(row.sort_order)
        ? row.sort_order
        : 0,
  };
}
