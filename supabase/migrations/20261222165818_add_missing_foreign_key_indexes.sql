-- Add a leading-column B-tree index for each public foreign key that lacks one.
-- Generated from the constraint catalog; existing covering indexes are preserved.
do $$
declare
  r record;
  v_index_name text;
begin
  for r in
    select
      c.conrelid::regclass as table_ref,
      c.conrelid::regclass::text as table_name,
      string_agg(format('%I', a.attname), ', ' order by u.ord) as column_list,
      string_agg(a.attname, '_' order by u.ord) as column_suffix
    from pg_constraint c
    join unnest(c.conkey) with ordinality u(attnum, ord) on true
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = u.attnum
    where c.contype = 'f'
      and c.connamespace = 'public'::regnamespace
    group by c.conrelid, c.conname, c.conkey
    having not exists (
      select 1
      from pg_index i
      where i.indrelid = c.conrelid
        and i.indisvalid
        and (
          select array_agg(i.indkey[x]::smallint order by x)
          from generate_series(0, cardinality(c.conkey) - 1) x
        ) = c.conkey
    )
  loop
    v_index_name := left(
      'idx_' || replace(r.table_name, 'public.', '') || '_' || r.column_suffix || '_fk',
      63
    );
    execute format(
      'create index if not exists %I on %s (%s)',
      v_index_name,
      r.table_ref,
      r.column_list
    );
  end loop;
end $$;
