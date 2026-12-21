<?php

declare(strict_types=1);

namespace Drupal\subadmin_toolbar\Form;

use Drupal\Core\Form\FormStateInterface;

/**
 * Fields, validation and storage of the button items of the links form.
 *
 * Used by SettingsForm, which provides $buttonResolver.
 */
trait ButtonFieldsTrait {

  /**
   * The settings of a button, shown in place of the URL of a link.
   */
  protected function buttonFields(array $item): array {
    return [
      'route' => [
        '#type' => 'textfield',
        '#title' => $this->t('Route name'),
        '#default_value' => $item['route'] ?? '',
        '#maxlength' => 255,
        '#placeholder' => $this->t('e.g., my_module.my_action'),
        '#description' => $this->t('Machine name of a route of this site, as written in a *.routing.yml file. The route decides who may use it and, for actions, requires a CSRF token that the toolbar adds.'),
        '#weight' => -5,
      ],
      'params' => [
        '#type' => 'textfield',
        '#title' => $this->t('Parameters'),
        '#default_value' => $item['params'] ?? '',
        '#maxlength' => 1024,
        '#placeholder' => 'node=5&type=blog',
        '#description' => $this->t('Optional. Written as a query string. Names that match a {placeholder} of the route path fill it; the others are added to the URL.'),
        '#weight' => -4,
      ],
      'destination' => [
        '#type' => 'textfield',
        '#title' => $this->t('Go to after the action'),
        '#default_value' => $item['destination'] ?? '',
        '#maxlength' => 1024,
        '#placeholder' => '/admin/content',
        '#description' => $this->t('Optional. A path of this site, starting with "/". Empty: the action decides, usually the current page.'),
        '#weight' => -3,
      ],
      'method' => [
        '#type' => 'select',
        '#title' => $this->t('Request method'),
        '#options' => ['post' => $this->t('POST (for actions that change something)'), 'get' => $this->t('GET (opens the page)')],
        '#default_value' => ($item['method'] ?? 'post') === 'get' ? 'get' : 'post',
        '#weight' => -3,
      ],
      'variant' => [
        '#type' => 'select',
        '#title' => $this->t('Style'),
        '#options' => ['primary' => $this->t('Filled'), 'outline' => $this->t('Outlined')],
        '#default_value' => ($item['variant'] ?? 'primary') === 'outline' ? 'outline' : 'primary',
        '#weight' => -2,
      ],
      'confirm' => [
        '#type' => 'textfield',
        '#title' => $this->t('Confirmation text'),
        '#default_value' => $item['confirm'] ?? '',
        '#maxlength' => 255,
        '#description' => $this->t('Optional. The visitor must accept this question before the request is sent.'),
        '#weight' => -1,
      ],
    ];
  }

  /**
   * The stored values of a button, from the submitted settings of its row.
   */
  protected function normalizeButton(array $config): array {
    return [
      'route' => trim((string) ($config['route'] ?? '')),
      'params' => ltrim(trim((string) ($config['params'] ?? '')), '?'),
      'destination' => trim((string) ($config['destination'] ?? '')),
      'method' => ($config['method'] ?? 'post') === 'get' ? 'get' : 'post',
      'variant' => ($config['variant'] ?? 'primary') === 'outline' ? 'outline' : 'primary',
      'confirm' => trim((string) ($config['confirm'] ?? '')),
    ];
  }

  /**
   * Flags a route that cannot be built, or a destination outside the site.
   */
  protected function validateButtonRoute(FormStateInterface $form_state, int|string $index, array $item): void {
    $button = $this->normalizeButton($item['configuration'] ?? []);
    if (!$this->buttonResolver->isUsableRoute($button['route'], $this->buttonResolver->parseParameters($button['params']))) {
      $form_state->setErrorByName(
        "links_wrapper][links][$index][configuration][route",
        $this->t('The button %title needs an existing route, and parameters that fill the placeholders of its path.', ['%title' => $item['title'] ?? ''])
      );
    }
    if ($button['destination'] !== '' && !$this->buttonResolver->isLocalPath($button['destination'])) {
      $form_state->setErrorByName(
        "links_wrapper][links][$index][configuration][destination",
        $this->t('The destination of the button %title must be a path of this site, starting with "/".', ['%title' => $item['title'] ?? ''])
      );
    }
  }

}
