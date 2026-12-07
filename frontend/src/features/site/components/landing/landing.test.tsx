import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SitePanelsProvider } from "../../shell/panels";
import { HomePage } from "../home-page";
import { FOOTER_COLUMNS, HEADER_NAV, LOCATION, googleMapsUrl } from "./content";
import { LandingFooter } from "./landing-footer";
import { newsletterPayload } from "./newsletter-form";
import { socialItems } from "./social-links";

const social = { instagram: "https://instagram.com/nuhabit", tiktok: "https://tiktok.com/@nuhabit", youtube: "", whatsapp: "+62 812-0000-0001", email: "hello@nuhabit.id" };

function render(node: React.ReactNode) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <SitePanelsProvider>{node}</SitePanelsProvider>
    </QueryClientProvider>,
  );
}

describe("newsletterPayload", () => {
  it("sends the trimmed email as the lead email and name, with the bot-check fields", () => {
    expect(newsletterPayload("  ayu@mail.com ", 123, "", { utm_source: "ig" })).toEqual({
      pic_email: "ayu@mail.com",
      org_name: "ayu@mail.com",
      website_url: "",
      utm_source: "ig",
      form_started_at: 123,
    });
  });
});

describe("socialItems", () => {
  it("lists the design's four networks in its order, with an empty href where no link is set", () => {
    expect(socialItems(social)).toEqual([
      { network: "whatsapp", label: "WhatsApp", href: "https://wa.me/6281200000001" },
      { network: "instagram", label: "Instagram", href: "https://instagram.com/nuhabit" },
      { network: "facebook", label: "Facebook", href: "" },
      { network: "youtube", label: "YouTube", href: "" },
    ]);
  });

  it("drops a link that is not http(s)", () => {
    expect(socialItems({ ...social, instagram: "javascript:alert(1)" })[1].href).toBe("");
  });
});

describe("HomePage", () => {
  const html = render(<HomePage social={social} />);

  it("renders the design's sections with their anchors", () => {
    for (const text of ["NEW HABIT STARTS HERE.", "More Than a Workout.", "The NUHABIT Approach", "Change Your Routine.", "Hybrid Training", "Lifestyle &amp; Facilities", "Find Your People.", "Pasaraya Blok M, 3rd Floor", "Socials"]) {
      expect(html).toContain(text);
    }
    for (const id of ["why", "approach", "training", "recovery", "community", "location", "socials"]) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it("links the calls to action to existing pages and services", () => {
    expect(html).toContain('href="/brand"');
    expect(html).toContain('href="/training"');
    expect(html).toContain(`href="${googleMapsUrl(LOCATION.mapQuery).replace(/&/g, "&amp;")}"`);
    expect(html).toContain('href="https://instagram.com/nuhabit"');
    expect(html).toContain("Be part of the movement");
  });

  it("shows the training formats as tabs with Hybrid Training open", () => {
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html).toMatch(/aria-selected="true"[^>]*>Hybrid Training</);
    for (const title of ["Personal Training", "Performance Classes", "All Fitness Levels"]) {
      expect(html).toMatch(new RegExp(`aria-selected="false"[^>]*>${title}<`));
    }
    expect(html).toContain("Explore Training");
  });
});

describe("LandingFooter", () => {
  it("renders the newsletter form and every footer link", () => {
    const html = render(<LandingFooter />);
    expect(html).toContain('id="newsletter"');
    expect(html).toContain('type="email"');
    expect(html).toContain("2026 Copyright information goes here.");
    expect(html).toContain("Disclaimer Page");
    for (const item of FOOTER_COLUMNS.flat()) expect(html).toContain(`href="${item.href}"`);
  });

  it("keeps the header links on existing routes or home anchors", () => {
    for (const item of HEADER_NAV) expect(item.href).toMatch(/^\/(#[a-z]+|[a-z/-]+)?$/);
  });
});
