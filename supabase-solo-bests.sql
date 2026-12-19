create table if not exists public.solo_typing_bests (
    user_id uuid not null references auth.users(id) on delete cascade,
    difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
    wpm numeric(7, 2) not null check (wpm > 0 and wpm <= 300),
    accuracy numeric(5, 2) not null check (accuracy >= 0 and accuracy <= 100),
    score numeric generated always as (round(wpm * accuracy / 100, 2)) stored,
    updated_at timestamptz not null default now(),
    primary key (user_id, difficulty)
);

create index if not exists solo_typing_bests_rank_idx
    on public.solo_typing_bests (difficulty, score desc, accuracy desc, wpm desc, updated_at);

alter table public.solo_typing_bests enable row level security;
revoke all on table public.solo_typing_bests from public, anon, authenticated;
grant usage on schema public to authenticated;

create or replace function public.submit_solo_personal_best(
    p_wpm numeric,
    p_accuracy numeric,
    p_difficulty text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    affected_rows integer;
begin
    if (select auth.uid()) is null then
        raise exception 'Sign in is required to submit a personal best.';
    end if;
    if p_wpm is null or p_wpm <= 0 or p_wpm > 300 then
        raise exception 'WPM must be greater than 0 and no more than 300.';
    end if;
    if p_accuracy is null or p_accuracy < 0 or p_accuracy > 100 then
        raise exception 'Accuracy must be between 0 and 100.';
    end if;
    if p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
        raise exception 'Difficulty must be easy, medium, or hard.';
    end if;

    insert into public.solo_typing_bests (user_id, difficulty, wpm, accuracy)
    values ((select auth.uid()), p_difficulty, round(p_wpm, 2), round(p_accuracy, 2))
    on conflict (user_id, difficulty) do update
    set
        wpm = excluded.wpm,
        accuracy = excluded.accuracy,
        updated_at = now()
    where excluded.score > solo_typing_bests.score
        or (
            excluded.score = solo_typing_bests.score
            and excluded.accuracy > solo_typing_bests.accuracy
        )
        or (
            excluded.score = solo_typing_bests.score
            and excluded.accuracy = solo_typing_bests.accuracy
            and excluded.wpm > solo_typing_bests.wpm
        );

    get diagnostics affected_rows = row_count;
    return affected_rows > 0;
end;
$$;

revoke all on function public.submit_solo_personal_best(numeric, numeric, text) from public, anon;
grant execute on function public.submit_solo_personal_best(numeric, numeric, text) to authenticated;

create or replace function public.get_solo_personal_bests(
    p_difficulty text,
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
    if (select auth.uid()) is null then
        raise exception 'Sign in is required to view personal bests.';
    end if;
    if p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
        raise exception 'Difficulty must be easy, medium, or hard.';
    end if;

    return query
    select
        row_number() over (
            order by best.score desc, best.accuracy desc, best.wpm desc, best.updated_at asc
        ) as position,
        profile.username,
        best.wpm,
        best.accuracy,
        best.score,
        best.updated_at
    from public.solo_typing_bests best
    join public.profiles profile on profile.id = best.user_id
    where best.difficulty = p_difficulty
    order by position
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

revoke all on function public.get_solo_personal_bests(text, integer) from public, anon;
grant execute on function public.get_solo_personal_bests(text, integer) to authenticated;
