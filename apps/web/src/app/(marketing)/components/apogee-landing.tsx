"use client";

import "../apogee-landing.css";

import Link from "next/link";
import {
  type ElementType,
  type FormEvent,
  type HTMLAttributes,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

/* =========================================================================
   Apogee landing — a faithful React port of brand/apogee-neon-rebrand.html.
   Romanian is the default; the navbar toggle (and ?lang=/localStorage) swaps
   to English. i18n strings may carry inline markup, applied via innerHTML
   exactly as the source page did. The dev-only theme switcher is intentionally
   omitted (the source marks it "remove for production"); only theme A
   (Midnight Neon) ships, via apogee-landing.css.
   ========================================================================= */

type Lang = "ro" | "en";

// Minimum gap below the fixed nav before the frozen packages panel may sit — used
// only when the panel is too tall to vertically center in the viewport.
const PKG_PIN_MIN_TOP = 88;

const I18N: Record<Lang, Record<string, string>> = {
  ro: {
    "a11y.skip": "Sari la conținut",
    "brand.sub": "Concierge&nbsp;de&nbsp;Absolvire",
    "nav.how": "Cum funcționează",
    "nav.catalog": "Catalog",
    "nav.packages": "Pachete",
    "nav.why": "De ce Apogee",
    "nav.faq": "Întrebări",
    "nav.contact": "Contact",
    "nav.cta": "Începe un plan",
    "hero.eyebrow": "Rezervare conversațională pentru evenimente de absolvire",
    "hero.title":
      'Absolvirea,<br />planificată într-o singură <span class="accent">conversație</span>.',
    "hero.subtitle":
      "Spune-i lui Apogee „suntem 180 de absolvenți în iunie, buget aproximativ 250 RON de persoană”. Îți propune pachete, fotografii, albume, un banchet opțional și toci personalizate — recalculând prețul în timp real pe măsură ce adaugi sau scoți lucruri — și se încheie cu un plan de clasă confirmat, ușor de distribuit, și un cod QR.",
    "hero.cta1": "Începe un plan",
    "hero.cta2": "Creează un catalog",
    "hero.sample": "Vezi un plan exemplu de clasă →",
    "hero.stat1": "prețuri calculate de motor",
    "hero.stat2": "concierge bilingv",
    "hero.stat3": "partajabil · confirmare QR",
    "author.eyebrow": "Ofertă · creează catalogul",
    "author.title": 'Dintr-un PDF la un <span class="accent">catalog viu</span>',
    "author.lede":
      "Aceasta este cealaltă jumătate a buclei. Star Global își încarcă oferta PDF din 2025, iar catalogul devine viu — exact catalogul din care citează concierge-ul de mai jos. Furnizorii creează; șefii de promoție rezervă; motorul calculează prețul pentru ambii.",
    "author.s1.no": "Pasul 01",
    "author.s1.title": "Încarcă PDF-ul cu oferta",
    "author.s1.desc":
      "Star Global încarcă oferta lor de festivitate și banchet 2025 — un document real, text sau scanat.",
    "author.s2.no": "Pasul 02",
    "author.s2.title": "Extracție multimodală",
    "author.s2.desc":
      "Un model multimodal citește PDF-ul și îl transformă în pachete, articole și artiști structurați, pe care motorul îi poate calcula — fără să fixeze el vreun preț.",
    "author.s3.no": "Pasul 03",
    "author.s3.title": "Ajustează în chat",
    "author.s3.desc":
      "Un administrator verifică extracția și ajustează ofertele și prețurile direct în chat — „setează EXPERT la 200 RON / absolvent” — și confirmă fiecare schimbare.",
    "author.s4.no": "Pasul 04",
    "author.s4.title": "Publică și lansează",
    "author.s4.desc":
      "Publică, iar catalogul viu este cel din care citează concierge-ul fiecărui șef de promoție — aceleași cifre, de la cap la coadă.",
    "author.cta": "Deschide administrarea Star Global",
    "proof.eyebrow": "De ce este fezabil",
    "proof.title": 'Construit pe operațiunea reală <span class="accent">Star Global</span>',
    "proof.s1.num": "15",
    "proof.s1.lbl": "ani de activitate",
    "proof.s2.num": "55.000+",
    "proof.s2.lbl": "absolvenți sărbătoriți",
    "proof.s3.num": "350.000",
    "proof.s3.lbl": "clienți serviți",
    "proof.s4.num": "1.500+",
    "proof.s4.lbl": "evenimente produse",
    "how.eyebrow": "Cum funcționează",
    "how.title": 'Modelul propune.<br /><span class="accent">Motorul decide.</span>',
    "how.lede":
      "Modelul lingvistic decide <em>ce</em> intră în coș, alegând produse reale din catalog prin unelte tipizate. Un motor TypeScript pur decide <em>cât costă</em>. Banii nu sunt niciodată inventați.",
    "how.s1.no": "Pasul 01",
    "how.s1.title": "Descrie promoția",
    "how.s1.desc":
      "Un reprezentant al clasei scrie în limbaj natural — câți absolvenți, data, un buget aproximativ de persoană. Fără formulare, fără PDF-uri, fără conversații pe WhatsApp.",
    "how.s2.no": "Pasul 02",
    "how.s2.title": "Concierge-ul propune",
    "how.s2.desc":
      "Apogee alege pachete, opțiuni de foto și album, un banchet opțional și toci personalizate din catalogul real Star Global Academic — prin unelte tipizate.",
    "how.s3.no": "Pasul 03",
    "how.s3.title": "Motorul calculează prețul",
    "how.s3.desc":
      "Fiecare total, defalcare de TVA și sumă per absolvent este calculată de motorul determinist în bani (numere întregi) — actualizându-se în timp real pe măsură ce se adaugă sau se scot elemente.",
    "how.s4.no": "Pasul 04",
    "how.s4.title": "Confirmă și distribuie",
    "how.s4.desc":
      "Conversația se încheie cu un plan de clasă clar, ușor de distribuit, cu un cod QR — gata de trimis către promoție și de confirmat.",
    "pkg.eyebrow": "Ce conține planul",
    "pkg.title": 'Construiește <span class="accent">întreaga sărbătoare</span>',
    "pkg.lede":
      "Combină din catalog. Sumele de mai jos sunt orientative — motorul calculează prețul real pentru promoția și alegerile tale exacte.",
    "pkg.feat.kicker": "Signature · Pachet de clasă",
    "pkg.feat.title": 'Ceremonia, <span class="accent--apex">rezolvată</span>',
    "pkg.feat.desc":
      "Pachetul complet de absolvire: locație, robe și toci, fotografie, album tipărit și un banchet opțional — toate într-un singur plan cu preț, pentru întreaga clasă, cu costul per absolvent afișat la fiecare pas.",
    "pkg.feat.c1": "Locație și scenă",
    "pkg.feat.c2": "Robe și toci",
    "pkg.feat.c3": "Foto și album",
    "pkg.feat.c4": "Banchet opțional",
    "pkg.feat.c5": "Cost per absolvent",
    "pkg.feat.price": "de la 250 RON / absolvent",
    "pkg.feat.est": "Estimare — preț calculat în timp real",
    "pkg.feat.cta": "Începe un plan",
    "pkg.add": "Extra",
    "pkg.est": "Estimare",
    "pkg.addlink": "Adaugă →",
    "pkg.seelink": "Vezi →",
    "pkg.personalize": "Personalizează",
    "pkg.included": "Mereu inclus",
    "pkg.photo.title": "Foto și Album",
    "pkg.photo.desc": "Acoperire profesională și un album tipărit de amintire pentru promoție.",
    "pkg.photo.price": "de la 60 RON / pers.",
    "pkg.banquet.title": "Banchet",
    "pkg.banquet.desc": "O cină festivă opțională — adăugată în plan și calculată per persoană.",
    "pkg.banquet.price": "de la 120 RON / pers.",
    "pkg.caps.title": "Toci personalizate",
    "pkg.caps.desc":
      "Toci de absolvire personalizate pentru fiecare elev, calculate după cantitate.",
    "pkg.caps.price": "de la 35 RON / tocă",
    "pkg.plan.title": "Plan partajabil",
    "pkg.plan.desc":
      "Un rezumat care poate fi confirmat, cu QR — distribuie-l întregii clase printr-un singur link.",
    "pkg.plan.price": "inclus",
    "why.eyebrow": "De ce Apogee",
    "why.title": 'Construit ca cifrele <span class="accent">să nu mintă niciodată</span>',
    "why.i1.title": "Banii nu sunt inventați",
    "why.i1.desc": "Fiecare preț vine dintr-un motor determinist testat — nu din model.",
    "why.i2.title": "Recalculare în timp real",
    "why.i2.desc":
      "Schimbi un element și totalurile, TVA-ul și costul per absolvent se actualizează instant.",
    "why.i3.title": "Bilingv EN / RO",
    "why.i3.desc": "Concierge-ul vorbește ambele limbi, de la cap la coadă.",
    "why.i4.title": "Confirmare partajabilă",
    "why.i4.desc": "Un link, un QR — planul de clasă circulă și este confirmat.",
    "band.eyebrow": "Pe date reale din catalog",
    "band.title": 'Creat pentru <span class="accent--apex">Hack A Ton 2026</span>',
    "band.lede":
      "Apogee rulează pe catalogul real Star Global Academic — de la Venue Dynamics. Un concierge bazat pe chat care transformă o promoție și un buget într-un plan de clasă cu preț, gata de confirmat.",
    "band.cta": "Cere un demo",
    "faq.eyebrow": "Bine de știut",
    "faq.title": 'Întrebări <span class="accent">frecvente</span>',
    "faq.lede":
      "Întrebările pe care le pun cel mai des reprezentanții de clasă. Orice altceva — scrie-ne și îți răspundem.",
    "faq.q1": '<span class="q-mark" aria-hidden="true">Î.</span> Cum mențineți prețurile corecte?',
    "faq.a1":
      "Modelul alege doar <em>ce</em> produse din catalog intră în coș, prin unelte tipizate. Un motor TypeScript pur calculează fiecare total, defalcare de TVA și sumă per absolvent, în bani (numere întregi). Niciun număr nu este generat vreodată de modelul lingvistic.",
    "faq.q3":
      '<span class="q-mark" aria-hidden="true">Î.</span> Ce este, mai exact, un „plan de clasă”?',
    "faq.a3":
      "Un rezumat partajabil cu tot ce a rezervat promoția — pachete, opțiuni de foto și album, banchet, toci — cu defalcarea completă a costurilor și un cod QR pentru confirmare și distribuire.",
    "faq.q4": '<span class="q-mark" aria-hidden="true">Î.</span> De unde provine catalogul?',
    "faq.a4":
      "Date reale din catalogul Star Global Academic. Prețurile, opțiunile și disponibilitatea reflectă oferta reală, nu valori de umplutură.",
    "faq.q5":
      '<span class="q-mark" aria-hidden="true">Î.</span> Putem ajusta planul după propunere?',
    "faq.a5":
      "Da — adaugi sau scoți orice, iar motorul recalculează prețul în timp real, așa că suma per absolvent reflectă mereu coșul curent.",
    "contact.eyebrow": "Ia legătura",
    "contact.title": 'Hai să-ți planificăm <span class="accent">absolvirea</span>',
    "contact.desc":
      "Fie că ești reprezentant de clasă cu 180 de absolvenți, fie o școală care coordonează mai multe promoții, spune-ne câteva detalii și îți arătăm un plan cu preț.",
    "contact.l1": "Realizat de",
    "contact.l4": "Limbi",
    "contact.l4v": "Engleză · Română",
    "contact.form.title": "Cere un demo",
    "contact.form.name": "Nume complet",
    "contact.form.cohort": "Mărimea promoției",
    "contact.form.email": "Email",
    "contact.form.email.ph": "tu@scoala.ro",
    "contact.form.message": "Mesaj",
    "contact.form.message.ph": "Absolvim în iunie, buget aproximativ 250 RON de persoană…",
    "contact.form.send": "Trimite cererea",
    "contact.form.note": "Pagină concept — acest formular este ilustrativ și nu trimite date.",
    "footer.about":
      "Rezervare conversațională pentru evenimente de absolvire. Modelul propune; un motor determinist calculează fiecare preț. De la Venue Dynamics.",
    "footer.product": "Produs",
    "footer.company": "Companie",
    "footer.admin": "Administrare Star Global",
    "footer.sample": "Plan exemplu",
    "footer.languages": "Limbi",
    "footer.lang.en": "Engleză",
    "footer.tag": "Rebranding concept.",
    "footer.totop": "Sus ↑",
  },
  en: {
    "a11y.skip": "Skip to content",
    "brand.sub": "Graduation&nbsp;Concierge",
    "nav.how": "How it works",
    "nav.catalog": "Catalog",
    "nav.packages": "Packages",
    "nav.why": "Why Apogee",
    "nav.faq": "FAQ",
    "nav.contact": "Contact",
    "nav.cta": "Start a plan",
    "hero.eyebrow": "Conversational booking for academic celebrations",
    "hero.title": 'Graduation,<br />planned in one <span class="accent">conversation</span>.',
    "hero.subtitle":
      'Tell Apogee "we\'re 180 students graduating in June, budget around 250 RON each." It proposes packages, photos, albums, an optional banquet and personalized caps — re-pricing live as you swap things in and out — and ends with a shareable, confirmed class plan and a QR code.',
    "hero.cta1": "Start a plan",
    "hero.cta2": "Author a catalog",
    "hero.sample": "View a sample class plan →",
    "hero.stat1": "prices engine-computed",
    "hero.stat2": "bilingual concierge",
    "hero.stat3": "shareable · QR confirm",
    "author.eyebrow": "Supply · author the catalog",
    "author.title": 'From one PDF to a <span class="accent">live catalog</span>',
    "author.lede":
      "This is the other half of the loop. Star Global uploads their 2025 offer PDF and the catalog goes live — the very catalog the concierge below quotes from. Suppliers author; directors book; the engine prices both.",
    "author.s1.no": "Step 01",
    "author.s1.title": "Upload the offer PDF",
    "author.s1.desc":
      "Star Global drops in their 2025 festivity &amp; banquet offer — a real document, text or scan.",
    "author.s2.no": "Step 02",
    "author.s2.title": "Multimodal extraction",
    "author.s2.desc":
      "A multimodal model reads the PDF and turns it into structured packages, items and artists the engine can price — it never sets a price itself.",
    "author.s3.no": "Step 03",
    "author.s3.title": "Refine it in chat",
    "author.s3.desc":
      "An admin reviews the extraction and tweaks offers and prices in plain chat — “set EXPERT to 200 RON / graduate” — and confirms each change.",
    "author.s4.no": "Step 04",
    "author.s4.title": "Publish &amp; deploy",
    "author.s4.desc":
      "Publish, and the live catalog is what every director’s concierge quotes from — the same numbers, end to end.",
    "author.cta": "Open Star Global admin",
    "proof.eyebrow": "Why this is feasible",
    "proof.title": 'Built on <span class="accent">Star Global’s</span> real operation',
    "proof.s1.num": "15",
    "proof.s1.lbl": "years of operation",
    "proof.s2.num": "55,000+",
    "proof.s2.lbl": "graduates celebrated",
    "proof.s3.num": "350,000",
    "proof.s3.lbl": "clients served",
    "proof.s4.num": "1,500+",
    "proof.s4.lbl": "events produced",
    "how.eyebrow": "How it works",
    "how.title": 'The model proposes.<br /><span class="accent">The engine disposes.</span>',
    "how.lede":
      "The language model decides <em>what</em> goes in the cart by selecting real catalog SKUs through typed tools. A pure TypeScript engine decides <em>what it costs</em>. Money is never hallucinated.",
    "how.s1.no": "Step 01",
    "how.s1.title": "Describe the cohort",
    "how.s1.desc":
      "A class rep types it in plain language — how many graduates, the date, a rough per-student budget. No forms, no PDFs, no WhatsApp threads.",
    "how.s2.no": "Step 02",
    "how.s2.title": "The concierge proposes",
    "how.s2.desc":
      "Apogee picks packages, photo &amp; album options, an optional banquet and personalized caps from the real Star Global Academic catalog — via typed tools.",
    "how.s3.no": "Step 03",
    "how.s3.title": "The engine prices it",
    "how.s3.desc":
      "Every total, VAT split and per-graduate figure is computed by the deterministic core engine in integer bani — adjusting live as items are swapped in and out.",
    "how.s4.no": "Step 04",
    "how.s4.title": "Confirm &amp; share",
    "how.s4.desc":
      "The conversation ends in a clean, shareable class plan with a QR code — ready to circulate to the cohort and confirm.",
    "pkg.eyebrow": "What's in the plan",
    "pkg.title": 'Build the <span class="accent">whole celebration</span>',
    "pkg.lede":
      "Mix and match from the catalog. Figures below are illustrative — the live engine computes the real price for your exact cohort and choices.",
    "pkg.feat.kicker": "Signature · Class package",
    "pkg.feat.title": 'The Ceremony, <span class="accent--apex">handled</span>',
    "pkg.feat.desc":
      "The full graduation package: venue, gowns and caps, photography, a printed album, and an optional banquet — assembled into one priced plan for the entire class, with per-graduate cost shown at every step.",
    "pkg.feat.c1": "Venue &amp; staging",
    "pkg.feat.c2": "Gowns &amp; caps",
    "pkg.feat.c3": "Photo &amp; album",
    "pkg.feat.c4": "Optional banquet",
    "pkg.feat.c5": "Per-graduate cost",
    "pkg.feat.price": "from 250 RON / graduate",
    "pkg.feat.est": "Estimate — engine-priced live",
    "pkg.feat.cta": "Start a plan",
    "pkg.add": "Add-on",
    "pkg.est": "Estimate",
    "pkg.addlink": "Add →",
    "pkg.seelink": "See it →",
    "pkg.personalize": "Personalize",
    "pkg.included": "Always included",
    "pkg.photo.title": "Photo &amp; Album",
    "pkg.photo.desc": "Professional coverage and a printed keepsake album for the cohort.",
    "pkg.photo.price": "from 60 RON / pers.",
    "pkg.banquet.title": "Banquet",
    "pkg.banquet.desc": "An optional sit-down dinner — added to the plan and priced per head.",
    "pkg.banquet.price": "from 120 RON / pers.",
    "pkg.caps.title": "Custom Caps",
    "pkg.caps.desc": "Personalized graduation caps for each student, priced by quantity.",
    "pkg.caps.price": "from 35 RON / cap",
    "pkg.plan.title": "Shareable Plan",
    "pkg.plan.desc": "A confirmable summary with QR — circulate it to the whole class in one link.",
    "pkg.plan.price": "included",
    "why.eyebrow": "Why Apogee",
    "why.title": 'Built so the numbers <span class="accent">never lie</span>',
    "why.i1.title": "Money never hallucinated",
    "why.i1.desc": "Every price comes from a tested deterministic engine — not the model.",
    "why.i2.title": "Live re-pricing",
    "why.i2.desc": "Swap an item and totals, VAT and per-graduate cost update instantly.",
    "why.i3.title": "Bilingual EN / RO",
    "why.i3.desc": "The concierge speaks both languages, end to end.",
    "why.i4.title": "Shareable confirm",
    "why.i4.desc": "One link, one QR — the class plan circulates and gets confirmed.",
    "band.eyebrow": "On real catalog data",
    "band.title": 'Built for <span class="accent--apex">Hack A Ton 2026</span>',
    "band.lede":
      "Apogee runs on the real Star Global Academic catalog — by Venue Dynamics. A chat-first concierge that turns a cohort and a budget into a priced, confirmable class plan.",
    "band.cta": "Request a demo",
    "faq.eyebrow": "Good to know",
    "faq.title": 'Frequently <span class="accent">asked</span>',
    "faq.lede": "The questions class reps ask most. Anything else — reach out and we'll answer.",
    "faq.q1":
      '<span class="q-mark" aria-hidden="true">Q.</span> How do you keep the pricing accurate?',
    "faq.a1":
      "The model only chooses <em>which</em> catalog SKUs go in the cart, through typed tools. A pure TypeScript engine computes every total, VAT split and per-graduate figure in integer bani. No number is ever generated by the language model.",
    "faq.q3": '<span class="q-mark" aria-hidden="true">Q.</span> What exactly is a "class plan"?',
    "faq.a3":
      "A shareable summary of everything the cohort booked — packages, photo and album options, banquet, caps — with the full cost breakdown and a QR code to confirm and circulate.",
    "faq.q4": '<span class="q-mark" aria-hidden="true">Q.</span> Where does the catalog come from?',
    "faq.a4":
      "Real Star Global Academic catalog data. Prices, options and availability reflect the actual offering, not placeholders.",
    "faq.q5":
      '<span class="q-mark" aria-hidden="true">Q.</span> Can we adjust the plan after proposing?',
    "faq.a5":
      "Yes — swap anything in or out and the engine re-prices live, so the per-graduate figure always reflects the current cart.",
    "contact.eyebrow": "Get in touch",
    "contact.title": 'Let\'s plan your <span class="accent">graduation</span>',
    "contact.desc":
      "Whether you're a class rep with 180 graduates or a school coordinating several cohorts, tell us a little and we'll show you a priced plan.",
    "contact.l1": "Made by",
    "contact.l4": "Languages",
    "contact.l4v": "English · Română",
    "contact.form.title": "Request a demo",
    "contact.form.name": "Full name",
    "contact.form.cohort": "Cohort size",
    "contact.form.email": "Email",
    "contact.form.email.ph": "you@school.edu",
    "contact.form.message": "Message",
    "contact.form.message.ph": "We're graduating in June, budget around 250 RON each…",
    "contact.form.send": "Send request",
    "contact.form.note": "Concept page — this form is illustrative and does not submit.",
    "footer.about":
      "Conversational booking for academic celebrations. The model proposes; a deterministic engine prices every number. By Venue Dynamics.",
    "footer.product": "Product",
    "footer.company": "Company",
    "footer.admin": "Star Global admin",
    "footer.sample": "Sample plan",
    "footer.languages": "Languages",
    "footer.lang.en": "English",
    "footer.tag": "Concept rebrand.",
    "footer.totop": "Back to top ↑",
  },
};

function LogoMark({ withDefs }: { withDefs: boolean }) {
  return (
    <svg
      className="logo__mark"
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      {withDefs && (
        <defs>
          <linearGradient id="orbit" x1="24" y1="94" x2="72" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#b026ff" stopOpacity="0.10" />
            <stop offset="0.45" stopColor="#b026ff" stopOpacity="0.75" />
            <stop offset="0.85" stopColor="#ff2d87" />
            <stop offset="1" stopColor="#ff7ab8" />
          </linearGradient>
          <radialGradient id="apex" cx="50%" cy="42%" r="62%">
            <stop offset="0" stopColor="#fff0c2" />
            <stop offset="0.45" stopColor="#ffd24a" />
            <stop offset="1" stopColor="#ff2d87" />
          </radialGradient>
          <radialGradient id="halo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffd24a" stopOpacity="0.5" />
            <stop offset="0.62" stopColor="#ff6bbf" stopOpacity="0.12" />
            <stop offset="1" stopColor="#ff2d87" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      <path
        d="M68 32 C 96 36 100 64 86 86"
        stroke="#b026ff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.3"
      />
      <path
        d="M24 94 C 27 56 44 32 68 32"
        stroke="url(#orbit)"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="94" r="4.4" fill="#b026ff" />
      <circle cx="68" cy="32" r="24" fill="url(#halo)" />
      <circle cx="68" cy="32" r="13" fill="url(#apex)" />
      <circle cx="63.8" cy="27.8" r="3.2" fill="#ffffff" opacity="0.55" />
    </svg>
  );
}

export function ApogeeLanding() {
  const [lang, setLang] = useState<Lang>("ro");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [year, setYear] = useState<number | null>(null);

  // ---- Packages scroll-freeze ----
  // The feature card and a same-height framed window are pinned; the add-on rail
  // translates within the window as the section scrolls. winH = feature height,
  // travel = how far the rail must move (rail content height − window height).
  const pkgStageRef = useRef<HTMLDivElement>(null);
  const pkgFeatureRef = useRef<HTMLElement>(null);
  const pkgRailRef = useRef<HTMLDivElement>(null);
  const [pkg, setPkg] = useState<{ winH: number; travel: number; pinTop: number; pinned: boolean }>(
    {
      winH: 0,
      travel: 0,
      pinTop: PKG_PIN_MIN_TOP,
      pinned: false,
    },
  );

  const measurePkg = useCallback(() => {
    const feature = pkgFeatureRef.current;
    const rail = pkgRailRef.current;
    const mql = typeof window.matchMedia === "function" ? window.matchMedia : null;
    const wideEnough = mql ? mql("(min-width: 1081px)").matches : false;
    const reducedMotion = mql ? mql("(prefers-reduced-motion: reduce)").matches : false;
    if (!feature || !rail || !wideEnough || reducedMotion) {
      setPkg((prev) =>
        prev.pinned ? { winH: 0, travel: 0, pinTop: PKG_PIN_MIN_TOP, pinned: false } : prev,
      );
      return;
    }
    const winH = feature.offsetHeight;
    const travel = Math.max(0, rail.scrollHeight - winH);
    // Center the frozen panel vertically; clamp so it never rises under the nav.
    const pinTop = Math.max(PKG_PIN_MIN_TOP, Math.round((window.innerHeight - winH) / 2));
    setPkg({ winH, travel, pinTop, pinned: travel > 0 });
  }, []);

  // Re-measure on mount, on feature/rail resize, on window resize, and on language
  // change (copy length shifts the heights).
  useEffect(() => {
    measurePkg();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => measurePkg());
      if (pkgFeatureRef.current) ro.observe(pkgFeatureRef.current);
      if (pkgRailRef.current) ro.observe(pkgRailRef.current);
    }
    window.addEventListener("resize", measurePkg);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measurePkg);
    };
  }, [measurePkg, lang]);

  // Drive the rail's translate from how far the pinned stage has scrolled.
  useEffect(() => {
    const rail = pkgRailRef.current;
    if (!rail) return;
    if (!pkg.pinned || pkg.travel <= 0) {
      rail.style.transform = "";
      return;
    }
    const onScroll = () => {
      const stage = pkgStageRef.current;
      if (!stage) return;
      const top = stage.getBoundingClientRect().top;
      const progress = Math.min(1, Math.max(0, (pkg.pinTop - top) / pkg.travel));
      rail.style.transform = `translateY(${-(progress * pkg.travel)}px)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [pkg]);

  // Initial language: ?lang= wins, then saved choice, else Romanian default.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let initial = params.get("lang");
    if (!initial) {
      try {
        initial = localStorage.getItem("apg-lang");
      } catch {
        /* localStorage unavailable */
      }
    }
    if (initial === "en") setLang("en");
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
  }, [lang]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  function chooseLang(next: Lang) {
    setLang(next);
    try {
      localStorage.setItem("apg-lang", next);
    } catch {
      /* localStorage unavailable */
    }
  }

  const dict = I18N[lang];
  const t = (key: string) => dict[key] ?? "";

  // i18n strings may contain inline markup (<span>, <br />, <em>, entities),
  // applied via innerHTML exactly as the source HTML page did.
  type TProps = { as?: ElementType; k: string; href?: string } & HTMLAttributes<HTMLElement>;
  const T = ({ as: Tag = "span", k, ...rest }: TProps) => (
    <Tag {...rest} dangerouslySetInnerHTML={{ __html: t(k) }} />
  );

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="apg-landing">
      <a href="#main" className="skip-link">
        <T as="span" k="a11y.skip" />
      </a>

      {/* ============== NAV ============== */}
      <header className={`nav ${scrolled ? "is-scrolled" : ""}`} id="nav">
        <div className="nav__inner container">
          <a href="#top" className="logo" aria-label="Apogee — Concierge de Absolvire">
            <LogoMark withDefs />
            <span className="logo__text">
              <strong>Apogee</strong>
              <T as="small" k="brand.sub" />
            </span>
          </a>

          <nav
            className={`nav__links ${menuOpen ? "is-open" : ""}`}
            id="navLinks"
            aria-label="Principal"
          >
            <a href="#author" onClick={closeMenu}>
              <T k="nav.catalog" />
            </a>
            <a href="#how" onClick={closeMenu}>
              <T k="nav.how" />
            </a>
            <a href="#packages" onClick={closeMenu}>
              <T k="nav.packages" />
            </a>
            <a href="#why" onClick={closeMenu}>
              <T k="nav.why" />
            </a>
            <a href="#faq" onClick={closeMenu}>
              <T k="nav.faq" />
            </a>
            <a href="#contact" onClick={closeMenu}>
              <T k="nav.contact" />
            </a>
          </nav>

          <div className="lang-toggle" id="langToggle" role="group" aria-label="Language / Limbă">
            <button type="button" onClick={() => chooseLang("ro")} aria-pressed={lang === "ro"}>
              RO
            </button>
            <button type="button" onClick={() => chooseLang("en")} aria-pressed={lang === "en"}>
              EN
            </button>
          </div>

          <Link href="/concierge" className="btn btn--primary nav__cta">
            {t("nav.cta")}
          </Link>

          <button
            className="nav__burger"
            id="navBurger"
            aria-label="Meniu"
            aria-expanded={menuOpen}
            aria-controls="navLinks"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main id="main">
        {/* ============== HERO ============== */}
        <section className="hero" id="top">
          <div className="hero__glow" aria-hidden="true" />
          <div className="hero__content container">
            <T as="p" className="eyebrow" k="hero.eyebrow" />
            <T as="h1" className="hero__title" k="hero.title" />
            <T as="p" className="hero__subtitle" k="hero.subtitle" />
            <div className="hero__actions">
              <Link href="/concierge" className="btn btn--primary btn--lg">
                {t("hero.cta1")}
              </Link>
              <Link href="/admin" className="btn btn--ghost btn--lg">
                {t("hero.cta2")}
              </Link>
              <Link href="/order/SGA-7F3K" className="hero__sample">
                {t("hero.sample")}
              </Link>
            </div>
            <div className="hero__meta">
              <div>
                <strong>100%</strong>
                <T k="hero.stat1" />
              </div>
              <div>
                <strong>EN / RO</strong>
                <T k="hero.stat2" />
              </div>
              <div>
                <strong>1 plan</strong>
                <T k="hero.stat3" />
              </div>
            </div>
          </div>
        </section>

        {/* ============== AUTHOR — supply side (PDF → live catalog → deploy) ============== */}
        <section className="section" id="author">
          <div className="container">
            <div className="section__head">
              <div>
                <T as="p" className="eyebrow" k="author.eyebrow" />
                <T as="h2" className="section__title" k="author.title" />
              </div>
              <T as="p" className="section__lede" k="author.lede" />
            </div>

            <ol className="steps">
              <li className="step" data-n="01">
                <T as="span" className="step__no" k="author.s1.no" />
                <T as="h3" k="author.s1.title" />
                <T as="p" k="author.s1.desc" />
              </li>
              <li className="step" data-n="02">
                <T as="span" className="step__no" k="author.s2.no" />
                <T as="h3" k="author.s2.title" />
                <T as="p" k="author.s2.desc" />
              </li>
              <li className="step" data-n="03">
                <T as="span" className="step__no" k="author.s3.no" />
                <T as="h3" k="author.s3.title" />
                <T as="p" k="author.s3.desc" />
              </li>
              <li className="step step--apex" data-n="04">
                <T as="span" className="step__no" k="author.s4.no" />
                <T as="h3" k="author.s4.title" />
                <T as="p" k="author.s4.desc" />
              </li>
            </ol>

            <div className="author__cta">
              <Link href="/admin" className="btn btn--primary btn--lg">
                {t("author.cta")}
              </Link>
            </div>
          </div>
        </section>

        {/* ============== PROOF — real Star Global stats (reused, never invented) ============== */}
        <section className="strip" id="proof">
          <div className="container">
            <T as="p" className="eyebrow center" k="proof.eyebrow" />
            <T
              as="h2"
              className="section__title center"
              style={{ marginBottom: 54 }}
              k="proof.title"
            />
            <div className="proof__grid">
              <div className="proof__item">
                <T as="span" className="proof__num" k="proof.s1.num" />
                <T as="span" className="proof__lbl" k="proof.s1.lbl" />
              </div>
              <div className="proof__item">
                <T as="span" className="proof__num" k="proof.s2.num" />
                <T as="span" className="proof__lbl" k="proof.s2.lbl" />
              </div>
              <div className="proof__item">
                <T as="span" className="proof__num" k="proof.s3.num" />
                <T as="span" className="proof__lbl" k="proof.s3.lbl" />
              </div>
              <div className="proof__item">
                <T as="span" className="proof__num" k="proof.s4.num" />
                <T as="span" className="proof__lbl" k="proof.s4.lbl" />
              </div>
            </div>
          </div>
        </section>

        {/* ============== HOW IT WORKS — demand side (book by chat) ============== */}
        <section className="section" id="how">
          <div className="container">
            <div className="section__head">
              <div>
                <T as="p" className="eyebrow" k="how.eyebrow" />
                <T as="h2" className="section__title" k="how.title" />
              </div>
              <T as="p" className="section__lede" k="how.lede" />
            </div>

            <ol className="steps">
              <li className="step" data-n="01">
                <T as="span" className="step__no" k="how.s1.no" />
                <T as="h3" k="how.s1.title" />
                <T as="p" k="how.s1.desc" />
              </li>
              <li className="step" data-n="02">
                <T as="span" className="step__no" k="how.s2.no" />
                <T as="h3" k="how.s2.title" />
                <T as="p" k="how.s2.desc" />
              </li>
              <li className="step step--apex" data-n="03">
                <T as="span" className="step__no" k="how.s3.no" />
                <T as="h3" k="how.s3.title" />
                <T as="p" k="how.s3.desc" />
              </li>
              <li className="step" data-n="04">
                <T as="span" className="step__no" k="how.s4.no" />
                <T as="h3" k="how.s4.title" />
                <T as="p" k="how.s4.desc" />
              </li>
            </ol>
          </div>
        </section>

        {/* ============== PACKAGES (scroll-freeze) ============== */}
        <section className="section" id="packages">
          <div className="container">
            <div className="section__head">
              <div>
                <T as="p" className="eyebrow" k="pkg.eyebrow" />
                <T as="h2" className="section__title" k="pkg.title" />
              </div>
              <T as="p" className="section__lede" k="pkg.lede" />
            </div>

            {/* The feature card freezes while the add-on cards translate inside a framed
                window of the SAME height beside it — clipped top and bottom — as the
                section scrolls. Heights are measured at runtime (see the pkg* effects);
                under 1080px or reduced-motion it degrades to a normal stacked column. */}
            <div
              ref={pkgStageRef}
              className={`pkg__stage ${pkg.pinned ? "is-pinned" : ""}`}
              style={pkg.pinned ? { height: pkg.winH + pkg.travel } : undefined}
            >
              <div
                className="pkg__sticky"
                style={pkg.pinned ? { height: pkg.winH, top: pkg.pinTop } : undefined}
              >
                <div className="pkg__cols">
                  <article ref={pkgFeatureRef} className="card card--feature">
                    <T as="p" className="card__kicker" k="pkg.feat.kicker" />
                    <T as="h3" k="pkg.feat.title" />
                    <T as="p" k="pkg.feat.desc" />
                    <ul className="card__chips">
                      <T as="li" k="pkg.feat.c1" />
                      <T as="li" k="pkg.feat.c2" />
                      <T as="li" k="pkg.feat.c3" />
                      <T as="li" k="pkg.feat.c4" />
                      <T as="li" k="pkg.feat.c5" />
                    </ul>
                    <div className="card__foot">
                      <span className="price">
                        <T as="strong" k="pkg.feat.price" />
                        <T as="span" className="est" k="pkg.feat.est" />
                      </span>
                      <Link href="/concierge" className="btn btn--primary">
                        {t("pkg.feat.cta")}
                      </Link>
                    </div>
                  </article>

                  <div
                    className="pkg__window"
                    style={pkg.pinned ? { height: pkg.winH } : undefined}
                  >
                    <div ref={pkgRailRef} className="cards__rail">
                      <article className="card">
                        <T as="p" className="card__kicker" k="pkg.add" />
                        <T as="h3" k="pkg.photo.title" />
                        <T as="p" k="pkg.photo.desc" />
                        <div className="card__foot">
                          <span className="price">
                            <T as="strong" k="pkg.photo.price" />
                            <T as="span" className="est" k="pkg.est" />
                          </span>
                          <a href="#contact" className="link-arrow">
                            <T k="pkg.addlink" />
                          </a>
                        </div>
                      </article>

                      <article className="card">
                        <T as="p" className="card__kicker" k="pkg.add" />
                        <T as="h3" k="pkg.banquet.title" />
                        <T as="p" k="pkg.banquet.desc" />
                        <div className="card__foot">
                          <span className="price">
                            <T as="strong" k="pkg.banquet.price" />
                            <T as="span" className="est" k="pkg.est" />
                          </span>
                          <a href="#contact" className="link-arrow">
                            <T k="pkg.addlink" />
                          </a>
                        </div>
                      </article>

                      <article className="card">
                        <T as="p" className="card__kicker" k="pkg.personalize" />
                        <T as="h3" k="pkg.caps.title" />
                        <T as="p" k="pkg.caps.desc" />
                        <div className="card__foot">
                          <span className="price">
                            <T as="strong" k="pkg.caps.price" />
                            <T as="span" className="est" k="pkg.est" />
                          </span>
                          <a href="#contact" className="link-arrow">
                            <T k="pkg.addlink" />
                          </a>
                        </div>
                      </article>

                      <article className="card">
                        <T as="p" className="card__kicker" k="pkg.included" />
                        <T as="h3" k="pkg.plan.title" />
                        <T as="p" k="pkg.plan.desc" />
                        <div className="card__foot">
                          <span className="price">
                            <T as="strong" k="pkg.plan.price" />
                          </span>
                          <a href="#contact" className="link-arrow">
                            <T k="pkg.seelink" />
                          </a>
                        </div>
                      </article>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============== WHY APOGEE ============== */}
        <section className="strip" id="why">
          <div className="container">
            <T as="p" className="eyebrow center" k="why.eyebrow" />
            <T
              as="h2"
              className="section__title center"
              style={{ marginBottom: 54 }}
              k="why.title"
            />
            <div className="strip__grid">
              <div className="strip__item">
                <div className="strip__icon" aria-hidden="true">
                  🔒
                </div>
                <T as="h4" k="why.i1.title" />
                <T as="p" k="why.i1.desc" />
              </div>
              <div className="strip__item">
                <div className="strip__icon" aria-hidden="true">
                  ⚡
                </div>
                <T as="h4" k="why.i2.title" />
                <T as="p" k="why.i2.desc" />
              </div>
              <div className="strip__item">
                <div className="strip__icon" aria-hidden="true">
                  🌍
                </div>
                <T as="h4" k="why.i3.title" />
                <T as="p" k="why.i3.desc" />
              </div>
              <div className="strip__item">
                <div className="strip__icon" aria-hidden="true">
                  🎓
                </div>
                <T as="h4" k="why.i4.title" />
                <T as="p" k="why.i4.desc" />
              </div>
            </div>
          </div>
        </section>

        {/* ============== CTA BAND ============== */}
        <section className="band">
          <div className="band__inner container">
            <div>
              <T as="p" className="eyebrow" k="band.eyebrow" />
              <T as="h2" k="band.title" />
              <T as="p" className="band__lede" k="band.lede" />
            </div>
            <a href="#contact" className="btn btn--primary btn--lg">
              <T k="band.cta" />
            </a>
          </div>
        </section>

        {/* ============== FAQ ============== */}
        <section className="section" id="faq">
          <div className="container">
            <div className="section__head">
              <div>
                <T as="p" className="eyebrow" k="faq.eyebrow" />
                <T as="h2" className="section__title" k="faq.title" />
              </div>
              <T as="p" className="section__lede" k="faq.lede" />
            </div>

            <div className="faq__list">
              <div className="faq__item">
                <T as="h3" className="faq__q" k="faq.q1" />
                <T as="p" className="faq__a" k="faq.a1" />
              </div>
              <div className="faq__item">
                <T as="h3" className="faq__q" k="faq.q3" />
                <T as="p" className="faq__a" k="faq.a3" />
              </div>
              <div className="faq__item">
                <T as="h3" className="faq__q" k="faq.q4" />
                <T as="p" className="faq__a" k="faq.a4" />
              </div>
              <div className="faq__item">
                <T as="h3" className="faq__q" k="faq.q5" />
                <T as="p" className="faq__a" k="faq.a5" />
              </div>
            </div>
          </div>
        </section>

        {/* ============== CONTACT ============== */}
        <section className="section" id="contact">
          <div className="contact__grid container">
            <div className="contact__info">
              <T as="p" className="eyebrow" k="contact.eyebrow" />
              <T as="h2" className="section__title" k="contact.title" />
              <T as="p" k="contact.desc" />

              <ul className="contact__list">
                <li>
                  <T as="span" className="contact__lbl" k="contact.l1" />
                  <span>Venue Dynamics · Hack A Ton 2026</span>
                </li>
                <li>
                  <span className="contact__lbl">Email</span>
                  <a href="mailto:hello@apogee.dev">hello@apogee.dev</a>
                </li>
                <li>
                  <span className="contact__lbl">Catalog</span>
                  <span>Star Global Academic</span>
                </li>
                <li>
                  <T as="span" className="contact__lbl" k="contact.l4" />
                  <T as="span" k="contact.l4v" />
                </li>
              </ul>
            </div>

            <form
              className="form"
              id="contactForm"
              noValidate
              onSubmit={(e: FormEvent) => e.preventDefault()}
            >
              <T as="h3" k="contact.form.title" />
              <div className="form__row">
                <label>
                  <T as="span" k="contact.form.name" />
                  <input type="text" name="name" autoComplete="name" placeholder="Maria Popescu" />
                </label>
                <label>
                  <T as="span" k="contact.form.cohort" />
                  <input type="number" name="cohort" min={1} max={2000} placeholder="180" />
                </label>
              </div>
              <label>
                <T as="span" k="contact.form.email" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder={t("contact.form.email.ph")}
                />
              </label>
              <label>
                <T as="span" k="contact.form.message" />
                <textarea name="message" rows={4} placeholder={t("contact.form.message.ph")} />
              </label>
              <button type="submit" className="btn btn--primary btn--lg btn--full">
                {t("contact.form.send")}
              </button>
              <T as="p" className="form__note" k="contact.form.note" />
            </form>
          </div>
        </section>
      </main>

      {/* ============== FOOTER ============== */}
      <footer className="footer">
        <div className="footer__grid container">
          <div>
            <a href="#top" className="logo" aria-label="Apogee — Concierge de Absolvire">
              <LogoMark withDefs={false} />
              <span className="logo__text">
                <strong>Apogee</strong>
                <T as="small" k="brand.sub" />
              </span>
            </a>
            <T as="p" className="footer__about" k="footer.about" />
          </div>
          <div>
            <T as="h6" k="footer.product" />
            <ul>
              <li>
                <a href="#author">
                  <T k="nav.catalog" />
                </a>
              </li>
              <li>
                <a href="#how">
                  <T k="nav.how" />
                </a>
              </li>
              <li>
                <a href="#packages">
                  <T k="nav.packages" />
                </a>
              </li>
              <li>
                <a href="#why">
                  <T k="nav.why" />
                </a>
              </li>
              <li>
                <a href="#faq">
                  <T k="nav.faq" />
                </a>
              </li>
            </ul>
          </div>
          <div>
            <T as="h6" k="footer.company" />
            <ul>
              <li>Venue Dynamics</li>
              <li>Hack A Ton 2026</li>
              <li>Star Global Academic</li>
              <li>
                <Link href="/admin">{t("footer.admin")}</Link>
              </li>
              <li>
                <Link href="/order/SGA-7F3K">{t("footer.sample")}</Link>
              </li>
              <li>
                <a href="#contact">
                  <T k="nav.contact" />
                </a>
              </li>
            </ul>
          </div>
          <div>
            <T as="h6" k="footer.languages" />
            <ul>
              <T as="li" k="footer.lang.en" />
              <li>Română</li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom container">
          <small>
            © {year ?? ""} Apogee · Venue Dynamics. <T k="footer.tag" />
          </small>
          <small>
            <a href="#top">
              <T k="footer.totop" />
            </a>
          </small>
        </div>
      </footer>
    </div>
  );
}
