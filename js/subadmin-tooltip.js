/**
 * @file
 * Bubble with the description of the toolbar links.
 *
 * One popover in the top layer, so no scrolling or clipping ancestor of the
 * link can hide it. Narrow screens show the description inline instead.
 */
(function (Drupal, once) {
  'use strict';

  var DELAY = 300;
  var GAP = 14;
  var MARGIN = 8;
  var LINKS = '.subadmin-toolbar-link, .subadmin-toolbar-sublink';

  var bubble = null;
  var anchor = null;
  var timer = 0;

  function clamp(value, size, limit) {
    return Math.max(MARGIN, Math.min(value, limit - size - MARGIN));
  }

  // The rail hides the names, so its top-level links add theirs to the bubble.
  function content(bar, link) {
    var lines = [];
    var text = link.querySelector('.subadmin-toolbar-text');
    if (link.classList.contains('subadmin-toolbar-link') && text && Drupal.subadminToolbarCore.isRail()) {
      lines.push({ type: 'name', value: text.textContent.trim() });
    }
    if (link.dataset.tooltip) lines.push({ type: 'description', value: link.dataset.tooltip });
    return lines;
  }

  function openSubmenu(link) {
    var sub = link.parentElement.querySelector(':scope > .subadmin-toolbar-submenu');
    if (!sub || getComputedStyle(sub).visibility === 'hidden') return null;
    var box = sub.getBoundingClientRect();
    return box.width && box.height ? box : null;
  }

  /**
   * Beside the link and its open submenu; below the link for the items of the
   * top bar, or when neither side has room.
   */
  function place(bar, link) {
    var box = link.getBoundingClientRect();
    var sub = openSubmenu(link);
    var width = bubble.offsetWidth;
    var height = bubble.offsetHeight;
    var view = document.documentElement;
    var topItem = bar.dataset.position === 'top' && link.classList.contains('subadmin-toolbar-link');
    var start = box.left;
    var end = box.right;
    if (sub && (sub.left >= box.right - 1 || topItem)) end = Math.max(end, sub.right);
    if (sub && (sub.right <= box.left + 1 || topItem)) start = Math.min(start, sub.left);

    var side = 'bottom';
    if (!topItem || sub) {
      if (end + GAP + width + MARGIN <= view.clientWidth) side = 'right';
      else if (start - GAP - width >= MARGIN) side = 'left';
    }

    var left;
    var top;
    if (side === 'bottom') {
      left = clamp(box.left + box.width / 2 - width / 2, width, view.clientWidth);
      top = clamp(box.bottom + GAP, height, view.clientHeight);
    }
    else {
      left = side === 'right' ? end + GAP : start - GAP - width;
      top = clamp(box.top + box.height / 2 - height / 2, height, view.clientHeight);
    }
    bubble.dataset.side = side;
    bubble.style.left = left + 'px';
    bubble.style.top = top + 'px';
    bubble.style.setProperty('--tip-x', (box.left + box.width / 2 - left) + 'px');
    bubble.style.setProperty('--tip-y', (box.top + box.height / 2 - top) + 'px');
  }

  function hide() {
    clearTimeout(timer);
    if (bubble.matches(':popover-open')) bubble.hidePopover();
  }

  function show(bar) {
    if (!anchor || !anchor.isConnected || bar.classList.contains('is-narrow')) return;
    var lines = content(bar, anchor);
    if (!lines.length) return;
    bubble.replaceChildren.apply(bubble, lines.map(function (line) {
      var span = document.createElement('span');
      span.className = 'subadmin-toolbar-tip-' + line.type;
      span.textContent = line.value;
      return span;
    }));
    bubble.style.fontFamily = getComputedStyle(bar).fontFamily;
    bubble.showPopover();
    place(bar, anchor);
  }

  // Scrolling moves the link: place the bubble again once it settles.
  function refresh(bar) {
    hide();
    if (anchor) timer = setTimeout(show, DELAY, bar);
  }

  function follow(bar, link) {
    if (link === anchor) return;
    hide();
    anchor = link;
    if (link) timer = setTimeout(show, DELAY, bar);
  }

  Drupal.behaviors.subadminToolbarTooltip = {
    attach: function (context) {
      once('sat-tooltip', '#subadmin-toolbar', context).forEach(function (bar) {
        bubble = document.createElement('div');
        bubble.className = 'subadmin-toolbar-tip';
        bubble.popover = 'manual';
        // The links carry the same text in aria-description.
        bubble.setAttribute('aria-hidden', 'true');
        document.body.append(bubble);

        bar.addEventListener('pointerover', function (e) {
          if (e.pointerType === 'mouse') follow(bar, e.target.closest(LINKS));
        });
        bar.addEventListener('pointerleave', function () { follow(bar, null); });
        bar.addEventListener('focusin', function (e) {
          if (e.target.matches(':focus-visible')) follow(bar, e.target.closest(LINKS));
        });
        bar.addEventListener('focusout', function () { follow(bar, null); });
        bar.addEventListener('click', hide);
        window.addEventListener('scroll', function () { refresh(bar); }, true);
        window.addEventListener('resize', hide);
        window.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') hide();
        });
      });
    }
  };

})(Drupal, once);
