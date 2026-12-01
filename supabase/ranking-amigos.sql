-- ThockType: ranking among friends. Paste into Supabase → SQL Editor → Run (needs supabase/friends.sql already run). Safe to run again.
-- Adds an optional "friends only" mode to the leaderboard function; the app keeps working the same without it.

drop function if exists public.leaderboard(text, int, int, timestamptz, int);
-- best ranked result per public profile for one board; returns the top `p_limit` plus your own row.
-- p_friends: only you and the people you added (supabase/friends.sql), ranked among themselves
create or replace function public.leaderboard(p_lang text, p_value int, p_pool int, p_since timestamptz default null, p_limit int default 50, p_friends boolean default false)
returns table (place bigint, username text, display_name text, avatar_url text, wpm smallint, acc smallint, raw smallint, cons smallint, date timestamptz, is_me boolean)
language sql stable security definer set search_path = public as $$
  with best as (
    select distinct on (r.user_id) r.user_id, r.wpm, r.acc, r.raw, r.cons, r.date
    from results r
    join profiles p on p.id = r.user_id and p.is_public and p.username is not null
    where r.ranked and r.lang = p_lang and r.value = p_value and r.pool is not distinct from p_pool
      and not r.punct and not r.numbers and not r.plain and cardinality(r.rules) = 0
      and (p_since is null or r.date >= p_since)
      and not exists (select 1 from leaderboard_bans b where b.user_id = r.user_id)
      and (not p_friends or r.user_id = auth.uid()
           or exists (select 1 from friends f where f.user_id = auth.uid() and f.friend_id = r.user_id))
    order by r.user_id, r.wpm desc, r.acc desc, r.date asc
  ), placed as (
    select rank() over (order by b.wpm desc, b.acc desc, b.date asc) as place, b.* from best b
  )
  select k.place, p.username, p.display_name, p.avatar_url, k.wpm, k.acc, k.raw, k.cons, k.date, k.user_id = auth.uid()
  from placed k join profiles p on p.id = k.user_id
  where k.place <= least(greatest(p_limit, 1), 100) or k.user_id = auth.uid()
  order by k.place
$$;

revoke all on function public.leaderboard(text, int, int, timestamptz, int, boolean) from public;
grant execute on function public.leaderboard(text, int, int, timestamptz, int, boolean) to anon, authenticated;
