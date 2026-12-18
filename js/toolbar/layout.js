/**
 * @file
 * Subadmin Toolbar front end: positions the toolbar next to the other bars.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /** Reads the surrounding bars, then applies the toolbar's position and the published offsets. */
  function applyLayout() {

    var mode = S.detectMode();
    var cs = getComputedStyle(document.documentElement);
    var top = 0;
    var left = 0;
    var w = window.innerWidth;
    var position = S.positionOf();
    var isMobile = w <= S.NARROW;
    // A sidebar layout only applies on wide screens; narrow ones use the hamburger menu.
    var sidebar = position !== 'top' && !isMobile;

    var tbAdmin = document.getElementById('toolbar-administration');
    var tbBar   = document.getElementById('toolbar-bar');
    var ginBar  = document.getElementById('gin-toolbar-bar');

    // 1. Offset superior: solo si existe una barra horizontal fija superior.
    if (w < S.WIDE_NAV) {
      if (tbAdmin && tbAdmin.offsetHeight > 0 && getComputedStyle(tbAdmin).display !== 'none') {
        top = tbAdmin.offsetHeight;
      } else if (tbBar && tbBar.offsetHeight > 0 && getComputedStyle(tbBar).position === 'fixed') {
        top = tbBar.offsetHeight;
      } else if (ginBar && ginBar.offsetHeight > 0 && getComputedStyle(ginBar).position === 'fixed') {
        top = ginBar.offsetHeight;
      }
    } else {
      if (ginBar && getComputedStyle(ginBar).position === 'fixed' && ginBar.offsetWidth > w / 2) {
        top = ginBar.offsetHeight;
      } else if (tbBar && getComputedStyle(tbBar).position === 'fixed' && tbBar.offsetWidth > w / 2 && getComputedStyle(tbBar).display !== 'none') {
        top = (tbAdmin && tbAdmin.offsetHeight > 0) ? tbAdmin.offsetHeight : tbBar.offsetHeight;
      }
    }

    // 2. Offset lateral: solo si el sidebar es visible en escritorio.
    document.querySelectorAll('aside.admin-toolbar, #admin-toolbar, #gin-toolbar-bar').forEach(function (sideEl) {
      var rect = sideEl.getBoundingClientRect();
      if (!left && rect.left >= 0 && rect.left < 50 && rect.width > 30 && rect.width < w / 2) {
        left = Math.round(rect.width);
      }
    });
    if (!left && w >= S.WIDE_NAV) {
      // The displace variable and Gin's x offset hold this toolbar's own edge once
      // it is registered, so then the last width seen beside it is kept.
      var displaceLeft = S.bar.hasAttribute('data-offset-left') ? S.knownLeft :
        (parseFloat(cs.getPropertyValue('--drupal-displace-offset-left')) ||
         parseFloat(cs.getPropertyValue('--gin-toolbar-x-offset')) || 0);
      if (displaceLeft > 30 && displaceLeft < w / 2) {
        left = Math.round(displaceLeft);
      }
    }
    S.knownLeft = w >= S.WIDE_NAV ? left : 0;
    // 3. Posicionamiento del toolbar.
    var sidebarWidth = 0;
    // Read before any write.
    var barHeight = S.bar.offsetHeight || 56;
    if (sidebar) {
      sidebarWidth = S.barPx(S.isCollapsed() ? '--subadmin-toolbar-rail-width' : '--subadmin-toolbar-sidebar-width', S.isCollapsed() ? 64 : 260);
    }
    S.setStyle(S.bar, 'top', top + 'px');
    if (sidebar) {
      // The sidebar sits beside the other bars and runs to the bottom of the viewport.
      S.setStyle(S.bar, 'left', position === 'left' ? left + 'px' : 'auto');
      S.setStyle(S.bar, 'right', position === 'right' ? '0px' : 'auto');
      S.setStyle(S.bar, 'width', '');
    } else {
      S.setStyle(S.bar, 'left', left + 'px');
      S.setStyle(S.bar, 'right', '');
      S.setStyle(S.bar, 'width', left ? 'calc(100% - ' + left + 'px)' : '100%');
    }

    var sidebarLeft = position === 'left' ? sidebarWidth : 0;
    // Gin's navigation layout shifts its page by the displace offset, which already holds this sidebar.
    var displaced = sidebar && position === 'left' && left > 0 && w >= S.WIDE_NAV && mode === 'gin-nav';
    var padLeft = displaced ? 0 : sidebarLeft;
    var padRight = position === 'right' ? sidebarWidth : 0;
    // In a sidebar layout the toolbar takes no space at the top.
    var totalTop = sidebar ? top : top + barHeight;
    S.setVar('--subadmin-toolbar-offset', totalTop + 'px');
    S.setVar('--subadmin-toolbar-left', (left + sidebarLeft) + 'px');
    S.setVar('--subadmin-toolbar-right', padRight + 'px');
    // Space the sidebar itself takes, on top of what other bars already take.
    S.setVar('--subadmin-toolbar-pad-left', padLeft + 'px');
    S.setVar('--subadmin-toolbar-pad-right', padRight + 'px');
    S.setVar('--subadmin-toolbar-content-top', sidebar ? '0px' : null);

    // Register the occupied edge with Drupal's displace API.
    S.publishDisplace(sidebar ? position : 'top', sidebar ? (position === 'left' ? left + sidebarLeft : padRight) : totalTop);

    if (mode.startsWith('gin')) {
      S.setVar('--gin-sticky-offset', totalTop + 'px');
    }

    var secToolbar = document.querySelector('.gin-secondary-toolbar');
    if (secToolbar) {
      var secVisible = secToolbar.offsetHeight > 0 && getComputedStyle(secToolbar).display !== 'none';
      document.body.classList.toggle('gin--secondary-toolbar-hidden', !secVisible);
    } else if (mode.startsWith('gin') && !document.body.classList.contains('gin--secondary-toolbar-hidden')) {
      document.body.classList.add('gin--secondary-toolbar-hidden');
    }

    // Modo compacto (hamburguesa) en móvil (<= 768px).
    S.bar.classList.toggle('is-narrow', isMobile);
    var layout = S.layoutName(isMobile, sidebar);
    if (layout !== S.lastLayout) {
      if (S.lastLayout !== null) S.resetMenuState();
      S.lastLayout = layout;
    }
    var syncKey = layout + '|' + S.isCollapsed();
    if (syncKey !== S.lastSync) {
      S.lastSync = syncKey;
      S.syncCollapseToggle();
    }
    // The rail's flyouts attach at the edge of the bar facing the page.
    if (layout === 'rail') S.setStyle(S.bar, '--subadmin-toolbar-flyout-edge', (position === 'left' ? left + sidebarWidth : sidebarWidth) + 'px');
    S.setAttr(S.bar, 'data-layout-mode', mode);
    // The sidebar scrolls vertically and has no "More" overflow.
    S.layoutOverflow(isMobile || sidebar);

    if (!isMobile) {
      var col = document.getElementById('subadmin-toolbar-collapse');
      if (col && col.classList.contains('is-active')) {
        col.classList.remove('is-active');
        var btn = S.bar.querySelector('.subadmin-toolbar-toggle');
        if (btn) S.setAttr(btn, 'aria-expanded', 'false');
      }
    }
  }

  S.applyLayout = applyLayout;
  function adjust() {
    if (!S.raf) S.raf = requestAnimationFrame(S._adjust);
  }

  S.adjust = adjust;

})(Drupal, drupalSettings, once);
