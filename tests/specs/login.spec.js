import LoginPage from "../../src/pages/loginPage.js";
import { standardUser, lockedOutUser } from "../fixtures/user_data.js";
import { paths } from "../../tests/fixtures/paths.js";
const inventoryPath = `${paths.inventoryPage}.html`;

import {
  incorrectLoginCases,
  nonLoggedErrorInternalPages,
} from "../fixtures/invalid_login.js";

describe("SauceDemo Login Page Tests", () => {
  afterEach(async () => {
    await browser.reloadSession();
  });
  it("TC-001: should login a standard user with valid credentials", async () => {
    await allure.step(
      "Enter login credentials and click on login button",
      async () => {
        await LoginPage.login(standardUser.username, standardUser.password);
      }
    );

    await allure.step("Verify successful login", async () => {
      await LoginPage.verifySuccessfulLogin();
    });
  });

  it("TC-002: should show error on invalid login", async () => {
    for (const testCase of incorrectLoginCases) {
      await allure.step(`Login attempt: ${testCase.description}`, async () => {
        await LoginPage.login(
          testCase.credentials.username,
          testCase.credentials.password
        );
      });

      await allure.step(
        `Verify error for: ${testCase.description}`,
        async () => {
          await LoginPage.verifyInvalidLoginError(testCase.expectedError);
        }
      );
    }
  });

  it("TC-003: should prevent a locked out user with valid credentials to login", async () => {
    await allure.step(
      "Enter login credentials and click on login button",
      async () => {
        await LoginPage.login(lockedOutUser.username, lockedOutUser.password);
      }
    );

    await allure.step(
      "Verify the error message that the user is locked out and cannot login",
      async () => {
        await LoginPage.verifyInvalidLoginError(
          lockedOutUser.expectedLockedOutError
        );
      }
    );
  });

  it("TC-004: should not allow another user to login when a user is currently logged in", async () => {
    await allure.step(
      "Enter login credentials and click on login button",
      async () => {
        await LoginPage.login(standardUser.username, standardUser.password);
      }
    );

    await allure.step("Verify successful login", async () => {
      let current_url = await browser.getUrl();
      await expect(current_url).toContain(inventoryPath);
    });

    await allure.step(
      "Verify login screen is not accessible for logged in user",
      async () => {
        await LoginPage.verifyInabilityToLoginWhenLoggedIn();
      }
    );
  });

  it("TC-005: should encounter an error when user is trying to access internal pages without being logged in", async () => {
    for (const [
      index,
      testCase,
    ] of nonLoggedErrorInternalPages.urls.entries()) {
      await allure.step(
        `Navigate with a non-logged user to the "${testCase}" page`,
        async () => {
          if (index === nonLoggedErrorInternalPages.urls.length - 1) {
            await LoginPage.navigateToInternalPageNonLoggedUser(
              testCase,
              nonLoggedErrorInternalPages.defaultQueryParamIndex
            );
          } else {
            await LoginPage.navigateToInternalPageNonLoggedUser(`${testCase}`);
          }
        }
      );

      await allure.step(
        `Verify the error message that the user must be logged in to see the "${testCase}" page`,
        async () => {
          await LoginPage.verifyInvalidLoginError(
            nonLoggedErrorInternalPages.errorMessage(testCase)
          );
        }
      );
    }
  });
});
