# GitHub Explorer

A small full-stack web app that searches public GitHub users and lists their repositories, sorted by stars descending and paginated.

> **Stack**: ASP.NET Core 8 (minimal API) proxying GitHub on the backend, React 18 + TypeScript + Vite + TanStack Query + Tailwind CSS on the frontend.

---

## Quick start

You'll need **.NET 8 SDK** and **Node 20+** installed.

Two terminals — one for each app.

### Backend

```bash
cd backend/GithubExplorer.Api
dotnet restore
dotnet run
```

The API listens on **http://localhost:5080**. Swagger UI is at **http://localhost:5080/swagger** in development.

> **Optional but recommended**: anonymous requests to GitHub are limited to 60/hour, which is easy to blow through during a code review. To raise the limit to 5000/hour, set a Personal Access Token:
>
> ```bash
> # macOS / Linux
> export GITHUB_PAT="ghp_yourtokenhere"
>
> # Windows PowerShell
> $env:GITHUB_PAT="ghp_yourtokenhere"
> ```
>
> A token with **no scopes selected** is sufficient — we only call public endpoints. Generate one at <https://github.com/settings/tokens>. Alternatively use `dotnet user-secrets set GitHub:PersonalAccessToken "<token>"` from the backend project directory.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api/*` to the backend on port 5080, so the frontend is same-origin in dev and CORS only matters for production-style deployments.

---

## What it does

1. Enter a GitHub username and submit.
2. The app fetches the public profile (name, avatar, bio, followers, following, repo count, etc.) and the user's repositories.
3. Repositories are sorted by star count, descending.
4. Results are paginated (10 per page by default, configurable on the backend).
5. Failures are surfaced as distinct UI states:
   - **404** — user not found
   - **429** — rate limited by GitHub (with the actual reset time)
   - **504** — upstream timeout
   - **5xx / network** — generic upstream/network error
   - **Empty** — user exists but has no public repos

---

## Architecture

```
┌─────────────┐    /api/github    ┌──────────────────┐   /search/...   ┌─────────────┐
│  React SPA  │ ────────────────► │  ASP.NET Core    │ ──────────────► │  GitHub API │
│  (Vite,     │ ◄──── JSON ──────│  proxy + cache   │ ◄────── JSON ───│             │
│  TanStack)  │                   └──────────────────┘                 └─────────────┘
└─────────────┘
```

Two endpoints are exposed:

- `GET /api/github/users/{username}` — profile
- `GET /api/github/users/{username}/repos?page=&perPage=` — paginated, star-sorted repositories

Both return `application/json` on success and **RFC 7807 ProblemDetails** (`application/problem+json`) on failure, with custom extensions on the error body (e.g. `resetAt` for 429s) so the UI can render specific, actionable messages.

### Why a backend proxy (and not just a SPA)

The job spec allowed either a pure SPA or a proxied backend, and called out the tradeoff as something they'd be interested to discuss. I chose the proxy because:

1. **The token doesn't leak.** A GitHub PAT lives in server config (env var / Key Vault / App Service config), never ships to the browser. A browser-side PAT is observable to any user — there's no "secret" in a SPA.
2. **Rate-limit budget is shared.** With anonymous limits at 60/hr **per IP**, a SPA behind a corporate NAT shares one bucket across every employee. A server-side authenticated proxy gives every user a slice of the same 5000/hr authenticated bucket.
3. **Caching is centralised.** A 60-second cache on the server absorbs duplicate lookups across users; a per-browser cache doesn't.
4. **Wire contract decouples from upstream.** The backend exposes its own DTOs (`UserProfile`, `Repository`), not raw GitHub responses. If GitHub renames a field tomorrow, we change one mapper, not every React component.
5. **It mirrors the production pattern.** This shape — typed HttpClient, options pattern, resilience pipeline, ProblemDetails error mapping, short-lived cache — is the same skeleton I'd reach for proxying an ERP feed in an eCommerce platform. Replace `GitHubService` with `EpicorService` and the same scaffolding holds.

### Why the Search API (not `/users/{u}/repos`)

The "list user repos" endpoint at `/users/{u}/repos` supports `sort=created|updated|pushed|full_name` but **not** `sort=stars`. To honor the spec's "sort by stars descending" requirement with native pagination, the backend calls `/search/repositories?q=user:{u}+fork:true&sort=stars&order=desc&page=&per_page=`. That endpoint sorts by stars natively and returns a `total_count` envelope.

The known downsides — documented and reflected in the pagination math:

- The Search API caps results at **1,000 items** even when `total_count` is higher. The backend clamps `totalCount` to that ceiling so the UI cannot page past the last reachable result.
- Search rate limit is tighter (30/min authenticated, 10/min anonymous) than the core API (5000/hr authenticated). For this UX — manual user searches, with caching — that's plenty; for a high-fanout system you'd want the dual-endpoint approach (cheap profile lookup via core API, repos via search).

I considered the "fetch all repos with `/users/{u}/repos`, sort in memory, paginate" approach and rejected it: for a user with 200+ repos that's 2+ upstream round trips on the first page, just to satisfy a server-side sort the upstream already supports via a different endpoint.

### Error handling

A single `GitHubExceptionHandler` (implements `IExceptionHandler`) maps typed exceptions onto status codes and `ProblemDetails`:

| Exception                  | HTTP | Extensions |
|----------------------------|------|------------|
| `UserNotFoundException`    | 404  | `username` |
| `RateLimitedException`     | 429  | `resetAt`, `retryAfterSeconds` |
| `TaskCanceledException`    | 504  | — |
| `ArgumentException`        | 400  | — |
| `GitHubApiException`       | 502  | — |
| (unhandled)                | 500  | — |

This keeps endpoint handlers free of try/catch boilerplate and gives the frontend a single, stable error contract to parse. The frontend's `ApiError` class re-projects HTTP status onto a discriminated `kind` so components can branch on the cause, not on a number.

### Resilience

The backend's `HttpClient` is wired with `.AddStandardResilienceHandler()` (Microsoft.Extensions.Http.Resilience): retries with jittered backoff on transient failures, plus a circuit breaker. Rate-limit responses are detected explicitly and bubbled up *without* retrying — retrying a rate-limited request would burn through what little budget remains.

### Caching

`IMemoryCache` with short TTLs:

- 60s for user profile lookups
- 30s for repo page results

Long enough to absorb refresh-spam and pagination flicker, short enough that a follower-count change shows up on the next visit. Cache keys include the page and per-page so different pagination shapes don't collide.

---

## Tradeoffs and explicit decisions

| Decision | Why |
|----------|-----|
| Backend proxy, not pure SPA | Token safety, shared rate-limit, centralised caching, decoupled wire contract. |
| GitHub Search API for repos | Native stars-desc sort with pagination. Accepted: 1k-result cap and 30/min limit. |
| `IMemoryCache` not Redis | In-process is enough for a single-instance app; swap for `IDistributedCache` when scaling out. |
| Page-number pagination, not GitHub's `Link` header | Simpler client model; the user clicks a page number, not "next URL". Trades off cursor semantics for usability. |
| `keepPreviousData` on the repo query | Stops the list from collapsing to a skeleton on every page click; previous results stay visible until the new page resolves. |
| Tailwind, no UI framework | Restrained, considered styling without a 200KB component library. IBM Plex Sans/Mono for typography. |
| Public repos include forks | Reflects what GitHub itself shows on a profile. Forks are tagged in the UI. |
| Light theme only | Dark mode is two CSS-variable swaps; out of scope for a 4-hour build. |

---

## What I'd add with more time

- **Tests.** A handful of `WebApplicationFactory<Program>` integration tests using a `HttpMessageHandler` stub for GitHub, covering the four error paths. The seams are already in place — `IGitHubService` has a single implementation behind a real interface, and `Program` is a partial class for `WebApplicationFactory`.
- **Distributed cache.** Swap `AddMemoryCache()` for `AddStackExchangeRedisCache()`. The `GitHubService` only depends on `IMemoryCache` so it's a one-line change behind an abstraction.
- **`Link`-header cursor pagination** as an alternative endpoint for callers that want raw GitHub semantics.
- **Repo detail view** — README rendering, languages breakdown, recent commits, contributor list.
- **Search history** — last 5 looked-up users in `localStorage`, chips below the search bar.
- **Deploy** — Azure App Service for the API + Static Web Apps for the frontend, wired with a Bicep template. Both run on the free tier for an app this size.
- **Observability** — OpenTelemetry exporting to Application Insights; correlation IDs propagated end-to-end.
- **Dark mode** — the design uses CSS variables already; a `data-theme="dark"` swap covers it.

---

## Assumptions made

- "List of their public repositories" includes forks. I tag forks in the UI so a reviewer can disambiguate at a glance. (Toggle would be trivial; left it out to stay inside the time budget.)
- "Paginate" means classic page-number pagination. GitHub's API also supports cursor pagination via `Link` headers; I went with page numbers because it's the UX a user expects and the spec didn't require cursors.
- Star-sort descending is the only sort. The endpoint accepts a single `perPage`/`page` pair; alternate sort orders would be query-string parameters.
- Modern browsers only (ES2022 build target).
- Single backend instance — sufficient for the review; in-memory cache is appropriate at this scale.

---

## Project layout

```
github-explorer/
├── backend/
│   ├── GithubExplorer.sln
│   └── GithubExplorer.Api/
│       ├── Program.cs                         ← composition root
│       ├── appsettings.json
│       ├── Endpoints/GitHubEndpoints.cs       ← minimal-API routes
│       ├── Services/
│       │   ├── IGitHubService.cs
│       │   └── GitHubService.cs               ← request, parse, cache, map
│       ├── Models/
│       │   ├── Domain/                        ← API output contracts
│       │   └── GitHub/                        ← upstream wire DTOs + mappers
│       ├── Options/GitHubOptions.cs           ← typed config, validated
│       ├── Exceptions/                        ← typed errors
│       └── Infrastructure/
│           └── GitHubExceptionHandler.cs      ← exceptions → ProblemDetails
└── frontend/
    ├── package.json
    ├── vite.config.ts                         ← /api proxy → :5080
    ├── tailwind.config.js                     ← design tokens
    └── src/
        ├── main.tsx                           ← QueryClient setup
        ├── App.tsx                            ← page composition
        ├── api/{client,github}.ts             ← typed fetch + endpoints
        ├── hooks/useGitHub.ts                 ← TanStack Query wrappers
        ├── types/index.ts                     ← mirror backend contracts
        ├── lib/format.ts                      ← Intl helpers
        └── components/                        ← SearchBar, UserProfile, RepoCard, …
```

---

## Time budget

| Phase | Spent |
|-------|-------|
| Backend scaffolding + endpoints | ~45 min |
| Service: request/parse/cache/error handling | ~50 min |
| ProblemDetails + exception handler | ~20 min |
| Frontend scaffolding + design tokens | ~25 min |
| API client + hooks | ~25 min |
| Components: search, profile, repo cards, pagination, states | ~75 min |
| README + tradeoffs writeup | ~30 min |
| **Total** | **~4.5 hours** |
