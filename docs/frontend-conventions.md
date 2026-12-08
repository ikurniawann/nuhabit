# Frontend conventions (WIT layout, NüHabit brand)

The back office (`/dashboard/*`) uses the WIT layout dressed in the Website 2026 look of the public landing page: a white canvas and cards, Night (`#131313`) for emphasis, and Orange (`#e08605`) for the single most important thing on screen. Paper (`#f5f2e8`) is a soft panel tone, not a page background. Controls are pills. All headings use Outfit; body text and codes use Manrope.

The approved palette is Night `#131313`, Panel `#232323`, Paper `#f5f2e8`, Orange `#e08605`, Light Orange `#f09a1c`, Orange Tint `#fcebd2`, Dark Orange `#a35f00` (the only orange allowed as text on white), and Golden Ochre `#c9a227`. The token names `forest` and `lime` predate this palette; `forest` now resolves to Night and `lime` to Orange. Interface canvases and cards are white throughout the site, shop, member app, and back office. Legacy beige and cream surface classes also resolve to white. Use the named tokens in `globals.css` for brand accents. Neutral and semantic status shades may be derived from these colors when contrast or state clarity requires them.

## Reference pages

Copy these when you build or restyle a page.

| Page | Route | Shows |
|---|---|---|
| Executive dashboard | `/dashboard` | `PageHeader`, the "Perlu keputusan" attention card, the ink hero, the accent card, `StatCard`, a column chart with one accent bar, ranked rows |
| Sign-in | `/login` | split layout: ink hero with the brand pattern, white wordmark and the brand line, white form card, title ending in a Night period |
| Employees | `/dashboard/employees` | an untouched list page that inherits the style through the tokens and the kit |

## Shell

`src/components/shared/app-sidebar.tsx` renders the canvas for every dashboard page:

- **Rail** (`md` and up): a floating ink rail. It collapses to icons from `md` to `xl` and expands to `w-60` from `xl`; the expand choice persists under `bcd.admin.rail`. In the collapsed rail, a section opens its pages as a flyout.
- **Header**: page title with "branch · date", the page search (`⌘K`, searches the user's IAM menu), the desktop link, theme, notifications and the account pill.
- **Phone** (below `md`): a floating ink bottom bar (Beranda, the first three menu sections, Lainnya) and a dark "Lainnya" sheet with every page.
- `main` is the scroll box. Keep pages free of negative-margin bleed (`-mx-*`), which turns into horizontal scroll.

Links that may cross the POS layout boundary use `NavLink` / `useNavigate` from `src/components/shared/nav-link.tsx`.

## Tokens

All tokens live in `src/app/globals.css`. The accent follows the fixed NüHabit `--brand-primary` (`#e08605`). Appearance retains the base font-size control; stored company colors and old presets are normalized to the guideline palette.

| Class | Use |
|---|---|
| `bg-surface`, `bg-surface-2` | canvas, nested soft panel |
| `bg-card` + `shadow-card` + `rounded-card` | cards |
| `bg-ink`, `text-on-ink`, `text-on-ink-muted` | rail, hero card, active pill, tooltip |
| `bg-accent` + `text-accent-foreground` | the one highlight: an orange fill always carries Night text or icons |
| `bg-accent-strong` | the same orange behind small text (primary button, count badge) |
| `bg-accent-soft` | urgent tiles (orange tint `#fcebd2`) |
| `text-forest`, `bg-forest`, `ring-forest` | accent marks on light surfaces: links, the title period, chart highlight bars, focus rings |
| `text-accent` | orange text or icons on ink only |
| `success`, `warning`, `info`, `danger` (+ `-soft`) | status tints; solid colour only on dots and bars |
| `text-muted-foreground` | secondary text |
| `text-body`, `text-silver` | paragraph text, timestamps and disabled marks |
| `shadow-float`, `shadow-glow`, `rounded-hero` | rail, dialogs, popovers; primary button; ink hero |

Naming differs from the skill in one place: shadcn's `muted` stays a background (`bg-muted`), so secondary text uses `text-muted-foreground`.

`globals.css` also maps the Tailwind `gray-*`, `slate-*`, `zinc-*` and `neutral-*` palettes onto the WIT neutral ladder, and `pink-*` onto white through orange to Night (50 and 100 are white, 300 is orange, 700 is Night). Existing pages that spell those classes out follow the style without edits. Use the semantic tokens above in new code.

Contrast (WCAG 2.x, brand `#e08605`): Night on orange 6.7, orange on ink 6.7, `muted-foreground` on surface 5.7, `on-ink-muted` on ink 9.9, every status colour on its `-soft` tint 4.5 or more. Orange on white measures 2.8, so orange never appears as text or an icon on a light surface; use `text-forest` (Night) or Dark Orange there.

Logos live in `public/brand/` (dashboard and public pages) and `public/member-assets/brand/` (member portal, which only serves `/member-assets/`): `wordmark-nuhabit-black` on light, `wordmark-nuhabit-white` on ink, `mark-n-white` (the "N") for square slots on ink.

## Kit

| Component | File | Notes |
|---|---|---|
| `Button` | `ui/button.tsx` | pill; variants `default`/`primary` (orange with Night text), `ink`, `outline`, `secondary`/`soft`, `card`, `ghost`, `onInk`, `destructive`, `link` |
| `Card` | `ui/card.tsx` | variants `default`, `ink` (draws its own accent blob; never add a second), `accent` (the one urgent metric), `soft` |
| `Badge` | `ui/badge.tsx` | variants include `accent`, `ink`, `success`, `warning`, `info`, `muted` |
| `CountBadge` | `ui/count-badge.tsx` | nav and tab counters, hidden at 0, caps at 99+ |
| `StatCard`, `IconTile`, `Tone` | `ui/stat-card.tsx` | one tone union for tiles and stat cards; `href` makes the card a link |
| `PageHeader`, `Kicker` | `ui/page-header.tsx` | the page's `h1`, purpose sentence, actions that wrap on phones |
| `Tabs` | `ui/tabs.tsx` | `default` = pill tabs with an ink active pill; `line` = underline tabs with an accent underline |

The kit files carry their own types; there is no ambient declaration file. `Button` takes `asChild` to style a `<Link>` or `<a>` child as a button without nesting it in `<button>`. `Select` is generic over its value and defaults to `string`, so `onValueChange={setStatus}` type-checks.

Toasts come from `sonner` (`import { toast } from "sonner"`). The root layout mounts the only `<Toaster />`; pages never mount their own.

## Data access

- New server code (routes, server components, `src/lib/**`) writes SQL through `@/lib/db`: `query<Row>()`, `queryOne<Row>()` and `withTransaction(fn)`, with typed row interfaces and `$1` parameters. Run side effects outside the database (push, WhatsApp) through `afterCommit`.
- The PostgREST-style shim (`createPgClient` / `createServerPgClient` with `.from().select().eq()`) stays for existing routes only. Do not add new callers; convert a route to raw SQL when you rewrite it.
- Server-only modules (`@/lib/db`, `@/lib/pg/create-client`, `@/lib/iam/pg-client`, every `*-server.ts`) start with `import "server-only"`, so a client component that imports one fails the build. Keep pure helpers that the browser needs in a separate file without that import.
- Client components fetch through React Query hooks in the feature's `queries.ts` / `api.ts`, calling a dedicated API route. Never send SQL or table names from the browser.

## Rules

- One accent per screen region. When a region already has an accent card, make the next emphasis ink.
- No borders on cards, no gradient fills, no hex or rgb literals in class strings. Glows use `shadow-glow`.
- Every breakpoint-only grid starts with `grid-cols-1`; wrap `fr` tracks that hold truncating text in `minmax(0, …)`.
- One `h1` per page. Check new screens at 375 and 768 wide: `main.scrollWidth` must equal `main.clientWidth`.
