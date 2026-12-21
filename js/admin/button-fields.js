/**
 * @file
 * Visual builder of the links form: the editor fields of a button item.
 */
(function (Drupal) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  /** The icon and name that tell the three item types apart, in rows and editor. */
  S.typeInfo = function (node) {
    if (S.isSeparator(node)) return { type: 'separator', icon: 'horizontal_rule', label: Drupal.t('Separator') };
    if (S.isButton(node)) return { type: 'button', icon: 'smart_button', label: Drupal.t('Button') };
    return { type: 'link', icon: 'link', label: Drupal.t('Link') };
  };

  S.typeMarkup = function (node, cls) {
    var info = S.typeInfo(node);
    return '<span class="' + cls + '" data-type="' + info.type + '" role="img" aria-label="' + S.esc(info.label) + '" title="' + S.esc(info.label) + '">' +
      '<span class="material-symbols-outlined" aria-hidden="true">' + info.icon + '</span></span>';
  };

  S.isButton = function (node) { return !!node && node.type === 'button'; };

  /** Separators and buttons lead nowhere below them: they cannot hold children. */
  S.isLeaf = function (node) { return S.isSeparator(node) || S.isButton(node); };

  var optionsHTML = function (options, selected) {
    return options.map(function (option) {
      return '<option value="' + S.esc(option[0]) + '"' + (option[0] === selected ? ' selected' : '') + '>' + S.esc(option[1]) + '</option>';
    }).join('');
  };

  /**
   * Markup of the button fields, in place of the URL of a link.
   *
   * @param {function} field
   *   Reads the current value of an input of the table row.
   */
  S.buttonFieldsHTML = function (field) {
    var method = field('select[name$="[method]"]') === 'get' ? 'get' : 'post';
    var variant = field('select[name$="[variant]"]') === 'outline' ? 'outline' : 'primary';
    var route = field('input[name$="[route]"]');
    var offered = (window.drupalSettings.subadminToolbar || {}).buttonRoutes || {};
    var choices = Object.keys(offered).map(function (name) { return [name, offered[name]]; });
    var picker = choices.length ? '<div class="subadmin-form-group"><label>' + Drupal.t('Available action') +
      '<select class="subadmin-editor-action">' + optionsHTML([['', Drupal.t('Other: type the route name')]].concat(choices), offered[route] ? route : '') + '</select></label>' +
      '<p class="subadmin-field-help">' + Drupal.t('Routes of any module that declare the option @option.', { '@option': '_subadmin_toolbar_button' }) + '</p></div>' : '';
    return picker + '<div class="subadmin-form-group">' +
      '<label>' + Drupal.t('Route name') +
      '<input type="text" class="subadmin-editor-route" autocomplete="off" spellcheck="false" value="' + S.esc(route) + '" placeholder="my_module.my_action"></label>' +
      '<p class="subadmin-field-help">' + Drupal.t('A route of this site. The route decides who may use it.') + '</p></div>' +
      '<div class="subadmin-form-group"><label>' + Drupal.t('Parameters') +
      '<input type="text" class="subadmin-editor-params" autocomplete="off" spellcheck="false" value="' + S.esc(field('input[name$="[params]"]')) + '" placeholder="node=5&amp;type=blog"></label>' +
      '<p class="subadmin-field-help">' + Drupal.t('Optional. Names that match a placeholder of the route path fill it; the others are added to the URL.') + '</p></div>' +
      '<div class="subadmin-form-group"><label>' + Drupal.t('Go to after the action') +
      '<input type="text" class="subadmin-editor-destination" autocomplete="off" spellcheck="false" value="' + S.esc(field('input[name$="[destination]"]')) + '" placeholder="/admin/content"></label>' +
      '<p class="subadmin-field-help">' + Drupal.t('Optional. A path of this site. Empty: the action decides, usually the current page.') + '</p></div>' +
      '<div class="subadmin-form-group"><label>' + Drupal.t('Request method') +
      '<select class="subadmin-editor-method">' + optionsHTML([['post', Drupal.t('POST (for actions that change something)')], ['get', Drupal.t('GET (opens the page)')]], method) + '</select></label></div>' +
      '<div class="subadmin-form-group"><label>' + Drupal.t('Style') +
      '<select class="subadmin-editor-variant">' + optionsHTML([['primary', Drupal.t('Filled')], ['outline', Drupal.t('Outlined')]], variant) + '</select></label></div>' +
      '<div class="subadmin-form-group"><label>' + Drupal.t('Confirmation text') +
      '<input type="text" class="subadmin-editor-confirm" maxlength="255" value="' + S.esc(field('input[name$="[confirm]"]')) + '"></label>' +
      '<p class="subadmin-field-help">' + Drupal.t('Optional. The visitor must accept this question before the request is sent.') + '</p></div>';
  };

  /**
   * Picking an offered action fills the route and, if empty, the label.
   */
  document.addEventListener('change', function (e) {
    var select = e.target.closest('.subadmin-editor-action');
    if (!select || !select.value) return;
    var panel = select.closest('.subadmin-editor-form');
    var set = function (input, value) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    var title = panel.querySelector('.subadmin-editor-title');
    if (!title.value) set(title, select.options[select.selectedIndex].text);
    set(panel.querySelector('.subadmin-editor-route'), select.value);
  });

  /**
   * Writes the editor values of a button back to the inputs of its row.
   *
   * @param {function} set
   *   Sets the value of an input of the table row.
   * @param {function} q
   *   Finds an element of the editor panel.
   */
  S.writeButtonFields = function (set, q) {
    set('input[name$="[route]"]', q('.subadmin-editor-route').value);
    set('input[name$="[params]"]', q('.subadmin-editor-params').value);
    set('input[name$="[destination]"]', q('.subadmin-editor-destination').value);
    set('select[name$="[method]"]', q('.subadmin-editor-method').value);
    set('select[name$="[variant]"]', q('.subadmin-editor-variant').value);
    set('input[name$="[confirm]"]', q('.subadmin-editor-confirm').value);
  };

})(Drupal);
