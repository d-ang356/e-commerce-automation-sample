import LoginPage from "../../src/pages/loginPage.js";
import CartPage from "../../src/pages/cartPage.js";
import { standardUser } from "../fixtures/user_data.js";
import { productsInCartFixture } from "../fixtures/products_added_to_cart.js";
import { incorrectCheckoutCases } from "../fixtures/invalid_checkout.js";
import CheckoutPage from "../../src/pages/checkoutPage.js";
import { CommonUtils } from "../../src/utils/commonUtils.js";

describe("SauceDemo: Checkout process Tests", () => {
  beforeEach(async () => {
    await allure.step("Perform login", async () => {
      await LoginPage.login(standardUser.username, standardUser.password);
    });
    await allure.step(
      "Add 3 random products to cart and proceed to checkout page",
      async () => {
        await productsInCartFixture(3);
        await CartPage.navigateToCart();
        await CartPage.checkoutBtn.click();
        await CheckoutPage.verifyUrlChange("step1");
      }
    );
  });

  afterEach(async () => {
    await browser.reloadSession();
  });

  it("TC-022: should show error on missing data on the customer information for the checkout process", async () => {
    for (const testCase of incorrectCheckoutCases) {
      await allure.step(
        `Checkout attempt: ${testCase.description}`,
        async () => {
          await CheckoutPage.typeDataInCheckoutForm(
            "firstName",
            testCase.customerInformation.firstName
          );
          await CheckoutPage.typeDataInCheckoutForm(
            "lastName",
            testCase.customerInformation.lastName
          );
          await CheckoutPage.typeDataInCheckoutForm(
            "zip",
            testCase.customerInformation.zip
          );
          await CheckoutPage.proceedToCheckoutSecondStep();
        }
      );

      await allure.step(
        `Verify error for: ${testCase.description}`,
        async () => {
          await CheckoutPage.verifyIncorrectCheckoutInformationData(
            testCase.expectedError
          );
        }
      );
    }
  });

  it("TC-023: should move back to the Cart page after clicking on 'Cancel'", async () => {
    await allure.step(
      "Click on the 'Cancel' button and verify the redirection to the Cart Page",
      async () => {
        await CheckoutPage.cancelBtn.click();
        await CheckoutPage.verifyUrlChange("cancelStepOne");
      }
    );
  });

  it("TC-024: should proceed to checkout step 2 and to completion of checkout", async () => {
    await allure.step(
      "Fill out the checkout information form with valid data (special symbols included) and move to step 2 of the checkout process",
      async () => {
        await CheckoutPage.typeDataInCheckoutForm(
          "firstName",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.typeDataInCheckoutForm(
          "lastName",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.typeDataInCheckoutForm(
          "zip",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.proceedToCheckoutSecondStep();
      }
    );

    await allure.step(
      "Verify the user is on step 2 of the checkout process",
      async () => {
        await CheckoutPage.verifyUrlChange("step2");
      }
    );

    await allure.step(
      "Verify the product data is the same as in state on step 2 of the Checkout process",
      async () => {
        await CheckoutPage.compareProductStatetoCheckoutData();
      }
    );

    await allure.step(
      "Verify the product data is the same as in state on step 2 of the Checkout process",
      async () => {
        await CheckoutPage.compareProductStatetoCheckoutData();
      }
    );

    await allure.step("Verify the summary information", async () => {
      await CheckoutPage.verifySummaryInfo();
    });

    await allure.step(
      "Finalize the checkout process and go back to inventory",
      async () => {
        await CheckoutPage.finishBtn.click();
        await CheckoutPage.verifyUrlChange("step3");
        await CheckoutPage.veirifyCheckoutCompleted();
        await CheckoutPage.backToProducts.click();
        await CheckoutPage.verifyUrlChange("home");
      }
    );
  });

  it("TC-025: should move back to the Inventory page after clicking on 'Cancel' on Step 2 of the checkout process", async () => {
    await allure.step(
      "Fill out the checkout information form with valid data (special symbols included) and move to step 2 of the checkout process",
      async () => {
        await CheckoutPage.typeDataInCheckoutForm(
          "firstName",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.typeDataInCheckoutForm(
          "lastName",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.typeDataInCheckoutForm(
          "zip",
          CommonUtils.getRandomString(10, true)
        );
        await CheckoutPage.proceedToCheckoutSecondStep();
      }
    );

    await allure.step(
      "Verify the user is on step 2 of the checkout process",
      async () => {
        await CheckoutPage.verifyUrlChange("step2");
      }
    );
    
    await allure.step(
      "Click on the 'Cancel' button and verify the redirection to the Inventory Page",
      async () => {
        await CheckoutPage.cancelBtn.click();
        await CheckoutPage.verifyUrlChange("cancelStepTwo");
      }
    );
  });

});
