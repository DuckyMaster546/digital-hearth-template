# Database setup

Run these in your Supabase project's **SQL Editor**, in order:

| File | What it does |
| --- | --- |
| `01_schema.sql` | Creates all 17 tables, helper functions, triggers and couple-only row-level security |
| `02_storage.sql` | Creates the private `photos` bucket with couple-only storage policies |
| `03_seed.example.sql` | Optional example content with placeholder gift codes (`GIFT-CODE-1`, `GIFT-CODE-2`) |
| `test_selected_security_policies.sql` | Optional read-only check; a safe setup returns zero rows |

The two accounts are stored as `partner_a` (admin) and `partner_b`. Access rules allow only
users listed in `public.user_roles`, so there are no user IDs to paste. Create the two
accounts from the dashboard, then turn off public sign-ups. Display names come from
`src/config/hearth.ts`.

Full walkthrough: [README](../README.md#setup-about-15-minutes).
