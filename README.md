# Typhex

Typhex is a static typing practice website hosted on GitHub Pages.

## Authentication configuration

The browser uses the Supabase publishable key only. Do not add the database
password or a Supabase service-role key to this repository.

### 1. Run this SQL in Supabase SQL Editor

```sql
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    username text not null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now()),
    constraint profiles_username_format check (
        char_length(username) between 3 and 30
        and username ~ '^[A-Za-z0-9_-]+$'
    )
);

create unique index if not exists profiles_username_lower_idx
    on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile"
    on public.profiles;
create policy "Users can view their own profile"
    on public.profiles
    for select
    using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile"
    on public.profiles;
create policy "Users can insert their own profile"
    on public.profiles
    for insert
    with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile"
    on public.profiles;
create policy "Users can update their own profile"
    on public.profiles
    for update
    using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    candidate text;
begin
    candidate := coalesce(
        nullif(trim(new.raw_user_meta_data->>'username'), ''),
        split_part(coalesce(new.email, ''), '@', 1),
        'user'
    );
    candidate := regexp_replace(candidate, '[^A-Za-z0-9_-]', '', 'g');
    candidate := substr(candidate, 1, 30);
    if char_length(candidate) < 3 then
        candidate := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
    end;
    insert into public.profiles (id, username)
    values (new.id, candidate)
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = timezone('utc', now());
    return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
    before update on public.profiles
    for each row execute procedure public.set_profile_updated_at();

create table if not exists public.user_data (
    id uuid primary key references auth.users(id) on delete cascade,
    progress jsonb,
    achievements jsonb,
    personal_bests jsonb not null default '{}'::jsonb,
    settings jsonb not null default '{}'::jsonb,
    revision bigint not null default 0,
    updated_at timestamptz not null default timezone('utc', now())
);

alter table public.user_data enable row level security;

drop policy if exists "Users can read their own data"
    on public.user_data;
create policy "Users can read their own data"
    on public.user_data
    for select
    using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own data"
    on public.user_data;
create policy "Users can insert their own data"
    on public.user_data
    for insert
    with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own data"
    on public.user_data;
create policy "Users can update their own data"
    on public.user_data
    for update
    using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);

drop trigger if exists set_user_data_updated_at on public.user_data;
create trigger set_user_data_updated_at
    before update on public.user_data
    for each row execute procedure public.set_profile_updated_at();

grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.user_data to authenticated;
```

The table grants allow signed-in requests to reach the tables; the RLS policies
above still limit those requests to rows belonging to the signed-in user.

### 2. Configure Supabase Auth URLs

In Supabase Dashboard, open **Authentication > URL Configuration**.

Set the Site URL to the deployed GitHub Pages URL, for example:

```text
https://wonderofu000.github.io/Typehex/
```

Add these Redirect URLs:

```text
https://wonderofu000.github.io/Typehex/index.html
https://wonderofu000.github.io/Typehex/reset-password.html
http://localhost:4173/index.html
http://localhost:4173/reset-password.html
```

Use your actual GitHub Pages origin and repository path.

In **Authentication > Providers > Email**, enable email/password sign-in.
If email confirmation is enabled, users will receive a verification link before
they can sign in.

### 3. Run locally

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173/login.html`.

## Persistent data behavior

Typing progress, achievements, personal bests, and settings are stored in the
`public.user_data` table. The row ID exactly matches `auth.users.id`, and RLS
allows each user to read and modify only that row.

The browser keeps the current account's latest snapshot in account-scoped
`localStorage` as an offline cache. It also migrates legacy, browser-wide data
only for the first account that is signed in after this feature is deployed.
The migration owner is stored locally so that a later account does not inherit
another account's progress.

When cloud data is unavailable, Typehex retains the latest account snapshot
locally and shows a save warning. Pending changes are retried when the browser
comes back online or performs another save.

Settings are applied only after authentication and cloud data loading complete.
The protected page is hidden behind a loading indicator during that process.

Character accuracy is tracked as matching typed characters divided by typed
characters, aggregated across tests. Accuracy saved by earlier versions used a
different word-based formula and cannot be recalculated from the stored
summary; it is preserved, but the accurate character-based average starts with
new tests and displays as unavailable until then.

## Leaderboards and typing races

After applying the main authentication SQL above, run
[`supabase-competition.sql`](./supabase-competition.sql) in the Supabase SQL
Editor. This creates the score and race-room tables and their access policies,
plus the RPC functions used by the app. Sign in with an account to submit
scores, view leaderboards, and create or join races. Existing locally stored
scores are not uploaded to the global leaderboards; new practice runs and race
results are submitted after the migration is installed.

Leaderboard score is `WPM × accuracy / 100`. Daily and weekly periods use UTC,
and each board ranks each user's best score for that period. Only usernames,
WPM, accuracy, and the calculated score are returned to signed-in users; email
addresses are not displayed. Results are client-measured and intended for
friendly competition, not cheat-proof rankings.

Typing races use Supabase Realtime presence and broadcast channels. Make sure
Realtime is enabled for the Supabase project. Hosts create a room and share its
invite link; room codes expire after 24 hours. Race participants see each
other's usernames and live progress while in the room.

## Solo Personal Bests

After applying `supabase-competition.sql`, run
[`supabase-solo-bests.sql`](./supabase-solo-bests.sql) in the Supabase SQL
Editor. In Controls, turn on **Leaderboard mode** before starting a standard
Easy, Medium, or Hard test. The mode stores only a user's best accuracy-adjusted
score per difficulty and submits it to the community Personal Bests board.
These solo results are separate from Global Leaderboards and do not include
race scores, custom prompts, challenges, or runs already underway when the mode
was enabled. The board displays usernames and best scores to signed-in users.