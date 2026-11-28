# Editorial presentation attributes

Editorial-specific behavior is opt-in through view, column, cell, and button attributes. Views without these attributes use the regular layout. The attributes do not change how records are stored.

## Forms

`editorial_record_layout` is `wide` or `compact`. `editorial_edit_gesture = 'double'` enables double-click editing. `editorial_title` overrides the title in Editorial. `editorial_form_layout` is an object whose values override form attributes in Editorial; its `columns` object overrides attributes by result-column name. Existing `form_mode_overrides` are applied first.

The layout also accepts `block_order` and `form_stack_blocks` arrays, and the following block/section maps: `form_sub_block_order`, `form_sub_block_shared`, `form_sub_block_collapsible`, `form_sub_block_inset_fields`, `form_sub_block_split_fields`, and `form_sub_block_shortcuts`. A shortcut contains target block indexes and takes its label from the first visible field in each target. Shortcuts appear when form sub-blocks are enabled.

```sql
select
    @type = 'form',
    @block_sizes = [12, 12, 12],
    @editorial_record_layout = 'compact',
    @editorial_form_layout = {
        block_sizes: [12, 6, 6],
        form_sub_block_shortcuts: { "0": { "0": [1, 2] } },
        columns: { first_history: { form_block: 1 }, second_history: { form_block: 2 } }
    },
    ...
```

## Tables and buttons

`editorial_featured_list` enables the featured root table presentation. `editorial_required_columns` lists columns that remain visible and pinned, `editorial_column_widths` maps column names to widths in pixels, and `editorial_avatar_column` together with `editorial_avatar_initial_columns` configures a row-link avatar. `editorial_compact_boolean_columns`, `editorial_column_styles`, `editorial_select_row_label`, `editorial_search_placeholder`, and `editorial_create_caption` control the corresponding presentation details.

For a table embedded in a configured Editorial record, `editorial_embedded_table` may contain `layouts`, `captions`, `hidden_columns`, `fixed_first`, `shrink_wide`, and `pin_breakpoint`. `editorial_shared_section` marks a nested section as shared. `editorial_wrap_cells` enables expanded cell content, `editorial_plain_cells` selects plain cells, and `editorial_direction_columns` selects columns whose incoming/outgoing values receive directional styling. A numeric cell can supply `editorial_amount_sign` as `positive` or `negative`; the existing `number_sign` attribute takes precedence.

Buttons may declare `editorial_role`, `editorial_caption`, and `editorial_promote`. The `import` role places a button in the featured table's import position; promotion exposes a button in an Editorial section or on a desktop record header.

The existing production views were migrated with `ozmadb/editorial-attribute-migration.json`. Each entry contains exact, ordered query-fragment replacements; verify each fragment is unique, validate the resulting FunQL, and reject stale or conflicting source rather than overwriting concurrent edits.

### Status tone

`status_tone` sets the color of an Editorial status pill at view, row, column, or cell level. Supported values are `success`, `teal`, `warning`, `danger`, `info`, `purple`, `violet`, `clay`, and `neutral`. A valid value enables the pill and takes precedence over `option_variant`; `status_dot = false` disables it. The query or field attributes can compute the tone from application data.
