// ===========================================================================
// Apogee landing — content + data (LANE I5)
// Single source of every user-facing string + structured datum on the marketing
// page, keyed by locale. EN/RO-ready: components read marketingContent[locale]
// (default "en"), so swapping in next-intl later is a data-source change, not a
// JSX restructure. No copy is hard-coded in components.
//
// Routes are locale-invariant and live here once. Real Star Global numbers only —
// nothing numeric is invented (prices are computed solely in packages/core).
// ===========================================================================

export type Locale = "en" | "ro";

/** App-surface routes the landing links into. Never edited by other lanes' copy. */
export const routes = {
  concierge: "/concierge",
  admin: "/admin",
  sampleOrder: "/order/SGA-7F3K",
  about: "#about",
  story: "#story",
  market: "#market",
  everything: "#everything",
  team: "#team",
} as const;

export interface Stat {
  value: string;
  label: string;
}
export interface NamedItem {
  title: string;
  body: string;
}
export interface Persona {
  tag: string;
  title: string;
  body: string;
}
export interface TeamMember {
  /** Initials shown in the placeholder avatar until a real photo is supplied. */
  initials: string;
  name: string;
  role: string;
  focus: string;
  /** null → decorative placeholder avatar; set a path to drop in a real headshot. */
  photo: string | null;
}
export interface NavLink {
  label: string;
  href: string;
}

export interface Marketing {
  meta: { title: string; description: string };
  nav: { brand: string; links: NavLink[]; menuLabel: string };
  hero: {
    eyebrow: string;
    title: string;
    titleAccent: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    ctaTertiary: string;
  };
  about: {
    id: string;
    eyebrow: string;
    heading: string;
    lede: string;
    principle: string;
    principleNote: string;
    points: NamedItem[];
  };
  story: {
    id: string;
    eyebrow: string;
    heading: string;
    motto: string;
    body: string[];
    stats: Stat[];
    imageAlt: string;
  };
  market: {
    id: string;
    eyebrow: string;
    heading: string;
    lede: string;
    proof: Stat[];
    horizonHeading: string;
    horizon: string[];
    note: string;
  };
  everything: {
    id: string;
    eyebrow: string;
    heading: string;
    lede: string;
    personasHeading: string;
    personas: Persona[];
    engine: NamedItem;
    wowHeading: string;
    wow: NamedItem[];
    whitelabel: NamedItem;
  };
  team: {
    id: string;
    eyebrow: string;
    heading: string;
    lede: string;
    members: TeamMember[];
  };
  footer: {
    tagline: string;
    links: NavLink[];
    attribution: string;
    rights: string;
  };
}

const STORY_STATS_EN: Stat[] = [
  { value: "15", label: "years of operation" },
  { value: "55,000+", label: "graduates celebrated" },
  { value: "350,000", label: "clients served" },
  { value: "1,500+", label: "events produced" },
];

const STORY_STATS_RO: Stat[] = [
  { value: "15", label: "ani de activitate" },
  { value: "55.000+", label: "absolvenți sărbătoriți" },
  { value: "350.000", label: "clienți serviți" },
  { value: "1.500+", label: "evenimente produse" },
];

const TEAM_EN: TeamMember[] = [
  {
    initials: "FE",
    name: "Frontend Engineer",
    role: "Engineering · Frontend",
    focus: "Owns the concierge chat UI + the live order panel.",
    photo: null,
  },
  {
    initials: "BE",
    name: "Backend Engineer",
    role: "Engineering · Engine",
    focus: "Owns the deterministic pricing engine and catalog data.",
    photo: null,
  },
  {
    initials: "AI",
    name: "AI / Prompt Lead",
    role: "Applied AI",
    focus: "Owns the conversational agent and typed tool design.",
    photo: null,
  },
  {
    initials: "DS",
    name: "Product Designer",
    role: "Design",
    focus: "Owns the Apogee brand, the UI, and the media kit.",
    photo: null,
  },
];

const TEAM_RO: TeamMember[] = [
  {
    initials: "FE",
    name: "Inginer Frontend",
    role: "Inginerie · Frontend",
    focus: "Deține interfața de chat și panoul comenzii în timp real.",
    photo: null,
  },
  {
    initials: "BE",
    name: "Inginer Backend",
    role: "Inginerie · Motor",
    focus: "Deține motorul determinist de prețuri și datele din catalog.",
    photo: null,
  },
  {
    initials: "AI",
    name: "Lead AI / Prompt",
    role: "AI aplicat",
    focus: "Deține agentul conversațional și uneltele tipizate.",
    photo: null,
  },
  {
    initials: "DS",
    name: "Designer de Produs",
    role: "Design",
    focus: "Deține brandul Apogee, interfața și kitul de presă.",
    photo: null,
  },
];

export const marketingContent: Record<Locale, Marketing> = {
  en: {
    meta: {
      title: "Apogee — Every event has a peak",
      description:
        "Apogee by Venew Dynamics plans any event in one conversation — the right package, honest math, a clear itemized plan. Launching on Star Global Academic's real graduation catalog.",
    },
    nav: {
      brand: "Apogee",
      menuLabel: "Open navigation menu",
      links: [
        { label: "About", href: routes.about },
        { label: "Story", href: routes.story },
        { label: "Market", href: routes.market },
        { label: "Everything", href: routes.everything },
        { label: "Team", href: routes.team },
      ],
    },
    hero: {
      eyebrow: "Apogee — by Venew Dynamics",
      title: "Every event has",
      titleAccent: "a peak.",
      subtitle:
        "Apogee plans any event in a single conversation — it assembles the right package, keeps the math honest, and hands back a clear, itemized plan. Launching on Star Global Academic's real graduation catalog.",
      ctaPrimary: "Start planning",
      ctaSecondary: "Star Global admin",
      ctaTertiary: "View sample class plan",
    },
    about: {
      id: "about",
      eyebrow: "What Apogee is",
      heading: "A conversational booking and operations platform for high-emotion events",
      lede: "Graduations, weddings, galas — high-emotion, multi-stakeholder, deadline-driven events where a hundred small decisions used to live in forms, PDFs, and an 80-family group chat. Apogee replaces all of it with one conversation.",
      principle: "The LLM proposes; the deterministic engine disposes.",
      principleNote:
        "The model runs the conversation and selects catalog items through typed tools. A deterministic engine owns every price, rule, and total — integer bani, computed in one place, never improvised. The plan is exact, not a guess.",
      points: [
        {
          title: "One conversation",
          body: "Describe the event once; Apogee assembles the right package and adapts as you change your mind, recomputing live.",
        },
        {
          title: "Honest math",
          body: "Real prices from a real catalog. Estimates are flagged, minimums are explained, nothing is silently summed.",
        },
        {
          title: "Itemized & shareable",
          body: "Every plan ends in a clear, line-by-line summary with a booking reference and a shareable link.",
        },
      ],
    },
    story: {
      id: "story",
      eyebrow: "Where Apogee comes from",
      heading: "Built on Star Global Academic's operational reality",
      motto: "Keep Calm & Graduate Like a Star",
      body: [
        "Star Global Academic has spent fifteen years making graduations unforgettable on the Constanța / Mamaia coast — gowns and caps, ceremonies, photo and video, banquets, after-parties and albums.",
        "They are producers, not intermediaries: they own the catalog, the venues, and the delivery. That depth is exactly what a deterministic engine needs to price honestly — and it is where Apogee grew from.",
      ],
      stats: STORY_STATS_EN,
      imageAlt: "A graduation celebration on the Mamaia coast at its peak moment — the cap toss.",
    },
    market: {
      id: "market",
      eyebrow: "The opportunity",
      heading: "Academic celebrations at scale — and every event after",
      lede: "Every class, every year, in every city runs the same scramble. Star Global's own numbers show the demand is real, repeating, and far larger than one partner.",
      proof: STORY_STATS_EN,
      horizonHeading: "One engine, every celebration",
      horizon: ["Weddings", "Proms", "Corporate galas", "Banquets & festivals"],
      note: "Graduations are the wedge. The same conversational engine prices a wedding, a prom, or a corporate gala — and, eventually, scales from one coast to any city.",
    },
    everything: {
      id: "everything",
      eyebrow: "Everything Apogee does",
      heading: "Two people, one conversation, a platform underneath",
      lede: "Apogee serves both sides of a graduation — and packs the operational depth that turns a booking tool into Graduation OS.",
      personasHeading: "Built for two personas",
      personas: [
        {
          tag: "Class Rep",
          title: "Books the whole promotion",
          body: "One representative describes the class, sets the budget, and books the entire package — ceremony tier, photo and video, banquet, after-party — in a single chat.",
        },
        {
          tag: "Graduate",
          title: "Personalizes their experience",
          body: "Each graduate verifies the spelling on their own diploma, picks a gown size, and adds personal photo slots — without touching anyone else's order.",
        },
      ],
      engine: {
        title: "The deterministic pricing engine",
        body: "Every price, discount, VAT line, and group-minimum rule is computed by a typed engine in integer bani. The AI never invents a number — so the total is always exact and traceable to the catalog.",
      },
      wowHeading: "The moments that make people lean in",
      wow: [
        {
          title: "Live budget pivot",
          body: 'Say "32 graduates now, under 8,000 RON" mid-plan and the whole package recomputes instantly.',
        },
        {
          title: "Artist economics",
          body: "Headliner fees split across the class size, so the per-graduate cost is honest before anyone commits.",
        },
        {
          title: "Shareable class plan + QR",
          body: "A link and a QR open the itemized plan on any phone — same numbers, no account needed.",
        },
        {
          title: "Threshold coach",
          body: '"After-party needs 50 guests; you have 32 — pool with another class, or skip?" Rules become guidance, not dead ends.',
        },
      ],
      whitelabel: {
        title: "Whitelabel & multi-event vision",
        body: "A city→vendor sourcing engine ingests local vendors into the same catalog Apogee already prices — so a new city, or a whole new event type, goes live in an afternoon.",
      },
    },
    team: {
      id: "team",
      eyebrow: "Who builds Apogee",
      heading: "Venew Dynamics",
      lede: "A small studio building across full-stack web, applied AI, and product design. Venew — venue + new — Dynamics: trajectory, motion, the peak.",
      members: TEAM_EN,
    },
    footer: {
      tagline: "Every event has a peak.",
      links: [
        { label: "Start planning", href: routes.concierge },
        { label: "Star Global admin", href: routes.admin },
        { label: "About", href: routes.about },
        { label: "Story", href: routes.story },
      ],
      attribution: "Apogee — by Venew Dynamics",
      rights: "Launching on Star Global Academic's real catalog.",
    },
  },

  ro: {
    meta: {
      title: "Apogee — Fiecare eveniment are un punct culminant",
      description:
        "Apogee de la Venew Dynamics planifică orice eveniment într-o singură conversație — pachetul potrivit, calcule corecte, un plan clar și detaliat. Lansat pe catalogul real de absolvire Star Global Academic.",
    },
    nav: {
      brand: "Apogee",
      menuLabel: "Deschide meniul de navigare",
      links: [
        { label: "Despre", href: routes.about },
        { label: "Poveste", href: routes.story },
        { label: "Piață", href: routes.market },
        { label: "Tot", href: routes.everything },
        { label: "Echipă", href: routes.team },
      ],
    },
    hero: {
      eyebrow: "Apogee — de la Venew Dynamics",
      title: "Fiecare eveniment are",
      titleAccent: "un punct culminant.",
      subtitle:
        "Apogee planifică orice eveniment într-o singură conversație — asamblează pachetul potrivit, păstrează calculele corecte și vă oferă un plan clar și detaliat. Lansat pe catalogul real de absolvire Star Global Academic.",
      ctaPrimary: "Începe planificarea",
      ctaSecondary: "Administrare Star Global",
      ctaTertiary: "Vezi un plan exemplu",
    },
    about: {
      id: "about",
      eyebrow: "Ce este Apogee",
      heading:
        "O platformă conversațională de rezervări și operațiuni pentru evenimente cu emoție mare",
      lede: "Absolviri, nunți, gale — evenimente cu emoție mare, mulți participanți și termene strânse, unde o sută de decizii mici stăteau în formulare, PDF-uri și un grup de 80 de familii. Apogee le înlocuiește pe toate cu o conversație.",
      principle: "LLM-ul propune; motorul determinist dispune.",
      principleNote:
        "Modelul conduce conversația și alege articole din catalog prin unelte tipizate. Un motor determinist deține fiecare preț, regulă și total — în bani întregi, calculat într-un singur loc, niciodată improvizat. Planul este exact, nu o presupunere.",
      points: [
        {
          title: "O conversație",
          body: "Descrieți evenimentul o dată; Apogee asamblează pachetul potrivit și se adaptează când vă răzgândiți, recalculând în timp real.",
        },
        {
          title: "Calcule corecte",
          body: "Prețuri reale dintr-un catalog real. Estimările sunt marcate, minimele explicate, nimic nu se adună pe ascuns.",
        },
        {
          title: "Detaliat și partajabil",
          body: "Fiecare plan se încheie cu un rezumat clar, linie cu linie, o referință de rezervare și un link de partajat.",
        },
      ],
    },
    story: {
      id: "story",
      eyebrow: "De unde vine Apogee",
      heading: "Construit pe realitatea operațională a Star Global Academic",
      motto: "Keep Calm & Graduate Like a Star",
      body: [
        "Star Global Academic a petrecut cincisprezece ani făcând absolvirile de neuitat pe litoralul Constanța / Mamaia — robe și tocă, ceremonii, foto și video, banchete, after-party-uri și albume.",
        "Sunt producători, nu intermediari: dețin catalogul, locațiile și livrarea. Această profunzime este exact ce îi trebuie unui motor determinist ca să calculeze corect — și de aici a crescut Apogee.",
      ],
      stats: STORY_STATS_RO,
      imageAlt:
        "O sărbătoare de absolvire pe litoralul Mamaia în momentul culminant — aruncarea tocilor.",
    },
    market: {
      id: "market",
      eyebrow: "Oportunitatea",
      heading: "Sărbătorile academice la scară — și fiecare eveniment de după",
      lede: "Fiecare clasă, în fiecare an, în fiecare oraș trece prin aceeași agitație. Cifrele Star Global arată că cererea este reală, repetitivă și mult mai mare decât un singur partener.",
      proof: STORY_STATS_RO,
      horizonHeading: "Un motor, fiecare sărbătoare",
      horizon: ["Nunți", "Baluri", "Gale corporate", "Banchete și festivaluri"],
      note: "Absolvirile sunt vârful de lance. Același motor conversațional calculează o nuntă, un bal sau o gală corporate — și, în timp, scalează de la un litoral la orice oraș.",
    },
    everything: {
      id: "everything",
      eyebrow: "Tot ce face Apogee",
      heading: "Doi oameni, o conversație, o platformă dedesubt",
      lede: "Apogee servește ambele părți ale unei absolviri — și conține profunzimea operațională care transformă un instrument de rezervări în Graduation OS.",
      personasHeading: "Construit pentru două persoane",
      personas: [
        {
          tag: "Șef de promoție",
          title: "Rezervă toată promoția",
          body: "Un reprezentant descrie clasa, fixează bugetul și rezervă tot pachetul — ceremonie, foto și video, banchet, after-party — într-o singură conversație.",
        },
        {
          tag: "Absolvent",
          title: "Își personalizează experiența",
          body: "Fiecare absolvent verifică ortografia de pe propria diplomă, alege mărimea robei și adaugă sloturi foto personale — fără să atingă comanda altcuiva.",
        },
      ],
      engine: {
        title: "Motorul determinist de prețuri",
        body: "Fiecare preț, reducere, linie de TVA și regulă de minim de grup este calculat de un motor tipizat în bani întregi. AI-ul nu inventează niciodată o cifră — deci totalul este mereu exact și trasabil la catalog.",
      },
      wowHeading: "Momentele care îi fac pe oameni să se aplece înainte",
      wow: [
        {
          title: "Pivot de buget în timp real",
          body: "Spuneți „32 de absolvenți acum, sub 8.000 RON” în mijlocul planului și tot pachetul se recalculează instant.",
        },
        {
          title: "Economia artiștilor",
          body: "Onorariile cap de afiș se împart pe mărimea clasei, deci costul per absolvent este corect înainte de angajament.",
        },
        {
          title: "Plan de clasă partajabil + QR",
          body: "Un link și un cod QR deschid planul detaliat pe orice telefon — aceleași cifre, fără cont.",
        },
        {
          title: "Antrenor de praguri",
          body: "„After-party-ul are nevoie de 50 de invitați; aveți 32 — vă uniți cu altă clasă sau renunțați?” Regulile devin îndrumare, nu fundături.",
        },
      ],
      whitelabel: {
        title: "Viziunea whitelabel și multi-eveniment",
        body: "Un motor oraș→furnizor preia furnizorii locali în același catalog pe care Apogee deja îl calculează — deci un oraș nou, sau un tip nou de eveniment, intră în funcțiune într-o după-amiază.",
      },
    },
    team: {
      id: "team",
      eyebrow: "Cine construiește Apogee",
      heading: "Venew Dynamics",
      lede: "Un studio mic care construiește pe web full-stack, AI aplicat și design de produs. Venew — venue + new — Dynamics: traiectorie, mișcare, punctul culminant.",
      members: TEAM_RO,
    },
    footer: {
      tagline: "Fiecare eveniment are un punct culminant.",
      links: [
        { label: "Începe planificarea", href: routes.concierge },
        { label: "Administrare Star Global", href: routes.admin },
        { label: "Despre", href: routes.about },
        { label: "Poveste", href: routes.story },
      ],
      attribution: "Apogee — de la Venew Dynamics",
      rights: "Lansat pe catalogul real Star Global Academic.",
    },
  },
};

export const defaultLocale: Locale = "en";
