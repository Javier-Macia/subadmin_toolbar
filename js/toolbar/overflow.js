/**
 * @file
 * Subadmin Toolbar front end: the "More" overflow menu.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  /**
   * Moves the items that don't fit into a "More" submenu.
   */
  function layoutOverflow(isNarrow) {
    var root = S.menu();
    if (!root) return;

    var more = root.querySelector(':scope > .subadmin-toolbar-more');
    // Rebuilding the overflow menu would drop the focus placed inside it.
    if (more && more.contains(document.activeElement)) return;
    var moreList = more && more.querySelector(':scope > .subadmin-toolbar-submenu');

    // Put everything back in its original position first.
    if (moreList) {
      S.listItems(moreList)
        .sort(function (a, b) { return a.dataset.satOrder - b.dataset.satOrder; })
        .forEach(function (li) { demote(li, false); root.insertBefore(li, more); });
      more.remove();
    }
    var items = S.listItems(root);
    items.forEach(function (li, i) {
      if (li.dataset.satOrder === undefined) li.dataset.satOrder = String(i);
    });
    // Restore the original order (items return before the "More" item). Only
    // touch the DOM when something is out of place: re-attaching nodes under
    // the pointer drops their :hover and restarts the caret transition.
    var ordered = items.slice().sort(function (a, b) { return a.dataset.satOrder - b.dataset.satOrder; });
    if (ordered.some(function (li, i) { return li !== items[i]; })) {
      ordered.forEach(function (li) { root.appendChild(li); });
    }
    items = ordered;

    S.trimSeparators(root);
    if (isNarrow || root.scrollWidth <= root.clientWidth + 1 || items.length < 2) return;

    more = document.createElement('li');
    more.className = 'subadmin-toolbar-item has-submenu subadmin-toolbar-more';
    more.innerHTML = '<button type="button" class="subadmin-toolbar-link" aria-haspopup="true" aria-expanded="false">' +
      '<span class="subadmin-toolbar-text"></span>' +
      '<span class="subadmin-toolbar-caret material-symbols-outlined" translate="no" aria-hidden="true">expand_more</span>' +
      '</button><ul class="subadmin-toolbar-submenu"></ul>';
    more.querySelector('.subadmin-toolbar-text').textContent = Drupal.t('More');
    moreList = more.querySelector('.subadmin-toolbar-submenu');
    root.appendChild(more);

    // Move items from the end until the rest fit, keeping at least one.
    var movable = items.slice();
    while (movable.length > 1 && root.scrollWidth > root.clientWidth + 1) {
      var li = movable.pop();
      demote(li, true);
      moreList.insertBefore(li, moreList.firstChild);
      S.trimSeparators(root);
    }
    S.trimSeparators(moreList);
    if (!S.childItems(moreList).length) more.remove();
  }

  S.layoutOverflow = layoutOverflow;
  /**
   * Switches an item between its top-level and its submenu appearance.
   */
  function demote(li, toSub) {
    li.classList.toggle('subadmin-toolbar-item', !toSub);
    li.classList.toggle('subadmin-toolbar-subitem', toSub);
    var link = li.querySelector(':scope > a, :scope > button.subadmin-toolbar-button');
    if (link) {
      link.classList.toggle('subadmin-toolbar-link', !toSub);
      link.classList.toggle('subadmin-toolbar-sublink', toSub);
    }
    var caret = li.querySelector(':scope > a > .subadmin-toolbar-caret, :scope > .subadmin-toolbar-split > .subadmin-toolbar-caret');
    if (caret) caret.textContent = toSub ? 'chevron_right' : 'expand_more';
    if (!toSub) li.classList.remove('is-open', 'is-expanded');
  }

})(Drupal, drupalSettings, once);
