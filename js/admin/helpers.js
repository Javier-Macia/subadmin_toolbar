/**
 * @file
 * Visual builder of the links form: helpers shared by the other parts.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};
  'use strict';

  /**
   * Horizontal distance, in px, that corresponds to one nesting level.
   *
   * It comes from the --subadmin-indent CSS variable so the drag maths follow
   * the (narrower) indentation used on small screens.
   */
  S.indentSize = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--subadmin-indent')) || 24;
  /** Icon names offered as suggestions (provided by the form, alterable). */
  const iconSuggestions = () => (drupalSettings.subadminToolbar && drupalSettings.subadminToolbar.iconSuggestions) || [];
  /** Shown while nothing has been typed yet. */
  const COMMON_ICONS = [
    'home', 'dashboard', 'calendar_month', 'person', 'group', 'description', 'folder', 'payments', 'bar_chart',
    'settings', 'mail', 'call', 'notifications', 'help', 'search', 'map', 'work', 'medical_services',
  ];
  /**
   * Icon names for a query: those that start with it first, then the rest.
   */
  S.matchIcons = (query, limit = 24) => {
    const all = iconSuggestions();
    if (!query) return COMMON_ICONS;
    const starts = [];
    const contains = [];
    for (const name of all) {
      if (name.startsWith(query)) starts.push(name);
      else if (name.includes(query)) contains.push(name);
      if (starts.length >= limit) break;
    }
    return starts.concat(contains).slice(0, limit);
  };
  /** Distance from the scroll edge, in px, where auto-scroll starts. */
  S.SCROLL_ZONE = 56;
  S.VIEW_PREF_KEY = 'subadmin_toolbar_view_pref';
  /**
   * Safe localStorage access.
   */
  S.storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* Ignore. */ }
    }
  };
  S.esc = (value) => Drupal.checkPlain(String(value ?? ''));
  S.isSeparator = (node) => node && node.type === 'separator';
  /**
   * Whether the icon family is a FontAwesome one (fas, fab...).
   *
   * Only the family decides: Material names such as "favorite" or "face"
   * also start with "fa".
   */
  S.isFontAwesome = (iconType) => !!iconType && iconType.startsWith('fa');
  /**
   * Returns the markup of a link icon.
   */
  function iconMarkup(iconType, icon) {
    if (S.isFontAwesome(iconType)) {
      return `<i class="${S.esc(iconType)} ${S.esc(icon || 'fa-link')}" aria-hidden="true"></i>`;
    }
    return `<span class="${S.esc(iconType || 'material-symbols-outlined')}" translate="no" aria-hidden="true">${S.esc(icon || 'link')}</span>`;
  }

  S.iconMarkup = iconMarkup;
  S.parentItem = (li) => li.parentElement.closest('.subadmin-drag-item');
  S.headerOf = (li) => li.querySelector(':scope > .subadmin-drag-item-header');
  S.sublistOf = (li) => li.querySelector(':scope > .subadmin-drag-sublist');
  function depthOf(li) {
    let depth = 0;
    for (let p = S.parentItem(li); p; p = S.parentItem(p)) {
      depth++;
    }
    return depth;
  }

  S.depthOf = depthOf;

})(Drupal, drupalSettings);
