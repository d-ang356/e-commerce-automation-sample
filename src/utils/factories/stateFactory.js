import { BaseStateManager } from "../state_management/baseStateManager.js";

class StateManagerFactory {
  constructor() {
    this.instances = new Map();
  }

  /**
   * Get or create a singleton instance of a state manager
   * @param {string} name - Name of the state manager
   * @param {Function} StateManagerClass - Class to instantiate
   * @returns {BaseStateManager} Singleton instance
   */
  getInstance(name, StateManagerClass = BaseStateManager) {
    if (!this.instances.has(name)) {
      this.instances.set(name, new StateManagerClass());
    }
    return this.instances.get(name);
  }

  /**
   * Initialize all state managers
   */
  initializeAll() {
    for (const [name, instance] of this.instances) {
      instance.initialize();
    }
  }

  /**
   * Reset all state managers to their initial state
   */
  resetAll() {
    for (const [name, instance] of this.instances) {
      instance.reset();
    }
  }
}

export const stateManagerFactory = new StateManagerFactory();

export { StateManagerFactory };
