/**
 * @file
 * Subadmin Toolbar front end: keyboard handler of the menu.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /**
   * Keyboard support of the menu (disclosure pattern with arrow keys).
   */
  function onMenuKeydown(e) {
    var trigger = e.target.closest('.subadmin-toolbar-link, .subadmin-toolbar-sublink, .subadmin-toolbar-split');
    var root = S.menu();
    if (!trigger || !root || !root.contains(trigger) || e.altKey || e.ctrlKey || e.metaKey) return;

    var li = trigger.closest('li');
    var list = li.parentElement;
    var isTop = list === root;
    var siblings = S.childItems(list);
    var index = siblings.indexOf(li);
    var hasSub = li.classList.contains('has-submenu');
    var rtl = document.documentElement.dir === 'rtl';
    var key = e.key;
    if (rtl && key === 'ArrowLeft') key = 'ArrowRight';
    else if (rtl && key === 'ArrowRight') key = 'ArrowLeft';

    var parentLi = isTop ? null : list.closest('li');
    var handled = true;

    // Vertical layouts (sidebar accordion, narrow list, rail) have their own arrow keys.
    var vertical = S.isAccordion();
    if (key !== 'Escape' && (vertical || S.isRail())) {
      // The rail sits at a physical edge, so its flyouts follow the physical arrow keys.
      var handledKey = vertical ? S.accordionKey(key, li, root) : S.railKey(e.key, li, root);
      if (handledKey) e.preventDefault();
      return;
    }

    if (key === 'Escape') {
      var hovered = S.bar.querySelectorAll('.has-submenu:hover');
      var anyOpen = S.bar.querySelector('.subadmin-toolbar-menu .is-open, .subadmin-toolbar-menu .is-expanded') || hovered.length;
      if (!anyOpen) return;
      hovered.forEach(function (item) {
        item.classList.add('is-dismissed');
        S.dismissed.push(item);
      });
      var top = li;
      while (top.parentElement !== root) top = top.parentElement.closest('li');
      S.closeAll();
      S.focusItem(top, true);
    }
    else if (key === 'ArrowRight' || key === 'ArrowLeft') {
      var forward = key === 'ArrowRight';
      if (isTop) {
        S.focusItem(siblings[(index + (forward ? 1 : siblings.length - 1)) % siblings.length]);
      }
      else if (forward && hasSub) {
        S.setOpen(li, true);
        S.focusItem(S.childItems(li.querySelector(':scope > .subadmin-toolbar-submenu'))[0]);
      }
      else if (!forward && parentLi && !parentLi.parentElement.isSameNode(root)) {
        // Back out of a nested submenu.
        S.setOpen(parentLi, false);
        S.focusItem(parentLi);
      }
      else {
        // First-level submenu: move along the top-level items.
        var topLi = parentLi;
        var topSiblings = S.childItems(root);
        var at = topSiblings.indexOf(topLi);
        S.closeAll();
        S.focusItem(topSiblings[(at + (forward ? 1 : topSiblings.length - 1)) % topSiblings.length]);
      }
    }
    else if (key === 'ArrowDown') {
      if (isTop && hasSub) {
        S.setOpen(li, true);
        S.focusItem(S.childItems(li.querySelector(':scope > .subadmin-toolbar-submenu'))[0]);
      }
      else if (!isTop) {
        S.focusItem(siblings[(index + 1) % siblings.length]);
      }
      else {
        handled = false;
      }
    }
    else if (key === 'ArrowUp') {
      if (!isTop && index > 0) S.focusItem(siblings[index - 1]);
      else if (!isTop && parentLi) S.focusItem(parentLi);
      else handled = false;
    }
    else if (key === 'Home' || key === 'End') {
      if (isTop && !hasSub) { handled = false; }
      else { S.focusItem(siblings[key === 'Home' ? 0 : siblings.length - 1]); }
    }
    else {
      handled = false;
    }

    if (handled) e.preventDefault();
  }

  S.onMenuKeydown = onMenuKeydown;

})(Drupal, drupalSettings, once);
