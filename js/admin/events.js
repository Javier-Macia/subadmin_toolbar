/**
 * @file
 * Visual builder of the links form: events, add, delete and confirmation.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    bindEvents() {
      const self = this;

      this.form.addEventListener('click', (e) => {
        const btn = e.target.closest('.subadmin-btn-toggle');
        if (btn) self.switchView(btn.dataset.view);
      });

      const container = this.visualContainer;

      container.addEventListener('click', (e) => {
        if (e.target.closest('.subadmin-btn-add-item')) return self.addItem(e, 'link');
        if (e.target.closest('.subadmin-btn-add-button')) return self.addItem(e, 'button');
        if (e.target.closest('.subadmin-btn-add-separator')) return self.addItem(e, 'separator');
        if (e.target.closest('.subadmin-btn-expand-all')) return self.setAllCollapsed(false);
        if (e.target.closest('.subadmin-btn-collapse-all')) return self.setAllCollapsed(true);

        const li = e.target.closest('.subadmin-drag-item');
        if (!li) return;

        if (e.target.closest('.subadmin-btn-collapse')) {
          return self.setCollapsed(li, !li.classList.contains('is-collapsed'));
        }
        if (e.target.closest('.subadmin-btn-delete')) return self.deleteItem(li);
        // Anything else in the row (but the handle and the switch) edits it.
        if (!e.target.closest('.subadmin-drag-handle, .subadmin-toggle-switch')) {
          self.openEditor(li);
        }
      });

      container.addEventListener('change', (e) => {
        const toggle = e.target.closest('.subadmin-status-toggle');
        if (!toggle) return;
        const li = toggle.closest('.subadmin-drag-item');
        // The state of a link applies to all of its sub-links.
        [li, ...li.querySelectorAll('.subadmin-drag-item')].forEach((item) => {
          item.nodeData.status = toggle.checked ? 'enabled' : 'disabled';
          item.classList.toggle('disabled-item', !toggle.checked);
          S.headerOf(item).querySelector('.subadmin-status-toggle').checked = toggle.checked;
        });
        self.syncVisualToClassic();
        self.markDirty();
      });

      this.filterInput.addEventListener('input', () => self.applyFilter());
      this.filterInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && self.filterInput.value) {
          e.stopPropagation();
          self.filterInput.value = '';
          self.applyFilter();
        }
      });

      container.addEventListener('pointerdown', (e) => {
        const handle = e.target.closest('.subadmin-drag-handle');
        if (handle && e.button === 0) self.startDrag(e, handle.closest('.subadmin-drag-item'));
      });
      container.addEventListener('keydown', (e) => {
        const handle = e.target.closest('.subadmin-drag-handle');
        if (handle) self.onHandleKey(e, handle.closest('.subadmin-drag-item'));
      });
    },

    /**
     * Triggers the "Add link" or "Add separator" button of the hidden Drupal form.
     */
    addItem(e, type) {
      e.preventDefault();
      this.wasAddingItem = true;
      this.syncVisualToClassic();

      const rowButtons = { separator: '.subadmin-btn-add-separator-row', button: '.subadmin-btn-add-button-row', link: '.subadmin-btn-add-row' };
      const addBtn = document.querySelector(`#links-wrapper ${rowButtons[type]}`);
      if (addBtn) {
        addBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        addBtn.click();
      }
    },

    deleteItem(li) {
      const data = li.nodeData;
      const title = data.title || (S.isSeparator(data) ? Drupal.t('Separator') : Drupal.t('Untitled'));
      const message = li.classList.contains('has-children')
        ? Drupal.t('Remove "@title" and its sub-links?', { '@title': title })
        : Drupal.t('Remove "@title"?', { '@title': title });
      this.confirm(message, Drupal.t('Remove'), () => {
        this.syncVisualToClassic();
        const removeBtn = data.tr && data.tr.querySelector('.subadmin-btn-remove-row');
        if (removeBtn) {
          removeBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          removeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }
      });
    },

    /**
     * Asks for confirmation in a Drupal dialog (modal, keyboard friendly).
     */
    confirm(message, confirmLabel, onConfirm) {
      const content = document.createElement('p');
      content.textContent = message;
      const dialog = Drupal.dialog(content, {
        title: Drupal.t('Please confirm'),
        modal: true,
        width: 420,
        dialogClass: 'subadmin-confirm-dialog',
        buttons: [
          {
            text: confirmLabel,
            class: 'button button--primary',
            click: () => {
              dialog.close();
              onConfirm();
            },
          },
          {
            text: Drupal.t('Cancel'),
            class: 'button',
            click: () => dialog.close(),
          },
        ],
        close: (event) => event.target.remove(),
      });
      dialog.showModal();
    },
  });

})(Drupal, drupalSettings);
