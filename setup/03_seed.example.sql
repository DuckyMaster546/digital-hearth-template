-- ======================================================================
-- Digital Hearth — 03_seed.example.sql (OPTIONAL)
-- Adds a little example content so the site isn't empty on day one:
--   * a "together since" date (matches src/config/hearth.ts)
--   * one countdown
--   * one letter from Partner A to Partner B
--   * one archive link
--   * one surprise for Partner B with two gifts and PLACEHOLDER codes
--
-- Run this AFTER both accounts exist. Rows are owned by the partner_a
-- account. Safe to re-run: it skips anything that already exists.
-- Edit or delete any of it from inside the app afterwards.
-- Replace GIFT-CODE-1 / GIFT-CODE-2 with your own secret codes.
-- ======================================================================

do $$
declare owner_id uuid;
begin
  select id into owner_id from public.profiles where person = 'partner_a';
  if owner_id is null then
    raise exception 'Create the two accounts first (see README, step 2).';
  end if;

  -- together since
  insert into public.settings (key, value) values ('relationship_start', '2024-01-01')
  on conflict (key) do nothing;

  -- one countdown
  if not exists (select 1 from public.countdowns) then
    insert into public.countdowns (title, note, target_at, emoji, is_pinned, sort_order, created_by)
    values ('Our next adventure', 'Edit or delete this example countdown.', now() + interval '30 days', '✨', true, 1, owner_id);
  end if;

  -- one letter
  if not exists (select 1 from public.letters) then
    insert into public.letters (title, prompt, body, recipient, created_by)
    values (
      'A letter to start with',
      'Something I want you to know',
      'This is an example letter. Open Letters to write your own, and seal one for a later date if you like.',
      'partner_b',
      owner_id
    );
  end if;

  -- one archive link
  if not exists (select 1 from public.archive_sites) then
    insert into public.archive_sites (name, description, occasion, url, sort_order, created_by)
    values ('An earlier little website', 'Link any older sites or pages you made for each other here.', 'Example', 'https://example.com/', 1, owner_id);
  end if;

  -- one surprise with placeholder gift codes
  if not exists (select 1 from public.surprise_events) then
    with e as (
      insert into public.surprise_events
        (title, teaser, intro_message, final_message, recipient, available_from, is_active, created_by)
      values (
        'A little something for you',
        'Something''s waiting for you…',
        'Two small gifts, one at a time. Each one opens with its own code.',
        'Every one of these was picked thinking of you.',
        'partner_b',
        now(),
        true,
        owner_id
      )
      returning id
    )
    insert into public.surprise_gifts (event_id, position, title, why_message, code)
    select e.id, v.position, v.title, v.why_message, v.code
    from e, (values
      (1, 'Example gift one', 'Write why this gift matters here.', 'GIFT-CODE-1'),
      (2, 'Example gift two', 'And why this one does, too.',       'GIFT-CODE-2')
    ) as v(position, title, why_message, code);
  end if;
end $$;
