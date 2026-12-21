/**
 * @file
 * Visual builder of the links form: the Drupal behavior, setup and views.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var S = Drupal.subadminAdminCore = Drupal.subadminAdminCore || {};

  Drupal.behaviors.subadminToolbarAdmin = {
    initialized: false,

    collapsed: new Set(),

    drag: null,

    attach(context) {
      const linksWrapper = (context === document ? document : context).querySelector('#links-wrapper');
      if (!linksWrapper) return;

      const form = linksWrapper.closest('form');
      const previousCount = document.querySelectorAll('#subadmin-drag-root .subadmin-drag-item').length;

      if (!this.initialized || !document.getElementById('subadmin-drag-root')) {
        this.init(form);
        this.initialized = true;
      }
      else {
        this.table = form.querySelector('#links-wrapper table');
        this.renderVisualItems();
      }

      this.switchView(S.storage.get(S.VIEW_PREF_KEY) || 'visual');

      // Open the editor of a link that was just added.
      const items = document.querySelectorAll('#subadmin-drag-root .subadmin-drag-item');
      if (this.wasAddingItem && items.length > previousCount) {
        this.wasAddingItem = false;
        const newItem = items[items.length - 1];
        this.openEditor(newItem, true);
        newItem.scrollIntoView({ block: 'nearest' });
      }
    },

    init(form) {
      this.form = form;
      this.table = form.querySelector('#links-wrapper table');
      this.buildUI();
      this.bindEvents();
    },

    buildUI() {
      this.form.classList.add('subadmin-builder-form');
      this.form.insertAdjacentHTML('afterbegin', `
        <div class="subadmin-admin-header">
          <h3><span class="material-symbols-outlined" aria-hidden="true">widgets</span> ${Drupal.t('Subadmin Toolbar menu')}</h3>
          <p class="subadmin-dirty" role="status" hidden>${Drupal.t('Unsaved changes. Use "Save configuration" at the bottom of the page.')}</p>
          <div class="subadmin-view-switcher" role="group" aria-label="${Drupal.t('View')}">
            <button type="button" class="subadmin-btn-toggle" data-view="visual">
              <span class="material-symbols-outlined" aria-hidden="true">dashboard</span> ${Drupal.t('Visual view')}
            </button>
            <button type="button" class="subadmin-btn-toggle" data-view="classic">
              <span class="material-symbols-outlined" aria-hidden="true">table_rows</span> ${Drupal.t('Classic view')}
            </button>
          </div>
        </div>`);

      this.form.querySelector('#links-wrapper').insertAdjacentHTML('beforebegin', `
        <div class="subadmin-visual-builder-container subadmin-view-hidden">
          <div class="subadmin-builder-preview">
            <div class="subadmin-preview-title">
              <span>${Drupal.t('Toolbar navigation')} <span class="subadmin-count" aria-live="polite"></span></span>
              <span class="subadmin-preview-actions">
                <button type="button" class="subadmin-btn-add-item">
                  <span class="material-symbols-outlined" aria-hidden="true">add</span> ${Drupal.t('Add')}
                </button>
                <button type="button" class="subadmin-btn-add-button">
                  <span class="material-symbols-outlined" aria-hidden="true">smart_button</span> ${Drupal.t('Add button')}
                </button>
                <button type="button" class="subadmin-btn-add-separator">
                  <span class="material-symbols-outlined" aria-hidden="true">horizontal_rule</span> ${Drupal.t('Add separator')}
                </button>
              </span>
            </div>
            <div class="subadmin-tree-tools">
              <input type="search" class="subadmin-tree-filter" placeholder="${Drupal.t('Filter links…')}" aria-label="${Drupal.t('Filter links')}">
              <button type="button" class="subadmin-icon-btn subadmin-btn-expand-all" title="${Drupal.t('Expand all')}" aria-label="${Drupal.t('Expand all')}">
                <span class="material-symbols-outlined" aria-hidden="true">unfold_more</span>
              </button>
              <button type="button" class="subadmin-icon-btn subadmin-btn-collapse-all" title="${Drupal.t('Collapse all')}" aria-label="${Drupal.t('Collapse all')}">
                <span class="material-symbols-outlined" aria-hidden="true">unfold_less</span>
              </button>
            </div>
            <p class="subadmin-tree-hint">${Drupal.t('Drag the handle to reorder; move sideways to change the level. With the keyboard, focus a handle and use the arrow keys.')}</p>
            <div class="subadmin-tree-scroll">
              <ul class="subadmin-drag-list" id="subadmin-drag-root"></ul>
              <div class="subadmin-drop-indicator" hidden></div>
            </div>
          </div>
          <div class="subadmin-builder-editor">
            <div class="subadmin-editor-empty">
              <span class="material-symbols-outlined" aria-hidden="true">ads_click</span>
              <p>${Drupal.t('Select a link on the left to edit its properties.')}</p>
            </div>
            <div class="subadmin-editor-form-wrapper" hidden></div>
          </div>
        </div>`);

      const container = this.form.querySelector('.subadmin-visual-builder-container');
      this.visualContainer = container;
      this.root = container.querySelector('#subadmin-drag-root');
      this.scroller = container.querySelector('.subadmin-tree-scroll');
      this.indicator = container.querySelector('.subadmin-drop-indicator');
      this.filterInput = container.querySelector('.subadmin-tree-filter');
      this.countEl = container.querySelector('.subadmin-count');
      this.editorEmpty = container.querySelector('.subadmin-editor-empty');
      this.editorWrapper = container.querySelector('.subadmin-editor-form-wrapper');

      this.renderVisualItems();
    },

    switchView(viewMode) {
      S.storage.set(S.VIEW_PREF_KEY, viewMode);

      this.form.querySelectorAll('.subadmin-btn-toggle').forEach((btn) => {
        const active = btn.dataset.view === viewMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      const linksWrapper = document.getElementById('links-wrapper');
      const visual = viewMode === 'visual';
      if (!visual) this.syncVisualToClassic();
      // Pick up what was changed in the classic table.
      else if (this.view === 'classic') this.renderVisualItems();
      this.view = viewMode;
      if (linksWrapper) linksWrapper.classList.toggle('subadmin-view-hidden', visual);
      this.visualContainer.classList.toggle('subadmin-view-hidden', !visual);
    },
  };

})(Drupal, drupalSettings);
