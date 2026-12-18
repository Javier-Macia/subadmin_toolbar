/**
 * @file
 * Subadmin Toolbar front end: shared helpers, state and layout queries.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};
  'use strict';

  /**
   * Detect current layout mode from body classes and DOM elements.
   * Modes: gin-nav | gin-h | gin-v | gin-c | nav-sb | drupal-h | drupal-v | none
   */
  function detectMode() {
    var c = document.body.classList;
    if (c.contains('gin--navigation'))         return 'gin-nav';
    if (c.contains('gin--horizontal-toolbar')) return 'gin-h';
    if (c.contains('gin--vertical-toolbar'))   return 'gin-v';
    if (c.contains('gin--classic-toolbar'))    return 'gin-c';
    if (document.querySelector('aside.admin-toolbar, #admin-toolbar')) return 'nav-sb';
    if (c.contains('toolbar-horizontal'))      return 'drupal-h';
    if (c.contains('toolbar-vertical'))        return 'drupal-v';
    return 'none';
  }

  S.detectMode = detectMode;
  S.raf = null;
  S.adjusting = false;
  /** Sets an attribute only when its value differs, so repeated passes leave the DOM untouched. */
  function setAttr(el, name, value) {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }

  S.setAttr = setAttr;
  /** Removes an attribute only when it is present. */
  function dropAttr(el, name) {
    if (el.hasAttribute(name)) el.removeAttribute(name);
  }

  S.dropAttr = dropAttr;
  /** Writes an inline style property (null removes it) only when it changes. */
  function setStyle(el, prop, value) {
    var current = el.style.getPropertyValue(prop);
    if (value === null) {
      if (current !== '') el.style.removeProperty(prop);
    }
    else if (current !== value) {
      el.style.setProperty(prop, value);
    }
  }

  S.setStyle = setStyle;
  /** Writes or clears a custom property on the root. */
  function setVar(name, value) {
    setStyle(document.documentElement, name, value);
  }

  S.setVar = setVar;
  S.bar = null;
  S.lastLayout = null;
  S.lastSync = null;
  /** Items whose hover menu was closed with Escape and comes back when the pointer leaves. */
  S.dismissed = [];
  S.STORAGE_KEY = 'subadminToolbar.sidebar';
  S.NARROW = 768;
  S.WIDE_NAV = 976;
  /** The configured position of the toolbar: top, left or right. */
  function positionOf() {
    return S.bar.getAttribute('data-position') || 'top';
  }

  S.positionOf = positionOf;
  /** Reads a pixel custom property of the toolbar, with a fallback when it is unset. */
  function barPx(name, fallback) {
    return parseFloat(getComputedStyle(S.bar).getPropertyValue(name)) || fallback;
  }

  S.barPx = barPx;
  /** Whether the sidebar is collapsible (and not top-positioned). */
  function isCollapsible() {
    return !!S.bar && positionOf() !== 'top' && S.bar.getAttribute('data-sidebar-mode') === 'collapsible';
  }
  /** Whether the sidebar is currently collapsed to a rail. */
  function isCollapsed() {
    if (!isCollapsible()) return false;
    var stored = document.documentElement.getAttribute('data-subadmin-sidebar');
    if (stored === 'collapsed') return true;
    if (stored === 'expanded') return false;
    return S.bar.getAttribute('data-sidebar-collapsed') === 'true';
  }

  S.isCollapsed = isCollapsed;
  /** Whether the submenus open as flyouts at the side of the rail (wide screens only). */
  function isRail() {
    return !!S.bar && !S.bar.classList.contains('is-narrow') && isCollapsed();
  }

  S.isRail = isRail;

})(Drupal, drupalSettings, once);
