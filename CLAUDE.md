# E-Commerce Automation Sample

## Project Overview

A modern, scalable UI test automation framework built with WebdriverIO v9 for comprehensive e-commerce application testing. The framework targets [saucedemo.com](https://www.saucedemo.com/) and features multi-browser parallel execution, advanced state management, containerized test execution, and AI-powered failure analysis.

## Architecture

### Core Technologies

- **WebdriverIO v9.18.1**: Modern web automation framework with Mocha integration
- **Node.js v24.4.1**: JavaScript runtime environment
- **Mocha Framework**: Test runner using BDD-style assertions
- **Chrome & Firefox**: Multi-browser support with headless/headed modes
- **Docker**: Containerized execution for consistent CI/CD runs
- **Allure Reports**: Advanced test reporting with historical trends
- **MCP (Model Context Protocol)**: AI-powered failure analysis via local LLMs

### Design Patterns

#### 1. Page Object Model (POM)

Encapsulates page elements and actions for maintainability.

**Pages** (`src/pages/`):
- `loginPage.js` - Authentication flows
- `inventoryPage.js` - Product listing, sorting, hamburger menu
- `cartPage.js` - Shopping cart operations
- `checkoutPage.js` - Checkout process (steps 1-3)
- `innerProductPage.js` - Individual product detail pages

**Components** (`src/components/`):
- `HamburgerMenuComponent.js` - Navigation menu interactions
- `InventoryItemComponent.js` - Reusable product item interactions

#### 2. Factory Pattern

**Location**: `src/utils/factories/stateFactory.js`

Creates and manages singleton instances of state managers for memory efficiency:

```javascript
import { stateManagerFactory } from './src/utils/factories/stateFactory.js';
import { ProductsState } from './src/utils/state_management/productsState.js';

// Get or create singleton instance
const productsState = stateManagerFactory.getInstance('products', ProductsState);
```

#### 3. State Management Pattern

Browser-scoped state isolation for parallel test execution.

**Base Class**: `src/utils/state_management/baseStateManager.js`
- Abstract base providing core state functionality
- Dot-notation path support (e.g., `products.123.price`)
- Multi-browser isolation via scope keys

**Implementation**: `src/utils/state_management/productsState.js`
- Specialized for e-commerce product data
- Methods: `addProduct()`, `getProduct()`, `removeProduct()`, `storeRemovedProductID()`

**Internal State Structure**:
```javascript
{
  browsers: {
    "chrome-worker-1": {
      products: { "4": { name: "Backpack", price: "$29.99" } },
      originalPrices: ["$29.99", "$9.99"],
      removedIDs: Set(["4"])
    },
    "firefox-worker-2": { /* isolated state */ }
  }
}
```

#### 4. Custom Reporter Pattern

**Location**: `src/utils/reporters/ConsoleReporter.js`

Dual-output reporter:
1. **Colored console output**: Human-readable test results with icons
2. **NDJSON log**: Structured data for AI analysis at `test-reports/YYYY-MM-DD_HH-MM-SS/run.ndjson`

**Report Writer**: `src/utils/reporters/reportWriter.js`
- Manages dated output folders
- Singleton pattern ensures single folder per WDIO run
- Methods: `appendNdjson()`, `writeFile()`, `findLatestRunDir()`

### Test Structure

#### Specifications (`tests/specs/`)

| Spec File | Test Count | Coverage |
|-----------|------------|----------|
| `login.spec.js` | 5 | Authentication, locked users, access control |
| `inventory.spec.js` | 7 | Sorting, hamburger menu, product display |
| `addtocart.spec.js` | 3 | Add from inventory/inner pages, cart quantity |
| `removefromcart.spec.js` | 4 | Remove from cart, inventory, verify empty cart |
| `checkout.spec.js` | 4 | Checkout flow, validation, order completion |
| `404page.spec.js` | 2 | Invalid URL handling |

#### Fixtures (`tests/fixtures/`)

| Fixture | Purpose |
|---------|---------|
| `user_data.js` | Environment-based user credentials |
| `checkout_data.js` | Checkout process test data |
| `invalid_login.js` | Negative login test cases |
| `invalid_checkout.js` | Negative checkout test cases |
| `paths.js` | URL path constants |
| `products_added_to_cart.js` | Pre-condition fixtures for cart state |
| `not_found_data.js` | 404 page test data |

#### Browser Configurations (`config/browsers/`)

- `chrome.conf.js` - Chrome with headless toggle via `HEADLESS` env var
- `firefox.conf.js` - Firefox ESR with headless support
- `parallel.conf.js` - Multi-browser parallel execution (Chrome + Firefox)

### AI Analysis System

The framework includes an MCP-based failure analysis system that uses local LLMs to diagnose test failures.

**Components**:
- `src/analysis/analyze.js` - CLI entry point and orchestration
- `src/analysis/mcpClient.js` - MCP SDK wrapper for server communication
- `src/analysis/htmlRenderer.js` - Markdown-to-HTML conversion for reports

**Vision + DOM Analysis**:

When tests fail, the framework captures a **screenshot** (base64 PNG) and a **stripped DOM snapshot** (HTML with `<script>`, `<style>`, and stylesheet `<link>` tags removed). These are sent to the MCP server alongside the console output so the LLM can:

- Examine the visual page state at failure time for missing elements, overlays, or incorrect rendering
- Cross-reference selectors from the code against the actual rendered DOM
- Identify `hidden`, `disabled`, or `pointer-events:none` states that cause element-not-found errors

**Default Model**: `gemma4:e4b` (vision-capable). The server prompt explicitly instructs the LLM to analyze screenshots and DOM snapshots when provided. Text-only models will ignore images but still analyze stack traces and code.

**Artifact Storage**:

Failure artifacts are saved to `test-reports/<run>/artifacts/` as sidecar files:

| File | Content | Purpose |
|------|---------|---------|
| `<spec-key>_screenshot.txt` | Base64 PNG string | Screenshot of page at failure time |
| `<spec-key>_dom.html` | Stripped DOM HTML | Rendered DOM for selector cross-reference |

These files are created by `wdio.conf.js` `afterTest` on failure and consumed by `analyze.js` during post-run analysis.

**Path Normalization for CI/Local Analysis**:

When running in Docker (CI), stack traces contain absolute paths like `file:///app/src/pages/...`. The analysis system normalizes these to framework-relative paths and resolves them against the local framework location:

| Function | Purpose |
|----------|---------|
| `normalizeFrameworkPath()` | Strips Docker prefixes (`/app/`, `file://`) and normalizes separators |
| `resolveFrameworkPath()` | Resolves normalized paths against `FRAMEWORK_ROOT` (where analyze.js is located) |
| `resolveSpecPath()` | Finds spec files regardless of where test reports are downloaded |
| `extractSourcePathsFromStack()` | Extracts and normalizes all framework paths from error stack traces |

This allows CI artifacts to be downloaded anywhere (e.g., `~/Downloads/`) while still correctly finding framework files for analysis.

**CI Artifact Analysis Workflow**:

To analyze downloaded CI artifacts locally:

1. Download `test-reports-<run_number>` artifact from GitHub Actions
2. Extract the zip file (e.g., to `~/Downloads/test-reports-7/`)
3. Copy the extracted `test-reports/` directory into the framework root:
   ```bash
   cd ~/projects/e-commerce-automation-sample
   rm -rf test-reports
   cp -r ~/Downloads/test-reports-7/test-reports .
   ```
4. Run analysis from the framework directory:
   ```bash
   npm run analyze -- --all-runs
   ```
5. Open `test-reports/index.html` to view the master index

**Important**: The `--all-runs` flag looks for unanalyzed run folders in the framework's `test-reports/` directory, not in the current working directory. Always copy downloaded artifacts to the framework directory first.

**Session Management**:

Each spec analysis uses a fresh LLM session to prevent context bleeding between different test failures. The MCP session is automatically cleared after each spec is analyzed, ensuring:
- Independent analysis of each test failure
- No contamination from previous spec results
- Consistent results regardless of analysis order

**Analysis Workflow**:
1. Tests run → ConsoleReporter writes NDJSON to `test-reports/YYYY-MM-DD_HH-MM-SS/run.ndjson`
2. Copy downloaded artifacts to framework `test-reports/` directory
3. `npm run analyze -- --all-runs` reads NDJSON, extracts source files from stack traces
4. For each spec: MCP session created → analysis performed → session cleared
5. Paths normalized (Docker → local) and resolved against framework root
6. LLM analyzes with full context of stack trace files
7. HTML report generated per spec at `test-reports/<run>/<spec>_analysis.html`

**Report Features**:
- Failed test details with stack traces
- AI-generated root cause analysis with confidence level
- List of source files examined by the AI
- Summary of passed/skipped tests
- Dark theme with syntax-highlighted code blocks

### State Management Details

#### Browser Scope Isolation

Each browser/worker maintains isolated state using composite scope keys:

```javascript
const scope = `${browserName}-${workerId}`;
// Examples: "chrome-worker-0", "firefox-pid-12345"
```

#### Key Path Operations

All state operations support dot-notation for nested access:

```javascript
// Set nested value (auto-creates structure)
productsState.set('products.4.name', 'Sauce Labs Backpack');

// Get nested value
const name = productsState.get('products.4.name');

// Get entire scope
const allData = productsState.get();
```

#### Lifecycle

1. **Initialization** (`wdio.conf.js` `before` hook):
   ```javascript
   global.productsState = stateManagerFactory.getInstance('products', ProductsState);
   stateManagerFactory.initializeAll();
   ```

2. **Reset** (`wdio.conf.js` `afterTest` hook):
   ```javascript
   stateManagerFactory.resetAll(); // Clean state between tests
   ```

### CI/CD Pipeline

**GitHub Actions Workflow**: `.github/workflows/e-commerce-automation-sample.yml`

**Pipeline Steps**:
1. Checkout code
2. Create `.env` from GitHub secrets
3. Restore Allure history for trend analysis
4. Run tests in Docker container (`docker compose up`)
5. Generate Allure report
6. Deploy report to Surge.sh
7. Upload Allure artifacts
8. Generate job summary

**Secrets Required**:
- `STANDARDUSER_USERNAME` / `STANDARDUSER_PASSWORD` - Test credentials
- `LOCKEDOUT_USER` - Locked out user for negative tests
- `BASEURL` - Application under test URL
- `SURGE_LOGIN` / `SURGE_TOKEN` - Static site hosting for reports

**Artifacts**:
- Allure report (30-day retention)
- Allure results (for history)
- Test-reports (zipped, for AI analysis)

## Key Commands

```bash
# Installation
npm install

# Single browser (headed)
npm run test:chrome
npm run test:firefox

# Parallel multi-browser (headless)
npm run test:parallel

# Debug mode (with inspector)
npm run test:chrome:debug
npm run test:firefox:debug

# Single spec file
npm run test:chrome -- --spec=./tests/specs/login.spec.js

# AI Analysis
npm run analyze              # Analyze latest run
npm run analyze:run          # Same as above
npm run analyze:spec         # Analyze specific spec
npm run analyze:all-runs   # Analyze all unanalyzed runs

# Docker execution
docker compose up --build

# Generate Allure report locally
allure generate allure-results --clean -o allure-report
allure open allure-report
```

## Docker Configuration

### Volume Mappings

The `docker-compose.yml` mounts the following directories to persist data from container to host:

| Host Path | Container Path | Purpose |
|-----------|----------------|---------|
| `./allure-results/` | `/app/allure-results/` | Raw Allure test results |
| `./test-reports/` | `/app/test-reports/` | NDJSON logs and AI analysis reports |

### Execution

```bash
# Build and run tests in Docker
docker compose up --build

# Run in background
docker compose up --build -d
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `STANDARDUSER_USERNAME` | Yes | Standard user login |
| `STANDARDUSER_PASSWORD` | Yes | Password for all users |
| `LOCKEDOUT_USER` | Yes | Locked out user for negative tests |
| `BASEURL` | Yes | Application URL |
| `HEADLESS` | No | Set to `true` for headless mode |
| `MCP_PYTHON_CMD` | No | Python command (`uv`, `python3`, etc.) |
| `MCP_SERVER_PATH` | No | Path to `mcp_server.py` |
| `MCP_OLLAMA_TIMEOUT` | No | Analysis timeout (default: 300s) |

## Utility Classes

### CommonUtils (`src/utils/commonUtils.js`)

Static utility methods:

```javascript
import { CommonUtils } from '../src/utils/commonUtils.js';

// Extract product ID from element attribute
const id = CommonUtils.extractNumber('item_4_title_link'); // 4

// Sort prices (handles $ sign)
const sorted = CommonUtils.sortPrices(['$29.99', '$9.99'], true);

// Sort product names
const names = CommonUtils.sortNames(['Z', 'A'], true);

// Extract query parameter
const id = CommonUtils.getQueryParameterFromUrl('item.html?id=4'); // 4

// Random data generation
const int = CommonUtils.getRandomInteger(1, 100);
const str = CommonUtils.getRandomString(10, true); // with special chars

// Pick random indices
const indices = CommonUtils.pickRandomIndices(elements, 3);

// Calculate tax (default 8%)
const result = CommonUtils.calculateTotalWithTax(32.39, 8);
// { total: "34.98", taxAmount: "2.59" }
```

## File Structure

```
e-commerce-automation-sample/
├── .github/workflows/           # CI/CD configuration
├── config/browsers/             # Browser configurations
├── src/
│   ├── components/              # Reusable UI components
│   ├── pages/                   # Page Object Models
│   ├── utils/
│   │   ├── factories/           # Factory pattern implementations
│   │   ├── state_management/    # State management system
│   │   ├── reporters/           # Custom reporters
│   │   └── commonUtils.js       # Utility functions
│   └── analysis/                # AI analysis system
├── tests/
│   ├── fixtures/                # Test data
│   └── specs/                   # Test specifications
├── test-reports/                # Generated analysis reports
├── allure-results/              # Raw Allure data
├── allure-report/               # Generated Allure HTML
├── wdio.conf.js                 # Main WebdriverIO config
├── docker-compose.yml           # Docker orchestration
├── Dockerfile                   # Container definition
└── package.json                 # Dependencies & scripts
```

## Test Metrics

- **Total Tests**: 50 (25 per browser in parallel mode)
- **Success Rate**: ~84% (42 passed, 8 expected failures due to known defects)
- **Local Execution Time**: ~1-2 minutes (single browser), ~3 minutes (parallel)
- **Docker Execution Time**: ~2-5 minutes
- **CI/CD Pipeline**: ~5-7 minutes (including Docker startup)

## Known Defect Categories

The following defect types are intentionally tested and expected to fail:

1. **URL Redirection Issues** - Session management and routing problems
2. **UI State Inconsistencies** - Page attribute mismatches
3. **Business Logic Defects** - Cart and checkout validation issues
4. **Floating Point Precision** - Price calculation inaccuracies
5. **Access Control** - Authentication bypass scenarios

Detailed analysis available in `AdditionalDocumentation.pdf`.
