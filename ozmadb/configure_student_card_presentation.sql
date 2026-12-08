-- Export these view queries before running this script on an existing instance.
-- Reload OzmaDB metadata after a direct SQL update.
begin;

do $migration$
declare
    change record;
    saved_view record;
begin
    for change in
        select * from (values
            ('crm', 'student_form', $old$ref: &crm.student_form_marketing,
            args: { id: $id },
            display: 'desktop',
            icon: 'campaign',
            target: 'top'$old$,
                $new$ref: &crm.student_form_marketing,
            args: { id: $id },
            display: 'desktop',
            icon: 'campaign',
            target: 'root',
            replace: true$new$),
            ('crm', 'student_form_marketing', $old$ref: &crm.student_form,
            args: { id: $id },
            display: 'desktop',
            icon: 'admin_panel_settings',
            target: 'top'$old$,
                $new$ref: &crm.student_form,
            args: { id: $id },
            display: 'desktop',
            icon: 'admin_panel_settings',
            target: 'root',
            replace: true$new$),
            ('base', 'contact_loyalty_bonuses', $old$"value" @{
        column_width = 85
    }$old$,
                $new$"value" @{
        column_width = 85,
        number_format = 'ru',
        number_sign = 'except_zero',
        option_variant = case
            when "value" > 0 then 'outline-success'
            when "value" < 0 then 'outline-danger'
            else null
        end
    }$new$)
        ) as changes(schema_name, view_name, previous, current)
    loop
        select v.id, v.query into saved_view
        from public.user_views v join public.schemas s on s.id = v.schema_id
        where s.name = change.schema_name and v.name = change.view_name
        for update of v;

        if not found or position(change.current in saved_view.query) > 0 then
            continue;
        end if;

        if change.schema_name = 'crm' and (
            position('@form_mode_argument' in saved_view.query) > 0
            or position('@type = {' in saved_view.query) > 0
        ) then
            continue;
        end if;

        if (length(saved_view.query) - length(replace(saved_view.query, change.previous, '')))
            <> length(change.previous) then
            raise exception 'Unexpected query for %.%', change.schema_name, change.view_name;
        end if;

        update public.user_views
        set query = replace(saved_view.query, change.previous, change.current)
        where id = saved_view.id;
    end loop;
end
$migration$;

commit;
