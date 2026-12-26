-- قاعدة بيانات الدعوة (Supabase). شغّل الملف كاملًا في SQL Editor.
-- الضيف: يرسل رده فقط ولا يقرأ ردود غيره. العريس: يقرأ الردود ويعدّل تفاصيل الحفل.

create table public.guests (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 80),
  message text not null default '' check (char_length(message) <= 8000),
  attending boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_info (
  id smallint primary key default 1 check (id = 1),
  day text not null check (char_length(day) <= 600),
  venue text not null check (char_length(venue) <= 600),
  map text not null default '' check (char_length(map) <= 600),
  "startsAt" text not null default '' check (char_length("startsAt") <= 30),
  program text not null default '' check (char_length(program) <= 1600)
);

insert into public.event_info (id, day, venue, map, "startsAt") values (
  1,
  'الثلاثاء، 04 شعبان 1448 هـ · 12 يناير 2027 م',
  'قاعة الأفراح الذهبية بجدة',
  'https://maps.app.goo.gl/me5uMpiYRqQPf3fJ7',
  '2027-01-12T21:00'
);

-- من يحق له دخول لوحة العريس. مجرد إنشاء حساب لا يكفي.
create table public.grooms (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.guests enable row level security;
alter table public.event_info enable row level security;
alter table public.grooms enable row level security;

revoke all on public.guests, public.event_info, public.grooms from anon, authenticated;
grant select on public.event_info to anon, authenticated;
grant update (day, venue, map, "startsAt", program) on public.event_info to authenticated;
grant select on public.guests, public.grooms to authenticated;

create policy "groom sees own membership" on public.grooms
  for select to authenticated using (user_id = (select auth.uid()));
create policy "groom reads guests" on public.guests
  for select to authenticated
  using (exists (select 1 from public.grooms g where g.user_id = (select auth.uid())));
create policy "everyone reads event" on public.event_info
  for select to anon, authenticated using (true);
create policy "groom updates event" on public.event_info
  for update to authenticated
  using (exists (select 1 from public.grooms g where g.user_id = (select auth.uid())))
  with check (exists (select 1 from public.grooms g where g.user_id = (select auth.uid())));

-- المنفذ الوحيد للضيوف. نفس الضيف: لا يُلغى حضوره، وتُضاف تهنئته الجديدة إلى السابقة.
create function public.submit_guest(p_id uuid, p_name text, p_message text, p_attending boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_message text := btrim(coalesce(p_message, ''));
  v_attending boolean := coalesce(p_attending, false);
begin
  if p_id is null or char_length(v_name) not between 1 and 80
     or char_length(v_message) > 1600 or (not v_attending and v_message = '') then
    raise exception 'bad_request' using errcode = '22023';
  end if;
  insert into public.guests as g (id, name, message, attending)
  values (p_id, v_name, v_message, v_attending)
  on conflict (id) do update set
    name = excluded.name,
    message = left(concat_ws(E'\n', nullif(g.message, ''), nullif(excluded.message, '')), 8000),
    attending = g.attending or excluded.attending,
    updated_at = now();
end $$;

revoke execute on function public.submit_guest(uuid, text, text, boolean) from public;
grant execute on function public.submit_guest(uuid, text, text, boolean) to anon, authenticated;
