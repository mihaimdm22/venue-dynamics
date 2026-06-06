import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { About } from "../components/about";
import { Everything } from "../components/everything";
import { Hero } from "../components/hero";
import { Market } from "../components/market";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { StatBlock } from "../components/stat";
import { Story } from "../components/story";
import { Avatar, Team } from "../components/team";
import { marketingContent } from "../content";
import Landing, { metadata } from "../page";

afterEach(cleanup);

const en = marketingContent.en;

describe("Hero", () => {
  it("renders the brand headline 'Every event has a peak'", () => {
    render(<Hero />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent(/Every event has\s+a peak\./);
  });

  it("wires all three primary CTAs to their app surfaces", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: "Start planning" })).toHaveAttribute(
      "href",
      "/concierge",
    );
    expect(screen.getByRole("link", { name: "Star Global admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "View sample class plan" })).toHaveAttribute(
      "href",
      "/order/SGA-7F3K",
    );
  });
});

describe("About", () => {
  it("renders its heading and the inviolable principle", () => {
    render(<About />);
    expect(
      screen.getByRole("heading", { name: /conversational booking and operations platform/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/the deterministic engine disposes/i)).toBeInTheDocument();
    expect(screen.getByText(/integer bani/i)).toBeInTheDocument();
  });

  it("renders all three about points", () => {
    render(<About />);
    for (const point of en.about.points) {
      expect(screen.getByRole("heading", { name: point.title })).toBeInTheDocument();
    }
  });
});

describe("Story", () => {
  it("renders the Star Global origin narrative and motto", () => {
    render(<Story />);
    expect(
      screen.getByRole("heading", { name: /Star Global Academic's operational reality/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Keep Calm & Graduate Like a Star/)).toBeInTheDocument();
    expect(screen.getByText(/Constanța \/ Mamaia/)).toBeInTheDocument();
    expect(screen.getByText(/producers, not intermediaries/i)).toBeInTheDocument();
  });

  it("renders all four real Star Global stats", () => {
    render(<Story />);
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("55,000+")).toBeInTheDocument();
    expect(screen.getByText("350,000")).toBeInTheDocument();
    expect(screen.getByText("1,500+")).toBeInTheDocument();
  });

  it("uses an image with meaningful alt text", () => {
    render(<Story />);
    expect(screen.getByAltText(en.story.imageAlt)).toBeInTheDocument();
  });
});

describe("Market", () => {
  it("renders the opportunity framing and proof stats", () => {
    render(<Market />);
    expect(
      screen.getByRole("heading", { name: /Academic celebrations at scale/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/the demand is real, repeating/i)).toBeInTheDocument();
    expect(screen.getByText("55,000+")).toBeInTheDocument();
  });

  it("renders the multi-event expansion horizon", () => {
    render(<Market />);
    for (const vertical of en.market.horizon) {
      expect(screen.getByText(vertical)).toBeInTheDocument();
    }
    expect(screen.getByText("Weddings")).toBeInTheDocument();
    expect(screen.getByText("Corporate galas")).toBeInTheDocument();
  });
});

describe("Everything", () => {
  it("renders both personas", () => {
    render(<Everything />);
    expect(screen.getByText("Class Rep")).toBeInTheDocument();
    expect(screen.getByText("Graduate")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Books the whole promotion/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Personalizes their experience/i }),
    ).toBeInTheDocument();
  });

  it("renders the deterministic engine and every wow feature + whitelabel vision", () => {
    render(<Everything />);
    expect(
      screen.getByRole("heading", { name: /The deterministic pricing engine/i }),
    ).toBeInTheDocument();
    for (const feature of en.everything.wow) {
      expect(screen.getByRole("heading", { name: feature.title })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", { name: /Whitelabel & multi-event vision/i }),
    ).toBeInTheDocument();
  });
});

describe("Team", () => {
  it("renders the Venew Dynamics heading and a card per member", () => {
    render(<Team />);
    expect(screen.getByRole("heading", { name: "Venew Dynamics" })).toBeInTheDocument();
    const cards = screen.getAllByRole("listitem");
    expect(cards).toHaveLength(en.team.members.length);
    for (const member of en.team.members) {
      expect(screen.getByRole("heading", { name: member.name })).toBeInTheDocument();
      expect(screen.getByText(member.role)).toBeInTheDocument();
    }
  });

  it("renders a decorative initials avatar when no photo is supplied", () => {
    render(
      <Avatar member={{ initials: "ZZ", name: "Test", role: "Role", focus: "f", photo: null }} />,
    );
    expect(screen.getByText("ZZ")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders a real headshot with descriptive alt when a photo is supplied", () => {
    render(
      <Avatar
        member={{ initials: "AB", name: "Ana B", role: "Design", focus: "f", photo: "/p.png" }}
      />,
    );
    // next/image rewrites src to the optimizer URL (/_next/image?url=%2Fp.png&…); assert the
    // supplied photo path survives in the encoded src rather than the raw value.
    expect(screen.getByRole("img", { name: "Ana B, Design" })).toHaveAttribute(
      "src",
      expect.stringContaining("p.png"),
    );
  });
});

describe("SiteHeader + MobileNav", () => {
  it("exposes the primary nav links", () => {
    render(<SiteHeader />);
    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primary).getByRole("link", { name: "About" })).toHaveAttribute("href", "#about");
    expect(within(primary).getByRole("link", { name: "Story" })).toHaveAttribute("href", "#story");
  });

  it("toggles the mobile menu open and closed", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    const toggle = screen.getByRole("button", { name: en.nav.menuLabel });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const menu = document.getElementById("apg-mobile-menu");
    expect(menu).not.toBeNull();
    expect(within(menu as HTMLElement).getByRole("link", { name: "Market" })).toHaveAttribute(
      "href",
      "#market",
    );

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("apg-mobile-menu")).toBeNull();
  });

  it("closes the mobile menu when a link is selected", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    const toggle = screen.getByRole("button", { name: en.nav.menuLabel });
    await user.click(toggle);

    const menu = document.getElementById("apg-mobile-menu") as HTMLElement;
    await user.click(within(menu).getByRole("link", { name: "About" }));

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("apg-mobile-menu")).toBeNull();
  });
});

describe("SiteFooter", () => {
  it("renders secondary nav links and the attribution", () => {
    render(<SiteFooter />);
    const footerNav = screen.getByRole("navigation", { name: "Footer" });
    expect(within(footerNav).getByRole("link", { name: "Start planning" })).toHaveAttribute(
      "href",
      "/concierge",
    );
    expect(within(footerNav).getByRole("link", { name: "Star Global admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByText("Apogee — by Venew Dynamics")).toBeInTheDocument();
  });
});

describe("Landing page composition", () => {
  it("renders the rebranded Apogee landing (RO default) with header, main and footer", () => {
    render(<Landing />);
    // Hero headline (Romanian default).
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /planificată într-o singură conversație/i,
    );
    // The scroll-freeze packages section + the other named sections are present.
    for (const name of [
      /întreaga sărbătoare/i,
      /Motorul decide/i,
      /să nu mintă niciodată/i,
      /Hack A Ton 2026/i,
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("exports brand-accurate page metadata", () => {
    expect(metadata.title).toEqual({ absolute: "Apogee · Concierge de Absolvire" });
    expect(String(metadata.description)).toMatch(/motor determinist/i);
    expect(metadata.openGraph?.title).toBe("Apogee · Concierge de Absolvire");
  });
});

describe("StatBlock", () => {
  it("renders the value and label in both tones", () => {
    render(<StatBlock stat={{ value: "1,500+", label: "events produced" }} tone="dark" />);
    expect(screen.getByText("1,500+")).toBeInTheDocument();
    expect(screen.getByText("events produced")).toBeInTheDocument();
  });
});

describe("EN/RO copy parity (i18n-ready structure)", () => {
  it("provides Romanian copy for every section with matching shape", () => {
    const { ro } = marketingContent;
    expect(ro.hero.title).toMatch(/Fiecare eveniment/);
    expect(ro.story.stats).toHaveLength(en.story.stats.length);
    expect(ro.market.horizon).toHaveLength(en.market.horizon.length);
    expect(ro.everything.wow).toHaveLength(en.everything.wow.length);
    expect(ro.team.members).toHaveLength(en.team.members.length);
    expect(ro.footer.attribution).toBe("Apogee — de la Venew Dynamics");
    // Stats carry RO number formatting (comma → dot grouping).
    expect(ro.story.stats[1]?.value).toBe("55.000+");
  });
});
