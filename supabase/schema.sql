-- VibeStream Sprint 3 library schema.
-- Run this in the Supabase SQL editor. Auth users come from auth.users.

create table if not exists public.liked_tracks (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_key text not null,
  source text not null check (source in ('audius', 'youtube')),
  track_id text not null,
  track_data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, track_key)
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  track_key text not null,
  track_data jsonb not null,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  unique (playlist_id, track_key)
);

create index if not exists playlist_tracks_playlist_position_idx on public.playlist_tracks (playlist_id, position);

alter table public.liked_tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;

-- RLS decides which rows a user may access; these grants allow the
-- authenticated PostgREST role to reach the tables in the first place.
grant select, insert, update, delete on public.liked_tracks to authenticated;
grant select, insert, update, delete on public.playlists to authenticated;
grant select, insert, update, delete on public.playlist_tracks to authenticated;

create policy "Users can manage their liked tracks"
  on public.liked_tracks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage their playlists"
  on public.playlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage their playlist tracks"
  on public.playlist_tracks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
