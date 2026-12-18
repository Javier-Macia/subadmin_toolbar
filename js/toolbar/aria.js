/**
 * @file
 * Subadmin Toolbar front end: menu lookups, ARIA state and open/close of submenus.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  var MENU_ID = 'subadmin-toolbar-menu';
  function menu() {
    return document.getElementById(MENU_ID);
  }

  S.menu = menu;
  /** Whether submenus open as an accordion: the hamburger layout or an expanded sidebar. */
  function isAccordion() {
    if (!S.bar) return false;
    if (S.bar.classList.contains('is-narrow')) return true;
    return S.positionOf() !== 'top' && !S.isCollapsed();
  }

  S.isAccordion = isAccordion;
  function triggerOf(li) {
    return li.querySelector(':scope > a, :scope > button');
  }

  S.triggerOf = triggerOf;
  /** The element that discloses the submenu: the split button of a linked parent, else the trigger. */
  function disclosureOf(li) {
    return li.querySelector(':scope > .subadmin-toolbar-split') || triggerOf(li);
  }
  /** Every item of a list, separators included. */
  function listItems(ul) {
    return Array.from(ul.children).filter(function (el) { return el.tagName === 'LI'; });
  }

  S.listItems = listItems;
  /** The items of a list that can take the focus: separators are left out. */
  function childItems(ul) {
    return listItems(ul).filter(function (el) { return !el.classList.contains('is-separator'); });
  }

  S.childItems = childItems;
  /**
   * Hides the separators of a list that have no link on one of their sides:
   * leading, trailing and consecutive ones. It is needed where items move
   * between lists, as the markup is already trimmed by the server.
   */
  function trimSeparators(ul) {
    var afterLink = false;
    var last = null;
    listItems(ul).forEach(function (li) {
      if (!li.classList.contains('is-separator')) {
        afterLink = true;
        last = null;
        return;
      }
      var show = afterLink;
      if (show) last = li;
      afterLink = false;
      if (show) S.dropAttr(li, 'hidden');
      else S.setAttr(li, 'hidden', '');
    });
    if (last) S.setAttr(last, 'hidden', '');
  }

  S.trimSeparators = trimSeparators;
  /**
   * Keeps aria-expanded of a submenu trigger in sync with its state.
   */
  function syncAria(li) {
    var trigger = disclosureOf(li);
    if (!trigger || !li.classList.contains('has-submenu')) return;
    var open = li.classList.contains('is-open') || li.classList.contains('is-expanded');
    S.setAttr(trigger, 'aria-expanded', String(open));
    mirrorAria(li, trigger, open);
  }

  S.syncAria = syncAria;
  /** In the rail the split button is hidden, so the visible link of a linked parent carries the disclosure state. */
  function mirrorAria(li, trigger, open) {
    var link = triggerOf(li);
    if (!link || link === trigger) return;
    if (S.isRail()) {
      S.setAttr(link, 'aria-haspopup', 'true');
      S.setAttr(link, 'aria-expanded', String(open));
    }
    else {
      S.dropAttr(link, 'aria-haspopup');
      S.dropAttr(link, 'aria-expanded');
    }
  }
  function initAria(root) {
    root.querySelectorAll('.has-submenu').forEach(function (li) {
      var trigger = disclosureOf(li);
      if (trigger) {
        trigger.setAttribute('aria-haspopup', 'true');
        syncAria(li);
      }
    });
  }

  S.initAria = initAria;
  /**
   * Opens or closes the submenu of an item (hover keeps working on its own).
   */
  function setOpen(li, open) {
    var cls = isAccordion() ? 'is-expanded' : 'is-open';
    li.classList.toggle(cls, open);
    if (open) li.classList.remove('is-dismissed');
    syncAria(li);
  }

  S.setOpen = setOpen;
  /**
   * Closes every open submenu except the ones that contain `keep`.
   */
  function closeAll(keep) {
    if (!S.bar) return;
    S.bar.querySelectorAll('.subadmin-toolbar-menu .is-open, .subadmin-toolbar-menu .is-expanded').forEach(function (li) {
      if (!keep || !li.contains(keep)) {
        li.classList.remove('is-open', 'is-expanded');
        syncAria(li);
      }
    });
  }

  S.closeAll = closeAll;
  /** Drops every open, expanded and dismissed state (used when the layout changes). */
  function resetMenuState() {
    if (!S.bar) return;
    S.bar.querySelectorAll('.subadmin-toolbar-menu :is(.is-open, .is-expanded, .is-dismissed)').forEach(function (li) {
      li.classList.remove('is-open', 'is-expanded', 'is-dismissed');
      syncAria(li);
    });
  }

  S.resetMenuState = resetMenuState;

})(Drupal, drupalSettings, once);
