// src/app/page.tsx

import HomeClient from "./HomeClient";

export const metadata = {
  // WCAG 2.4.2 Tytul strony - tytul opisuje temat i wlasciciela serwisu.
  // "absolute" pomija szablon "%s | STALINK" z layoutu.
  title: {
    absolute: "STALINK – strony WWW i automatyzacja AI | Seweryn Stalinger",
  },
  description:
    "Nowoczesne, estetyczne i szybkie strony internetowe budowane z wykorzystaniem Next.js, React, TypeScript i Tailwind CSS.",
};

export default function Page() {
  return <HomeClient />;
}
