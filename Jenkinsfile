// ============================================================================
// FinGuard E2E — Enterprise Declarative Jenkins Pipeline
// Supports parameterized tag selection, multi-browser execution, parallel
// UI / REST API / OWASP Security stages, JUnit publishing & Allure/HTML reports.
// ============================================================================

pipeline {
  agent {
    docker {
      image 'mcr.microsoft.com/playwright:v1.51.1-noble'
      args '-u root:root --ipc=host'
    }
  }

  parameters {
    choice(
      name: 'BROWSER',
      choices: ['chromium', 'firefox', 'webkit'],
      description: 'Target Playwright browser engine'
    )
    choice(
      name: 'SUITE_TAG',
      choices: ['@regression', '@smoke', '@ui', '@api', '@security'],
      description: 'Cucumber BDD tag expression'
    )
    string(
      name: 'PARALLEL_WORKERS',
      defaultValue: '2',
      description: 'Number of parallel Cucumber worker processes'
    )
  }

  options {
    timestamps()
    ansiColor('xterm')
    timeout(time: 20, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '10'))
    disableConcurrentBuilds(abortPrevious: false)
  }

  environment {
    CI               = 'true'
    HEADLESS         = 'true'
    BROWSER          = "${params.BROWSER}"
    PARALLEL_WORKERS = "${params.PARALLEL_WORKERS}"
    RETRIES          = '1'
    RECORD_TRACE     = 'retain-on-failure'
  }

  stages {
    stage('Checkout & Clean') {
      steps {
        checkout scm
        sh 'node -v && npm -v'
        sh 'npm ci'
        sh 'npm run clean'
      }
    }

    stage('Static Analysis & Type Safety') {
      steps {
        sh 'npm run typecheck'
        sh 'npm run lint'
      }
    }

    stage('Parallel Quality Gates') {
      parallel {
        stage('BDD: UI E2E Flows') {
          steps {
            sh 'node scripts/run-cucumber.cjs --tags "@ui" --parallel ${PARALLEL_WORKERS} --format json:reports/json/ui-cucumber.json --format junit:reports/junit/ui-junit.xml'
          }
        }
        stage('BDD: REST API Contracts') {
          steps {
            sh 'node scripts/run-cucumber.cjs --tags "@api and not @security" --format json:reports/json/api-cucumber.json --format junit:reports/junit/api-junit.xml'
          }
        }
        stage('BDD: OWASP Security Sanity') {
          steps {
            sh 'node scripts/run-cucumber.cjs --tags "@security" --format json:reports/json/security-cucumber.json --format junit:reports/junit/security-junit.xml'
          }
        }
      }
    }

    stage('Unified Report & Playwright Trace Suite') {
      steps {
        sh 'node scripts/run-cucumber.cjs --tags "${SUITE_TAG}" --parallel ${PARALLEL_WORKERS}'
        sh 'npm run report:summary'
        sh 'npx playwright test --project=${BROWSER}'
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: 'reports/junit/*.xml'

      archiveArtifacts(
        artifacts: 'reports/**/*, playwright-report/**/*, allure-results/**/*',
        allowEmptyArchive: true,
        fingerprint: true
      )

      publishHTML(target: [
        allowMissing: true,
        alwaysLinkToLastBuild: true,
        keepAll: true,
        reportDir: 'reports/html',
        reportFiles: 'executive-dashboard.html, cucumber-report.html',
        reportName: 'FinGuard BDD Executive & Cucumber Report'
      ])

      publishHTML(target: [
        allowMissing: true,
        alwaysLinkToLastBuild: true,
        keepAll: true,
        reportDir: 'playwright-report',
        reportFiles: 'index.html',
        reportName: 'Playwright HTML & Trace Report'
      ])
    }
  }
}
