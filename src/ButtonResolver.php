<?php

declare(strict_types=1);

namespace Drupal\subadmin_toolbar;

use Drupal\Component\Utility\UrlHelper;
use Drupal\Core\Access\AccessManagerInterface;
use Drupal\Core\Render\BubbleableMetadata;
use Drupal\Core\Routing\RouteProviderInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\Url;
use Symfony\Component\Routing\Exception\ExceptionInterface;

/**
 * Turns the route of a button item into a URL the current user may use.
 *
 * A button never carries a raw URL. Its target is a route of the site, so the
 * route's own access checks and CSRF token apply, and the toolbar does not
 * decide what is safe to send.
 */
class ButtonResolver {

  public function __construct(
    protected AccessManagerInterface $accessManager,
    protected RouteProviderInterface $routeProvider,
    protected AccountInterface $currentUser,
  ) {}

  /**
   * Reads the parameters of a button, written as a query string.
   *
   * "token" is dropped: it is where the CSRF token of the route goes.
   */
  public function parseParameters(string $parameters): array {
    parse_str(ltrim(trim($parameters), '?'), $parsed);
    unset($parsed['token']);
    return $parsed;
  }

  /**
   * Whether the path stays on this site, so it is safe to redirect to it.
   */
  public function isLocalPath(string $path): bool {
    return str_starts_with($path, '/') && !UrlHelper::isExternal($path);
  }

  /**
   * The parameters of a button, plus the "destination" core redirects to.
   */
  public function buttonParameters(array $item): array {
    $parameters = $this->parseParameters((string) ($item['params'] ?? ''));
    $destination = (string) ($item['destination'] ?? '');
    if ($this->isLocalPath($destination)) {
      $parameters['destination'] = $destination;
    }
    return $parameters;
  }

  /**
   * Whether a button can use the route with these parameters.
   *
   * The route must exist and the parameters must fill its path placeholders;
   * those that are not placeholders travel in the query string.
   */
  public function isUsableRoute(string $route_name, array $parameters = []): bool {
    if ($route_name === '') {
      return FALSE;
    }
    try {
      $route = $this->routeProvider->getRouteByName($route_name);
      foreach ($route->compile()->getPathVariables() as $variable) {
        if (isset($parameters[$variable]) ? !is_string($parameters[$variable]) : !$route->hasDefault($variable)) {
          return FALSE;
        }
      }
      Url::fromRoute($route_name, $parameters)->toString();
      return TRUE;
    }
    catch (ExceptionInterface | \InvalidArgumentException | \LogicException) {
      return FALSE;
    }
  }

  /**
   * The routes that offer themselves as buttons, to pick one in the form.
   *
   * A route opts in with the option "_subadmin_toolbar_button", whose value is
   * the label shown to the administrator.
   *
   * @return \Drupal\Core\StringTranslation\TranslatableMarkup[]
   *   Labels keyed by route name.
   */
  public function offeredRoutes(): array {
    $offered = [];
    foreach ($this->routeProvider->getAllRoutes() as $name => $route) {
      $label = $route->getOption('_subadmin_toolbar_button');
      if (is_string($label) && $label !== '') {
        $offered[$name] = new TranslatableMarkup($label);
      }
    }
    return $offered;
  }

  /**
   * Builds the URL of the route, or NULL when the button must not be shown.
   *
   * @param string $route_name
   *   The route the button leads to.
   * @param \Drupal\Core\Render\BubbleableMetadata $metadata
   *   Receives the cacheability of the access check and the placeholder of the
   *   CSRF token, which the render pipeline replaces for each session.
   *
   * @param array $parameters
   *   Path placeholders and query values of the URL.
   *
   * @return string|null
   *   The URL; NULL if the route cannot be built or is denied.
   */
  public function resolve(string $route_name, BubbleableMetadata $metadata, array $parameters = []): ?string {
    if (!$this->isUsableRoute($route_name, $parameters)) {
      return NULL;
    }
    $access = $this->accessManager->checkNamedRoute($route_name, $parameters, $this->currentUser, TRUE);
    $metadata->addCacheableDependency($access);
    if (!$access->isAllowed()) {
      return NULL;
    }
    $url = Url::fromRoute($route_name, $parameters)->toString(TRUE);
    $metadata->addCacheableDependency($url);
    return $url->getGeneratedUrl();
  }

}
