export class BaseStateManager {
  constructor() {
    if (this.constructor === BaseStateManager) {
      throw new Error(
        "BaseStateManager is an abstract class and cannot be instantiated directly."
      );
    }
    this.state = {};
    this.browserScope = this.getBrowserScope();
  }

  /**
   * Get unique browser/worker scope identifier
   * @returns {string} Browser scope identifier
   */
  getBrowserScope() {
    let browserName = "unknown";
    let workerId = "main";

    try {
      if (typeof browser !== "undefined" && browser.capabilities) {
        browserName = browser.capabilities.browserName || "unknown";
      }

      if (process.env.WDIO_WORKER_ID) {
        workerId = `worker-${process.env.WDIO_WORKER_ID}`;
      } else if (process.pid) {
        workerId = `pid-${process.pid}`;
      }
    } catch (error) {
      console.warn(
        "Could not determine browser scope, using fallback with default values for browserName and workerId"
      );
    }

    const scope = `${browserName}-${workerId}`;
    console.log(`${this.constructor.name} initialized with scope: ${scope}`);
    return scope;
  }

  /**
   * Get scoped key path for browser isolation
   * @param {string} keyPath - Original key path
   * @returns {string} Scoped key path
   */
  getScopedKeyPath(keyPath) {
    return `browsers.${this.browserScope}.${keyPath}`;
  }

  /**
   * Initialize the state manager with initial data
   * @returns {BaseStateManager} This instance for chaining
   */
  initialize() {
    this.setInternal(`browsers.${this.browserScope}`, {});
    return this;
  }

  /**
   * Internal set method that bypasses scoping (for framework use)
   * @param {string} keyPath - Key path
   * @param {*} value - Value to set
   * @returns {BaseStateManager} This instance for chaining
   */
  setInternal(keyPath, value) {
    if (!keyPath) {
      throw new Error("Key path is required");
    }

    const keys = keyPath.split(".");
    let current = this.state;
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (current[key] === undefined || current[key] === null) {
        current[key] = {};
      }
      current = current[key];
    }
    current[keys[keys.length - 1]] = value;
    return this;
  }

  /**
   * Internal get method that bypasses scoping (for framework use)
   * @param {string} keyPath - Key path
   * @returns {*} The value at the key path
   */
  getInternal(keyPath) {
    if (!keyPath) return this.state;

    const keys = keyPath.split(".");
    let current = this.state;

    for (const key of keys) {
      if (current === null || current === undefined) {
        return undefined;
      }
      current = current[key];
    }

    return current;
  }

  /**
   * Get a value from state by key path (supports nested objects)
   * @param {string} keyPath - Key path (e.g., 'user.name' or 'products.0.price')
   * @returns {*} The value at the key path
   */
  get(keyPath) {
    if (!keyPath) {
      return this.getInternal(`browsers.${this.browserScope}`) || {};
    }
    return this.getInternal(this.getScopedKeyPath(keyPath));
  }

  /**
   * Set a value in state by key path (auto-creates nested structure)
   * @param {string} keyPath - Key path
   * @param {*} value - Value to set
   * @returns {BaseStateManager} This instance for chaining
   */
  set(keyPath, value) {
    if (!keyPath) {
      throw new Error("Key path is required");
    }
    this.setInternal(this.getScopedKeyPath(keyPath), value);
    return this;
  }

  /**
   * Update a value in state (merges objects, replaces primitives)
   * @param {string} keyPath - Key path
   * @param {*} value - Value to update with
   * @returns {BaseStateManager} This instance for chaining
   */
  update(keyPath, value) {
    const currentValue = this.get(keyPath);

    if (
      typeof currentValue === "object" &&
      currentValue !== null &&
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(currentValue) &&
      !Array.isArray(value)
    ) {
      this.set(keyPath, { ...currentValue, ...value });
    } else {
      this.set(keyPath, value);
    }

    return this;
  }

  /**
   * Delete a key from state
   * @param {string} keyPath - Key path to delete
   * @returns {BaseStateManager} This instance for chaining
   */
  delete(keyPath) {
    if (!keyPath) return this;

    const scopedKeyPath = this.getScopedKeyPath(keyPath);
    const keys = scopedKeyPath.split(".");
    let current = this.state;
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (current[key] === undefined || current[key] === null) {
        return this;
      }
      current = current[key];
    }
    delete current[keys[keys.length - 1]];
    return this;
  }

  /**
   * Check if a key exists in state
   * @param {string} keyPath - Key path to check
   * @returns {boolean} True if key exists in current browser scope
   */
  has(keyPath) {
    return this.get(keyPath) !== undefined;
  }

  /**
   * Get all keys at the root level of current browser scope
   * @returns {string[]} Array of root keys
   */
  keys() {
    const scopedData = this.getInternal(`browsers.${this.browserScope}`) || {};
    return Object.keys(scopedData);
  }

  /**
   * Get all data for current browser scope (returns a copy)
   * @returns {Object} Copy of current browser scope data
   */
  getAll() {
    const scopedData = this.getInternal(`browsers.${this.browserScope}`);
    return scopedData ? JSON.parse(JSON.stringify(scopedData)) : {};
  }

  /**
   * Reset current browser scope to initial values
   * @returns {BaseStateManager} This instance for chaining
   */
  reset() {
    this.setInternal(`browsers.${this.browserScope}`, {});
    return this;
  }
}
