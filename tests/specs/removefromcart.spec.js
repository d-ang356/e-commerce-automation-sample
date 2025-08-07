import LoginPage from "../../src/pages/loginPage.js";
import InventoryPage from "../../src/pages/inventoryPage.js";
import CartPage from "../../src/pages/cartPage.js";
import { standardUser } from "../fixtures/user_data.js";
import { productsInCartFixture } from "../fixtures/products_added_to_cart.js";
import InnerProductPage from "../../src/pages/innerProductPage.js";

describe("SauceDemo Cart Page: Remove Product From Cart Tests", () => {
  beforeEach(async () => {
    await allure.step("Perform login", async () => {
      await LoginPage.login(standardUser.username, standardUser.password);
    });
    await allure.step("Add 2 random products to cart", async () => {
      await productsInCartFixture(2);
    });
  });

  afterEach(async () => {
    await browser.reloadSession();
  });

  it("TC-018: should verify the cart quantity is decreasing when removing products from cart from Inventory screen", async () => {
    await allure.step("Verify that there are 2 products in cart", async () => {
      await CartPage.verifyCartQuantity(2);
    });

    await allure.step(
      "Remove first added to cart product from the Inventory page",
      async () => {
        const stateData = productsState.getProductsArray();
        await InventoryPage.removeFromCartFromInventoryPage(stateData[0].id);
      }
    );

    await allure.step("Verify that there is 1 product in cart", async () => {
      await CartPage.verifyCartQuantity(1);
    });

    await allure.step(
      "Verify the product is not present on Cart page",
      async () => {
        const removedProductId = Array.from(productsState.get("removedIDs"))[0];
        await CartPage.navigateToCart();
        await CartPage.productInCart(removedProductId, false);
      }
    );
  });

  it("TC-019: should verify the cart quantity is decreasing when removing products from cart from a product's inner page", async () => {
    await allure.step("Verify that there are 2 products in cart", async () => {
      await CartPage.verifyCartQuantity(2);
    });

    await allure.step(
      "Remove second added to cart product from its respective inner page",
      async () => {
        const stateData = productsState.getProductsArray();
        await InnerProductPage.removeFromCartFromInventoryPage(stateData[1].id);
      }
    );

    await allure.step("Verify that there is 1 product in cart", async () => {
      await CartPage.verifyCartQuantity(1);
    });

    await allure.step(
      "Verify the product is not present on Cart page",
      async () => {
        const removedProductId = Array.from(productsState.get("removedIDs"))[0];
        await CartPage.navigateToCart();
        await CartPage.productInCart(removedProductId, false);
      }
    );
  });

  it("TC-020: should verify the cart quantity is decreasing when removing products from the Cart page", async () => {
    await allure.step(
      "Verify that there are 2 products in cart and go to Cart page",
      async () => {
        await CartPage.verifyCartQuantity(2);
        await CartPage.navigateToCart();
      }
    );

    await allure.step(
      "Remove second added to cart product from the Cart page and verify it is not present anymore",
      async () => {
        const stateData = productsState.getProductsArray();
        await CartPage.removeFromCartFromCartPage(stateData[1].id);
      }
    );

    await allure.step("Verify that there is 1 product in cart", async () => {
      await CartPage.verifyCartQuantity(1);
    });
  });

  it("TC-021: should verify the user cannot proceed to Checkout when the Cart is empty", async () => {
    await allure.step(
      "Verify that there are 2 products in cart and go to Cart page",
      async () => {
        await CartPage.verifyCartQuantity(2);
        await CartPage.navigateToCart();
      }
    );

    await allure.step(
      "Remove all products from the Cart page and verify the cart is empty",
      async () => {
        const stateData = productsState.getProductsArray();
        for (let product of stateData){
          await CartPage.removeFromCartFromCartPage(product.id);
        }
        await CartPage.verifyCartPageEmpty();
      }
    );

    await allure.step("Verify that the Checkout button is not clickable on an empty cart", async () => {
      await CartPage.verifyCheckoutBtnInactive();
    });
  });
});
