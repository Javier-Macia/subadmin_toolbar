/**
 * @file
 * Visual builder of the links form: pointer dragging.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Object.assign(Drupal.behaviors.subadminToolbarAdmin, {
    // ------------------------------------------------------------------
    // Pointer dragging.
    // ------------------------------------------------------------------

    startDrag(e, li) {
      if (this.drag || this.visualContainer.classList.contains('is-filtering')) return;
      e.preventDefault();

      const header = S.headerOf(li);
      const headerRect = header.getBoundingClientRect();
      const scrollerRect = this.scroller.getBoundingClientRect();

      // Snapshot of the rows the item can be dropped between, in scroller
      // content coordinates (they don't change while dragging).
      const rows = [];
      this.root.querySelectorAll('.subadmin-drag-item').forEach((item) => {
        const h = S.headerOf(item);
        if (li.contains(item) || !h.offsetHeight) return;
        const r = h.getBoundingClientRect();
        const top = r.top - scrollerRect.top + this.scroller.scrollTop;
        rows.push({ li: item, depth: S.depthOf(item), top, bottom: top + r.height, mid: top + r.height / 2 });
      });

      const ghost = header.cloneNode(true);
      ghost.classList.add('subadmin-drag-ghost');
      ghost.style.width = `${headerRect.width}px`;
      ghost.style.left = `${headerRect.left}px`;
      document.body.appendChild(ghost);

      this.drag = {
        li,
        ghost,
        rows,
        pointerId: e.pointerId,
        startX: e.clientX,
        startDepth: S.depthOf(li),
        indent: S.indentSize(this.root),
        offsetY: e.clientY - headerRect.top,
        clientX: e.clientX,
        clientY: e.clientY,
        target: null,
        raf: 0,
        handle: e.target.closest('.subadmin-drag-handle'),
      };

      li.classList.add('dragging');
      document.body.classList.add('subadmin-is-dragging');
      this.drag.handle.setPointerCapture(e.pointerId);

      this.onMove = (ev) => {
        if (ev.pointerId !== this.drag.pointerId) return;
        this.drag.clientX = ev.clientX;
        this.drag.clientY = ev.clientY;
        this.updateDrag();
      };
      this.onUp = (ev) => this.endDrag(ev.type === 'pointerup');
      this.onKeyCancel = (ev) => {
        if (ev.key === 'Escape') this.endDrag(false);
      };
      document.addEventListener('pointermove', this.onMove);
      document.addEventListener('pointerup', this.onUp);
      document.addEventListener('pointercancel', this.onUp);
      document.addEventListener('keydown', this.onKeyCancel);

      this.updateDrag();
      this.drag.raf = requestAnimationFrame(() => this.autoScroll());
    },

    /**
     * Computes the drop target for the current pointer position.
     */
    updateDrag() {
      const d = this.drag;
      const scrollerRect = this.scroller.getBoundingClientRect();

      d.ghost.style.top = `${d.clientY - d.offsetY}px`;

      const y = d.clientY - scrollerRect.top + this.scroller.scrollTop;
      let gap = 0;
      while (gap < d.rows.length && d.rows[gap].mid < y) gap++;

      const prev = d.rows[gap - 1];
      const next = d.rows[gap];
      // A separator or a button cannot have children.
      const max = prev ? prev.depth + (S.isLeaf(prev.li.nodeData) ? 0 : 1) : 0;
      const min = Math.min(next ? next.depth : 0, max);
      const wanted = d.startDepth + Math.round((d.clientX - d.startX) / d.indent);
      const depth = Math.max(min, Math.min(max, wanted));

      d.target = { prev, depth };

      const top = prev ? prev.bottom : (next ? next.top : 0);
      const left = this.root.offsetLeft + depth * d.indent;
      Object.assign(this.indicator.style, {
        top: `${top}px`,
        left: `${left}px`,
        width: `${Math.max(40, this.root.clientWidth - depth * d.indent)}px`,
      });
      this.indicator.hidden = false;
    },

    /**
     * Scrolls the tree (or the page) while dragging near an edge.
     */
    autoScroll() {
      const d = this.drag;
      if (!d) return;

      const rect = this.scroller.getBoundingClientRect();
      const speed = (distance) => Math.ceil(Math.min(1, (S.SCROLL_ZONE - distance) / S.SCROLL_ZONE) * 18);
      let scrolled = false;

      const scrollable = this.scroller.scrollHeight > this.scroller.clientHeight;
      if (scrollable && d.clientY < rect.top + S.SCROLL_ZONE && this.scroller.scrollTop > 0) {
        this.scroller.scrollTop -= speed(d.clientY - rect.top);
        scrolled = true;
      }
      else if (scrollable && d.clientY > rect.bottom - S.SCROLL_ZONE) {
        this.scroller.scrollTop += speed(rect.bottom - d.clientY);
        scrolled = true;
      }
      else if (d.clientY < S.SCROLL_ZONE) {
        window.scrollBy(0, -speed(d.clientY));
        scrolled = true;
      }
      else if (d.clientY > window.innerHeight - S.SCROLL_ZONE) {
        window.scrollBy(0, speed(window.innerHeight - d.clientY));
        scrolled = true;
      }

      if (scrolled) this.updateDrag();
      d.raf = requestAnimationFrame(() => this.autoScroll());
    },
  });

})(Drupal, drupalSettings);
