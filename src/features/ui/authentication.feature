@ui @regression
Feature: Identity & Access Control Gateways
  As a regulated e-commerce and fintech portal operator
  I want deterministic authentication guardrails and session termination controls
  So that only authorized accounts access catalog and transaction workflows

  Background:
    Given the user opens the FinGuard portal login screen

  @smoke
  Scenario: Authorized standard user authenticates and terminates session cleanly
    When the user authenticates with configured "standard" credentials
    Then the product catalog dashboard should be displayed
    When the user logs out from the navigation drawer
    Then the user should be returned to the login screen

  @smoke @negative
  Scenario: Suspended or locked account is blocked at the authentication boundary
    When the user authenticates with configured "locked" credentials
    Then an authentication error banner containing "Sorry, this user has been locked out." should appear

  @negative
  Scenario Outline: Invalid or missing credential combinations are rejected deterministically
    When the user attempts login with username "<username>" and password "<password>"
    Then an authentication error banner containing "<expectedError>" should appear

    Examples:
      | username      | password      | expectedError                                                 |
      |               | secret_sauce  | Epic sadface: Username is required                            |
      | standard_user |               | Epic sadface: Password is required                            |
      | standard_user | wrong_secret! | Username and password do not match any user in this service   |
