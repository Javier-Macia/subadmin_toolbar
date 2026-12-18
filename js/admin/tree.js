/**
 * @file
 * Visual builder of the links form: collapsing, filter and write-back to the table.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    setCollapsed(li, collapsed) {
      if (collapsed) this.collapsed.add(li.dataset.id);
      else this.collapsed.delete(li.dataset.id);
      this.refreshStructure();
    },

    setAllCollapsed(collapsed) {
      this.root.querySelectorAll('.subadmin-drag-item.has-children').forEach((li) => {
        if (collapsed) this.collapsed.add(li.dataset.id);
        else this.collapsed.delete(li.dataset.id);
      });
      this.refreshStructure();
    },

    /**
     * Hides the links that don't match the filter (keeping their ancestors).
     */
    applyFilter() {
      const query = this.filterInput.value.trim().toLowerCase();
      this.visualContainer.classList.toggle('is-filtering', query !== '');

      const items = Array.from(this.root.querySelectorAll('.subadmin-drag-item'));
      items.forEach((li) => li.classList.remove('is-filtered-out', 'is-match'));
      if (!query) return;

      items.forEach((li) => {
        const data = li.nodeData;
        if (`${data.title} ${data.url}`.toLowerCase().includes(query)) {
          li.classList.add('is-match');
        }
      });
      items.forEach((li) => {
        const visible = li.classList.contains('is-match') || li.querySelector('.is-match');
        li.classList.toggle('is-filtered-out', !visible);
      });
    },

    /**
     * Writes the tree structure to the node data (parent and sibling weight).
     */
    updateHierarchyFromDOM() {
      const process = (ul, pid) => {
        let weight = 0;
        ul.querySelectorAll(':scope > .subadmin-drag-item').forEach((li) => {
          li.nodeData.pid = pid;
          // Weights are relative to the siblings, so they stay within the
          // range of the weight element however many links there are.
          li.nodeData.weight = weight++;
          const sub = S.sublistOf(li);
          if (sub) process(sub, li.dataset.id);
        });
      };
      process(this.root, '');
    },

    /**
     * Writes the visual state back into the hidden classic table.
     */
    syncVisualToClassic() {
      this.updateHierarchyFromDOM();

      const tbody = this.table ? this.table.querySelector('tbody') : null;
      if (!tbody) return;

      const fragment = document.createDocumentFragment();
      this.root.querySelectorAll('.subadmin-drag-item').forEach((li) => {
        const data = li.nodeData;
        const row = data.tr;
        if (!row) return;
        const set = (selector, val) => {
          const input = row.querySelector(selector);
          if (input) input.value = val;
        };
        set('.link-pid', data.pid);
        set('input[name$="[status]"]', data.status || 'enabled');
        set('.link-weight', data.weight);
        fragment.appendChild(row);
      });
      tbody.appendChild(fragment);
    },

    /**
     * Persists a structural change made in the tree.
     */
    commit() {
      this.refreshStructure();
      this.syncVisualToClassic();
      this.markDirty();
    },

    /**
     * Tells the user that there are changes that were not saved yet.
     */
    markDirty() {
      const notice = this.form.querySelector('.subadmin-dirty');
      if (notice) notice.hidden = false;
    },
  });

})(Drupal, drupalSettings);
