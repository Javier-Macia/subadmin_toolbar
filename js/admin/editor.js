/**
 * @file
 * Visual builder of the links form: the item editor panel.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    openEditor(li, focusTitle = false) {
      const data = li.nodeData;
      const row = data.tr;
      if (!row) return;

      this.root.querySelectorAll('.is-active').forEach((el) => el.classList.remove('is-active'));
      li.classList.add('is-active');
      this.activeEditLi = li;

      const field = (selector) => {
        const input = row.querySelector(selector);
        return input ? input.value : '';
      };
      const iconType = field('select[name$="[icon_type]"]');

      // Checkbox groups (roles, and whatever other modules add) are discovered
      // from the row, so the editor needs no knowledge of them.
      // Drupal copies the attributes of a checkboxes element to its wrapper,
      // inner container and every checkbox: keep only the outermost one.
      const groups = Array.from(row.querySelectorAll('[data-subadmin-group]:not(input)'))
        .filter((el) => !el.parentElement.closest('[data-subadmin-group]'));
      const groupsHTML = groups.map((group) => {
        const name = group.dataset.subadminGroup;
        const options = Array.from(group.querySelectorAll('input[type="checkbox"]')).map((chk) => {
          const label = group.querySelector(`label[for="${CSS.escape(chk.id)}"]`);
          const text = label ? label.textContent : chk.value;
          return `<label class="subadmin-role-item">
            <input type="checkbox" class="subadmin-editor-group-option" data-group="${S.esc(name)}" value="${S.esc(chk.value)}" ${chk.checked ? 'checked' : ''}>
            <span>${S.esc(text)}</span>
          </label>`;
        }).join('');
        const help = group.dataset.subadminGroupHelp;
        return `<div class="subadmin-form-group">
            <span class="subadmin-form-label">${S.esc(group.dataset.subadminGroupLabel || name)}</span>
            <div class="subadmin-roles-column">${options}</div>
            ${help ? `<p class="subadmin-field-help">${S.esc(help)}</p>` : ''}
          </div>`;
      }).join('');

      // Only offer the icon families that are available.
      const settings = drupalSettings.subadminToolbar || {};
      const types = settings.availableIconTypes
        || Object.fromEntries(Array.from(row.querySelector('select[name$="[icon_type]"]')?.options || []).map((o) => [o.value, o.text]));
      const selectedType = iconType || 'material-symbols-outlined';
      const iconOptionsHTML = Object.entries(types).map(([value, label]) =>
        `<option value="${S.esc(value)}" ${value === selectedType ? 'selected' : ''}>${S.esc(label)}</option>`
      ).join('');

      const separator = S.isSeparator(data);
      const button = S.isButton(data);
      const urlGroupHTML = `
          <div class="subadmin-form-group">
            <label>${Drupal.t('URL or Drupal path')}
              <input type="text" class="subadmin-editor-url" value="${S.esc(field('input[name$="[url]"]'))}" placeholder="/admin/content">
            </label>
          </div>
        `;
      const linkFieldsHTML = `
          ${button ? S.buttonFieldsHTML(field) : urlGroupHTML}
          <div class="subadmin-form-group">
            <label>${Drupal.t('Icon family')}
              <select class="subadmin-editor-icon-type">${iconOptionsHTML}</select>
            </label>
          </div>
          <div class="subadmin-form-group">
            <label for="subadmin-editor-icon">${Drupal.t('Icon name')}</label>
            <div class="subadmin-icon-field">
              <input type="text" id="subadmin-editor-icon" class="subadmin-editor-icon" value="${S.esc(field('input[name$="[icon]"]'))}" placeholder="settings / home / calendar_month" autocomplete="off" aria-describedby="subadmin-icon-help">
              <span class="subadmin-icon-preview" aria-hidden="true"></span>
            </div>
            <div class="subadmin-icon-grid" role="group" aria-label="${Drupal.t('Suggested icons')}"></div>
            <p class="subadmin-field-help" id="subadmin-icon-help">${Drupal.t('If the preview shows text instead of an icon, that icon name does not exist.')}</p>
          </div>
          <div class="subadmin-form-group">
            <label>${Drupal.t('Description')}
              <input type="text" class="subadmin-editor-description" maxlength="255" value="${S.esc(field('input[name$="[description]"]'))}">
            </label>
            <p class="subadmin-field-help">${Drupal.t('Short help shown in a bubble when hovering the link.')}</p>
          </div>`;

      this.editorEmpty.hidden = true;
      this.editorWrapper.hidden = false;
      this.editorWrapper.innerHTML = `
        <div class="subadmin-editor-form">
          <h4 class="subadmin-editor-heading">
            ${S.typeMarkup(data, 'subadmin-item-type')}
            <span class="subadmin-editor-heading-text">${S.esc(data.title || (separator ? Drupal.t('Separator') : Drupal.t('New link')))}</span>
          </h4>
          <div class="subadmin-form-group">
            <label>${separator ? Drupal.t('Group title (optional)') : (button ? Drupal.t('Button label') : Drupal.t('Link title'))}
              <input type="text" class="subadmin-editor-title" value="${S.esc(field('input[name$="[title]"]'))}">
            </label>
          </div>
          ${separator ? '' : linkFieldsHTML}
          ${groupsHTML}
        </div>`;

      const onChange = () => {
        this.applyEditorChanges();
        if (!separator) this.renderIconHelpers();
      };
      this.editorWrapper.querySelectorAll('input, select').forEach((el) => {
        el.addEventListener('input', onChange);
        el.addEventListener('change', onChange);
      });
      const iconGrid = this.editorWrapper.querySelector('.subadmin-icon-grid');
      if (iconGrid) {
        iconGrid.addEventListener('click', (e) => {
          const button = e.target.closest('button[data-icon]');
          if (!button) return;
          this.editorWrapper.querySelector('.subadmin-editor-icon').value = button.dataset.icon;
          onChange();
        });
      }
      if (!separator) this.renderIconHelpers();

      if (focusTitle) {
        this.editorWrapper.querySelector('.subadmin-editor-title').focus();
      }
      // On narrow screens the editor sits below the list: bring it into view.
      if (window.matchMedia('(max-width: 900px)').matches) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.editorWrapper.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      }
    },
  });

})(Drupal, drupalSettings);
