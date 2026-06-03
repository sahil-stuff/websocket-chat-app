# CI/CD Integration Examples

## GitHub Actions

### Basic Configuration

Create `.github/workflows/browser-tests.yml`:

```yaml
name: Browser Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Start backend
        run: |
          node index.js &
          sleep 10
        env:
          MONGODB_URI: ${{ secrets.MONGODB_URI }}
          JWT_SECRET: ${{ secrets.JWT_SECRET }}
      
      - name: Build frontend
        run: |
          cd client
          npm ci
          npm run build
      
      - name: Start frontend
        run: |
          cd client
          npm run preview &
          sleep 5
      
      - name: Run browser tests
        run: npm run test:browser
      
      - name: Upload test reports
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-reports
          path: tests/browser/reports/
      
      - name: Upload screenshots
        if: failure()
        uses: actions/upload-artifact@v3
        with:
          name: failure-screenshots
          path: tests/browser/reports/screenshots/
      
      - name: Comment PR with results
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs');
            const report = JSON.parse(fs.readFileSync('tests/browser/reports/detailed-report.json', 'utf8'));
            
            const comment = `
            ## 🧪 Browser Test Results
            
            - **Total Tests**: ${report.totalTests}
            - **Passed**: ${report.totalPassed} ✅
            - **Failed**: ${report.totalFailed} ❌
            - **Pass Rate**: ${report.passRate}%
            - **Duration**: ${report.durationFormatted}
            
            ${report.totalFailed > 0 ? '⚠️ Some tests failed. Check the artifacts for details.' : '✅ All tests passed!'}
            `;
            
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: comment
            });
```

### Advanced Configuration with Matrix

```yaml
name: Browser Tests (Matrix)

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  test:
    runs-on: ${{ matrix.os }}
    
    strategy:
      matrix:
        os: [ubuntu-latest, macos-latest]
        node-version: [18, 20]
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup Node.js ${{ matrix.node-version }}
        uses: actions/setup-node@v3
        with:
          node-version: ${{ matrix.node-version }}
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run browser tests
        run: npm run test:browser
      
      - name: Upload test reports
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-reports-${{ matrix.os }}-node${{ matrix.node-version }}
          path: tests/browser/reports/
```

## GitLab CI

Create `.gitlab-ci.yml`:

```yaml
stages:
  - test
  - report

browser-tests:
  stage: test
  image: node:18
  
  services:
    - mongo:latest
  
  variables:
    MONGODB_URI: "mongodb://mongo:27017/test"
    JWT_SECRET: "test-secret"
  
  before_script:
    - npm ci
    - cd client && npm ci && cd ..
  
  script:
    - node index.js &
    - sleep 10
    - cd client && npm run build && npm run preview &
    - sleep 5
    - cd ..
    - npm run test:browser
  
  artifacts:
    when: always
    paths:
      - tests/browser/reports/
    reports:
      junit: tests/browser/reports/junit.xml
    expire_in: 1 week
  
  only:
    - main
    - develop
    - merge_requests

generate-report:
  stage: report
  image: node:18
  
  dependencies:
    - browser-tests
  
  script:
    - echo "Test reports available in artifacts"
  
  artifacts:
    paths:
      - tests/browser/reports/
  
  only:
    - main
    - develop
```

## Jenkins

Create `Jenkinsfile`:

```groovy
pipeline {
    agent any
    
    environment {
        MONGODB_URI = credentials('mongodb-uri')
        JWT_SECRET = credentials('jwt-secret')
    }
    
    stages {
        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
                dir('client') {
                    sh 'npm ci'
                }
            }
        }
        
        stage('Start Services') {
            steps {
                sh 'node index.js &'
                sh 'sleep 10'
                dir('client') {
                    sh 'npm run build'
                    sh 'npm run preview &'
                    sh 'sleep 5'
                }
            }
        }
        
        stage('Run Browser Tests') {
            steps {
                sh 'npm run test:browser'
            }
        }
    }
    
    post {
        always {
            archiveArtifacts artifacts: 'tests/browser/reports/**/*', allowEmptyArchive: true
            publishHTML([
                reportDir: 'tests/browser/reports',
                reportFiles: 'summary.html',
                reportName: 'Browser Test Report'
            ])
        }
        
        failure {
            archiveArtifacts artifacts: 'tests/browser/reports/screenshots/**/*', allowEmptyArchive: true
        }
    }
}
```

## CircleCI

Create `.circleci/config.yml`:

```yaml
version: 2.1

orbs:
  node: circleci/node@5.0

jobs:
  test:
    docker:
      - image: cimg/node:18.0-browsers
      - image: mongo:latest
    
    environment:
      MONGODB_URI: mongodb://localhost:27017/test
      JWT_SECRET: test-secret
    
    steps:
      - checkout
      
      - node/install-packages:
          pkg-manager: npm
      
      - run:
          name: Install client dependencies
          command: cd client && npm ci
      
      - run:
          name: Start backend
          command: node index.js
          background: true
      
      - run:
          name: Wait for backend
          command: sleep 10
      
      - run:
          name: Build frontend
          command: cd client && npm run build
      
      - run:
          name: Start frontend
          command: cd client && npm run preview
          background: true
      
      - run:
          name: Wait for frontend
          command: sleep 5
      
      - run:
          name: Run browser tests
          command: npm run test:browser
      
      - store_artifacts:
          path: tests/browser/reports
          destination: test-reports
      
      - store_test_results:
          path: tests/browser/reports

workflows:
  test:
    jobs:
      - test
```

## Azure Pipelines

Create `azure-pipelines.yml`:

```yaml
trigger:
  - main
  - develop

pool:
  vmImage: 'ubuntu-latest'

variables:
  MONGODB_URI: $(mongodb-uri)
  JWT_SECRET: $(jwt-secret)

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '18.x'
    displayName: 'Install Node.js'
  
  - script: npm ci
    displayName: 'Install dependencies'
  
  - script: cd client && npm ci
    displayName: 'Install client dependencies'
  
  - script: |
      node index.js &
      sleep 10
    displayName: 'Start backend'
  
  - script: |
      cd client
      npm run build
      npm run preview &
      sleep 5
    displayName: 'Build and start frontend'
  
  - script: npm run test:browser
    displayName: 'Run browser tests'
  
  - task: PublishTestResults@2
    condition: always()
    inputs:
      testResultsFormat: 'JUnit'
      testResultsFiles: 'tests/browser/reports/junit.xml'
      testRunTitle: 'Browser Tests'
  
  - task: PublishBuildArtifacts@1
    condition: always()
    inputs:
      pathToPublish: 'tests/browser/reports'
      artifactName: 'test-reports'
```

## Docker Compose for CI

Create `docker-compose.ci.yml`:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_DATABASE: test
  
  backend:
    build: .
    ports:
      - "4000:4000"
    environment:
      MONGODB_URI: mongodb://mongodb:27017/test
      JWT_SECRET: test-secret
      NODE_ENV: test
    depends_on:
      - mongodb
  
  frontend:
    build:
      context: ./client
      dockerfile: Dockerfile
    ports:
      - "5173:5173"
    depends_on:
      - backend
  
  tests:
    build: .
    command: npm run test:browser
    environment:
      TEST_BASE_URL: http://frontend:5173
      TEST_API_URL: http://backend:4000
    depends_on:
      - frontend
      - backend
    volumes:
      - ./tests/browser/reports:/app/tests/browser/reports
```

Then run:
```bash
docker-compose -f docker-compose.ci.yml up --abort-on-container-exit
```

## Slack Notifications

Add to GitHub Actions:

```yaml
- name: Notify Slack
  if: always()
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    text: |
      Browser Tests ${{ job.status }}
      Total: ${{ steps.test.outputs.total }}
      Passed: ${{ steps.test.outputs.passed }}
      Failed: ${{ steps.test.outputs.failed }}
    webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

## Email Notifications

Add to GitLab CI:

```yaml
after_script:
  - |
    if [ "$CI_JOB_STATUS" == "failed" ]; then
      echo "Tests failed. Sending email..."
      # Send email with report
    fi
```

## Best Practices for CI/CD

1. **Cache Dependencies**
   ```yaml
   - uses: actions/cache@v3
     with:
       path: ~/.npm
       key: ${{ runner.os }}-node-${{ hashFiles('**/package-lock.json') }}
   ```

2. **Run Tests in Parallel**
   ```yaml
   strategy:
     matrix:
       agent: [auth, chat, social, voice, meetings]
   ```

3. **Fail Fast**
   ```yaml
   strategy:
     fail-fast: true
   ```

4. **Retry on Failure**
   ```yaml
   - uses: nick-invision/retry@v2
     with:
       timeout_minutes: 10
       max_attempts: 3
       command: npm run test:browser
   ```

5. **Upload Artifacts**
   - Always upload reports
   - Upload screenshots on failure
   - Set expiration dates

6. **Status Badges**
   Add to README.md:
   ```markdown
   ![Browser Tests](https://github.com/user/repo/workflows/Browser%20Tests/badge.svg)
   ```

## Monitoring and Alerts

### Datadog Integration

```javascript
// In master-orchestrator.js
const { StatsD } = require('node-dogstatsd');
const statsd = new StatsD();

// After test completion
statsd.gauge('browser_tests.total', summary.totalTests);
statsd.gauge('browser_tests.passed', summary.totalPassed);
statsd.gauge('browser_tests.failed', summary.totalFailed);
statsd.gauge('browser_tests.pass_rate', summary.passRate);
```

### Prometheus Metrics

```javascript
// Expose metrics endpoint
app.get('/metrics', (req, res) => {
  const metrics = {
    browser_tests_total: summary.totalTests,
    browser_tests_passed: summary.totalPassed,
    browser_tests_failed: summary.totalFailed,
    browser_tests_duration: summary.duration,
  };
  res.json(metrics);
});
```

## Scheduled Tests

### GitHub Actions (Nightly)

```yaml
on:
  schedule:
    - cron: '0 2 * * *'  # Run at 2 AM daily
```

### GitLab CI (Nightly)

```yaml
browser-tests-nightly:
  only:
    - schedules
```

## Summary

Choose the CI/CD platform that fits your needs:
- **GitHub Actions**: Best for GitHub repos
- **GitLab CI**: Best for GitLab repos
- **Jenkins**: Best for on-premise
- **CircleCI**: Best for cloud-native
- **Azure Pipelines**: Best for Microsoft stack

All configurations:
- ✅ Run tests automatically
- ✅ Upload reports as artifacts
- ✅ Send notifications on failure
- ✅ Support parallel execution
- ✅ Cache dependencies for speed
- ✅ Retry on flaky tests
