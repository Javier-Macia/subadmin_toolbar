/**
 * @file
 * Subadmin Toolbar front end: element handlers, page listeners and the Drupal behavior.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /** ARIA, keyboard, focus and pointer handling of the toolbar element. */
  function bindA11y(context) {
    once('sat-a11y', '#subadmin-toolbar', context).forEach(function (barEl) {
      S.bar = barEl;
      S.initAria(barEl);

      barEl.addEventListener('keydown', S.onMenuKeydown);
      barEl.addEventListener('focusin', function (e) {
        var inMenu = e.target.closest('.subadmin-toolbar-menu');
        if (!inMenu || S.keepClosed || !e.target.matches(':focus-visible')) return;
        // Keyboard focus opens the submenus that lead to the focused item. In
        // an accordion the focused parent itself stays as it is, so the
        // arrow keys can walk past it.
        var own = e.target.closest('li');
        var start = S.isAccordion() ? own.parentElement.closest('li') : own;
        for (var li = start; li && inMenu.contains(li); li = li.parentElement.closest('li')) {
          if (li.classList.contains('has-submenu')) S.setOpen(li, true);
        }
        var topLi = own;
        while (topLi && topLi.parentElement !== inMenu) topLi = topLi.parentElement.closest('li');
        S.positionFlyout(topLi);
      });
      // The flyouts of the rail line up with the row under the pointer.
      var hovered = null;
      barEl.addEventListener('mouseover', function (e) {
        var li = e.target.closest && e.target.closest('.subadmin-toolbar-item');
        if (li && li !== hovered) S.positionFlyout(li);
        hovered = li;
      });
      barEl.addEventListener('focusout', function (e) {
        var next = e.relatedTarget;
        // In compact mode closing on focus loss collapses the open list on
        // mousedown, shifting the layout so the click lands on another item
        // and is lost. The click handler already closes the others.
        if (S.isAccordion() && next && barEl.contains(next)) return;
        // An expanded sidebar keeps its sections when focus leaves the bar (a click on the page).
        if (S.isAccordion() && !barEl.classList.contains('is-narrow')) return;
        S.closeAll(next && next.closest && next.closest('.subadmin-toolbar-menu') ? next : null);
      });
      barEl.addEventListener('click', function (e) {
        // Touch has no hover: in the rail the first tap on a linked parent
        // opens its flyout and a second tap follows the link.
        var parentLink = e.target.closest('.subadmin-toolbar-item.is-linked > a');
        if (parentLink && e.pointerType === 'touch' && S.isRail()) {
          var parentLi = parentLink.parentElement;
          if (!parentLi.classList.contains('is-open')) {
            e.preventDefault();
            S.closeAll(parentLi);
            S.positionFlyout(parentLi);
            S.setOpen(parentLi, true);
            return;
          }
        }
        var more = e.target.closest('.subadmin-toolbar-more > button');
        if (more) {
          var item = more.closest('li');
          S.setOpen(item, !item.classList.contains('is-open'));
        }
      });
      // An Escape-dismissed hover menu comes back once the pointer leaves.
      barEl.addEventListener('mouseout', function (e) {
        if (!S.dismissed.length) return;
        S.dismissed = S.dismissed.filter(function (li) {
          if (!li.classList.contains('is-dismissed')) return false;
          if (li.contains(e.relatedTarget)) return true;
          li.classList.remove('is-dismissed');
          return false;
        });
      });

      // Icon font metrics change the widths the overflow depends on.
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(S.adjust);
    });
  }
  /** Page-wide listeners and observers that run once per page. */
  function bindGlobal(context) {
    once('sat-global', 'html').forEach(function () {
      ['resize', 'drupalToolbarTabChange', 'drupalToolbarTrayChange']
        .forEach(function (name) { window.addEventListener(name, S.adjust); });
      // The first layout runs at once so the body padding is final before first paint.
      S._adjust();
    });

    once('sat-obs', 'body', context).forEach(function (bodyEl) {
      // Observar cambios en clases del body (cambios de tema o toolbar).
      new MutationObserver(function (muts) {
        var changed = muts.some(function (m) {
          return (m.type === 'attributes' && m.target === document.body) ||
                 (m.type === 'childList' && m.addedNodes.length > 0);
        });
        if (changed) {
          if (S.bar && !S.bar.isConnected) S.bar = null;
          S.adjust();
        }
      }).observe(bodyEl, { childList: true, attributes: true, attributeFilter: ['class'] });

      // Observar cambios de tamaño de elementos clave.
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(S.adjust);
        ro.observe(document.documentElement);
        ['.gin-secondary-toolbar', 'aside.admin-toolbar', '#admin-toolbar', '#gin-toolbar-bar', '.region-sticky']
          .forEach(function (sel) {
            var el = document.querySelector(sel);
            if (el) ro.observe(el);
          });
      }
    });
  }
  Drupal.subadminToolbar = { recalculate: S.adjust };

  Drupal.behaviors.subadminToolbar = {
    attach: function (context) {
      S.bindControls(context);
      S.bindSubmenuClicks(context);
      bindA11y(context);
      bindGlobal(context);
      S.bindButtons(context);
    },
  };

})(Drupal, drupalSettings, once);
