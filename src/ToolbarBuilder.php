<?php

declare(strict_types=1);

namespace Drupal\subadmin_toolbar;

use Drupal\Component\Utility\Html;
use Drupal\Component\Utility\UrlHelper;
use Drupal\Core\Block\BlockManagerInterface;
use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\File\FileUrlGeneratorInterface;
use Drupal\Core\Plugin\Context\ContextHandlerInterface;
use Drupal\Core\Plugin\Context\ContextRepositoryInterface;
use Drupal\Core\Plugin\ContextAwarePluginInterface;
use Drupal\Core\Render\BubbleableMetadata;
use Drupal\Core\Render\Element;
use Drupal\Core\Session\AccountInterface;
use Psr\Log\LoggerInterface;

/**
 * Builds the render array of the Subadmin Toolbar for the current user.
 */
class ToolbarBuilder {

  /**
   * Default accent color, also used when the stored value is not valid.
   */
  public const DEFAULT_ACCENT_COLOR = '#0073ff';

  public function __construct(
    protected ConfigFactoryInterface $configFactory,
    protected AccountInterface $currentUser,
    protected BlockManagerInterface $blockManager,
    protected ContextRepositoryInterface $contextRepository,
    protected ContextHandlerInterface $contextHandler,
    protected FileUrlGeneratorInterface $fileUrlGenerator,
    protected EntityTypeManagerInterface $entityTypeManager,
    protected LoggerInterface $logger,
    protected ModuleHandlerInterface $moduleHandler,
    protected ButtonResolver $buttonResolver,
  ) {}

  /**
   * Builds the toolbar render array.
   *
   * @return array
   *   A render array. It only carries cacheability metadata when the user has
   *   no access or there is nothing to show.
   */
  public function build(): array {
    $build = [
      '#cache' => [
        'contexts' => ['user.permissions'],
        'tags' => ['config:subadmin_toolbar.settings', 'config:subadmin_toolbar.general'],
      ],
    ];

    if (!$this->currentUser->hasPermission('access subadmin toolbar')) {
      return $build;
    }

    $build['#cache']['contexts'][] = 'user.roles';
    $config = $this->configFactory->get('subadmin_toolbar.settings');
    $roles = $this->currentUser->getRoles();

    // Collects what other modules' visibility rules and the buttons depend on.
    $metadata = BubbleableMetadata::createFromRenderArray($build);
    $links = $this->buildLinks($config->get('links') ?: [], $roles, $metadata);
    $widgets = $this->buildWidgets($config->get('widgets') ?: [], $roles, $metadata);
    if (!$links && !$widgets) {
      $metadata->applyTo($build);
      return $build;
    }

    $general = $this->configFactory->get('subadmin_toolbar.general');

    $icon_url = NULL;
    if ($fid = $general->get('toolbar_icon')) {
      $file = $this->entityTypeManager->getStorage('file')->load($fid);
      if ($file) {
        $icon_url = $this->fileUrlGenerator->generateAbsoluteString($file->getFileUri());
        $metadata->addCacheableDependency($file);
      }
    }

    $title = $general->get('toolbar_title');
    $accent_color = (string) $general->get('accent_color');
    $appearance = Appearance::normalize($general->get('appearance'));

    $build += [
      '#theme' => 'subadmin_toolbar',
      '#links' => $links,
      '#widgets' => $widgets,
      '#toolbar_title' => $title ?? '',
      '#toolbar_icon_url' => $icon_url,
      '#accent_color' => $accent_color = preg_match('/^#[0-9a-f]{6}$/i', $accent_color) ? $accent_color : self::DEFAULT_ACCENT_COLOR,
      '#on_accent_color' => ColorContrast::ratio('#ffffff', $accent_color) >= ColorContrast::ratio('#000000', $accent_color) ? '#ffffff' : '#000000',
      '#toolbar_title_link' => UrlHelper::stripDangerousProtocols((string) $general->get('toolbar_title_link')),
      '#hide_icon' => (bool) $general->get('hide_icon'),
      '#style_vars' => Appearance::styleVars($appearance),
      '#appearance' => [
        'indicator' => $appearance['indicator'],
        'submenu_icons' => $appearance['show_submenu_icons'],
        'position' => $appearance['position'],
        'sidebar_mode' => $appearance['sidebar_mode'],
        'sidebar_start_collapsed' => $appearance['sidebar_start_collapsed'],
      ],
      '#weight' => -100,
    ];
    $metadata->addAttachments(['library' => array_filter([
      'subadmin_toolbar/toolbar',
      $general->get('enable_font_awesome') ? 'subadmin_toolbar/font_awesome' : NULL,
      $appearance['position'] !== 'top' && $appearance['sidebar_mode'] === 'collapsible' ? 'subadmin_toolbar/sidebar_init' : NULL,
    ])]);
    $metadata->applyTo($build);

    return $build;
  }

  /**
   * Whether an item is enabled and allowed for the current user.
   *
   * Other modules can refine the role check, which is made for the current
   * user, with hook_subadmin_toolbar_item_visibility_alter().
   */
  protected function isVisible(array $item, array $user_roles, CacheableMetadata $cacheability): bool {
    if (($item['status'] ?? 'enabled') === 'disabled') {
      return FALSE;
    }
    $allowed_roles = array_filter($item['roles'] ?? []);
    $visible = !$allowed_roles || array_intersect($allowed_roles, $user_roles);
    $this->moduleHandler->alter('subadmin_toolbar_item_visibility', $visible, $item, $cacheability);
    return (bool) $visible;
  }

  /**
   * Filters the stored links by role and arranges them as a tree.
   *
   * Separators follow the same filters as links. A separator is only kept
   * between two visible links of its level, so a parent that is left with
   * separators alone is not a parent. A button leads to a route and is shown
   * only to users who may use it; like a separator it cannot be a parent.
   */
  protected function buildLinks(array $stored_links, array $user_roles, BubbleableMetadata $cacheability): array {
    $links = [];
    foreach ($stored_links as $index => $link) {
      $is_separator = ($link['type'] ?? 'link') === 'separator';
      $is_button = ($link['type'] ?? 'link') === 'button';
      if ((!$is_separator && empty($link['title'])) || !$this->isVisible($link, $user_roles, $cacheability)) {
        continue;
      }
      $button_url = $is_button ? $this->buttonResolver->resolve((string) ($link['route'] ?? ''), $cacheability, $this->buttonResolver->buttonParameters($link)) : NULL;
      if ($is_button && $button_url === NULL) {
        continue;
      }
      $id = !empty($link['id']) ? $link['id'] : 'link_' . $index;
      $links[$id] = [
        'id' => $id,
        'dom_id' => Html::cleanCssIdentifier($id),
        'type' => $is_separator ? 'separator' : ($is_button ? 'button' : 'link'),
        'pid' => $link['pid'] ?? '',
        'title' => $link['title'] ?? '',
        'url' => $is_button ? $button_url : ($is_separator || empty($link['url']) ? '#' : UrlHelper::stripDangerousProtocols($link['url'])),
        'method' => ($link['method'] ?? 'post') === 'get' ? 'get' : 'post',
        'variant' => ($link['variant'] ?? 'primary') === 'outline' ? 'outline' : 'primary',
        'confirm' => $is_button ? trim((string) ($link['confirm'] ?? '')) : '',
        'icon' => $is_separator ? '' : ($link['icon'] ?? ''),
        'icon_type' => $link['icon_type'] ?? 'material-symbols-outlined',
        'description' => $is_separator ? '' : trim($link['description'] ?? ''),
      ];
    }

    // Links whose parent is missing (or hidden) are promoted to the root, and
    // so are the children of a separator, which cannot be a parent.
    $children = [];
    foreach ($links as $id => $link) {
      $is_parent = $link['pid'] !== $id && isset($links[$link['pid']]) && $links[$link['pid']]['type'] === 'link';
      $children[$is_parent ? $link['pid'] : ''][] = $id;
    }
    return $this->pruneSeparators($this->buildTree($links, $children, ''));
  }

  /**
   * Drops the separators that do not sit between two links of their level.
   *
   * That covers trailing and consecutive separators, also those that only
   * became so after other items were filtered out. A separator with a title
   * may also open a submenu: it is the heading of the first group. Nothing is
   * kept in a list that has no link at all.
   *
   * @param array $tree
   *   The items of one level.
   * @param bool $nested
   *   Whether the level is a submenu. The top level never starts with a
   *   separator: in the top bar its title is not shown, and the sidebar and
   *   the "More" menu trim the first one of the list again in the browser.
   */
  protected function pruneSeparators(array $tree, bool $nested = FALSE): array {
    $pruned = [];
    $pending = NULL;
    $has_link = FALSE;
    foreach ($tree as $id => $item) {
      if ($item['type'] === 'separator') {
        if ($pending !== NULL) {
          // Only the first separator after a link can be kept.
          continue;
        }
        if ($has_link) {
          $pending = [$id, $item];
        }
        elseif ($nested && !$pruned && $item['title'] !== '') {
          $pruned[$id] = $item;
        }
        continue;
      }
      $item['below'] = $this->pruneSeparators($item['below'], TRUE);
      if ($pending !== NULL) {
        $pruned[$pending[0]] = $pending[1];
        $pending = NULL;
      }
      $pruned[$id] = $item;
      $has_link = TRUE;
    }
    return $has_link ? $pruned : [];
  }

  /**
   * Recursively nests links under their parents.
   */
  protected function buildTree(array $links, array $children, string $parent): array {
    $tree = [];
    foreach ($children[$parent] ?? [] as $id) {
      $tree[$id] = $links[$id] + ['below' => $this->buildTree($links, $children, $id)];
    }
    return $tree;
  }

  /**
   * Renders the widgets visible to the given roles.
   */
  protected function buildWidgets(array $stored_widgets, array $user_roles, BubbleableMetadata $cacheability): array {
    $widgets = [];
    foreach ($stored_widgets as $index => $widget) {
      if (!$this->isVisible($widget, $user_roles, $cacheability)) {
        continue;
      }
      if ($render = $this->buildWidget($widget, 'widget_' . $index)) {
        $widgets[] = $render;
      }
    }
    return $widgets;
  }

  /**
   * Renders an existing block plugin as a toolbar widget.
   */
  protected function buildWidget(array $widget, string $fallback_id): array {
    $plugin_id = $widget['plugin_id'] ?? '';
    if (!$plugin_id || !$this->blockManager->hasDefinition($plugin_id)) {
      return [];
    }

    $configuration = $widget['settings'] ?? [];
    $configuration['label_display'] = !empty($widget['label_display']) ? 'visible' : FALSE;
    if (!empty($widget['label'])) {
      $configuration['label'] = $widget['label'];
    }

    try {
      /** @var \Drupal\Core\Block\BlockPluginInterface $plugin */
      $plugin = $this->blockManager->createInstance($plugin_id, $configuration);

      if ($plugin instanceof ContextAwarePluginInterface) {
        $contexts = $this->contextRepository->getRuntimeContexts($plugin->getContextMapping());
        $this->contextHandler->applyContextMapping($plugin, $contexts);
      }

      $access = $plugin->access($this->currentUser, TRUE);
      if (!$access->isAllowed()) {
        return [];
      }

      $content = $plugin->build();
      if (Element::isEmpty($content)) {
        return [];
      }

      $build = [
        '#theme' => 'block',
        '#attributes' => [
          'class' => [
            'subadmin-toolbar-widget',
            'subadmin-widget-' . Html::cleanCssIdentifier($plugin_id),
          ],
        ],
        '#configuration' => $plugin->getConfiguration(),
        '#plugin_id' => $plugin->getPluginId(),
        '#base_plugin_id' => $plugin->getBaseId(),
        '#derivative_plugin_id' => $plugin->getDerivativeId(),
        '#id' => 'sat_' . ($widget['id'] ?? $fallback_id),
        'content' => $content,
      ];
      CacheableMetadata::createFromObject($access)
        ->merge(CacheableMetadata::createFromObject($plugin))
        ->applyTo($build);

      return $build;
    }
    catch (\Throwable $e) {
      $this->logger->error('Widget @plugin could not be rendered: @message', [
        '@plugin' => $plugin_id,
        '@message' => $e->getMessage(),
      ]);
      return [];
    }
  }

}
