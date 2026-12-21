<?php

declare(strict_types=1);

namespace Drupal\Tests\subadmin_toolbar\Kernel;

use Drupal\Core\Form\FormState;
use Drupal\KernelTests\KernelTestBase;
use Drupal\subadmin_toolbar\Form\SettingsForm;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Tests the button items of the links form.
 *
 * Related: @src/Form/ButtonFieldsTrait.php
 */
#[Group('subadmin_toolbar')]
#[RunTestsInSeparateProcesses]
class ToolbarButtonFormTest extends KernelTestBase {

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
   * Submitted values of a button row.
   */
  protected function row(string $route): array {
    return [
      'title' => 'Run',
      'weight' => 0,
      'configuration' => [
        'id' => 'run', 'pid' => '', 'status' => 'enabled', 'type' => 'button',
        'route' => $route, 'method' => 'get', 'variant' => 'outline', 'confirm' => ' Sure? ',
        'icon_type' => 'material-symbols-outlined', 'icon' => 'bolt', 'roles' => [],
      ],
    ];
  }

  /**
   * Runs the validation and the submission of the links form.
   */
  protected function submitLinks(array $rows): FormState {
    $form_state = new FormState();
    $form_state->setValues(['links_wrapper' => ['links' => $rows]]);
    $form_state->setTriggeringElement(['#name' => 'op']);
    $form = [];
    $form_object = SettingsForm::create($this->container);
    $form_object->validateForm($form, $form_state);
    if (!$form_state->getErrors()) {
      $form_object->submitForm($form, $form_state);
    }
    return $form_state;
  }

  /**
   * The form saves the settings of a button and no URL.
   */
  public function testFormSavesAButton(): void {
    $state = $this->submitLinks([$this->row(self::ROUTE)]);
    $this->assertSame([], $state->getErrors());
    $link = $this->config('subadmin_toolbar.settings')->get('links')[0];
    $this->assertSame('button', $link['type']);
    $this->assertSame(self::ROUTE, $link['route']);
    $this->assertSame('get', $link['method']);
    $this->assertSame('outline', $link['variant']);
    $this->assertSame('Sure?', $link['confirm']);
    $this->assertSame('', $link['url']);
  }

  /**
   * The form refuses routes that do not exist or need parameters.
   */
  public function testFormRefusesUnusableRoutes(): void {
    $this->assertCount(1, $this->submitLinks([$this->row('no.such_route')])->getErrors());
    $this->assertCount(1, $this->submitLinks([$this->row('')])->getErrors());
    $this->assertCount(1, $this->submitLinks([$this->row('entity.user.canonical')])->getErrors());
  }

  /**
   * The stored button follows the configuration schema.
   */
  public function testButtonFollowsTheSchema(): void {
    $this->submitLinks([$this->row(self::ROUTE)]);
    $typed = $this->container->get('config.typed')->get('subadmin_toolbar.settings');
    $this->assertSame(self::ROUTE, $typed->get('links')->get(0)->get('route')->getValue());
  }

  /**
   * The destination must stay on this site; it travels in the button URL.
   */
  public function testDestinationStaysOnTheSite(): void {
    foreach (['https://example.com/', '//example.com', 'admin'] as $destination) {
      $row = $this->row(self::ROUTE);
      $row['configuration']['destination'] = $destination;
      $this->assertCount(1, $this->submitLinks([$row])->getErrors(), $destination);
    }
    $resolver = $this->container->get('subadmin_toolbar.button_resolver');
    $this->assertSame(['destination' => '/admin'], $resolver->buttonParameters(['destination' => '/admin']));
    $this->assertSame([], $resolver->buttonParameters(['destination' => '//example.com']));
  }

}
