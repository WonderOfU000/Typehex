create table if not exists public.typing_results (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    wpm numeric(7, 2) not null check (wpm > 0 and wpm <= 300),
    accuracy numeric(5, 2) not null check (accuracy >= 0 and accuracy <= 100),
    score numeric generated always as (round(wpm * accuracy / 100, 2)) stored,
    source text not null default 'practice' check (source in ('practice', 'race')),
    created_at timestamptz not null default now()
);

create index if not exists typing_results_period_idx
    on public.typing_results (created_at desc, user_id);

create index if not exists typing_results_user_score_idx
    on public.typing_results (user_id, score desc, accuracy desc, created_at);

alter table public.typing_results enable row level security;

revoke all on table public.typing_results from public, anon, authenticated;
grant usage on schema public to authenticated;

create or replace function public.submit_typing_result(
    p_wpm numeric,
    p_accuracy numeric,
    p_source text default 'practice'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    result_id uuid;
begin
    if (select auth.uid()) is null then
        raise exception 'Sign in is required to submit a typing result.';
    end if;
    if p_wpm is null or p_wpm <= 0 or p_wpm > 300 then
        raise exception 'WPM must be greater than 0 and no more than 300.';
    end if;
    if p_accuracy is null or p_accuracy < 0 or p_accuracy > 100 then
        raise exception 'Accuracy must be between 0 and 100.';
    end if;
    if p_source is null or p_source not in ('practice', 'race') then
        raise exception 'Unsupported typing result source.';
    end if;

    insert into public.typing_results (user_id, wpm, accuracy, source)
    values ((select auth.uid()), round(p_wpm, 2), round(p_accuracy, 2), p_source)
    returning id into result_id;
    return result_id;
end;
$$;

revoke all on function public.submit_typing_result(numeric, numeric, text) from public, anon;
grant execute on function public.submit_typing_result(numeric, numeric, text) to authenticated;

create or replace function public.get_typing_leaderboard(
    p_period text,
    p_limit integer default 50
)
returns table (
    rank bigint,
    username text,
    wpm numeric,
    accuracy numeric,
    score numeric,
    achieved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
    if p_period is null or p_period not in ('daily', 'weekly', 'all_time') then
        raise exception 'Period must be daily, weekly, or all_time.';
    end if;

    return query
    with period_results as (
        select
            r.user_id,
            r.wpm,
            r.accuracy,
            r.score,
            r.created_at
        from public.typing_results r
        where p_period = 'all_time'
            or (
                p_period = 'daily'
                and r.created_at >= (
                    date_trunc('day', timezone('utc', now())) at time zone 'utc'
                )
            )
            or (
                p_period = 'weekly'
                and r.created_at >= (
                    date_trunc('week', timezone('utc', now())) at time zone 'utc'
                )
            )
    ),
    best_per_user as (
        select distinct on (pr.user_id)
            pr.user_id,
            pr.wpm,
            pr.accuracy,
            pr.score,
            pr.created_at
        from period_results pr
        order by pr.user_id, pr.score desc, pr.accuracy desc, pr.wpm desc, pr.created_at asc
    ),
    ranked as (
        select
            row_number() over (
                order by b.score desc, b.accuracy desc, b.wpm desc, b.created_at asc
            ) as position,
            p.username,
            b.wpm,
            b.accuracy,
            b.score,
            b.created_at
        from best_per_user b
        join public.profiles p on p.id = b.user_id
    )
    select
        ranked.position,
        ranked.username,
        ranked.wpm,
        ranked.accuracy,
        ranked.score,
        ranked.created_at
    from ranked
    order by ranked.position
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

revoke all on function public.get_typing_leaderboard(text, integer) from public, anon;
grant execute on function public.get_typing_leaderboard(text, integer) to authenticated;

create table if not exists public.typing_race_rooms (
    invite_code uuid primary key default gen_random_uuid(),
    host_user_id uuid not null references auth.users(id) on delete cascade,
    prompt text not null check (char_length(prompt) between 60 and 500),
    created_at timestamptz not null default now(),
    started_at timestamptz,
    check (started_at is null or started_at >= created_at - interval '10 seconds')
);

alter table public.typing_race_rooms enable row level security;

drop policy if exists "Signed-in users can find active race rooms"
    on public.typing_race_rooms;
drop policy if exists "Hosts can read their own race"
    on public.typing_race_rooms;
create policy "Hosts can read their own race"
    on public.typing_race_rooms
    for select
    to authenticated
    using (
        host_user_id = (select auth.uid())
        and created_at > now() - interval '24 hours'
    );

drop policy if exists "Hosts can start their own race"
    on public.typing_race_rooms;
create policy "Hosts can start their own race"
    on public.typing_race_rooms
    for update
    to authenticated
    using (host_user_id = (select auth.uid()) and started_at is null)
    with check (
        host_user_id = (select auth.uid())
        and started_at between now() - interval '10 seconds'
            and now() + interval '10 seconds'
    );

revoke all on table public.typing_race_rooms from public, anon, authenticated;
grant select on public.typing_race_rooms to authenticated;
grant update (started_at) on public.typing_race_rooms to authenticated;

create or replace function public.get_typing_race(p_invite_code uuid)
returns table (
    invite_code uuid,
    host_user_id uuid,
    prompt text,
    created_at timestamptz,
    started_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
    if (select auth.uid()) is null then
        raise exception 'Sign in is required to join a typing race.';
    end if;

    return query
    select
        room.invite_code,
        room.host_user_id,
        room.prompt,
        room.created_at,
        room.started_at
    from public.typing_race_rooms room
    where room.invite_code = p_invite_code
        and room.created_at > now() - interval '24 hours';
end;
$$;

revoke all on function public.get_typing_race(uuid) from public, anon;
grant execute on function public.get_typing_race(uuid) to authenticated;

create or replace function public.create_typing_race(p_prompt text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    new_invite_code uuid;
begin
    if (select auth.uid()) is null then
        raise exception 'Sign in is required to create a typing race.';
    end if;
    if p_prompt is null or char_length(p_prompt) < 60 or char_length(p_prompt) > 500 then
        raise exception 'Race prompt must be between 60 and 500 characters.';
    end if;

    delete from public.typing_race_rooms
    where created_at <= now() - interval '24 hours';

    insert into public.typing_race_rooms (host_user_id, prompt)
    values ((select auth.uid()), p_prompt)
    returning invite_code into new_invite_code;
    return new_invite_code;
end;
$$;

revoke all on function public.create_typing_race(text) from public, anon;
grant execute on function public.create_typing_race(text) to authenticated;
