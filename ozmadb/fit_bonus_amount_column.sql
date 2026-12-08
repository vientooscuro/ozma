-- Apply after configure_student_card_presentation.sql.
do $migration$
declare
    target record;
    previous constant text := $old$column_width = 85,
        number_format = 'ru',
        number_sign = 'except_zero',$old$;
    current constant text := $new$column_width = 85,
        column_fit_content = true,
        number_format = 'ru',
        number_sign = 'except_zero',$new$;
begin
    select v.id, v.query into target
    from public.user_views v join public.schemas s on s.id = v.schema_id
    where s.name = 'base' and v.name = 'contact_loyalty_bonuses'
    for update of v;

    if not found or position(current in target.query) > 0 then
        return;
    end if;

    if length(target.query) - length(replace(target.query, previous, ''))
        <> length(previous) then
        raise exception 'Unexpected query for base.contact_loyalty_bonuses';
    end if;

    update public.user_views
    set query = replace(target.query, previous, current)
    where id = target.id;
end
$migration$;
