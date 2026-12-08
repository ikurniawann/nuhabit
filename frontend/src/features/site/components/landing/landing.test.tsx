import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SitePanelsProvider } from "../../shell/panels";
import { FOOTER, LANDING, LOCATION } from "../../content-2026";
import { HomePage } from "../home-page";
import { subscriberOrigin } from "../../admin/newsletter-page";
import { subscriberQuery } from "../../admin/api";
import { FOOTER_COLUMNS, HEADER_NAV, googleMapsUrl } from "./content";
import { LandingFooter } from "./landing-footer";
import { newsletterPayload, signupMessage } from "./newsletter-form";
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
  it("sends the trimmed email with the bot-check fields and the page attribution", () => {
    expect(newsletterPayload("  ayu@mail.com ", 123, "", { utm_source: "ig", email: "spoof@x.co" })).toEqual({
      email: "ayu@mail.com",
      website_url: "",
      utm_source: "ig",
      form_started_at: 123,
    });
  });

  it("tells a returning subscriber they are already on the list", () => {
    expect(signupMessage("subscribed", "Thanks.")).toBe("Thanks.");
    expect(signupMessage("resubscribed", "Thanks.")).toBe("Thanks.");
    expect(signupMessage("already_subscribed", "Thanks.")).toMatch(/already on the list/);
  });
});

describe("newsletter admin helpers", () => {
  it("builds the list query without empty filters", () => {
    expect(subscriberQuery({})).toBe("");
    expect(subscriberQuery({ q: " ayu ", status: "unsubscribed", page: 2 })).toBe("?q=ayu&status=unsubscribed&page=2");
    expect(subscriberQuery({ page: 1 })).toBe("");
  });

  it("shows the UTM source, else the sign-up page path", () => {
    expect(subscriberOrigin({ source: "https://nuhabit.reddie.id/brand?x=1", utm_source: null, utm_medium: null, utm_campaign: null })).toBe("/brand");
    expect(subscriberOrigin({ source: null, utm_source: "ig", utm_medium: "story", utm_campaign: null })).toBe("ig / story");
    expect(subscriberOrigin({ source: null, utm_source: null, utm_medium: null, utm_campaign: null })).toBe("-");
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
  const html = render(<HomePage content={LANDING} location={LOCATION} social={social} />);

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
    expect(html).toContain(`href="${googleMapsUrl(LOCATION.map_query).replace(/&/g, "&amp;")}"`);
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

  it("renders what staff saved in the CMS", () => {
    const edited = {
      ...LANDING,
      hero: { ...LANDING.hero, title: "Judul dari CMS" },
      training: { kicker: "Pilih", items: [{ ...LANDING.training.items[0], title: "Satu-satunya", link_label: "Coba gratis", link_href: "/#trial" }] },
    };
    const out = render(<HomePage content={edited} location={{ ...LOCATION, name: "Cabang Baru" }} social={social} />);
    expect(out).toContain("Judul dari CMS");
    expect(out).toContain("Cabang Baru");
    expect(out.match(/role="tab"/g)).toHaveLength(1);
    // "/#trial" opens the trial form: a button, not a link.
    expect(out).toMatch(/<button[^>]*>Coba gratis/);
  });
});

describe("LandingFooter", () => {
  it("renders the newsletter form and every footer link", () => {
    const html = render(<LandingFooter />);
    expect(html).toContain('id="newsletter"');
    expect(html).toContain('type="email"');
    expect(html).toContain(FOOTER.copyright);
    expect(html).toContain("Disclaimer Page");
    for (const item of FOOTER_COLUMNS.flat()) expect(html).toContain(`href="${item.href}"`);
  });

  it("uses the footer copy from the CMS", () => {
    const html = render(<LandingFooter content={{ ...FOOTER, newsletter_title: "Ikut kabar terbaru", copyright: "" }} />);
    expect(html).toContain("Ikut kabar terbaru");
    expect(html).not.toContain(FOOTER.copyright);
  });

  it("keeps the header links on existing routes or home anchors", () => {
    for (const item of HEADER_NAV) expect(item.href).toMatch(/^\/(#[a-z]+|[a-z/-]+)?$/);
  });
});
