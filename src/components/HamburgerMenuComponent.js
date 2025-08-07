class HamburgerMenu {
  // Selectors

  get hamburgerMenuBtn() {
    return $("#react-burger-menu-btn");
  }

  get hamburgerMenuWrapper() {
    return $("div.bm-menu-wrap");
  }

  get hamburgerMenuCloseBtn() {
    return $("#react-burger-cross-btn");
  }

  get allItemsOption() {
    return $("#inventory_sidebar_link");
  }

  get aboutOption() {
    return $("#about_sidebar_link");
  }

  get logOutOption() {
    return $("#logout_sidebar_link");
  }

  get resetAppStateOption() {
    return $("#reset_sidebar_link");
  }
  // Methods

  /**
   * Checks if the hamburger menu is with open or closed status
   * @returns {String} the status value of the hamburger menu
   */
  async getWrapperStatus() {
    return await this.hamburgerMenuWrapper.getAttribute("aria-hidden");
  }

  /**
   * Method to open the Hamburger menu
   */
  async openMenu() {
    await this.hamburgerMenuBtn.waitForClickable();
    await this.hamburgerMenuBtn.click();
    await this.hamburgerMenuWrapper.waitForDisplayed();
  }

  /**
   * Method to close the hamburger menu
   * @returns {Promise<void>} Resolves when the menu is successfully closed or if it was already closed.
   */
  async closeMenu() {
    const isMenuOpen = await this.hamburgerMenuWrapper.isDisplayed();
    if (!isMenuOpen) return;
    await this.hamburgerMenuCloseBtn.waitForExist({ timeout: 5000 });
    await this.hamburgerMenuCloseBtn.waitForDisplayed({ timeout: 5000 });
    await this.hamburgerMenuCloseBtn.waitForClickable({ timeout: 5000 });
    await this.hamburgerMenuCloseBtn.click();
    await this.hamburgerMenuWrapper.waitForDisplayed({ reverse: true });
  }

  /**
   * Method to perform logout
   */
  async performLogout() {
    await this.openMenu();
    await this.logOutOption.waitForClickable();
    await this.logOutOption.click();
  }
}

export default new HamburgerMenu();
