import { nonLoggedErrorInternalPages } from "../../tests/fixtures/invalid_login.js";
import { paths } from "../../tests/fixtures/paths.js";
const inventoryPath = `${paths.inventoryPage}.html`;
class LoginPage {
  // Selectors
  get usernameInput() {
    return $("#user-name");
  }
  get passwordInput() {
    return $("#password");
  }
  get loginButton() {
    return $("#login-button");
  }
  get errorMessage() {
    return $(".error-message-container");
  }

  // Methods

  /**
   * Logs in using provided credentials.
   *
   * Navigates to the login page, enters the username and password,
   * and clicks the login button.
   *
   * @param {string} username - The user's username.
   * @param {string} password - The user's password.
   * @returns {Promise<void>}
   */
  async login(username, password) {
    await browser.url("/");
    await this.usernameInput.setValue(username);
    await this.passwordInput.setValue(password);
    await this.loginButton.click();
  }
  /**
   * Verifies that login was successful by checking the URL.
   *
   * Confirms redirection to the inventory page after login.
   *
   * @returns {Promise<void>}
   */
  async verifySuccessfulLogin() {
    let currentUrl = await browser.getUrl();
    await expect(currentUrl).toContain(inventoryPath);
  }
  /**
   * Validates the appearance and content of the login error message.
   *
   * Used for checking failed login attempts with expected error messaging.
   *
   * @param {string} error_msg - Expected error message content.
   * @returns {Promise<void>}
   */
  async verifyInvalidLoginError(error_msg) {
    await expect(this.errorMessage).toBeDisplayed();
    let errorText = await this.errorMessage.getText();
    await expect(errorText).toEqual(error_msg);
  }
  /**
   * Verifies that accessing the login page while already logged in
   * does not redirect to the base URL.
   *
   * Validates prevention of re-login behavior when session is active.
   *
   * @returns {Promise<void>}
   */
  async verifyInabilityToLoginWhenLoggedIn() {
    await browser.url("/");
    let currentUrl = await browser.getUrl();
    let baseUrl = browser.options.baseUrl;
    expect(currentUrl).not.toEqual(baseUrl);
  }
  /**
   * Navigates to a restricted internal page as a non-logged-in user.
   *
   * Constructs a URL path based on page type and optional query parameter.
   *
   * @param {string} path - Base path of the page.
   * @param {string|number} [query_param_index=""] - Optional product ID for query param.
   * @returns {Promise<void>}
   */
  async navigateToInternalPageNonLoggedUser(path, query_param_index = "") {
    const extension = nonLoggedErrorInternalPages.urlExtension;
    let finalPath = `/${path}${extension}`;
    if (query_param_index !== "" && query_param_index) {
      finalPath = `${finalPath}?id=${query_param_index}`;
    }
    await browser.url(finalPath);
  }
}

export default new LoginPage();
