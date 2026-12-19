-- Restrict every authenticated Storage operation to a currently active LIVORA account.
-- TESTNET ONLY until the complete account-isolation suite passes.
begin;
drop policy if exists "Require active LIVORA account for authenticated storage" on storage.objects;
create policy "Require active LIVORA account for authenticated storage"
on storage.objects
as restrictive
for all
to authenticated
using (private.is_livora_account_active())
with check (private.is_livora_account_active());
commit;
