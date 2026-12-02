-- Batimento diário (aplicada em 02/12/2026): uma ESCRITA no banco feita pelo
-- GitHub Actions (.github/workflows/supabase-manter-ativo.yml), para o projeto
-- do plano grátis registrar atividade. Só leitura, a cada 3 dias, não impediu
-- a pausa em novembro de 2026.
create table if not exists public.batimento (
  id int primary key default 1 check (id = 1),
  quando timestamptz not null default now(),
  total bigint not null default 0
);
alter table public.batimento enable row level security;
revoke all on public.batimento from anon, authenticated;

create or replace function public.batimento()
returns timestamptz
language sql volatile security definer set search_path = ''
as $$
  insert into public.batimento (id, quando, total) values (1, now(), 1)
  on conflict (id) do update set quando = now(), total = public.batimento.total + 1
  returning quando
$$;
revoke all on function public.batimento() from public;
grant execute on function public.batimento() to anon, authenticated;
