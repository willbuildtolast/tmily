-- Create a table for storing time sessions
create table public.sessions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  data jsonb not null
);

-- Set up Row Level Security (RLS)
-- For this simple app, we might want to allow anyone to create sessions
-- and anyone to read them (if they have the ID/Link).
alter table public.sessions enable row level security;

-- Policy: Allow anyone to insert (Anon users)
create policy "Enable insert for all users"
on public.sessions
for insert
to anon
with check (true);

-- Policy: Allow anyone to read (Anon users)
create policy "Enable select for all users"
on public.sessions
for select
to anon
using (true);
