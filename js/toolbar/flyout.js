/**
 * @file
 * Subadmin Toolbar front end: rail flyouts, collapse button and the displace API.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /** Aligns the flyout of a top-level item with its row, keeping it inside the viewport. */
  function positionFlyout(li) {
    if (!S.isRail() || !li || !li.matches('.subadmin-toolbar-item.has-submenu')) return;
    var sub = li.querySelector(':scope > .subadmin-toolbar-submenu');
    if (!sub) return;
    var top = li.getBoundingClientRect().top;
    var max = window.innerHeight - sub.offsetHeight - 8;
    S.setStyle(li, '--subadmin-toolbar-flyout-top', Math.round(Math.max(0, Math.min(top, max))) + 'px');
  }

  S.positionFlyout = positionFlyout;
  /** Flips aria-expanded of a toggle button and returns the new state. */
  function toggleExpanded(btn) {
    var open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    return open;
  }

  S.toggleExpanded = toggleExpanded;
  /** Brings the collapse button in line with the current state. */
  function syncCollapseToggle() {
    var btn = S.bar && S.bar.querySelector('.subadmin-toolbar-collapse-toggle');
    if (!btn) return;
    var collapsed = S.isCollapsed();
    var rail = S.isRail();
    // The rail shows no text, so its top-level links carry a tooltip.
    S.bar.querySelectorAll('.subadmin-toolbar-menu > .subadmin-toolbar-item > :is(a, button.subadmin-toolbar-button)').forEach(function (a) {
      if (rail) {
        var text = a.querySelector('.subadmin-toolbar-text');
        if (text) S.setAttr(a, 'title', text.textContent.trim());
      }
      else {
        S.dropAttr(a, 'title');
      }
    });
    S.bar.querySelectorAll('.has-submenu').forEach(S.syncAria);
    S.setAttr(btn, 'aria-expanded', String(!collapsed));
    var label = btn.querySelector('[data-label-collapse]');
    var text = label && label.getAttribute(collapsed ? 'data-label-expand' : 'data-label-collapse');
    if (label && label.textContent !== text) label.textContent = text;
  }

  S.syncCollapseToggle = syncCollapseToggle;
  var displaceKey = '';
  /** Width taken at the left by the bars next to this toolbar, last seen on a wide screen. */
  S.knownLeft = 0;
  /** Marks the toolbar with the data-offset-* attribute of the edge it occupies, so core and contrib UI move out of its way. */
  function publishDisplace(edge, size) {
    var key = edge + ':' + Math.round(size);
    if (key === displaceKey && S.bar.hasAttribute('data-offset-' + edge)) return;
    displaceKey = key;
    ['top', 'right', 'bottom', 'left'].forEach(function (name) {
      if (name === edge) S.setAttr(S.bar, 'data-offset-' + name, String(Math.round(size)));
      else S.dropAttr(S.bar, 'data-offset-' + name);
    });
    Drupal.displace(true);
  }

  S.publishDisplace = publishDisplace;
  /** Name of the active layout, used to drop stale open states when it changes. */
  function layoutName(isMobile, sidebar) {
    if (isMobile) return 'narrow';
    if (!sidebar) return 'top';
    return S.isCollapsed() ? 'rail' : 'sidebar';
  }

  S.layoutName = layoutName;
  function _adjust() {
    S.raf = null;
    if (S.adjusting) return;
    S.bar = S.bar || document.getElementById('subadmin-toolbar');
    if (!S.bar) return;
    S.adjusting = true;
    try {
      S.applyLayout();
    }
    finally {
      S.adjusting = false;
    }
  }

  S._adjust = _adjust;

})(Drupal, drupalSettings, once);
