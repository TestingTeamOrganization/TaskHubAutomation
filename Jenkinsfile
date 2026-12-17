// TaskHub UI Automation - Linux Jenkins agent + Docker
// Required credentials: taskhub-env-file (Secret file); Git SSH via job SCM.
// Required plugins: Pipeline, Git, Credentials Binding, JUnit,
// HTML Publisher, Allure Jenkins Plugin; existing Allure Commandline tool.
// Set Pipeline script from SCM, branch */main, script path Jenkinsfile.
// Add the JUnit reporter to playwright.config.ts before running.

pipeline {
    agent any

    parameters {
        choice(name: 'MARKER',
            choices: ['smoke', 'regression', 'sanity', 'positive', 'all'],
            description: 'Select a tag found in TaskHub spec titles or describe groups.')

        choice(name: 'TEST_SPEC', choices: [
            'tests/specs/login/login.spec.ts',
            'tests/specs/login',
            'tests/specs/task',
            'tests/specs/task/AcceptTask.spec.ts',
            'tests/specs/task/AcceptTaskSingle.spec.ts',
            'tests/specs/task/CreateTaskMoreOptions.spec.ts',
            'tests/specs/task/DependencyTask.spec.ts',
            'tests/specs/task/MyWork.spec.ts',
            'tests/specs/task/ParentTaskSingle.spec.ts',
            'tests/specs/task/SubTaskSingle.spec.ts',
            'tests/specs/task/TaskFilter.spec.ts',
            'tests/specs/task/TaskLifecycle.spec.ts',
            'all'
        ], description: 'Select a spec, module folder, or all functional specs.')

        booleanParam(name: 'LIST_ONLY', defaultValue: false,
            description: 'List matching tests without executing them.')
    }

    environment {
        TEST_IMAGE = 'mcr.microsoft.com/playwright:v1.65.1-noble'
        ENV_FILE_CREDS = 'taskhub-env-file'
    }

    options {
        timestamps()
        skipDefaultCheckout()
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    stages {
        stage('1. Checkout from GitHub') {
            steps {
                deleteDir()
                checkout scm
                sh '''
                    rm -f .env
                    git log -1 --oneline
                '''
            }
        }

        stage('2. Prepare Docker Image') {
            steps {
                sh '''
                    docker --version
                    docker image inspect "$TEST_IMAGE" >/dev/null 2>&1 ||
                        docker pull "$TEST_IMAGE"
                '''
            }
        }

        stage('3. Install Dependencies') {
            steps {
                sh '''
                    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI=true -v "$WORKSPACE":/work -w /work "$TEST_IMAGE" npm ci
                '''
            }
        }

        stage('4. Select and Run Playwright Tests') {
            steps {
                withCredentials([file(credentialsId: "${ENV_FILE_CREDS}", variable: 'SECRET_ENV')]) {
                    sh '''
                        set +x
                        set -eu
                        # Empty mount target only; the actual secret stays outside the workspace.
                        install -m 600 /dev/null .env
                        mkdir -p reports

                        docker run --rm --init --ipc=host --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI=true -e TARGET=testing -e HEADLESS=true -e MARKER -e TEST_SPEC -e LIST_ONLY -e TASKHUB_ENV_FILE=/work/.env --mount "type=bind,source=$SECRET_ENV,target=/work/.env,readonly" -v "$WORKSPACE":/work -w /work "$TEST_IMAGE" sh -c '
                            set -eu

                            # Pin the image to the Playwright version installed from the lockfile.
                            version=$(npm list @playwright/test --depth=0 | sed -n "s|.*@playwright/test@||p")
                            if [ "$version" != "1.65.1" ]; then
                                echo "Playwright version mismatch: $version. Update TEST_IMAGE and the expected version together."
                                exit 2
                            fi

                            set -- --project=chromium --workers=1

                            case "$TEST_SPEC" in
                                all)
                                    set -- "$@" tests/specs
                                    ;;
                                tests/specs/login|tests/specs/task)
                                    set -- "$@" "$TEST_SPEC"
                                    ;;
                                tests/specs/login/login.spec.ts|tests/specs/task/AcceptTask.spec.ts|tests/specs/task/AcceptTaskSingle.spec.ts|tests/specs/task/CreateTaskMoreOptions.spec.ts|tests/specs/task/DependencyTask.spec.ts|tests/specs/task/MyWork.spec.ts|tests/specs/task/ParentTaskSingle.spec.ts|tests/specs/task/SubTaskSingle.spec.ts|tests/specs/task/TaskFilter.spec.ts|tests/specs/task/TaskLifecycle.spec.ts)
                                    set -- "$@" "$TEST_SPEC"
                                    ;;
                                *)
                                    echo "Invalid TEST_SPEC"
                                    exit 2
                                    ;;
                            esac

                            case "$MARKER" in
                                smoke|regression|sanity|positive)
                                    set -- "$@" --grep "@$MARKER"
                                    ;;
                                all) ;;
                                *)
                                    echo "Invalid MARKER"
                                    exit 2
                                    ;;
                            esac

                            if [ "$LIST_ONLY" = "true" ]; then
                                set -- "$@" --list
                            fi

                            echo "Selected spec: $TEST_SPEC | Tag: $MARKER | List only: $LIST_ONLY"
                            ./node_modules/.bin/playwright test "$@"
                        '

                        if [ "$LIST_ONLY" != "true" ]; then
                            test -s reports/junit.xml || {
                                echo "Missing JUnit report. Check the reporter configuration."
                                exit 2
                            }
                        fi
                    '''
                }
            }
        }
    }

    post {
        always {
            script {
                if (!params.LIST_ONLY) {
                    if (fileExists('reports/junit.xml')) {
                        junit testResults: 'reports/junit.xml'
                    }

                    archiveArtifacts artifacts: 'reports/**, playwright-report/**, custom-report/**, test-results/**',
                        allowEmptyArchive: true

                    if (fileExists('playwright-report/index.html')) {
                        publishHTML(target: [
                            reportName: 'Playwright Report',
                            reportDir: 'playwright-report',
                            reportFiles: 'index.html',
                            keepAll: true,
                            alwaysLinkToLastBuild: false,
                            allowMissing: false
                        ])
                    }

                    if (fileExists('custom-report/index.html')) {
                        publishHTML(target: [
                            reportName: 'Custom QA Report',
                            reportDir: 'custom-report',
                            reportFiles: 'index.html',
                            keepAll: true,
                            alwaysLinkToLastBuild: false,
                            allowMissing: false
                        ])
                    }

                    if (fileExists('allure-results')) {
                        allure includeProperties: false, results: [[path: 'allure-results']]
                    }
                }
            }
        }
        success {
            echo "PASSED: ${params.TEST_SPEC} | ${params.MARKER}"
        }
        failure {
            echo "FAILED: Check Console Output and available reports. A tag/spec combination may match no tests."
        }
        cleanup {
            sh 'rm -f .env'
        }
    }
}
