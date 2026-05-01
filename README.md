# Introduction

A modern, scalable UI test automation framework built with WebdriverIO for comprehensive e-commerce application testing. Features multi-browser parallel execution, advanced state management, and containerized test execution for CI/CD pipelines.
Built for the [saucedemo.com](https://www.saucedemo.com/) test website.
For detailed defect report, assumptions and limimations, please check the file [AdditionalDocumentation.pdf](./AdditionalDocumentation.pdf)

## Quick start guide

```bash
git clone <repo>
cd e-commerce-automation-sample
cp env.sample .env # Edit .env file and fill in the required secrets (see Prerequisites and Getting Started sections)
npm install
npm run test:chrome # To run all tests in headed mode with Chrome browser
```

## Framework Architecture

### Project Structure

```
E-COMMERCE-AUTOMATION-SAMPLE/
├── .github/workflows/           # GitHub Actions CI/CD pipelines
├── config/browsers/             # WebdriverIO browser configurations
│   ├── chrome.conf.js          # Chrome-specific configuration
│   ├── firefox.conf.js         # Firefox-specific configuration
│   └── parallel.conf.js        # Multi-browser parallel configuration
├── src/
│   ├── components/             # Page Object Model components
│   │   ├── HamburgerMenuComponent.js
│   │   └── InventoryItemComponent.js
│   ├── pages/                  # Page Object Model pages
│   │   ├── cartPage.js
│   │   ├── checkoutPage.js
│   │   ├── innerProductPage.js
│   │   ├── inventoryPage.js
│   │   └── loginPage.js
│   └── utils/
│       ├── factories/          # Factory pattern implementations
│       │   └── stateFactory.js
│       ├── state_management/   # Advanced state management system
│       │   ├── baseStateManager.js
│       │   └── productsState.js
│       └── commonUtils.js
├── tests/
│   ├── fixtures/              # Test data and fixtures
│   │   ├── checkout_data.js
│   │   ├── invalid_checkout.js
│   │   ├── invalid_login.js
│   │   ├── not_found_data.js
│   │   ├── paths.js
│   │   ├── products_added_to_cart.js
│   │   └── user_data.js
│   └── specs/                 # Test specifications
│       ├── 404page.spec.js
│       ├── addtocart.spec.js
│       ├── checkout.spec.js
│       ├── inventory.spec.js
│       ├── login.spec.js
│       └── removefromcart.spec.js
├── allure-report/             # Generated test reports
├── allure-results/            # Raw test results
├── node_modules/              # Dependencies
├── docker-compose.yml         # Docker containerization
├── Dockerfile                 # Container configuration
├── wdio.conf.js              # Main WebdriverIO configuration
└── package.json              # Project dependencies and scripts
```

## 🔧 Core Technologies & Design Patterns

### Technology Stack
- **WebdriverIO v9**: Modern web automation framework
- **Node.js v24.4.1**: JavaScript runtime environment
- **Docker**: Containerization for consistent CI/CD execution
- **GitHub Actions**: Continuous integration and deployment
- **Allure Reports**: Advanced test reporting and analytics

### Design Patterns Implemented

#### 1. **Page Object Model (POM)**
- **Location**: `src/pages/` and `src/components/`
- **Purpose**: Encapsulates page elements and actions for maintainability
- **Benefits**: Reduced code duplication, improved test readability

#### 2. **Factory Pattern**
- **Location**: `src/utils/factories/stateFactory.js`
- **Purpose**: Creates and manages singleton instances of state managers
- **Benefits**: Centralized state management, memory efficiency

```javascript
// Some state manager methods examples:
// Singleton state manager creation in wdio.conf.js
global.productsState = stateManagerFactory.getInstance('products', ProductsState);

// Clearing state data after each test in wdio.conf.js
stateManagerFactory.resetAll();

// Example storing of a product in state:
productsState.addProduct(123, { 
  name: 'Sauce Labs Backpack', 
  price: 29.99, 
  description: 'carry.allTheThings() with the sleek, streamlined Sly Pack' 
});

// Get product by ID
const product = productsState.getProduct(123);
```

#### 3. **State Manager Pattern (Custom)**
- **Location**: `src/utils/state_management/`
- **Purpose**: Advanced state management with browser isolation
- **Features**:
  - Multi-browser state isolation
  - Nested object path support
  - Automatic state scoping per browser/worker

#### 4. **Abstract Base Class Pattern**
- **Implementation**: `BaseStateManager` class
- **Purpose**: Provides common functionality for all state managers
- **Benefits**: Code reuse, consistent API across state managers

### Other Patterns, Methodologies and Principles Implemented

#### 1. **Inheritance**
#### 2. **Data-Driven Testing provided by the respected fixtures**

## 🧪 Test Architecture

### State Management System

The framework implements a sophisticated state management system designed for parallel test execution:

#### **Browser Isolation**
Each browser/worker maintains isolated state to prevent test interference:
```javascript
// Sample internal state structure
{
  browsers: {
    "chrome-worker-1": { products: {...}},
    "firefox-worker-2": { products: {...}}
  }
}
```

#### **State Manager Classes**
- **BaseStateManager**: Abstract base class with core functionality
- **ProductsState**: Specialized manager for e-commerce product data
- **Factory Pattern**: Singleton management via `stateManagerFactory`

#### **Key Features**
- **Automatic Scoping**: All operations scoped to current browser/worker
- **Path-based Access**: Nested object manipulation via dot notation
- **Reset Capabilities**: Clean state between test runs
- **Type Safety**: Built-in validation and error handling

### Test Data Management

#### **Fixtures Structure**
- **Static Data**: Configuration and expected values
- **Dynamic Data**: Runtime-generated test data
- **Validation Data**: Expected outcomes and assertions
- **Application State Data**: Fixtures needed to move the AUT in specific state - for example X products added to cart

#### **Data Categories**

user_data.js: User authentication data;

products_added_to_cart.js: Fixture ensuring how many products should be in cart. Typically used as pre-condition;

checkout_data.js: Checkout process data;

invalid_login.js: Negative checks for login + suitable data per check;

invalid_checkout.js: Negative checks for the checkout proces + suitable data per check;

### Common Utilities
The commonUtils.js contains methods that are suitable for varios operations across the framework.
Below are some examples:
```javascript
// Import common utilities
import { CommonUtils } from '../src/utils/commonUtils.js';

// Extract product ID from element attributes
const productId = CommonUtils.extractNumber('item_4_title_link'); // Returns: 4

// Sort prices (ascending/descending)
const sortedPrices = CommonUtils.sortPrices(['$29.99', '$9.99', '$15.99'], true);

// Sort product names (ascending/descending)
const sortedNames = CommonUtils.sortNames(['Z Product', 'A Product'], false);

// Extract query parameter from URL
const id = CommonUtils.getQueryParameterFromUrl('inventory-item.html?id=4'); // Returns: 4

// Generate random data for testing
const randomInt = CommonUtils.getRandomInteger(1, 100);
const randomString = CommonUtils.getRandomString(10, true); // With special chars

// Pick random indices for element selection
const randomIndices = CommonUtils.pickRandomIndices(elements, 3);

// Calculate tax and totals
const taxResult = CommonUtils.calculateTotalWithTax(32.39, 8);
// Returns: { total: "34.98", taxAmount: "2.59" }
```

## 🚀 Execution Modes

### Local Development

#### **Headed Mode (Default)**
Interactive browser testing with visible UI:

```bash
# Chrome headed execution
npm run test:chrome

# Firefox headed execution  
npm run test:firefox
```

#### **Headless Mode**
Background execution for faster testing:

```bash
# Parallel multi-browser headless
npm run test:parallel
```

```bash
# Windows PowerShell
$env:HEADLESS="true"; npm run test:chrome

# Linux/Mac
HEADLESS=true npm run test:chrome

# Via .env file
echo "HEADLESS=true" > .env
npm run test:chrome
```

#### **Debug Mode**
Interactive debugging with inspector:

```bash
# Debug with inspector attached
npm run test:chrome:debug
npm run test:firefox:debug
npm run test:parallel:debug
```

#### **Single Spec File**
Run only a specific test file:

```bash
# Chrome - single spec file
npm run test:chrome -- --spec=./tests/specs/checkout.spec.js

# Firefox - single spec file
npm run test:firefox -- --spec=./tests/specs/checkout.spec.js

# Parallel - single spec file (runs on both browsers)
npm run test:parallel -- --spec=./tests/specs/checkout.spec.js
```

### CI/CD Execution (Docker)

#### **Containerized Testing**
- **Environment**: Standardized Docker containers
- **Execution**: `npm run test:parallel`
- **Reports**: Automatic Allure report generation
- **Artifacts**: Test results and screenshots preserved

#### **GitHub Actions Integration**
- **Trigger**: Pull requests and main branch pushes
- **Browsers**: Chrome and Firefox in parallel
- **Reports**: Allure reports published as artifacts
- **Notifications**: Status updates on test completion

## 🤖 AI-Powered Test Failure Analysis

The framework includes an intelligent failure analysis system that uses local LLMs (via Ollama) to automatically analyze test failures and provide root cause insights.

### How It Works

The analysis system uses a dual-reporting architecture:
- **ConsoleReporter** (`src/utils/reporters/ConsoleReporter.js`) produces human-readable console output AND writes NDJSON logs to `test-reports/YYYY-MM-DD_HH-MM-SS/run.ndjson`
- **wdio.conf.js** `afterTest` captures a **screenshot** (base64 PNG) and a **stripped DOM snapshot** (HTML without `<script>`/`<style>` tags) on failure, saving them to `test-reports/<run>/artifacts/`
- **analyze.js** reads the NDJSON logs and sidecar artifacts, then sends failed specs to an MCP server that interfaces with a local Ollama instance
- **HTML reports** are generated for each analyzed spec with AI-powered root cause analysis

The LLM receives console output, stack traces, source code, and optionally a screenshot + DOM snapshot for visual and selector cross-reference analysis.

### Running Analysis

```bash
# Analyze the most recent test run
npm run analyze

# Analyze a specific run by folder name
npm run analyze -- --run 2026-03-22_14-30-00

# Analyze only specs matching a substring
npm run analyze -- --spec checkout/cart.spec.js

# Include passing specs in analysis (not just failures)
npm run analyze -- --all

# Analyze all unanalyzed runs with failures
npm run analyze:all
```

### Prerequisites for Analysis

1. **Install Ollama**: https://ollama.com/
2. **Pull a model** (default: `gemma4:e4b` — vision-capable):
   ```bash
   ollama pull gemma4:e4b
   ```
3. **MCP Server** (required): The analysis depends on a local MCP server written in Python
   - **Repository**: [failure_analysis_mcp](https://github.com/d-ang356/failure_analysis_mcp)
   - **Suggested Location**: `<project-root>/mcp_server/mcp_server.py`
   - **Purpose**: Bridges the analysis script to the Ollama LLM via MCP protocol
   - **Requirements**: Python 3.x with dependencies installed
   - **Vision Support**: `gemma4:e4b` analyzes screenshots and DOM snapshots; text-only models will ignore images but still analyze stack traces and code
4. **Environment Variables** (optional, in `.env`):
   - `MCP_PYTHON_CMD`: Python command (e.g., `uv`, `python3`)
   - `MCP_SERVER_PATH`: Path to `mcp_server.py` if not in default location
   - `MCP_OLLAMA_TIMEOUT`: Analysis timeout in seconds (default: 300)

### Analysis Output Structure

```
test-reports/
├── index.html                    # Master index of all runs
├── YYYY-MM-DD_HH-MM-SS/          # Timestamped run folder
│   ├── run.ndjson               # Raw test execution data
│   ├── artifacts/               # Failure artifacts (screenshots + DOM snapshots)
│   │   ├── <spec-key>_screenshot.txt   # Base64 PNG screenshot
│   │   └── <spec-key>_dom.html        # Stripped DOM snapshot
│   ├── <spec>_analysis.html     # AI analysis reports
│   └── ...
└── ...
```

### Analysis Report Features

Each HTML analysis report includes:
- Failed test details with stack traces
- **AI Root Cause Analysis** with confidence level
- Files analyzed by the AI
- Passed/skipped test summaries
- Model information and execution metadata

### Analyzing CI Artifacts Locally

When tests run in GitHub Actions CI:
1. The `test-reports/` directory is automatically zipped and uploaded as an artifact (`test-reports-<run_number>`)
2. Download the artifact from the GitHub Actions run page (Artifacts section)
3. Extract the zip file and copy the contents into the framework's `test-reports/` directory (overwrite existing):
   ```bash
   # Windows
   cd D:\e-commerce-automation-sample
   rmdir /s /q test-reports
   xcopy "C:\Users\Daniel\Downloads\test-reports-7\test-reports" test-reports /E /I

   # Linux/Mac
   cd ~/e-commerce-automation-sample
   rm -rf test-reports
   cp -r ~/Downloads/test-reports-7/test-reports .
   ```
4. Run analysis from the framework directory:
   ```bash
   npm run analyze -- --all-runs
   ```
5. Open `test-reports/index.html` to view the master index of all analyzed runs

**Note:** Analysis is **not** run automatically during CI. You must download the artifact, copy it to the framework's `test-reports/` directory, and run analysis locally with Ollama installed. This keeps CI fast while enabling offline analysis.

## 📊 Reporting & Analysis

### Allure Reports
- **Location**: `allure-report/` (generated), `allure-results/` (raw)
- **Features**:
  - Detailed test execution timeline
  - Screenshot capture on failures
  - Historical trend analysis
  - Test categorization and tagging
  - Report is uploaded to a static site, allowing hosting of static HTML pages.

### Test Metrics
- **Execution Time**:
  - **Local Execution Data (Outside of Docker)**: 
    - Single browser (all tests) - Approximately 1-2 minutes for full suite (25 tests with 2 browser instances running)
    - Single browser (single spec file) - Approximately 10-40 seconds but average of 22 seconds (depending on the spec file test case count and browser type)
    - Parallel execution (all tests) - ~3m 8s
    - Parallel execution (single spec file) - ~1-2 minutes
   - **Local Execution Data (In Docker)**: ~2-5 minutes (depending whether the container will be recreated or not)
   - **CI/CD Execution Time**:
     - Docker Startup: ~1-2 minutes
     - Test Execution: ~3-4 minutes in containerized environment
     - Total Pipeline Duration: ~5-7 minutes (average arount 5m 30s)
- **Total Tests**: 50 (25 per browser)
- **Success Rate**: 84% (42 passed tests, 8 expected failures)
- **Browser Coverage**: Multi-browser tests via Chrome and Firefox (mainly with parallel execution especially in CI/CD)
- **Test Categories**:
  Some of the tests have multi executions based on fixture data for data driven testing. All steps are visible in the Allure report.
  - Authentication and Login: 5 tests
  - Inventory product page, Product Inner Pages & Hamburger menu:  7 tests
  - 404 Page: 2 tests
  - Add to cart: 3 tests
  - Remove from cart: 4 tests
  - Checkout process: 4 tests
- **Known Test Failure Categories**: 
  - URL Redirection Issues: Session management and routing problems
  - UI State Inconsistencies: Page attribute mismatches
  - Business Logic Defects: Cart and checkout validation issues
  - Floating Point Precision: Price calculation inaccuracies
  - Access Control: Authentication bypass scenarios
  Detailed analysis of expected failures and discovered defects available in [AdditionalDocumentation.pdf](./AdditionalDocumentation.pdf)
  The document also contains information about assumptions or limitations of the framework

## 🔄 Development Workflow

### Adding New Tests
1. **Create Page Objects**: Add pages to `src/pages/`
2. **Define Test Data**: Add fixtures to `tests/fixtures/`
3. **Implement Specs**: Create tests in `tests/specs/`
4. **State Management**: Utilize existing state managers or create new ones
5. **Create Components**: Add components to `src/components/`

### Best Practices
- **Isolation**: Each test should be independent
- **Data Management**: Use fixtures for consistent test data
- **State Handling**: Leverage state managers for complex scenarios
- **Naming**: Follow consistent naming conventions
- **Documentation**: Document complex test scenarios
- **Documentation per used methods**: Document complex test scenarios

## 🐳 Docker Configuration

### Container Features
- **Base Image**: Optimized for WebdriverIO execution
- **Browser Support**: Chrome and Firefox with drivers
- **Dependencies**: All required Node.js packages pre-installed as well as the respective browsers
- **Multi-Browser Support**: Configured for parallel Chrome and Firefox execution

### Volume Mapping
- **Allure Results**: Preserved in `allure-results/`
- **Test Reports**: Preserved in `test-reports/` (includes NDJSON logs and AI analysis reports)

## 📋 Prerequisites
For the framework to function locally the system needs Chrome and Firefox browsers installed.
When using Docker (locally or in Github Actions) the brwowsers will be automatically installed in the container environment.
For Docker locally - a suitable Docker software (installed and running) is needed (for example Docker Desktop).

### Local Development
- **Node.js**: v24.4.1+ required
- **npm**: Latest version recommended
- **Browsers**: Chrome and/or Firefox installed
- **Allure**: For advanced reporting (optional)
- **Docker**: Docker for containerized testing (optional)

### CI/CD Environment
- **Docker**: For containerized execution
- **GitHub Actions**: For automated pipelines
- **Allure**: For advanced reporting (optional)

## 🚀 Getting Started

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd e-commerce-automation-sample
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```
3. **Install Dependencies**
    Copy env.sample to .env and add the needed credentials. Use Github secrets to auto add them in a Github Actions Workflow.

4. **Run Tests Locally**
   ```bash
   # Single browser
   npm run test:chrome
   
   # Multiple browsers
   npm run test:parallel

   # Single browser specific spec file
   npm run test:chrome -- --spec=./tests/specs/removefromcart.spec.js

   # Multiple browsers specific spec file
   npm run test:parallel -- --spec=./tests/specs/removefromcart.spec.js
   ```

5. **With Docker**
   ```bash
   docker-compose up --build  
   ```
6. **Install Allure Globally (needed once)**
   ```bash
   npm install -g allure-commandline 
   ```

7. **Generate Reports**
   ```bash
   allure generate allure-results --clean -o allure-report
   allure open allure-report
   ```

## 🔧 Configuration

### Environment Variables
- `HEADLESS`: Enable/disable headless mode
- `BASEURL`: Application under test URL
- `STANDARDUSER_USERNAME`: Username for the standard user
- `STANDARDUSER_PASSWORD`: The shared passwords for all users for the AUT
- `LOCKEDOUT_USER`: The username of a locked out user
- `MCP_PYTHON_CMD`: Python command to spawn the MCP server (`uv`, `python3`, etc.)
- `MCP_SERVER_PATH`: Path to `mcp_server.py` if not in default location
- `MCP_OLLAMA_TIMEOUT`: Analysis timeout in seconds (default: 300)

### Browser Configurations
The below mentiond configurations could be modified so that additional browser capabilities, waiting times and other options could be added/changed.
- **chrome.conf.js**: Chrome-specific capabilities and options
- **firefox.conf.js**: Firefox-specific capabilities and options  
- **parallel.conf.js**: Multi-browser parallel execution settings

### General Framework Configuration
- **wdio.conf.js**: Primary framework options and settings. 

### GitHub Actions Configuration
- **Workflow File**: `.github/workflows/e-commerce-automation-sample.yml`
- **Triggers**: Push/Merge to main branch, Pull Requests
- **Secrets Required**:
  - `STANDARDUSER_USERNAME`
  - `STANDARDUSER_PASSWORD`
  - `LOCKEDOUT_USER`
  - `BASEURL`
  -  The below are needed for the Surge service so that the Allure report can be uploaded after test execution:
     - `SURGE_LOGIN`
     - `SURGE_TOKEN`
- **Artifacts**: Allure reports uploaded to Surge. URL provided in the results after Workflow execution.


## 🔧 Troubleshooting

### Common Local Setup Issues
- **Browser Driver Issues**: Ensure Chrome/Firefox are updated to latest versions when running locally outside of Docker
- **Permission Issues**: Run `npm install` with appropriate permissions
- **Node.js Version**: Verify Node.js v24.4.1+ is installed
- **Environment Variables**: Ensure `.env` file exists with required variables

### Docker Issues
- **Container Startup**: Ensure Docker service is running
- **Volume Mounting**: Verify write permissions for test results directory
- **Memory Issues**: Increase Docker memory allocation for parallel tests
- **Port Conflicts**: Docker handles port allocation automatically - no manual port configuration needed
- **Memory Issues**:  Increase Docker memory allocation for stable parallel execution

### CI/CD Issues
- **Failed Tests**: Check Allure reports for detailed error analysis
- **Environment Variables**: Verify all required secrets are configured in GitHub
- **Browser Compatibility**: Some tests may fail due to browser-specific behaviors
- **Surge Upload Failures**: Verify `SURGE_LOGIN` and `SURGE_TOKEN` are correctly configured
- **Workflow Timeouts**: Standard execution takes 5-7 minutes; longer times may indicate issues

### Performance Issues
- **Slow Test Execution**: Check system resources and close unnecessary applications
- **Memory Leaks**: Restart Docker if containers consume excessive memory
- **Network Timeouts**: Ensure stable internet connection for AUT access and report uploads
---

*This framework is designed for scalable, maintainable test automation with modern development practices and robust CI/CD integration.*