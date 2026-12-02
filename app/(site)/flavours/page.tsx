import type { Metadata } from "next";

import { FlavoursPage } from "@/components/flavours/flavours-page";

export const metadata: Metadata = {
  title: "Flavours | Prokrate International",
  description:
    "Explore syrups, sauces, and powdered mixes from Catcher Gourmet and ORSA Drinks.",
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function Page({ searchParams }: PageProps<"/flavours">) {
  const params = await searchParams;

  return (
    <FlavoursPage
      tab={firstParam(params.tab)}
      brand={firstParam(params.brand)}
    />
  );
}
