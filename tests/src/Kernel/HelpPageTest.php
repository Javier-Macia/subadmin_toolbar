<?php

declare(strict_types=1);

namespace Drupal\Tests\subadmin_toolbar\Kernel;

use Drupal\KernelTests\KernelTestBase;
use Drupal\subadmin_toolbar\Controller\HelpController;
use Drupal\Tests\user\Traits\UserCreationTrait;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Tests the help tab of the settings.
 */
#[Group('subadmin_toolbar')]
#[RunTestsInSeparateProcesses]
class HelpPageTest extends KernelTestBase {

  use UserCreationTrait;

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['system', 'user', 'file', 'block', 'subadmin_toolbar'];

  /**
   * The example code is printed as written, only for administrators.
   */
  public function testHelpPage(): void {
    $this->installEntitySchema('user');
    $this->container->get('router.builder')->rebuild();
    // The first account has every permission.
    $this->createUser();
    $access = $this->container->get('access_manager');
    $this->assertFalse($access->checkNamedRoute('subadmin_toolbar.help', [], $this->createUser()));
    $this->assertTrue($access->checkNamedRoute('subadmin_toolbar.help', [], $this->createUser(['administer subadmin toolbar'])));

    $build = HelpController::create($this->container)->page();
    $html = (string) $this->container->get('renderer')->renderInIsolation($build);
    $this->assertStringContainsString('_subadmin_toolbar_button', $html);
    $this->assertStringContainsString('&lt;?php', $html);
  }

}
