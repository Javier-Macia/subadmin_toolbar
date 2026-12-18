/**
 * @file
 * Subadmin Toolbar front end: arrow keys of the accordion and the rail.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /** Set while code moves the focus, so it doesn't reopen a closed menu. */
  S.keepClosed = false;
  function focusItem(li, closed) {
    var trigger = li && S.triggerOf(li);
    if (!trigger) return;
    S.keepClosed = !!closed;
    trigger.focus();
    S.keepClosed = false;
  }

  S.focusItem = focusItem;
  /** Direct children of the submenu of an item. */
  function subItems(li) {
    var ul = li.querySelector(':scope > .subadmin-toolbar-submenu');
    return ul ? S.childItems(ul) : [];
  }
  /** The items shown in the column of an accordion, in reading order. */
  function visibleColumn(list, out) {
    S.childItems(list).forEach(function (li) {
      out.push(li);
      var ul = li.querySelector(':scope > .subadmin-toolbar-submenu');
      if (ul && li.classList.contains('is-expanded')) visibleColumn(ul, out);
    });
    return out;
  }
  /**
   * Arrow keys in a vertical list (accordion): Down and Up walk the visible
   * items, Right opens or enters a parent, Left closes it or goes to the
   * parent. Returns whether the key was handled.
   */
  function accordionKey(key, li, root) {
    var column = visibleColumn(root, []);
    var at = column.indexOf(li);
    var list = li.parentElement;
    var parentLi = list === root ? null : list.closest('li');
    var hasSub = li.classList.contains('has-submenu');
    var siblings = S.childItems(list);

    if (key === 'ArrowDown') {
      focusItem(column[Math.min(at + 1, column.length - 1)]);
    }
    else if (key === 'ArrowUp') {
      focusItem(column[Math.max(at - 1, 0)]);
    }
    else if (key === 'ArrowRight') {
      if (!hasSub) return false;
      if (!li.classList.contains('is-expanded')) {
        S.closeAll(li);
        S.setOpen(li, true);
      }
      else {
        focusItem(subItems(li)[0]);
      }
    }
    else if (key === 'ArrowLeft') {
      if (hasSub && li.classList.contains('is-expanded')) S.setOpen(li, false);
      else if (parentLi) focusItem(parentLi);
      else return false;
    }
    else if (key === 'Home' || key === 'End') {
      focusItem(siblings[key === 'Home' ? 0 : siblings.length - 1]);
    }
    else {
      return false;
    }
    return true;
  }

  S.accordionKey = accordionKey;
  /**
   * Arrow keys in the collapsed rail. The top-level items form a column; the
   * flyout opens toward the page, so the key toward the page enters it and
   * the opposite key returns to the parent.
   */
  function railKey(key, li, root) {
    var list = li.parentElement;
    var isTop = list === root;
    var siblings = S.childItems(list);
    var index = siblings.indexOf(li);
    var parentLi = isTop ? null : list.closest('li');
    var hasSub = li.classList.contains('has-submenu');
    var enter = S.positionOf() === 'right' ? 'ArrowLeft' : 'ArrowRight';
    var leave = enter === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';

    if (key === 'ArrowDown') {
      focusItem(siblings[isTop ? Math.min(index + 1, siblings.length - 1) : (index + 1) % siblings.length]);
    }
    else if (key === 'ArrowUp') {
      focusItem(siblings[isTop ? Math.max(index - 1, 0) : (index + siblings.length - 1) % siblings.length]);
    }
    else if (key === enter) {
      if (!hasSub) return false;
      S.setOpen(li, true);
      S.positionFlyout(li);
      focusItem(subItems(li)[0]);
    }
    else if (key === leave) {
      if (!parentLi) return false;
      S.setOpen(parentLi, false);
      focusItem(parentLi, true);
    }
    else if (key === 'Home' || key === 'End') {
      focusItem(siblings[key === 'Home' ? 0 : siblings.length - 1]);
    }
    else {
      return false;
    }
    return true;
  }

  S.railKey = railKey;

})(Drupal, drupalSettings, once);
