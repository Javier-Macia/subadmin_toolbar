<?php

declare(strict_types=1);

namespace Drupal\subadmin_toolbar\Controller;

use Drupal\Core\Controller\ControllerBase;

/**
 * The "Help" tab of the settings: how to use the items and create buttons.
 */
class HelpController extends ControllerBase {

  /**
   * Builds the help page.
   */
  public function page(): array {
    return [
      'types' => $this->section($this->t('Items of the toolbar'), [
        $this->t('Link: opens a page. It may hold other items as a submenu.'),
        $this->t('Button: sends a request to a route of the site, for actions such as clearing the cache. It cannot hold other items.'),
        $this->t('Separator: divides a list. With a title, it may head a submenu.'),
        $this->t('Add them in the "Menu links" tab, drag them to order them, and save.'),
      ]),
      'button' => $this->section($this->t('Add a button for an existing action'), [
        $this->t('Press "Add button".'),
        $this->t('Pick it under "Available action", or type its route name.'),
        $this->t('Set the parameters, the method, the style and, if the action is delicate, a confirmation text.'),
        $this->t('To choose where the visitor goes afterwards, fill in "Go to after the action".'),
        $this->t('Save. Only the users allowed to use the route see the button.'),
      ], 'ol'),
      'create' => $this->section($this->t('Create a new action'), [
        $this->t('1. In your module, declare the route in my_module.routing.yml. The option _subadmin_toolbar_button lists it under "Available action".'),
      ], NULL),
      'route' => $this->code(<<<'CODE'
my_module.rebuild_index:
  path: '/my-module/rebuild-index'
  defaults:
    _controller: '\Drupal\my_module\Controller\RebuildIndexController::run'
  methods: [POST]
  requirements:
    _permission: 'administer site configuration'
    _csrf_token: 'TRUE'
  options:
    _subadmin_toolbar_button: 'Rebuild index'
CODE),
      'controller_text' => ['#markup' => '<p>' . $this->t('2. Write src/Controller/RebuildIndexController.php.') . '</p>'],
      'controller' => $this->code(<<<'CODE'
<?php

namespace Drupal\my_module\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;

final class RebuildIndexController extends ControllerBase {

  public function run(Request $request): RedirectResponse {
    // Do the work here.
    $this->messenger()->addStatus($this->t('Index rebuilt.'));
    // Back to the page of the button, only if it is on this site.
    $referer = (string) $request->headers->get('referer');
    $base = $request->getSchemeAndHttpHost() . $request->getBasePath() . '/';
    $target = str_starts_with($referer, $base) ? $referer : Url::fromRoute('<front>')->toString();
    return new RedirectResponse($target, 303);
  }

}
CODE),
      'finish' => $this->section(NULL, [
        $this->t('3. Rebuild the caches, then add the button as explained above.'),
      ], NULL),
      'safety' => $this->section($this->t('Safety and parameters'), [
        $this->t('A route that changes something needs POST, a permission and _csrf_token. The toolbar adds the token.'),
        $this->t('Parameters are written as a query string, such as node=5&type=blog. A name that matches a placeholder of the route path fills it; the others are added to the URL.'),
        $this->t('Parameter values are fixed: there is no value for "the current page".'),
      ]),
    ];
  }

  /**
   * A heading with a list, or with plain paragraphs when $list is NULL.
   */
  protected function section(?object $title, array $items, ?string $list = 'ul'): array {
    $build = [];
    if ($title) {
      $build['title'] = ['#type' => 'html_tag', '#tag' => 'h2', '#value' => $title];
    }
    if ($list) {
      $build['items'] = ['#theme' => 'item_list', '#list_type' => $list, '#items' => $items];
    }
    else {
      foreach ($items as $i => $item) {
        $build[$i] = ['#type' => 'html_tag', '#tag' => 'p', '#value' => $item];
      }
    }
    return $build;
  }

  /**
   * A block of example code, shown as written.
   */
  protected function code(string $code): array {
    return ['#prefix' => '<pre><code translate="no">', '#plain_text' => $code, '#suffix' => '</code></pre>'];
  }

}
