@api @regression
Feature: REST API CRUD Lifecycle, JWT Authorization & Contract Schemas
  As a fintech platform backend integration consumer
  I want strict JSON schema validation, JWT Bearer token lifecycle checks, and CRUD status assertions
  So that upstream API regressions are detected before reaching customer channels

  @smoke
  Scenario: Authenticate via REST API and access protected profile endpoint with Bearer JWT
    When the API client authenticates with configured API service credentials
    Then the API response status code should be 200
    And the response payload should conform to the "AuthLogin" contract schema
    When the API client sends an authenticated GET request to "/auth/me"
    Then the API response status code should be 200
    And the response payload should conform to the "AuthMe" contract schema

  @smoke @negative
  Scenario: Protected auth endpoints reject unauthenticated and missing refresh token requests
    When the API client sends an unauthenticated GET request to "/auth/me"
    Then the API response status code should be 401
    When the API client attempts token refresh without a valid refresh token
    Then the API response status code should be 401

  Scenario: Full CRUD contract lifecycle for financial catalog asset records
    When the API client creates a catalog asset titled "FinGuard Institutional Ledger Pro" priced at 1499
    Then the API response status code should be 201
    And the response payload should conform to the "ProductItem" contract schema
    When the API client fetches catalog asset ID 1
    Then the API response status code should be 200
    And the response payload should conform to the "ProductItem" contract schema
    When the API client updates catalog asset ID 1 with price 1850
    Then the API response status code should be 200
    And the response JSON field "price" should equal 1850
    When the API client deletes catalog asset ID 1
    Then the API response status code should be 200
    And the response payload should conform to the "DeletedProduct" contract schema

  @negative
  Scenario: Requesting a non-existent asset ID returns deterministic HTTP 404
    When the API client fetches catalog asset ID 999999
    Then the API response status code should be 404
