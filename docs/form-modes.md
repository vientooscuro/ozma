# Режимы отображения формы

Объявите параметр `enum` или `string` со значением по умолчанию. В `@form_mode_argument` укажите его имя, а в `@form_modes` перечислите режимы и подписи кнопок.

```sql
{ $id reference(base.people), $presentation enum('admin', 'marketing') default 'admin' }:
select
    @type = 'form',
    @form_mode_argument = 'presentation',
    @form_modes = [
        { value: 'admin', caption: 'Смотреть как админ' },
        { value: 'marketing', caption: 'Смотреть как маркетинг' }
    ],
    @block_sizes = array[12],
    @form_mode_overrides = { marketing: { block_sizes: array[6, 6] } },
    last_name,
    first_name @{ form_mode_overrides = { marketing: { form_block: 1 } } },
    case when $presentation = 'admin' then passport_no end as passport_no @{
        form_mode_scope = 'admin'
    }
from base.people
where id = $id
```

- `form_mode_overrides` переопределяет атрибуты формы или поля для указанного режима. `form_order` задаёт порядок полей внутри блока.
- `form_mode_scope` ограничивает отображение поля указанным режимом. Чтобы исключить значение и из результата запроса, используйте `$presentation` в условии FunQL. Права на строки и поля по-прежнему определяет OzmaDB.
- Переключатель передаёт в тот же user view новое значение параметра и сохраняет остальные аргументы. Чтобы открыть нужный режим по ссылке, передайте `presentation: 'marketing'` в её `args`.

Карточка студента `crm.student_form` использует оба режима. Существующие ссылки на `crm.student_form_marketing` открывают эту же форму с параметром `presentation: 'marketing'`.
