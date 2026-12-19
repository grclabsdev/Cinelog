# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** a person who just finished a film or an episode, on their phone, usually at night with low light (couch or bed). The job: log it fast (date, 0–5 rating in half steps, optional private comment), then see what comes next (next pending episode, watchlist). Confirmed by the owner.
- **Secondary:** family and friends invited to private Clube do Filme groups, each on their own phone, voting on what to watch together.
- **Admin:** the owner (single global admin), who approves access requests and manages users and groups, mostly on desktop.

Desktop is secondary for regular users.

## Product Purpose

CineLog is a private personal diary of films and series (PRD §1). It solves forgetting what was watched, where you stopped in a series, where your ratings and notes live, what to watch later, and what is available on the streaming services you pay for. Success is measured by personal use: titles and episodes logged, share of logs with a rating, use of the next-episodes list and the watchlist, recommendation use, and Clube votes. Never by followers, likes, or social volume.

## Positioning

A personal diary, not a social network. No feed, no followers, no public profiles, no public comments, no chat, no global ranking, and no recommendations based on other users. Collaboration is limited to private Clube groups and links the user chooses to share. Access is invite-only: request → admin approval → one-time 8-character code.

## Operating Context

Installed as a PWA on the phone (bottom navigation, push notifications where supported). Catalog data comes from TMDB in pt-BR with Brazil as the region. Logging happens right after watching, often in the dark. Clube decisions happen with several people in the same room, each on their own phone, before watching on a TV.

## Capabilities and Constraints

- Stack is fixed by the PRD and implemented: Next.js 16 App Router (Cache Components), Prisma 7 + Neon, Better Auth (Google only), shadcn/ui on Base UI, Tailwind 4, Serwist, Resend, Vercel.
- Ratings go from 0 to 5 in half steps. A series rating is the average of its rated episodes. The TMDB rating and the personal rating are always shown separately.
- Terminology (pt-BR): Biblioteca, Lista de desejos / Quero ver, Próximos episódios, Para você, Top 10 (da vida, do ano), Clube do Filme, rodada, sugestão, votação, Perfil.
- TMDB attribution is required (Créditos page).
- Out of scope (PRD §1.5): social features, password login, monetization.

## Brand Commitments

- Name: **CineLog**.
- Dark theme only (PRD §18.1, "inspired by movie theaters"). The poster is the visual focus of content cards.
- Fixed color meanings (PRD §18.3): gold = rating and favorites only; green = watched/completed; blue = watchlist / watch later; red = destructive actions and errors only. The exact values, typography, and shapes are open to redesign (confirmed by the owner).
- Voice: Brazilian Portuguese, direct and calm, privacy-first ("Privado por padrão").

## Evidence on Hand

- `PRD.md` (full specification), `README.md`, `OPERACAO.md`.
- Real content comes from TMDB at runtime (posters, backdrops, provider logos). There are no testimonials, metrics, or marketing assets, so none should be made up.

## Product Principles

1. Logging a watch must take seconds, one-handed, in the dark.
2. Private by default: nothing leaves the diary unless the user shares it explicitly.
3. The poster leads; text is limited to what helps you decide or remember.
4. The personal record is never lost to catalog failures: local data always renders, even when TMDB is down.
5. Status never depends on color alone.

## Accessibility & Inclusion

PRD §18.7: WCAG AA text contrast; status never by color alone; visible focus; full keyboard navigation; accessible labels; poster alt text uses the title; respect `prefers-reduced-motion`. `--text-muted` is only for decorative and inactive elements, and informative text uses an accessible variant. Touch targets must suit one-handed phone use.
