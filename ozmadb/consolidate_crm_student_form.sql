-- Consolidate CRM student card layouts in one named view.
-- Apply to the target OzmaDB database with psql -v ON_ERROR_STOP=1 -f <this file>.
-- Export both current public.user_views rows before applying. Restart ozmadb
-- after direct metadata updates to reload compiled named views.
begin;

do $migration$
declare
    crm_id integer;
    admin_query text := $funql${
    $id reference(base.people),
    $presentation enum('admin', 'marketing') default 'admin'
}:
select
    @type = 'form',
    @max_width = '95%',
    @disable_auto_save = true,
    @block_sizes = array[12, 4, 4, 4, 12, 12, 12, 12, 12, 12, 12],
    @sub_block_titles = {
        "1": { "0": 'Основное', "1": 'Контакты', "2": 'Паспорт' },
        "2": { "0": 'Прогрев и ЧС' },
        "3": { "0": 'Карта лояльности', "2": 'Примечания и телеграм' },
        "10": { "0": 'Архив' }
    },
    @sub_block_colors = {
        "1": { "0": 'rgba(99, 120, 200, 0.09)', "1": 'rgba(20, 184, 166, 0.09)', "2": 'rgba(168, 85, 247, 0.09)', "3": 'rgba(168, 85, 247, 0.09)' },
        "2": { "0": 'rgba(234, 179, 8, 0.09)', "1": 'rgba(20, 184, 166, 0.09)' },
        "3": { "0": 'rgba(99, 120, 200, 0.09)', "1": 'rgba(20, 184, 166, 0.09)', "2": 'rgba(59, 130, 246, 0.09)' },
        "4": { "0": 'rgba(16, 185, 129, 0.09)' },
        "5": { "0": 'rgba(20, 184, 166, 0.09)' },
        "6": { "0": 'rgba(234, 179, 8, 0.09)' },
        "7": { "0": 'rgba(59, 130, 246, 0.09)' },
        "8": { "0": 'rgba(16, 185, 129, 0.09)' },
        "9": { "0": 'rgba(99, 120, 200, 0.09)' },
        "10": { "0": 'rgba(120, 120, 120, 0.09)' }
    },
    @form_mode_argument = 'presentation',
    @form_modes = [
        { value: 'admin', caption: 'Смотреть как админ' },
        { value: 'marketing', caption: 'Смотреть как маркетинг' }
    ],
    @form_mode_overrides = {
        marketing: {
            block_sizes: array[4, 4, 4, 12, 12, 12, 12],
            sub_block_titles: {
                "0": { "0": 'Основное', "1": 'Контакты' },
                "1": { "0": 'Прогрев и ЧС', "1": 'Сегментация', "2": 'Согласия и подписки' },
                "2": { "0": 'Карта лояльности' },
                "5": { "0": 'Примечания' },
                "6": { "0": 'Архив' }
            },
            sub_block_colors: {
                "0": { "0": 'rgba(99, 120, 200, 0.09)', "1": 'rgba(20, 184, 166, 0.09)', "2": 'rgba(20, 184, 166, 0.09)' },
                "1": { "0": 'rgba(217, 119, 87, 0.13)', "1": 'rgba(168, 85, 247, 0.09)', "2": 'rgba(236, 72, 153, 0.09)' },
                "2": { "0": 'rgba(99, 120, 200, 0.09)', "1": 'rgba(20, 184, 166, 0.09)' },
                "3": { "0": 'rgba(236, 72, 153, 0.09)' },
                "4": { "0": 'rgba(234, 179, 8, 0.09)' },
                "5": { "0": 'rgba(16, 185, 129, 0.09)' },
                "6": { "0": 'rgba(120, 120, 120, 0.09)' }
            }
        }
    },
    @title = coalesce(
        case when $presentation = 'marketing' then 'Студент (маркетинг): ' else 'Студент: ' end
            || (select main_name from base.people where id = $id)
    ),
    @buttons = case when $presentation = 'marketing' then [
        {
            name: 'Написать в Telegram',
            variant: 'outline-success',
            icon: 'send',
            display: 'desktop',
            target: 'blank',
            href: case
                when $id=>telegram_nick is not null then 'https://t.me/' || replace($id=>telegram_nick, '@', '')
                when $id=>telegram_id is not null then 'tg://user?id=' || $id=>telegram_id
                when $id=>telegram=>type = 'Telegram'
                    and btrim($id=>telegram=>data) ~ '^@?[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$'
                    then 'https://t.me/' || replace(btrim($id=>telegram=>data), '@', '')
            end,
            visible: $id=>telegram_nick is not null or $id=>telegram_id is not null
                or coalesce(
                    $id=>telegram=>type = 'Telegram'
                        and btrim($id=>telegram=>data) ~ '^@?[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$',
                    false
                )
        },
        {
            name: 'Добавить в список',
            variant: 'outline-success',
            icon: 'check_circle_outline',
            ref: &crm.check_marketing_list_table,
            args: { ids_students: [$id] }
        },
        {
            name: 'История Изменений',
            icon: 'change_history',
            ref: &admin.change_history,
            args: { schema: 'base', name: ['people'], id: $id }
        }
    ] else [
        {
            name: 'История Изменений',
            icon: 'change_history',
            ref: &admin.change_history,
            args: { schema: 'base', name: ['people'], id: $id}
        },
        {
            variant: 'info',
            name: 'В дедубликатор',
            action: {
                schema: 'base',
                name: 'add_to_duplicates'
            },
            args: { id: $id }
        },
        {
            name: 'Написать в Telegram',
            variant: 'outline-success',
            icon: 'send',
            display: 'desktop',
            target: 'blank',
            href: case
                when $id=>telegram_nick is not null then 'https://t.me/' || replace($id=>telegram_nick, '@', '')
                when $id=>telegram_id is not null then 'tg://user?id=' || $id=>telegram_id
                when $id=>telegram=>type = 'Telegram'
                    and btrim($id=>telegram=>data) ~ '^@?[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$'
                    then 'https://t.me/' || replace(btrim($id=>telegram=>data), '@', '')
            end,
            visible: $id=>telegram_nick is not null or $id=>telegram_id is not null
                or coalesce(
                    $id=>telegram=>type = 'Telegram'
                        and btrim($id=>telegram=>data) ~ '^@?[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$',
                    false
                )
        }
    ] end,

    admin_fields.id @{ form_block = 1, form_sub_block = 0, form_mode_scope = 'admin', form_order = 0 },
    people.main_name @{
        visible = false,
        form_order = 1,
        form_mode_overrides = { marketing: { form_order: 0 } }
    },
    people.last_name @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 2,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 1 } }
    },
    people.first_name @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 3,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 2 } }
    },
    people.patronymic @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 4,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 3 } }
    },
    people.nickname @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 5,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 4 } }
    },
    people.sex @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 6,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 5 } }
    },
    people.date_of_birth @{
        form_block = 1,
        form_sub_block = 0,
        form_order = 7,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 6 } }
    },
    people.email @{
        form_block = 1,
        form_sub_block = 1,
        link = &base.communication_way_form,
        select_view = {
            ref: &base.communication_way_form,
            new: true,
            default_values: {
                type: 'Основной email',
                contact: $id
            },
        },
        form_order = 8,
        form_mode_overrides = { marketing: { form_block: 0, select_view: null } }
    },
    admin_fields.email=>data as email_data @{ visible = false, form_mode_scope = 'admin', form_order = 9 },
    people.phone @{
        form_block = 1,
        form_sub_block = 1,
        link = &base.communication_way_form,
        select_view = {
            ref: &base.communication_way_form,
            new: true,
            default_values: {
                type: 'Основной телефон'
            }
        },
        form_order = 10,
        form_mode_overrides = { marketing: { form_block: 0, select_view: null, form_order: 9 } }
    },
    people.telegram @{
        form_block = 1,
        form_sub_block = 1,
        link = &base.communication_way_form,
        select_view = {
            ref: &base.communication_way_form,
            new: true,
            default_values: {
                type: 'Telegram'
            }
        },
        form_order = 11,
        form_mode_overrides = { marketing: { form_block: 0, select_view: null, form_order: 10 } }
    },
    people.telegram_id @{
        form_block = 1,
        form_sub_block = 1,
        caption = 'Telegram ID',
        form_order = 12,
        form_mode_overrides = { marketing: { form_block: 0, form_order: 11 } }
    },
    people.telegram_nick @{
        form_block = 1,
        form_sub_block = 1,
        caption = 'Telegram ник',
        soft_disabled = not $$user_id=>name in ('bella.fatt@gogol.school', 'vientooscuro@vientooscuro.ru', 's.karavaeva@gogol.school'),
        form_order = 13,
        form_mode_overrides = { marketing: { form_block: 0, soft_disabled: true, form_order: 12 } }
    },
    admin_fields.passport_no @{
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'admin',
        form_order = 14
    },
    admin_fields.passport_registered_at @{
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'admin',
        form_order = 15
    },
    admin_fields.passport_div_code @{
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'admin',
        form_order = 16
    },
    admin_fields.passport_issued @{
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'admin',
        form_order = 17
    },
    admin_fields.passport_address @{
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'admin',
        form_order = 18
    },
    admin_fields.itn @{ form_block = 1, form_sub_block = 2, form_mode_scope = 'admin', form_order = 19 },
    admin_fields.legal_details @{
        caption = 'Реквизиты для договора',
        form_block = 10,
        form_sub_block = 0,
        control_height = 300,
        text_type = 'markdown',
        form_mode_scope = 'admin',
        form_order = 20
    },
    admin_fields.is_client @{
        default_value = true,
        caption = 'Студент',
        form_block = 2,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 21
    },
    people.stage @{
        form_block = 2,
        form_sub_block = 0,
        form_order = 22,
        form_mode_overrides = { marketing: { form_block: 1, form_order: 14 } }
    },
    people.stage_softs @{
        form_block = 2,
        form_sub_block = 0,
        form_order = 23,
        form_mode_overrides = { marketing: { form_block: 1, form_order: 15 } }
    },
    people.loyalty @{
        form_block = 2,
        form_sub_block = 0,
        cell_color = case when people.loyalty = 2 then 'gray' end,
        form_order = 24,
        form_mode_overrides = { marketing: { form_block: 1, form_order: 16 } }
    },
    admin_fields.loyalty=>id as lid @{ visible = false, form_mode_scope = 'admin', form_order = 25 },
    people.blacklist_reason @{
        caption = 'Причина чёрного списка',
        form_block = 2,
        form_sub_block = 0,
        text_type = 'multiline',
        visible = coalesce(people.loyalty = 2, false),
        form_order = 26,
        form_mode_overrides = { marketing: { form_block: 1, form_order: 17 } }
    },
    people.blacklist_date @{
        caption = 'Дата добавления в ЧС',
        form_block = 2,
        form_sub_block = 0,
        visible = coalesce(people.loyalty = 2, false),
        form_order = 27,
        form_mode_overrides = { marketing: { form_block: 1, form_order: 18 } }
    },
    { ref: &"base"."communication_ways_for_contact_table_conn", args: { id: $id } } as communication_ways @{
        control = 'user_view',
        form_block = 2,
        form_sub_block = 1,
        caption = 'Способы связи',
        form_order = 28,
        form_mode_overrides = { marketing: { form_block: 0, form_sub_block: 2, form_order: 13 } }
    },
    loyalty_card.card_number @{
        caption = 'Номер карты лояльности',
        form_block = 3,
        form_sub_block = 0,
        form_order = 29,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 30 } }
    },
    loyalty_card.is_active @{
        caption = 'Активность карты',
        form_block = 3,
        form_sub_block = 0,
        form_order = 30,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 31 } }
    },
    exists (
        select 1 from loyalty.apple_wallet where owner = $id
    ) as has_apple_card @{
        caption = 'Установил Apple-карту',
        form_block = 3,
        form_sub_block = 0,
        form_order = 31,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 32 } }
    },
    loyalty_card.activation_date @{
        caption = 'Дата активации',
        form_block = 3,
        form_sub_block = 0,
        form_order = 32,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 33 } }
    },
    loyalty_card.calculated_current_bonus @{
        caption = 'Рассчитанный текущий бонус',
        form_block = 3,
        form_sub_block = 0,
        form_order = 33,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 34 } }
    },
    case when $presentation = 'admin' then
        round((coalesce((
            select sum(case when from_our_organization then 0-amount else amount end)
            from fin.transactions
            where customer = people.id and
            (
                action=>class_type not in (6, 15, 30)
                and transaction_date < '2025-07-28 18:00:00'::datetime
                and account_to != 7169
                and account_from != 7169
                and not from_our_organization
                and
                (
                    (
                        request=>request_status not in (9, 15)
                        and request=>cancellation_status is null
                    )
                    or
                    (
                        request=>cancellation_status != 8
                    )
                    or (request=>request_status in (7, 11, 13, 15))
                    or request is null
                    or (request=>request_status = 6 and action in (5206, 5205, 5315, 5204, 5207))
                )
                and tks_state in ('AUTHORIZED', 'CONFIRMED', 'SIGNED')
            )
        ), 0)
        +
        coalesce((
            select sum(case when from_our_organization then 0-amount else amount end)
            from fin.transactions
            where customer = people.id and
            (
                action=>class_type not in (6, 15, 30)
                and transaction_date < '2025-07-28 18:00:00'::datetime
                and account_to != 7169
                and account_from != 7169
                and request=>request_status in (9, 15)
                and request=>cancellation_status = 9
                and tks_state in ('AUTHORIZED', 'CONFIRMED', 'SIGNED')
            )
        ), 0)
    )
     * 0.05)
    end as bonus @{
        caption = 'Накопленный бонус 5% со всех оплат',
        visible = $$user_id=>name = 'vientooscuro@vientooscuro.ru',
        form_block = 3,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 34
    },
    admin_promocodes.code @{
        caption = 'Реферальный промокод',
        form_block = 3,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 35
    },
    { ref: &base.contact_loyalty_bonuses, args: { id: $id } } as loyalty_bonuses_history @{
        caption = 'История бонусов',
        control = 'user_view',
        form_block = 3,
        form_sub_block = 1,
        form_order = 36,
        form_mode_overrides = { marketing: { form_block: 2, form_order: 35 } }
    },
    people.notes @{
        form_block = 3,
        form_sub_block = 2,
        control_height = 70,
        text_type = 'multiline',
        form_order = 37,
        form_mode_overrides = { marketing: { caption: 'Примечания', form_block: 5, form_sub_block: 0, form_order: 40 } }
    },
    case when $presentation = 'admin' then
        exists (select 1 from integration.telegram_bot_users where contact = base.people.id)
    end as bot_connected @{
        form_block = 3,
        form_sub_block = 2,
        caption = 'Подключён к боту напоминаний',
        soft_disabled = true,
        form_mode_scope = 'admin',
        form_order = 38
    },
    admin_fields.last_tg_touch_date @{
        form_block = 3,
        form_sub_block = 2,
        caption = 'Последнее касание через телеграм — дата',
        form_mode_scope = 'admin',
        form_order = 39
    },
    admin_fields.last_tg_touch_comment @{
        form_block = 3,
        form_sub_block = 2,
        caption = 'Комментарий касания',
        text_type = 'multiline',
        control_height = 120,
        form_mode_scope = 'admin',
        form_order = 40
    },
    case when $presentation = 'admin' then
        { ref: &fin.accounts_for_contact_table_conn, args: { id: $id } }
    end as accounts @{
        caption = 'Счета',
        control = 'user_view',
        form_block = 4,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 41
    },
    case when $presentation = 'admin' then
        { ref: &crm.classes_for_student_table_conn, args: { id: $id } }
    end as classes @{
        caption = 'Заявки',
        control = 'user_view',
        form_block = 5,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 42
    },
    case when $presentation = 'admin' then
        { ref: &sales.actions_table_all, args: { contact: $id } }
    end as sales_actions @{
        control = 'user_view',
        form_block = 6,
        form_sub_block = 0,
        caption = 'Персонализированные действия (сообщения в Telegram, звонки, личные письма на почту)',
        form_mode_scope = 'admin',
        form_order = 43
    },
    case when $presentation = 'admin' then
        { ref: &crm.actions_for_contact_ops, args: { id: $id } }
    end as actions @{
        control = 'user_view',
        form_block = 7,
        form_sub_block = 0,
        caption = 'Служебные рассылки (напоминания, подтверждение оплат и другое)',
        form_mode_scope = 'admin',
        form_order = 44
    },
    case when $presentation = 'admin' then
        { ref: &fin.transactions_for_contact_table_conn, args: { id: $id } }
    end as transactions @{
        caption = 'Оплаты',
        control = 'user_view',
        form_block = 8,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 45
    },
    case when $presentation = 'admin' then
        { ref: &subscription.all_subscriptions, args: { contact_reference: $id } }
    end as subscriptions @{
        caption = 'Связанные абонементы',
        control = 'user_view',
        form_block = 9,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 46
    },
    case when $presentation = 'admin' then
        requests.cnt * (select value from user.constants where code_name = 'finish_course_discount') || ' руб.'
    end as discount @{
        caption = 'Скидка (архив)',
        form_block = 10,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 47
    },
    people.has_chat_in_tg @{
        caption = 'Личная переписка в тг (архив)',
        form_block = 10,
        form_sub_block = 0,
        form_order = 48,
        form_mode_overrides = { marketing: { form_block: 6, form_order: 41 } }
    },
    admin_fields.referal @{
        caption = 'Рефер Публично (архив)',
        form_block = 10,
        form_sub_block = 0,
        form_mode_scope = 'admin',
        form_order = 49
    },
    admin_fields.is_deleted @{
        caption = 'Деактивировано',
        form_block = 10,
        form_sub_block = 0,
        visible = $$user_id=>name = 'vientooscuro@vientooscuro.ru',
        form_mode_scope = 'admin',
        form_order = 50
    },
    admin_fields.phone=>data as phone_text @{ visible = false, form_mode_scope = 'admin', form_order = 51 },
    marketing_fields.city_of_residence_value @{
        form_block = 0,
        form_sub_block = 0,
        link = &base.city_form,
        form_mode_scope = 'marketing',
        form_order = 7
    },
    marketing_fields.cohort @{
        caption = 'Когорта',
        form_block = 1,
        form_sub_block = 1,
        form_mode_scope = 'marketing',
        form_order = 19
    },
    marketing_fields.cohort_b2c @{
        caption = 'Когорта B2C',
        form_block = 1,
        form_sub_block = 1,
        form_mode_scope = 'marketing',
        form_order = 20
    },
    marketing_fields.cohort_b2c_top @{
        caption = 'Когорта B2C TOP',
        form_block = 1,
        form_sub_block = 1,
        form_mode_scope = 'marketing',
        form_order = 21
    },
    marketing_fields.from_timepad @{
        caption = 'from_timepad',
        form_block = 1,
        form_sub_block = 1,
        form_mode_scope = 'marketing',
        form_order = 22
    },
    marketing_fields.fitmost @{
        caption = 'fitmost',
        form_block = 1,
        form_sub_block = 1,
        form_mode_scope = 'marketing',
        form_order = 23
    },
    case when $presentation = 'marketing' then
        coalesce(
        (
            select sum(case when from_our_organization then 0 - amount else amount end)
            from fin.transactions
            where customer = people.id
                and request is not null
                and not is_deleted
                and not is_plan
                and (tks_state is null or tks_state != 'Ожидается оплата')
                and not (request=>request_status = 9 and request=>cancellation_status = 8)
                and request not in (
                    select request from subscription.requests_for_subscriptions
                    where request is not null
                )
        ), 0
    )
    +
    coalesce(
        (
            select sum(payment=>amount)
            from subscription.subscription_info
            where contact = people.id
                and status != 'возврат'
                and payment is not null
        ), 0
    )
    end as ltv @{
        caption = 'LTV (сумма)',
        form_block = 1,
        form_sub_block = 1,
        soft_disabled = true,
        form_mode_scope = 'marketing',
        form_order = 24
    },
    marketing_fields.ad_subscribe @{
        caption = 'Согласие на рекламную рассылку',
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'marketing',
        form_order = 25
    },
    marketing_fields.ad_subscribe_date @{
        caption = 'Время согласия',
        form_block = 1,
        form_sub_block = 2,
        soft_disabled = true,
        form_mode_scope = 'marketing',
        form_order = 26
    },
    marketing_fields.ad_subscribe_transaction=>request as ad_subscribe_request @{
        caption = 'Заявка с согласием',
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'marketing',
        form_order = 27
    },
    marketing_fields.ad_subscribe_transaction=>tks_order_id as ad_subscribe_order @{
        caption = 'Заказ на сайте с согласием',
        form_block = 1,
        form_sub_block = 2,
        form_mode_scope = 'marketing',
        form_order = 28
    },
    marketing_fields.unsubscribed_date @{
        caption = 'Дата отписки',
        form_block = 1,
        form_sub_block = 2,
        soft_disabled = true,
        form_mode_scope = 'marketing',
        form_order = 29
    },
    case when $presentation = 'marketing' then
        { ref: &marketing.newsfeed_contact_events, args: { contact: $id } }
    end as newsfeed_events @{
        caption = 'Новостная рассылка',
        control = 'user_view',
        form_block = 3,
        form_sub_block = 0,
        form_mode_scope = 'marketing',
        form_order = 36
    },
    case when $presentation = 'marketing' then
        { ref: &crm.actions_for_contact_ads, args: { id: $id } }
    end as actions_ads @{
        caption = 'Действия (рассылки)',
        control = 'user_view',
        form_block = 4,
        form_sub_block = 0,
        form_mode_scope = 'marketing',
        form_order = 37
    },
    case when $presentation = 'marketing' then
        { ref: &base.people_stages_history_table, args: { id: $id } }
    end as hots @{
        caption = 'История прогрева (театр)',
        control = 'user_view',
        form_block = 1,
        form_sub_block = 3,
        form_mode_scope = 'marketing',
        form_order = 38
    },
    case when $presentation = 'marketing' then
        { ref: &base.people_softs_stages_history_table, args: { id: $id } }
    end as history_stage_softs @{
        caption = 'История прогрева (софты)',
        control = 'user_view',
        form_block = 1,
        form_sub_block = 4,
        form_mode_scope = 'marketing',
        form_order = 39
    }
from base.people
left join base.people as admin_fields on admin_fields.id = people.id and $presentation = 'admin'
left join base.people as marketing_fields on marketing_fields.id = people.id and $presentation = 'marketing'
left join
    (   select count(cnt) as cnt,
               student
          from (select 1 as cnt,
                       contact as student,
                       action=>season as season,
                       to_char(action=>action_datetime, 'yyyy') as "year"
                  from crm.actions_for_contacts
                 where actions_for_contacts.action=>type = 'Продукт'
                   and actions_for_contacts.action=>class_type=>name = 'Лаборатория'
                   and request_status = 7
                   and action=>season is not null
                 group by contact,
                          action=>season,
                          to_char(action=>action_datetime, 'yyyy')) as gr
         group by student
    ) as requests
        on
            requests.student = people.id and $presentation = 'admin'
    left join
        loyalty.loyalty_card on loyalty_card.owner = people.id
    left join
        marketing.ref_promocodes as admin_promocodes
            on admin_promocodes.contact = people.id and $presentation = 'admin'
where
    people.id = $id
for insert into
    base.people$funql$;
    marketing_alias text := $funql${
    $id reference(base.people)
}:
select
    @type = {
        link: {
            ref: &crm.student_form,
            args: { id: $id, presentation: 'marketing' },
            target: 'root'
        }
    },
    $id as id$funql$;
    existing_admin text;
    existing_marketing text;
begin
    select id into strict crm_id from public.schemas where name = 'crm';

    select query into strict existing_admin from public.user_views
    where schema_id = crm_id and name = 'student_form'
    for update;

    select query into strict existing_marketing from public.user_views
    where schema_id = crm_id and name = 'student_form_marketing'
    for update;

    if existing_admin = admin_query and existing_marketing = marketing_alias then
        return;
    end if;

    if not (
        (md5(existing_admin) is not distinct from '3de260a297c287c5b7260bf8511cb0ad'
         and md5(existing_marketing) is not distinct from '9e0790a1b8918bf1f661ea0167123943')
        or (md5(existing_admin) is not distinct from 'c6c088dfa82e6d4bbe53d8929a442573'
            and existing_marketing is not distinct from marketing_alias)
    ) then
        raise exception 'CRM student views differ from the expected source; review and merge changes before applying';
    end if;

    update public.user_views
    set query = case name
        when 'student_form' then admin_query
        when 'student_form_marketing' then marketing_alias
    end
    where schema_id = crm_id and name in ('student_form', 'student_form_marketing');
end
$migration$;

commit;
