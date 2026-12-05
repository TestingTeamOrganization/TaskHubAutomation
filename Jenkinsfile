// TaskHub UI automation - Playwright pipeline
// Every URL and login value is a job parameter. The "Write .env" stage writes them to .env,
// which playwright.config.ts and tests/fixture/test-data-management/credentials.ts load at test time.

// Runs a command with sh on Linux/macOS agents and bat on Windows agents
def runCommand(String command, boolean returnStatus = false) {
    if (isUnix()) {
        return sh(script: command, returnStatus: returnStatus)
    }
    return bat(script: command, returnStatus: returnStatus)
}

// Wraps a value in double quotes for .env, escaping backslashes and double quotes
def envValue(String value) {
    return '"' + (value ?: '').replace('\\', '\\\\').replace('"', '\\"') + '"'
}

pipeline {
    agent any

    options {
        timeout(time: 60, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
        // Tests create and delete tasks on a shared server, so avoid overlapping runs
        disableConcurrentBuilds()
    }

    parameters {
        string(name: 'TESTING_URL', defaultValue: '',
               description: 'Testing server URL, e.g. https://192.168.11.32:8443 (no trailing slash)')
        string(name: 'LIVE_URL', defaultValue: '',
               description: 'Live server URL, e.g. https://taskhub.azcentrix.com (no trailing slash)')
        choice(name: 'TARGET', choices: ['testing', 'live'],
               description: 'Which server the default baseURL points to. Specs that use appUrls.testing / appUrls.live always use their own URL.')
        string(name: 'LOGIN_URL', defaultValue: '/login',
               description: 'Login page path, appended to each server URL')
        booleanParam(name: 'HEADLESS', defaultValue: true,
                     description: 'Run the browser without a window (keep ticked on CI agents)')

        string(name: 'SUPER_ADMIN_COMPANY', defaultValue: '', description: 'Super admin - company / tenant code')
        string(name: 'SUPER_ADMIN_USERNAME', defaultValue: '', description: 'Super admin - username')
        password(name: 'SUPER_ADMIN_PASSWORD', defaultValue: '', description: 'Super admin - password')

        string(name: 'USER1_COMPANY', defaultValue: '', description: 'User one - company / tenant code')
        string(name: 'USER1_USERNAME', defaultValue: '', description: 'User one - username')
        password(name: 'USER1_PASSWORD', defaultValue: '', description: 'User one - password')

        string(name: 'USER2_COMPANY', defaultValue: '', description: 'User two - company / tenant code')
        string(name: 'USER2_USERNAME', defaultValue: '', description: 'User two - username')
        password(name: 'USER2_PASSWORD', defaultValue: '', description: 'User two - password')

        string(name: 'TEST_TAG', defaultValue: '',
               description: 'Run only tests with this tag, e.g. @smoke or @regression. Leave empty to run all tests.')
        string(name: 'TEST_PATH', defaultValue: '',
               description: 'Optional spec file or folder, e.g. tests/specs/login. Leave empty to run everything under tests/.')
    }

    environment {
        // playwright.config.ts uses CI for retries, a single worker and forbidOnly
        CI = 'true'
    }

    stages {
        stage('Validate Parameters') {
            steps {
                script {
                    def required = [
                        'TESTING_URL', 'LIVE_URL', 'SUPER_ADMIN_COMPANY', 'SUPER_ADMIN_USERNAME', 'SUPER_ADMIN_PASSWORD',
                        'USER1_COMPANY', 'USER1_USERNAME', 'USER1_PASSWORD',
                        'USER2_COMPANY', 'USER2_USERNAME', 'USER2_PASSWORD'
                    ]
                    def missing = required.findAll { !params[it]?.toString()?.trim() }
                    if (missing) {
                        error("Missing required job parameters: ${missing.join(', ')}")
                    }
                }
            }
        }

        stage('Install Dependencies') {
            steps {
                script {
                    runCommand('node -v')
                    runCommand('npm ci')
                    runCommand('npx playwright install chromium')
                }
            }
        }

        stage('Write .env') {
            steps {
                script {
                    def testingUrl = params.TESTING_URL.trim().replaceAll('/+$', '')
                    def liveUrl = params.LIVE_URL.trim().replaceAll('/+$', '')
                    def loginUrl = params.LOGIN_URL.trim()

                    def lines = [
                        "TESTING_URL=${envValue(testingUrl)}",
                        "LIVE_URL=${envValue(liveUrl)}",
                        "LOGIN_URL=${envValue(loginUrl)}",
                        "TARGET=${params.TARGET}",
                        "HEADLESS=${params.HEADLESS}",
                        "",
                        "SUPER_ADMIN_COMPANY=${envValue(params.SUPER_ADMIN_COMPANY.trim())}",
                        "SUPER_ADMIN_USERNAME=${envValue(params.SUPER_ADMIN_USERNAME.trim())}",
                        "SUPER_ADMIN_PASSWORD=${envValue(params.SUPER_ADMIN_PASSWORD)}",
                        "",
                        "USER1_COMPANY=${envValue(params.USER1_COMPANY.trim())}",
                        "USER1_USERNAME=${envValue(params.USER1_USERNAME.trim())}",
                        "USER1_PASSWORD=${envValue(params.USER1_PASSWORD)}",
                        "",
                        "USER2_COMPANY=${envValue(params.USER2_COMPANY.trim())}",
                        "USER2_USERNAME=${envValue(params.USER2_USERNAME.trim())}",
                        "USER2_PASSWORD=${envValue(params.USER2_PASSWORD)}",
                        ""
                    ]
                    writeFile file: '.env', text: lines.join('\n')
                    // Never print the passwords to the build log
                    echo "Testing: ${testingUrl}${loginUrl} | Live: ${liveUrl}${loginUrl} | TARGET=${params.TARGET} | headless: ${params.HEADLESS} | credentials written to .env"
                }
            }
        }

        stage('Clean Old Results') {
            steps {
                dir('allure-results') { deleteDir() }
                dir('playwright-report') { deleteDir() }
                dir('custom-report') { deleteDir() }
                dir('test-results') { deleteDir() }
            }
        }

        stage('Run Playwright Tests') {
            steps {
                script {
                    def command = 'npx playwright test --project=chromium'
                    if (params.TEST_PATH?.trim()) {
                        command += " ${params.TEST_PATH.trim()}"
                    }
                    if (params.TEST_TAG?.trim()) {
                        command += " --grep \"${params.TEST_TAG.trim()}\""
                    }

                    def status = runCommand(command, true)
                    if (status != 0) {
                        // Keep the build going so the reports below still get published
                        unstable("Playwright exited with code ${status} - check the reports for failed tests")
                    }
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'playwright-report/**, custom-report/**, test-results/**',
                             allowEmptyArchive: true

            publishHTML(target: [
                reportName           : 'Playwright Report',
                reportDir            : 'playwright-report',
                reportFiles          : 'index.html',
                keepAll              : true,
                alwaysLinkToLastBuild: true,
                allowMissing         : true
            ])

            publishHTML(target: [
                reportName           : 'Custom QA Report',
                reportDir            : 'custom-report',
                reportFiles          : 'index.html',
                keepAll              : true,
                alwaysLinkToLastBuild: true,
                allowMissing         : true
            ])

            allure(includeProperties: false, results: [[path: 'allure-results']])

            // Remove .env (it holds the passwords) from the agent after the reports are saved
            script {
                runCommand(isUnix() ? 'rm -f .env' : 'if exist .env del /q .env', true)
            }
        }
    }
}
