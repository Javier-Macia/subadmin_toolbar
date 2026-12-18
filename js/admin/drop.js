/**
 * @file
 * Visual builder of the links form: dropping, keyboard moves and closing the editor.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    endDrag(drop) {
      const d = this.drag;
      if (!d) return;

      cancelAnimationFrame(d.raf);
      document.removeEventListener('pointermove', this.onMove);
      document.removeEventListener('pointerup', this.onUp);
      document.removeEventListener('pointercancel', this.onUp);
      document.removeEventListener('keydown', this.onKeyCancel);
      if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);

      d.ghost.remove();
      d.li.classList.remove('dragging');
      document.body.classList.remove('subadmin-is-dragging');
      this.indicator.hidden = true;
      this.drag = null;

      if (drop && d.target) {
        this.placeItem(d.li, d.target.prev ? d.target.prev.li : null, d.target.depth);
        d.handle.focus();
      }
    },

    /**
     * Moves an item right after another one, at the given depth.
     *
     * @param {HTMLElement} li
     *   The item to move.
     * @param {HTMLElement|null} prev
     *   The item it follows in the visible order, or null for the first place.
     * @param {number} depth
     *   The nesting level it ends up at.
     */
    placeItem(li, prev, depth) {
      if (!prev) {
        this.root.prepend(li);
      }
      else if (depth === S.depthOf(prev) + 1) {
        // First child of the previous item.
        let sub = S.sublistOf(prev);
        if (!sub) {
          sub = document.createElement('ul');
          sub.className = 'subadmin-drag-sublist';
          prev.appendChild(sub);
        }
        this.collapsed.delete(prev.dataset.id);
        sub.prepend(li);
      }
      else {
        let sibling = prev;
        while (S.depthOf(sibling) > depth) sibling = S.parentItem(sibling);
        sibling.after(li);
      }
      this.commit();
    },

    // ------------------------------------------------------------------
    // Keyboard.
    // ------------------------------------------------------------------

    onHandleKey(e, li) {
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (!keys.includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || this.drag) return;
      if (this.visualContainer.classList.contains('is-filtering')) return;
      e.preventDefault();

      const rtl = document.documentElement.dir === 'rtl';
      const key = rtl && e.key === 'ArrowLeft' ? 'ArrowRight' : (rtl && e.key === 'ArrowRight' ? 'ArrowLeft' : e.key);

      const prevSibling = li.previousElementSibling;
      const nextSibling = li.nextElementSibling;
      const parent = S.parentItem(li);

      if (key === 'ArrowUp' && prevSibling) {
        prevSibling.before(li);
      }
      else if (key === 'ArrowDown' && nextSibling) {
        nextSibling.after(li);
      }
      else if (key === 'ArrowRight' && prevSibling && !S.isSeparator(prevSibling.nodeData)) {
        // Become the last child of the previous sibling.
        let sub = S.sublistOf(prevSibling);
        if (!sub) {
          sub = document.createElement('ul');
          sub.className = 'subadmin-drag-sublist';
          prevSibling.appendChild(sub);
        }
        this.collapsed.delete(prevSibling.dataset.id);
        sub.appendChild(li);
      }
      else if (key === 'ArrowLeft' && parent) {
        parent.after(li);
      }
      else {
        return;
      }

      this.commit();
      S.headerOf(li).querySelector('.subadmin-drag-handle').focus();
      li.scrollIntoView({ block: 'nearest' });

      const siblings = li.parentElement.children;
      Drupal.announce(Drupal.t('@title: position @position of @total, level @level.', {
        '@title': li.nodeData.title || Drupal.t('Untitled'),
        '@position': Array.prototype.indexOf.call(siblings, li) + 1,
        '@total': siblings.length,
        '@level': S.depthOf(li) + 1,
      }));
    },

    // ------------------------------------------------------------------
    // Editor.
    // ------------------------------------------------------------------

    closeEditor() {
      if (!this.editorWrapper) return;
      this.editorWrapper.hidden = true;
      this.editorWrapper.textContent = '';
      this.editorEmpty.hidden = false;
    },
  });

})(Drupal, drupalSettings);
