/**
 * @file
 * Visual builder of the links form: renders the items and reads them from the table.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    /**
     * Rebuilds the tree from the rows of the classic table.
     */
    renderVisualItems() {
      this.root.textContent = '';
      this.activeEditLi = null;
      this.closeEditor();

      const items = this.extractItemsFromTable();
      const nodes = new Map(items.map((item) => [item.id, { ...item, children: [] }]));
      const roots = [];
      nodes.forEach((node) => {
        const parent = node.pid && node.pid !== node.id ? nodes.get(node.pid) : null;
        (parent ? parent.children : roots).push(node);
      });

      const renderTree = (list, target) => {
        list.forEach((node) => {
          const li = this.createItemElement(node);
          target.appendChild(li);
          if (node.children.length) {
            const sub = document.createElement('ul');
            sub.className = 'subadmin-drag-sublist';
            li.appendChild(sub);
            renderTree(node.children, sub);
          }
        });
      };
      renderTree(roots, this.root);

      this.refreshStructure();
      this.applyFilter();
    },

    createItemElement(node) {
      const disabled = node.status === 'disabled';
      const li = document.createElement('li');
      li.className = 'subadmin-drag-item' + (disabled ? ' disabled-item' : '') + (S.isSeparator(node) ? ' is-separator' : '');
      li.dataset.id = node.id;

      li.innerHTML = `
        <div class="subadmin-drag-item-header">
          <button type="button" class="subadmin-icon-btn subadmin-btn-collapse" aria-expanded="true" title="${Drupal.t('Expand/collapse')}">
            <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
          </button>
          <button type="button" class="subadmin-drag-handle" aria-roledescription="${Drupal.t('sortable')}">
            <span class="material-symbols-outlined" aria-hidden="true">drag_indicator</span>
          </button>
          <span class="subadmin-item-icon">${S.isSeparator(node) ? '<span class="material-symbols-outlined" aria-hidden="true">horizontal_rule</span>' : S.iconMarkup(node.iconType, node.icon)}</span>
          <span class="subadmin-item-mark" hidden>${Drupal.t('Separator')}</span>
          <span class="subadmin-item-title-text"></span>
          <span class="subadmin-item-actions">
            <label class="subadmin-toggle-switch" title="${Drupal.t('Enable/disable')}">
              <input type="checkbox" class="subadmin-status-toggle" ${disabled ? '' : 'checked'} aria-label="${Drupal.t('Enabled')}">
              <span class="subadmin-slider"></span>
            </label>
            <button type="button" class="subadmin-icon-btn subadmin-btn-edit" title="${Drupal.t('Edit')}" aria-label="${Drupal.t('Edit')}">
              <span class="material-symbols-outlined" aria-hidden="true">edit</span>
            </button>
            <button type="button" class="subadmin-icon-btn subadmin-btn-delete" title="${Drupal.t('Remove')}" aria-label="${Drupal.t('Remove')}">
              <span class="material-symbols-outlined" aria-hidden="true">delete</span>
            </button>
          </span>
        </div>`;

      li.nodeData = node;
      this.setTitle(li, node.title);
      return li;
    },

    setTitle(li, title) {
      const separator = S.isSeparator(li.nodeData);
      const label = title || (separator ? Drupal.t('Separator') : Drupal.t('Untitled'));
      const text = S.headerOf(li).querySelector('.subadmin-item-title-text');
      text.textContent = label;
      text.classList.toggle('is-untitled', !title);
      // The mark tells a separator that has a title from a link.
      S.headerOf(li).querySelector('.subadmin-item-mark').hidden = !separator || !title;
      S.headerOf(li).querySelector('.subadmin-drag-handle').setAttribute(
        'aria-label',
        Drupal.t('Reorder @title. Use the arrow keys to move it or change its level.', { '@title': label })
      );
    },

    /**
     * Reads the rows of the classic table.
     */
    extractItemsFromTable() {
      if (!this.table) return [];
      const value = (tr, selector, fallback = '') => {
        const input = tr.querySelector(selector);
        return input ? input.value : fallback;
      };

      const items = [];
      this.table.querySelectorAll('tbody > tr').forEach((tr, index) => {
        const id = value(tr, '.link-id', null);
        if (!id) return;
        items.push({
          id,
          type: value(tr, '.link-type', 'link') === 'separator' ? 'separator' : 'link',
          pid: value(tr, '.link-pid'),
          title: value(tr, 'input[name$="[title]"]'),
          url: value(tr, 'input[name$="[url]"]'),
          iconType: value(tr, 'select[name$="[icon_type]"]'),
          icon: value(tr, 'input[name$="[icon]"]'),
          weight: parseInt(value(tr, '.link-weight', index), 10),
          status: value(tr, 'input[name$="[status]"]', 'enabled'),
          tr,
        });
      });
      return items;
    },

    /**
     * Updates derived UI state after the tree structure changed.
     */
    refreshStructure() {
      let total = 0;
      this.root.querySelectorAll('.subadmin-drag-item').forEach((li) => {
        total++;
        const sub = S.sublistOf(li);
        if (sub && !sub.children.length) sub.remove();
        const hasChildren = !!S.sublistOf(li);
        li.classList.toggle('has-children', hasChildren);
        const collapsed = hasChildren && this.collapsed.has(li.dataset.id);
        li.classList.toggle('is-collapsed', collapsed);
        S.headerOf(li).querySelector('.subadmin-btn-collapse').setAttribute('aria-expanded', String(!collapsed));
      });
      this.countEl.textContent = `(${total})`;
    },
  });

})(Drupal, drupalSettings);
