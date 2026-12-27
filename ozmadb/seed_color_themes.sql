-- Generic colour themes for fresh instances: a plain light and dark pair and the
-- glass themes the UI has layouts for. The UI derives the Editorial themes from
-- light-glass-warm and dark-glass. `family` and `dark` name the layout, so a
-- copied or renamed theme keeps it.
-- Idempotent: a theme is created, with its variants, only when no theme of that
-- name exists. Variants: the Bootstrap-like button and status names, amounts
-- and form controls. Instances add their own domain variants.
DO $$
DECLARE
  funapp_id int;
  tid int;
BEGIN
  SELECT id INTO funapp_id FROM public.schemas WHERE name = 'funapp';
  IF funapp_id IS NULL THEN RAISE EXCEPTION 'funapp schema not found'; END IF;

  IF NOT EXISTS (SELECT 1 FROM funapp.color_themes WHERE name = 'light') THEN
    INSERT INTO funapp.color_themes (schema_id, name, localized_name, family, dark)
      VALUES (funapp_id, 'light', '{"en": "Light", "ru": "Светлая"}'::jsonb, NULL, false) RETURNING id INTO tid;
    INSERT INTO funapp.color_variants (theme_id, name, foreground, border, background, font_weight, font_style, text_decoration) VALUES
      (tid, 'amount_income', '#000000', '#D5EEDC', '#EAF7EE', 'normal', 'normal', 'none'),
      (tid, 'amount_outcome', '#000000', '#F7D6DA', '#FDEBEC', 'normal', 'normal', 'none'),
      (tid, 'danger', '#000000', '#B23D4C', '#C84B5A', 'normal', 'normal', 'none'),
      (tid, 'dark', '#000000', NULL, '#000201', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-background', '#000000', NULL, '#777C87', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-foreground', '#000000', NULL, 'white', 'normal', 'normal', 'none'),
      (tid, 'gray', '#000000', '#C3C9D2', '#D3D7DE', 'normal', 'normal', 'none'),
      (tid, 'info', '#000000', '#D4E7F5', '#EAF4FB', 'normal', 'normal', 'none'),
      (tid, 'light', '#000000', NULL, '#F8F8F6', 'normal', 'normal', 'none'),
      (tid, 'outline-danger', '#000000', '#ee0164', 'white', 'normal', 'normal', 'none'),
      (tid, 'outline-dark', '#000000', '#000201', 'white', 'normal', 'normal', 'none'),
      (tid, 'outline-info', '#000000', '#068274', 'white', 'normal', 'normal', 'none'),
      (tid, 'outline-light', '#000000', '#F8F8F6', 'white', 'normal', 'normal', 'none'),
      (tid, 'outline-primary', '#000000', '#f51b1a', 'white', 'normal', 'normal', 'none'),
      (tid, 'outline-secondary', '#000000', '#C9D2DD', '#FFFFFF', 'normal', 'normal', 'none'),
      (tid, 'outline-success', '#000000', '#9DCCAF', '#FFFFFF', 'normal', 'normal', 'none'),
      (tid, 'outline-warning', '#000000', '#ffbc5c', 'white', 'normal', 'normal', 'none'),
      (tid, 'pageBackground', NULL, NULL, '#f9f9f9', 'normal', 'normal', 'none'),
      (tid, 'primary', '#000000', NULL, '#f51b1a', 'normal', 'normal', 'none'),
      (tid, 'secondary', '#000000', '#D8DFE6', '#EEF1F4', 'normal', 'normal', 'none'),
      (tid, 'success', '#000000', '#C8E8D3', '#DDF4E4', 'normal', 'normal', 'none'),
      (tid, 'warning', '#000000', NULL, '#ffbc5c', 'normal', 'normal', 'none');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM funapp.color_themes WHERE name = 'dark') THEN
    INSERT INTO funapp.color_themes (schema_id, name, localized_name, family, dark)
      VALUES (funapp_id, 'dark', '{"en": "Dark", "ru": "Темная"}'::jsonb, NULL, true) RETURNING id INTO tid;
    INSERT INTO funapp.color_variants (theme_id, name, foreground, border, background, font_weight, font_style, text_decoration) VALUES
      (tid, 'amount_income', '#8BD49C', 'rgba(139, 212, 156, 0.38)', 'rgba(139, 212, 156, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'amount_outcome', '#F7768E', 'rgba(247, 118, 142, 0.38)', 'rgba(247, 118, 142, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'background', '#E6EDF3', '#2D3446', '#1B1F2A', 'normal', 'normal', 'none'),
      (tid, 'button', '#E6EDF3', '#3A4358', '#242936', 'normal', 'normal', 'none'),
      (tid, 'danger', '#E6EDF3', 'rgba(247, 118, 142, 0.40)', 'rgba(247, 118, 142, 0.18)', 'normal', 'normal', 'none'),
      (tid, 'dark', '#E6EDF3', '#3A4358', '#161A24', 'normal', 'normal', 'none'),
      (tid, 'default', '#E6EDF3', '#2D3446', '#1B1F2A', 'normal', 'normal', 'none'),
      (tid, 'gray', '#E6EDF3', 'rgba(176, 186, 200, 0.34)', 'rgba(176, 186, 200, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'info', '#7DCFFF', 'rgba(125, 207, 255, 0.35)', 'rgba(125, 207, 255, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'interface', '#E6EDF3', '#30384A', '#1F2330', 'normal', 'normal', 'none'),
      (tid, 'kanbanCard', '#E6EDF3', '#333B4E', '#232836', 'normal', 'normal', 'none'),
      (tid, 'light', '#E6EDF3', 'rgba(230, 237, 243, 0.30)', 'rgba(230, 237, 243, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'menuEntry', '#E6EDF3', '#30384A', '#1F2330', 'normal', 'normal', 'none'),
      (tid, 'pageBackground', '#E6EDF3', '#2A3142', '#161A24', 'normal', 'normal', 'none'),
      (tid, 'primary', '#E6EDF3', 'rgba(125, 207, 255, 0.42)', 'rgba(125, 207, 255, 0.20)', 'normal', 'normal', 'none'),
      (tid, 'reference', '#E6EDF3', '#3A4358', '#242936', 'normal', 'normal', 'none'),
      (tid, 'secondary', '#A9B4C2', '#3A4358', '#2A3142', 'normal', 'normal', 'none'),
      (tid, 'success', '#E6EDF3', 'rgba(139, 212, 156, 0.40)', 'rgba(139, 212, 156, 0.18)', 'normal', 'normal', 'none'),
      (tid, 'warning', '#E6EDF3', 'rgba(230, 184, 106, 0.42)', 'rgba(230, 184, 106, 0.20)', 'normal', 'normal', 'none');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM funapp.color_themes WHERE name = 'light-glass-cool') THEN
    INSERT INTO funapp.color_themes (schema_id, name, localized_name, family, dark)
      VALUES (funapp_id, 'light-glass-cool', '{"en": "Light glass (cool)", "ru": "Светлая стеклянная (холодная)"}'::jsonb, 'glass-cool', false) RETURNING id INTO tid;
    INSERT INTO funapp.color_variants (theme_id, name, foreground, border, background, font_weight, font_style, text_decoration) VALUES
      (tid, 'amount_income', '#000000', '#D5EEDC', '#EAF7EE', 'normal', 'normal', 'none'),
      (tid, 'amount_outcome', '#000000', '#F7D6DA', '#FDEBEC', 'normal', 'normal', 'none'),
      (tid, 'button', '#042f2e', '#0f766e', '#0f766e', 'normal', 'normal', 'none'),
      (tid, 'danger', '#7A2E3A', '#F6CBD3', '#FFE2E6', 'normal', 'normal', 'none'),
      (tid, 'dark', '#E8E6E3', '#1D2430', '#111827', 'normal', 'normal', 'none'),
      (tid, 'default', '#0b1b1e', 'rgba(10, 35, 40, 0.12)', '#ffffff', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-background', '#000000', NULL, '#777C87', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-foreground', '#000000', NULL, 'white', 'normal', 'normal', 'none'),
      (tid, 'gray', '#000000', '#C3C9D2', '#D3D7DE', 'normal', 'normal', 'none'),
      (tid, 'info', '#315E7F', '#D4E7F5', '#EAF4FB', 'normal', 'normal', 'none'),
      (tid, 'interface', '#1f1f1f', 'rgba(196, 182, 163, 0.58)', 'rgba(255, 255, 255, 0.5)', 'normal', 'normal', 'none'),
      (tid, 'light', '#3F4754', '#E4E0D6', '#F8F8F6', 'normal', 'normal', 'none'),
      (tid, 'menuEntry', '#1f1f1f', 'rgba(196, 182, 163, 0.58)', 'rgba(255, 255, 255, 0.58)', 'normal', 'normal', 'none'),
      (tid, 'outline-danger', '#b1465a', '#b1465a', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-dark', '#111827', '#111827', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-info', '#1f6d7c', '#1f6d7c', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-light', '#9a8f7f', '#d8d0c2', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-primary', '#0f766e', '#0f766e', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-secondary', '#5D6877', '#C9D2DD', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-success', '#2E5A3A', '#9DCCAF', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-warning', '#c28818', '#c28818', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'pageBackground', '#0b1b1e', 'rgba(10, 35, 40, 0.12)', '#e9f2f2', 'normal', 'normal', 'none'),
      (tid, 'primary', '#042f2e', '#0f766e', '#0f766e', 'normal', 'normal', 'none'),
      (tid, 'secondary', '#3f3b35', 'rgba(196, 182, 163, 0.28)', 'rgba(255, 255, 255, 0.50)', 'normal', 'normal', 'none'),
      (tid, 'success', '#2E5A3A', '#C8E8D3', '#DDF4E4', 'normal', 'normal', 'none'),
      (tid, 'warning', '#7A5E20', '#F5E7BD', '#FFF4D6', 'normal', 'normal', 'none');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM funapp.color_themes WHERE name = 'light-glass-warm') THEN
    INSERT INTO funapp.color_themes (schema_id, name, localized_name, family, dark)
      VALUES (funapp_id, 'light-glass-warm', '{"en": "Light glass (warm)", "ru": "Светлая стеклянная (тёплая)"}'::jsonb, 'glass-warm', false) RETURNING id INTO tid;
    INSERT INTO funapp.color_variants (theme_id, name, foreground, border, background, font_weight, font_style, text_decoration) VALUES
      (tid, 'amount_income', '#000000', '#D5EEDC', '#EAF7EE', 'normal', 'normal', 'none'),
      (tid, 'amount_outcome', '#000000', '#F7D6DA', '#FDEBEC', 'normal', 'normal', 'none'),
      (tid, 'button', '#042f2e', '#0f766e', '#0f766e', 'normal', 'normal', 'none'),
      (tid, 'danger', '#7A2E3A', '#F6CBD3', '#FFE2E6', 'normal', 'normal', 'none'),
      (tid, 'dark', '#E8E6E3', '#1D2430', '#111827', 'normal', 'normal', 'none'),
      (tid, 'default', '#241f18', 'rgba(60, 48, 30, 0.13)', '#fffdf8', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-background', '#000000', NULL, '#777C87', 'normal', 'normal', 'none'),
      (tid, 'global-checkbox-foreground', '#000000', NULL, 'white', 'normal', 'normal', 'none'),
      (tid, 'gray', '#000000', '#C3C9D2', '#D3D7DE', 'normal', 'normal', 'none'),
      (tid, 'info', '#315E7F', '#D4E7F5', '#EAF4FB', 'normal', 'normal', 'none'),
      (tid, 'interface', '#1f1f1f', 'rgba(196, 182, 163, 0.58)', 'rgba(255, 255, 255, 0.5)', 'normal', 'normal', 'none'),
      (tid, 'light', '#3F4754', '#E4E0D6', '#F8F8F6', 'normal', 'normal', 'none'),
      (tid, 'menuEntry', '#1f1f1f', 'rgba(196, 182, 163, 0.58)', 'rgba(255, 255, 255, 0.58)', 'normal', 'normal', 'none'),
      (tid, 'outline-danger', '#b1465a', '#b1465a', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-dark', '#111827', '#111827', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-info', '#1f6d7c', '#1f6d7c', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-light', '#9a8f7f', '#d8d0c2', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-primary', '#0f766e', '#0f766e', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-secondary', '#5D6877', '#C9D2DD', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-success', '#2E5A3A', '#9DCCAF', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-warning', '#c28818', '#c28818', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'pageBackground', '#241f18', 'rgba(60, 48, 30, 0.13)', '#f3efe6', 'normal', 'normal', 'none'),
      (tid, 'primary', '#042f2e', '#0f766e', '#0f766e', 'normal', 'normal', 'none'),
      (tid, 'secondary', '#3f3b35', 'rgba(196, 182, 163, 0.28)', 'rgba(255, 255, 255, 0.50)', 'normal', 'normal', 'none'),
      (tid, 'success', '#2E5A3A', '#C8E8D3', '#DDF4E4', 'normal', 'normal', 'none'),
      (tid, 'warning', '#7A5E20', '#F5E7BD', '#FFF4D6', 'normal', 'normal', 'none');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM funapp.color_themes WHERE name = 'dark-glass') THEN
    INSERT INTO funapp.color_themes (schema_id, name, localized_name, family, dark)
      VALUES (funapp_id, 'dark-glass', '{"en": "Dark Glass", "ru": "Тёмная стеклянная"}'::jsonb, 'glass', true) RETURNING id INTO tid;
    INSERT INTO funapp.color_variants (theme_id, name, foreground, border, background, font_weight, font_style, text_decoration) VALUES
      (tid, 'amount_income', '#8BD49C', 'rgba(139, 212, 156, 0.38)', 'rgba(139, 212, 156, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'amount_outcome', '#F7768E', 'rgba(247, 118, 142, 0.38)', 'rgba(247, 118, 142, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'background', '#f1f7f7', 'rgba(255, 255, 255, 0.08)', '#04090b', 'normal', 'normal', 'none'),
      (tid, 'button', '#04211d', '#2dd4bf', '#2dd4bf', 'normal', 'normal', 'none'),
      (tid, 'danger', '#f1f7f7', 'rgba(217, 106, 134, 0.42)', 'rgba(217, 106, 134, 0.20)', 'normal', 'normal', 'none'),
      (tid, 'dark', '#d7e4e4', 'rgba(255, 255, 255, 0.14)', '#0a1418', 'normal', 'normal', 'none'),
      (tid, 'default', '#f1f7f7', 'rgba(255, 255, 255, 0.11)', '#0e1920', 'normal', 'normal', 'none'),
      (tid, 'gray', '#f1f7f7', 'rgba(176, 186, 200, 0.34)', 'rgba(176, 186, 200, 0.16)', 'normal', 'normal', 'none'),
      (tid, 'info', '#f1f7f7', 'rgba(70, 200, 207, 0.3)', 'rgba(70, 200, 207, 0.15)', 'normal', 'normal', 'none'),
      (tid, 'interface', '#f1f7f7', 'rgba(255, 255, 255, 0.11)', 'rgba(14, 25, 32, 0.42)', 'normal', 'normal', 'none'),
      (tid, 'kanbanCard', '#f1f7f7', 'rgba(255, 255, 255, 0.12)', '#12212a', 'normal', 'normal', 'none'),
      (tid, 'light', '#E4E9F3', 'rgba(214, 214, 221, 0.52)', 'rgba(214, 214, 221, 0.34)', 'normal', 'normal', 'none'),
      (tid, 'menuEntry', '#f1f7f7', 'rgba(255, 255, 255, 0.11)', 'rgba(14, 25, 32, 0.56)', 'normal', 'normal', 'none'),
      (tid, 'outline-danger', '#de8b9c', '#de8b9c', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-dark', '#cfe0e0', '#33464a', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-info', '#46c8cf', '#46c8cf', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-light', '#cfe0e0', '#7f9598', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-primary', '#2dd4bf', '#2dd4bf', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-secondary', '#A9B7C9', '#5A6678', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-success', '#6fd9a2', '#6fd9a2', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'outline-warning', '#f6b941', '#f6b941', 'transparent', 'normal', 'normal', 'none'),
      (tid, 'pageBackground', '#f1f7f7', 'rgba(255, 255, 255, 0.11)', '#081217', 'normal', 'normal', 'none'),
      (tid, 'primary', '#f1f7f7', 'rgba(45, 212, 191, 0.42)', 'rgba(45, 212, 191, 0.2)', 'normal', 'normal', 'none'),
      (tid, 'reference', '#f1f7f7', 'rgba(255, 255, 255, 0.11)', '#0d181f', 'normal', 'normal', 'none'),
      (tid, 'secondary', '#f1f7f7', 'rgba(255, 255, 255, 0.10)', 'rgba(255, 255, 255, 0.05)', 'normal', 'normal', 'none'),
      (tid, 'success', '#f1f7f7', 'rgba(139, 212, 156, 0.42)', 'rgba(139, 212, 156, 0.20)', 'normal', 'normal', 'none'),
      (tid, 'warning', '#f1f7f7', 'rgba(241, 180, 103, 0.42)', 'rgba(241, 180, 103, 0.20)', 'normal', 'normal', 'none');
  END IF;
END $$;
