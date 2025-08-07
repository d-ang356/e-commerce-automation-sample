import HamburgerMenu from "../../src/components/HamburgerMenuComponent.js";
import InnerProductPage from "../../src/pages/innerProductPage.js";
import InventoryPage from "../../src/pages/inventoryPage.js";
import LoginPage from "../../src/pages/loginPage.js";
import { standardUser } from "../fixtures/user_data.js";

describe("SauceDemo Inventory Pages, Product Inner Pages and Hamburger Menu Tests", () => {
  beforeEach(async () => {
    await allure.step("Perform login", async () => {
      await LoginPage.login(standardUser.username, standardUser.password);
    });
  });
  
  afterEach(async () => {
    await browser.reloadSession();
  });

  it("TC-006: should verify the hamburger menu is present and can be opened and closed", async () => {
    await allure.step("Verify the hamburger menu is present", async () => {
      await InventoryPage.verifyHamburgerMenuPresent();
    });

    await allure.step(
      "Click the hamburger menu and verify it is opened",
      async () => {
        await HamburgerMenu.openMenu();
        await InventoryPage.verifyHamburgerMenuClosed(false);
      }
    );

    await allure.step(
      "Close the hamburger menu and verify it is closed",
      async () => {
        await HamburgerMenu.closeMenu();
        await InventoryPage.verifyHamburgerMenuClosed(true);
      }
    );
  });

  it("TC-007: should log out a logged in user", async () => {
    await allure.step(
      "Open the hamburger menu and perform log out",
      async () => {
        await HamburgerMenu.performLogout();
      }
    );

    await allure.step("Verify the user is logged out", async () => {
      await InventoryPage.verifyLoggedOutState();
    });
  });

  it("TC-008: should check prices sorting in ascending order", async () => {
    await allure.step(
      "Store current prices in state",
      async () => {
        await InventoryPage.storeProductsPricesInState();
      }
    );

    await allure.step(
      "Sort prices ascending",
      async () => {
        await InventoryPage.selectSortOption(2);
      }
    );

    await allure.step("Assert prices are sorted in ascending order", async () => {
      await InventoryPage.verifyPriceSorting(true);
    });
  });

  it("TC-009: should check prices sorting in descending order", async () => {
    await allure.step(
      "Store current prices in state",
      async () => {
        await InventoryPage.storeProductsPricesInState();
      }
    );

    await allure.step(
      "Sort prices descending",
      async () => {
        await InventoryPage.selectSortOption(3);
      }
    );

    await allure.step("Assert prices are sorted in descending order", async () => {
      await InventoryPage.verifyPriceSorting(false);
    });
  });

  it("TC-010: should check product names sorting in ascending order", async () => {
    await allure.step(
      "Store current product names in state",
      async () => {
        await InventoryPage.storeProductsNamesInState();
      }
    );

    await allure.step(
      "Sort names ascending",
      async () => {
        await InventoryPage.selectSortOption(0);
      }
    );

    await allure.step("Assert names are sorted in ascending order", async () => {
      await InventoryPage.verifyNameSorting(true);
    });
  });

   it("TC-011: should check product names sorting in descending order", async () => {
    await allure.step(
      "Store current product names in state",
      async () => {
        await InventoryPage.storeProductsNamesInState();
      }
    );

    await allure.step(
      "Sort names descending",
      async () => {
        await InventoryPage.selectSortOption(1);
      }
    );

    await allure.step("Assert names are sorted in descending order", async () => {
      await InventoryPage.verifyNameSorting(false);
    });
  });

  it("TC-012: should check the same data is available for product in its inner page", async () => {
    await allure.step(
      "Store the first product data in state",
      async () => {
        await InventoryPage.storeAllDataForProductInState(0);
      }
    );

    await allure.step(
      "Navigate to the first product's inner page",
      async () => {
        await InnerProductPage.navigateToInnerPage(0)
      }
    );

    await allure.step("Assert product data on the inner page for the first product is equal to the value in state", async () => {
      await InnerProductPage.compareProductDataToOuterPage();
    });
  });

});
