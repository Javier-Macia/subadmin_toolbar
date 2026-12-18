/**
 * @file
 * Subadmin Toolbar front end: handlers of the buttons and submenu clicks.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /** Click handlers of the hamburger button, the collapse button, outside clicks and the wheel. */
  function bindControls(context) {
    once('sat-toggle', '.subadmin-toolbar-toggle', context).forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var collapse = document.getElementById('subadmin-toolbar-collapse') || document.getElementById('subadmin-toolbar-menu');
        if (collapse) collapse.classList.toggle('is-active');
        S.toggleExpanded(this);
      });
    });

    // Collapse button of a collapsible sidebar: the choice is kept in this browser.
    once('sat-collapse-toggle', '.subadmin-toolbar-collapse-toggle', context).forEach(function (el) {
      S.bar = S.bar || el.closest('#subadmin-toolbar');
      S.syncCollapseToggle();
      el.addEventListener('click', function () {
        var next = S.isCollapsed() ? 'expanded' : 'collapsed';
        document.documentElement.setAttribute('data-subadmin-sidebar', next);
        try {
          window.localStorage.setItem(S.STORAGE_KEY, next);
        }
        catch (e) {}
        S.syncCollapseToggle();
        S.adjust();
      });
    });

    // Cerrar collapse al hacer click fuera en móvil
    once('sat-outside-click', document, context).forEach(function (doc) {
      doc.addEventListener('click', function (e) {
        var collapse = document.getElementById('subadmin-toolbar-collapse');
        if (!collapse || !collapse.classList.contains('is-active')) return;
        var barEl = document.getElementById('subadmin-toolbar');
        if (barEl && !barEl.contains(e.target)) {
          collapse.classList.remove('is-active');
          var btn = barEl.querySelector('.subadmin-toolbar-toggle');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    });

    // Rueda del ratón para scroll horizontal en escritorio cuando hay overflow.
    once('sat-wheel', '#subadmin-toolbar-menu', context).forEach(function (menu) {
      menu.addEventListener('wheel', function (e) {
        if (S.bar && S.positionOf() === 'top' && !S.bar.classList.contains('is-narrow') && menu.scrollWidth > menu.clientWidth) {
          if (e.deltaY !== 0 && e.deltaX === 0) {
            e.preventDefault();
            menu.scrollLeft += e.deltaY;
          }
        }
      }, { passive: false });
    });
  }

  S.bindControls = bindControls;
  /** Click handlers that open and close submenus. */
  function bindSubmenuClicks(context) {
    once('sat-caret', '.subadmin-toolbar-caret, .has-submenu > a[href="#"]', context).forEach(function (el) {
      el.addEventListener('click', function (e) {
        // The split button has its own handler.
        if (!S.bar || this.closest('.subadmin-toolbar-split')) return;
        if (!S.isAccordion()) {
          // Desktop: a wrapper parent ("#") only shows its submenu; don't jump to the top.
          if (this.closest('a[href="#"]')) e.preventDefault();
          // In the rail a wrapper click (touch) toggles its flyout.
          var wrapper = this.closest('.has-submenu');
          if (S.isRail() && wrapper && wrapper.parentElement === S.menu() && this.closest('a[href="#"]')) {
            var open = !wrapper.classList.contains('is-open');
            if (open) S.closeAll(wrapper);
            S.positionFlyout(wrapper);
            S.setOpen(wrapper, open);
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        var li = this.closest('.has-submenu');
        if (li) {
          // Accordion: opening one closes the others (but not its ancestors).
          if (!li.classList.contains('is-expanded')) S.closeAll(li);
          li.classList.toggle('is-expanded');
          S.syncAria(li);
        }
      });
    });

    // Split button of a linked parent: opens or closes its submenu.
    once('sat-split', '.subadmin-toolbar-split', context).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var li = this.closest('.has-submenu');
        if (!li) return;
        var open = !li.classList.contains('is-open') && !li.classList.contains('is-expanded');
        if (open) S.closeAll(li);
        S.setOpen(li, open);
      });
    });
  }

  S.bindSubmenuClicks = bindSubmenuClicks;

})(Drupal, drupalSettings, once);
