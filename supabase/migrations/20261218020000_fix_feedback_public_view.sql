drop view if exists public.portfolio_feedback_public;

create view public.portfolio_feedback_public
  with (security_barrier = true, security_invoker = false)
as
select id, name, message, rating, created_at
from public.portfolio_feedback
where approval_status = 'approved';

revoke all on public.portfolio_feedback_public from anon, authenticated;
grant select on public.portfolio_feedback_public to anon, authenticated;

notify pgrst, 'reload schema';
