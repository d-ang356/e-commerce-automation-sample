import InnerProductPage from "../../src/pages/innerProductPage.js";
import LoginPage from "../../src/pages/loginPage.js";
import InventoryPage from "../../src/pages/inventoryPage.js";
import CartPage from "../../src/pages/cartPage.js";
import { standardUser } from "../fixtures/user_data.js";
import { productsInCartFixture } from "../fixtures/products_added_to_cart.js";

describe("SauceDemo Cart Page: Add Product From Cart Tests", () => {
  beforeEach(async () => {
    await allure.step("Perform login", async () => {
      await LoginPage.login(standardUser.username, standardUser.password);
    });
  });

  afterEach(async () => {
    await browser.reloadSession();
  });

  it("TC-015: should verify the cart quantity is increasing when adding products to cart", async () => {
    await allure.step(
      "Add the first product from Inventory page to cart",
      async () => {
        await InventoryPage.addToCartFromInventoryPage(0);
      }
    );

    await allure.step(
      "Add the second product from its inner page to cart",
      async () => {
        await InnerProductPage.addToCartFromInnerPage(1);
      }
    );

    await allure.step(
      "Verify that there are 2 products in cart visible from the Inner product page",
      async () => {
        await CartPage.verifyCartQuantity(2);
      }
    );

    await allure.step(
      "Verify that there are 2 products in cart visible from the Inventory page",
      async () => {
        await InnerProductPage.navigateToInventoryPage();
        await CartPage.verifyCartQuantity(2);
      }
    );
  });

  it("TC-016: should the cart contains the chosen products data as per inventory and inner pages", async () => {
    await allure.step(
      "Pick a random list of 5 product indexes to add to cart and add them to cart",
      async () => {
        await productsInCartFixture(5);
      }
    );

    await allure.step(
      "Verify each of the products data as per state values",
      async () => {
        await CartPage.navigateToCart();
        const allProductsInCart = CartPage.productDetailsInCart;
        const productsCount = await allProductsInCart.length;
        await CartPage.verifyCartQuantity(productsCount);
        for (let i = 0; i < productsCount; i++) {
          await CartPage.compareProductData(i);
        }
      }
    );
  });

  it("TC-017: should navigate the user back to the Inventory page when clicking on the 'Continue Shopping' button", async () => {
    await allure.step(
      "Pick a random list of 5 product indexes to add to cart and add them to cart",
      async () => {
        await productsInCartFixture(5);
      }
    );

    await allure.step(
      "Click in on the 'Continue Shopping' button and verify the navigation to the Inventory page",
      async () => {
        await CartPage.navigateToCart();
        await CartPage.continueShoppingBtn.click();
        await CartPage.verifyNavigationToInventoryPage();
      }
    );
  });

});
