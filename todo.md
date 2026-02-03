# LookForMe — Production Todo

## Critical (Blocking Launch)

- [ ] **Fix bundle size** — Main JS chunk is 2,338 kB (661 kB gzip), well over the 500 kB threshold. Code-split Mapbox GL and Framer Motion with dynamic imports. Add route-based splitting for `/post` and `/messages`.
- [ ] **Fix failing test** — `markMessagesAsRead` in `src/stores/__tests__/conversations.test.ts` fails because the store action doesn't call Supabase. Wire it to `supabase.from('messages').update(...)`.
- [ ] **Remove verification mock** — `src/lib/verification.ts` has a 600ms mock fallback for sample posts (IDs ≤ 200). Remove mock path and use the deployed `verify-answer` edge function for all posts.

## High Priority (Pre-Launch)

- [ ] **Remove sample data fallback on Discover** — `DiscoverPage.tsx:165` falls back to `SAMPLE_POSTS` when Supabase returns empty. Show a loading/empty state instead of 145 hardcoded posts.
- [ ] **Remove sample conversations init** — `conversations.ts` initializes with `SAMPLE_CONVERSATIONS`. Initialize as `[]` and only populate after authenticated `fetchConversations()`.
- [ ] **Backfill pgvector embeddings** — Run `scripts/seed-embeddings.ts` so seeded posts have embeddings for hybrid search. Requires `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.
- [ ] **Embed posts at creation time** — Call `embed-text` edge function during post creation so new posts are immediately searchable.
- [ ] **Search results use live data** — Search currently maps UUIDs back to `SAMPLE_POSTS`. Fetch results directly from Supabase instead.
- [ ] **Profile page** — Currently only supports editing `display_name` and `seeking`. Add: user's own posts, delete/unpublish, stats, settings.
- [ ] **Custom email domain** — Currently using `onboarding@resend.dev` which lands in spam. Add a verified custom domain in Resend with DNS records (SPF, DKIM, DMARC).
- [ ] **Brand email templates** — Customize Supabase email templates with LookForMe branding, logo, and clear code instructions.

## Medium Priority (Should Fix)

- [ ] **Transit post flow broken** — Bottom nav disappears when creating transit posts. Known issue, blocked.
- [ ] **Establishment search** — Google Places integration not implemented for `PostEstablishmentPage`.
- [ ] **Rate limiting** — Database schema has `rate_limit_resets` on users but no enforcement. Add limits to post creation (e.g., 10/day) and verification submissions (e.g., 5/post/user).
- [ ] **Search rate limiting** — Each search keystroke (debounced 400ms) calls OpenAI embedding API. Add per-user rate limit in the `search-posts` edge function to control costs.
- [ ] **Error tracking** — No Sentry or remote error reporting. Add before launch to catch silent failures.
- [ ] **Analytics** — No pageview/event tracking. Add Posthog, Mixpanel, or similar to track signup funnel, post creation, verification success rate.

## Low Priority (Post-Launch)

- [ ] **Transit view/filter UI** — Map store has `transitMode`/`viewTransit` state but UI is minimal.
- [ ] **Contact channels** — Schema exists for Instagram/phone/Snapchat/email sharing but no UI (Phase 3).
- [ ] **Push notifications** — Notify poster when a new verification response arrives.
- [ ] **Subscription tiers** — `users.subscription_tier` column exists but unused. Define free vs pro features, integrate Stripe.
- [ ] **Admin dashboard** — For moderation and stats.

## Deployment Checklist

- [ ] Vercel root directory set to `app/`
- [ ] Environment variables set: `VITE_MAPBOX_TOKEN`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- [ ] `OPENAI_API_KEY` set as Supabase secret
- [ ] All 9 migrations applied
- [ ] Edge functions deployed: `embed-text`, `search-posts`, `verify-answer`
- [ ] Seed data loaded (`supabase/seed.sql`)
- [ ] Embeddings backfilled (`scripts/seed-embeddings.ts`)
- [ ] RLS policies tested (unauth sees `public_posts` view only)
- [ ] Smoke test full flow: sign up → create post → search → verify → chat
- [ ] Custom domain DNS + SSL (Vercel handles SSL)
