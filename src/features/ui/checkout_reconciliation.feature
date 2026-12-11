@ui @regression
Feature: Order Settlement, Financial Reconciliation & Catalog Sorting
  As an authenticated buyer executing high-integrity purchase orders
  I want accurate basket reconciliation, tax computation, and deterministic price sorting
  So that every order settles with mathematically verified financial totals

  Background:
    Given the user opens the FinGuard portal login screen
    And the user authenticates with configured "standard" credentials
    Then the product catalog dashboard should be displayed

  @smoke
  Scenario: End-to-end multi-item order checkout reconciles subtotal, tax, and grand total
    When the user adds the following items to the order basket:
      | productName               |
      | Sauce Labs Backpack       |
      | Sauce Labs Fleece Jacket  |
    Then the cart badge should display 2 items
    When the user proceeds to the checkout customer details form
    And the user submits billing details for "Elena" "Richter" with postal code "60311"
    Then the checkout financial summary should equal item subtotal 79.98 and reconcile tax plus grand total
    When the user confirms final order settlement
    Then the order confirmation header should read "Thank you for your order!"

  Scenario: Dynamic catalog price sorting orders items monotonically from low to high
    When the user sorts the product catalog by "lohi"
    Then all displayed product prices should be ordered ascending

  @negative
  Scenario: Checkout blocks order progression when mandatory billing postal code is omitted
    When the user adds the following items to the order basket:
      | productName          |
      | Sauce Labs Bike Light |
    And the user proceeds to the checkout customer details form
    And the user submits billing details for "Markus" "Weber" with postal code ""
    Then a checkout validation error containing "Error: Postal Code is required" should be displayed
