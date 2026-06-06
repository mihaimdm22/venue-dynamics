import type { Metadata } from "next";

import { ApogeeLanding } from "./components/apogee-landing";

// Mirrors brand/apogee-neon-rebrand.html <head>. Romanian is the default surface; the
// landing's navbar toggle swaps the visible copy to English client-side. `title.absolute`
// opts out of the root layout's "%s · Apogee" template so the brand line isn't doubled.
export const metadata: Metadata = {
  title: { absolute: "Apogee · Concierge de Absolvire" },
  description:
    "Apogee — rezervare conversațională pentru evenimente de absolvire. Descrie-ți promoția și bugetul; concierge-ul construiește un plan de clasă cu preț, gata de confirmat. Fiecare număr este calculat de un motor determinist, niciodată de model.",
  openGraph: {
    title: "Apogee · Concierge de Absolvire",
    description:
      "Absolvirea, planificată într-o singură conversație. Un concierge bazat pe chat care transformă o promoție și un buget într-un plan de clasă cu preț, ușor de distribuit.",
    siteName: "Apogee",
    type: "website",
    locale: "ro_RO",
  },
  twitter: {
    card: "summary_large_image",
    title: "Apogee · Concierge de Absolvire",
    description:
      "Absolvirea, planificată într-o singură conversație — fiecare preț calculat de un motor determinist.",
  },
};

export default function Landing() {
  return <ApogeeLanding />;
}
