do $migration$
declare
    target record;
    previous constant text := '@create_link = {';
    current constant text := '@lazy_load = { pagination: { per_page: 30 } },
        @create_link = {';
begin
    select v.id, v.query into target
    from public.user_views as v
    join public.schemas as s on s.id = v.schema_id
    where s.name = 'crm' and v.name = 'classes_for_student_table_conn'
    for update of v;

    if not found then
        raise exception 'View crm.classes_for_student_table_conn not found';
    end if;

    if position(current in target.query) > 0 then
        return;
    end if;

    if position('@lazy_load' in target.query) > 0 or
        length(target.query) - length(replace(target.query, previous, '')) <> length(previous) then
        raise exception 'Unexpected query for crm.classes_for_student_table_conn';
    end if;

    update public.user_views
    set query = replace(target.query, previous, current)
    where id = target.id;
end
$migration$;
