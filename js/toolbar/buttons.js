/**
 * @file
 * Subadmin Toolbar front end: confirmation and double-send guard of buttons.
 */
(function (Drupal, drupalSettings, once) {
  'use strict';

  var S = Drupal.subadminToolbarCore = Drupal.subadminToolbarCore || {};

  /** Asks before a button that carries a confirmation text, and locks it while its request runs. */
  function bindButtons(context) {
    once('sat-buttons', '#subadmin-toolbar', context).forEach(function (barEl) {
      barEl.addEventListener('click', function (e) {
        var button = e.target.closest('[data-confirm]');
        if (button && barEl.contains(button) && !window.confirm(button.getAttribute('data-confirm'))) {
          e.preventDefault();
        }
      });
      barEl.addEventListener('submit', function (e) {
        var form = e.target.closest('.subadmin-toolbar-button-form');
        if (!form) return;
        barEl.querySelectorAll('button[form="' + form.id + '"]').forEach(function (button) {
          button.disabled = true;
          button.setAttribute('aria-busy', 'true');
        });
      });
      // Coming back through the history must not leave a locked button.
      window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        barEl.querySelectorAll('.subadmin-toolbar-button[disabled]').forEach(function (button) {
          button.disabled = false;
          button.removeAttribute('aria-busy');
        });
      });
    });
  }
  S.bindButtons = bindButtons;

})(Drupal, drupalSettings, once);
