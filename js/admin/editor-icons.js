/**
 * @file
 * Visual builder of the links form: icon helpers and applying editor changes.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    /**
     * Updates the icon preview and the suggestions that match what was typed.
     */
    renderIconHelpers() {
      const q = (selector) => this.editorWrapper.querySelector(selector);
      const type = q('.subadmin-editor-icon-type').value;
      const icon = q('.subadmin-editor-icon').value.trim();
      q('.subadmin-icon-preview').innerHTML = S.iconMarkup(type, icon);

      const grid = q('.subadmin-icon-grid');
      // Suggestions are Material names; other families only get the preview.
      grid.hidden = S.isFontAwesome(type) || !type.startsWith('material');
      if (grid.hidden) return;

      // Rebuilding the buttons while one is being pressed would swallow its
      // click (the input's change event fires on mousedown), so only do it
      // when the filter actually changed.
      const key = `${type}|${icon.toLowerCase()}`;
      if (grid.dataset.key !== key) {
        grid.dataset.key = key;
        grid.textContent = '';
        S.matchIcons(icon.toLowerCase()).forEach((name) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'subadmin-icon-option';
          button.dataset.icon = name;
          button.title = name;
          button.setAttribute('aria-label', name);
          button.innerHTML = S.iconMarkup(type, name);
          grid.appendChild(button);
        });
      }
      grid.querySelectorAll('.subadmin-icon-option').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.icon === icon));
      });
    },

    applyEditorChanges() {
      const li = this.activeEditLi;
      if (!li) return;
      const data = li.nodeData;
      const row = data.tr;
      const q = (selector) => this.editorWrapper.querySelector(selector);

      const separator = S.isSeparator(data);
      data.title = q('.subadmin-editor-title').value;
      this.setTitle(li, data.title);
      q('.subadmin-editor-heading-text').textContent = data.title || (separator ? Drupal.t('Separator') : Drupal.t('New link'));
      if (!separator) {
        const urlInput = q('.subadmin-editor-url');
        if (urlInput) data.url = urlInput.value;
        data.iconType = q('.subadmin-editor-icon-type').value;
        data.icon = q('.subadmin-editor-icon').value;
        S.headerOf(li).querySelector('.subadmin-item-icon').innerHTML = S.iconMarkup(data.iconType, data.icon);
      }

      const set = (selector, value) => {
        const input = row.querySelector(selector);
        if (input) input.value = value;
      };
      set('input[name$="[title]"]', data.title);
      if (!separator) {
        if (S.isButton(data)) S.writeButtonFields(set, q);
        else set('input[name$="[url]"]', data.url);
        set('select[name$="[icon_type]"]', data.iconType);
        set('input[name$="[icon]"]', data.icon);
        set('input[name$="[description]"]', q('.subadmin-editor-description').value);
      }

      this.editorWrapper.querySelectorAll('.subadmin-editor-group-option').forEach((chk) => {
        const group = CSS.escape(chk.dataset.group);
        const rowChk = row.querySelector(`[data-subadmin-group="${group}"] input[value="${CSS.escape(chk.value)}"]`);
        if (rowChk) rowChk.checked = chk.checked;
      });

      this.markDirty();
      if (this.filterInput.value) this.applyFilter();
    },
  });

})(Drupal, drupalSettings);
