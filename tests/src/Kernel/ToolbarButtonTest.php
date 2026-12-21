<?php

declare(strict_types=1);

namespace Drupal\Tests\subadmin_toolbar\Kernel;

use Drupal\KernelTests\KernelTestBase;
use Drupal\Tests\user\Traits\UserCreationTrait;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Tests the button items of the toolbar and of the links form.
 *
 * Related: @src/ButtonResolver.php
 */
#[Group('subadmin_toolbar')]
#[RunTestsInSeparateProcesses]
class ToolbarButtonTest extends KernelTestBase {

  use UserCreationTrait;

  /**
   * The route used as the target: it has a permission and a CSRF token.
   */
  protected const ROUTE = 'system.run_cron';

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['system', 'user', 'file', 'block', 'subadmin_toolbar'];

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->installEntitySchema('user');
    $this->installConfig(['subadmin_toolbar']);
    $this->container->get('router.builder')->rebuild();
  }

  /**
   * Stores the links, after the plain link that keeps the toolbar alive.
   */
  protected function setLinks(array $links): void {
    array_unshift($links, ['id' => 'home', 'title' => 'Home', 'url' => '/']);
    $this->config('subadmin_toolbar.settings')->set('links', $links)->save();
  }

  protected function button(array $extra = []): array {
    return $extra + ['id' => 'run', 'type' => 'button', 'title' => 'Run', 'route' => self::ROUTE];
  }

  protected function renderToolbar(): string {
    $build = $this->container->get('subadmin_toolbar.builder')->build();
    return (string) $this->container->get('renderer')->renderInIsolation($build);
  }

  /**
   * A POST button is a hidden form plus a submit button tied to it.
   */
  public function testPostButtonIsAFormWithAToken(): void {
    $this->setUpCurrentUser([], ['access subadmin toolbar', 'administer site configuration']);
    $this->setLinks([$this->button(['confirm' => 'Sure?', 'variant' => 'outline'])]);

    $html = $this->renderToolbar();
    $this->assertSame(1, preg_match('/<form id="subadmin-toolbar-form-run"[^>]*method="post"[^>]*action="\/admin\/reports\/status\/run-cron\?token=[^"]+"/', $html));
    $this->assertSame(1, preg_match('/<button type="submit" form="subadmin-toolbar-form-run" class="[^"]*subadmin-toolbar-button is-outline"[^>]*data-confirm="Sure\?"/', $html));
    $this->assertStringContainsString('<li class="subadmin-toolbar-item is-button">', $html);
  }

  /**
   * A GET button is a link in button clothes.
   */
  public function testGetButtonIsALink(): void {
    $this->setUpCurrentUser([], ['access subadmin toolbar', 'administer site configuration']);
    $this->setLinks([$this->button(['method' => 'get'])]);

    $html = $this->renderToolbar();
    $this->assertSame(1, preg_match('/<a href="\/admin\/reports\/status\/run-cron[^"]*" class="[^"]*subadmin-toolbar-button is-primary"/', $html));
    $this->assertStringNotContainsString('<form', $html);
  }

  /**
   * The route decides who sees the button.
   */
  public function testButtonNeedsAccessToItsRoute(): void {
    $this->setUpCurrentUser([], ['access subadmin toolbar']);
    $this->setLinks([$this->button()]);

    $links = $this->container->get('subadmin_toolbar.builder')->build()['#links'];
    $this->assertSame(['home'], array_keys($links));
  }

  /**
   * A button of a missing route, or with no title, is left out.
   */
  public function testButtonOfMissingRouteIsSkipped(): void {
    $this->setUpCurrentUser([], ['access subadmin toolbar', 'administer site configuration']);
    $this->setLinks([
      $this->button(['id' => 'gone', 'route' => 'no.such_route']),
      $this->button(['id' => 'blank', 'route' => '']),
      $this->button(['id' => 'nameless', 'title' => '']),
    ]);

    $links = $this->container->get('subadmin_toolbar.builder')->build()['#links'];
    $this->assertSame(['home'], array_keys($links));
  }

  /**
   * A button cannot be a parent: its children go to the root.
   */
  public function testButtonIsNeverParent(): void {
    $this->setUpCurrentUser([], ['access subadmin toolbar', 'administer site configuration']);
    $this->setLinks([
      $this->button(),
      ['id' => 'kid', 'pid' => 'run', 'title' => 'Kid', 'url' => '/kid'],
    ]);

    $links = $this->container->get('subadmin_toolbar.builder')->build()['#links'];
    $this->assertSame(['home', 'run', 'kid'], array_keys($links));
    $this->assertSame([], $links['run']['below']);
  }

  /**
   * Parameters fill the path placeholders; the rest go to the query string.
   */
  public function testParametersFillPathAndQuery(): void {
    $account = $this->setUpCurrentUser([], ['access subadmin toolbar']);
    $this->setLinks([
      $this->button(['route' => 'entity.user.canonical', 'params' => 'user=' . $account->id() . '&tab=2&token=x', 'method' => 'get']),
      $this->button(['id' => 'unfilled', 'route' => 'entity.user.canonical']),
    ]);

    $links = $this->container->get('subadmin_toolbar.builder')->build()['#links'];
    $this->assertSame(['home', 'run'], array_keys($links));
    $this->assertSame('/user/' . $account->id() . '?tab=2', $links['run']['url']);
  }

}
