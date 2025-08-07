import HamburgerMenu from "../components/HamburgerMenuComponent.js";
import InventoryItem from "../components/InventoryItemComponent.js";
import { CommonUtils } from "../utils/commonUtils.js";
import InnerProductPage from "./innerProductPage.js";
import { paths } from "../../tests/fixtures/paths.js";
const innerProductPath = `${paths.innerProductPage}.html`;
class InventoryPage {
  // Selectors

  get sortSelector() {
    return $("select.product_sort_container");
  }

  //Methods

  /**
   * Selects a sort option by its index from the sort dropdown menu.
   *
   * @param {number} index - Index of the sort option to select.
   * @returns {Promise<void>}
   */
  async selectSortOption(index) {
    let selector = this.sortSelector;
    await selector.selectByIndex(index);
  }
  /**
   * Verifies that the hamburger menu button is disabled and clickable.
   *
   * @returns {Promise<void>}
   */
  async verifyHamburgerMenuPresent() {
    let menu = HamburgerMenu.hamburgerMenuBtn;
    expect(menu).toBeDisabled;
    expect(menu).toBeClickable;
  }
  /**
   * Verifies whether the hamburger menu is closed based on the expected status.
   *
   * @param {boolean} status - Expected closed state of the menu (default: false).
   * @throws {TypeError} If the provided status is not a boolean.
   * @returns {Promise<void>}
   */
  async verifyHamburgerMenuClosed(status = false) {
    if (typeof status !== "boolean") {
      throw new TypeError(
        "Allowed values for 'status' are true or false (boolean)"
      );
    }

    let wrapperStatus = await HamburgerMenu.getWrapperStatus();
    expect(wrapperStatus).toEqual(String(status));
  }
  /**
   * Checks if the user is logged out by confirming menu button is hidden
   * and URL is reset to base URL.
   *
   * @returns {Promise<void>}
   */
  async verifyLoggedOutState() {
    await HamburgerMenu.hamburgerMenuBtn.waitForDisplayed({ reverse: true });
    let currentUrl = await browser.getUrl();
    let baseUrl = browser.options.baseUrl;
    expect(currentUrl).toEqual(baseUrl);
  }
  /**
   * Retrieves all product prices from the inventory and stores them in state.
   *
   * @returns {Promise<void>}
   */
  async storeProductsPricesInState() {
    const allElements = await InventoryItem.getAllProducts();
    const prices = [];
    for (let i = 0; i < allElements.length; i++) {
      let price = await (await InventoryItem.inventoryItemPrice(i)).getText();
      prices.push(price);
    }
    productsState.addProductPrices(prices);
  }
  /**
   * Retrieves all product names from the inventory and stores them in state.
   *
   * @returns {Promise<void>}
   */
  async storeProductsNamesInState() {
    const allElements = await InventoryItem.getAllProducts();
    const names = [];
    for (let i = 0; i < allElements.length; i++) {
      let name = await (await InventoryItem.inventoryItemName(i)).getText();
      names.push(name);
    }
    productsState.addProductNames(names);
  }
  /**
   * Verifies that prices are sorted correctly based on expected sort direction.
   *
   * @param {boolean} ascending - Sort order (default: true for ascending).
   * @returns {Promise<void>}
   */
  async verifyPriceSorting(ascending = true) {
    let allElements = await InventoryItem.getAllProducts();
    const prices = [];
    for (let i = 0; i < allElements.length; i++) {
      let price = await (await InventoryItem.inventoryItemPrice(i)).getText();
      prices.push(price);
    }
    const originalPricesOrder = productsState.get("originalPrices");
    const sortedOriginalPrices = CommonUtils.sortPrices(
      originalPricesOrder,
      ascending
    );
    expect(prices).toStrictEqual(sortedOriginalPrices);
  }
  /**
   * Verifies that product names are sorted correctly based on expected sort direction.
   *
   * @param {boolean} ascending - Sort order (default: true for ascending).
   * @returns {Promise<void>}
   */
  async verifyNameSorting(ascending = true) {
    let allElements = await InventoryItem.getAllProducts();
    const names = [];
    for (let i = 0; i < allElements.length; i++) {
      let name = await (await InventoryItem.inventoryItemName(i)).getText();
      names.push(name);
    }
    const originalNamesOrder = productsState.get("originalNames");
    const sortedOriginalNames = CommonUtils.sortNames(
      originalNamesOrder,
      ascending
    );
    expect(names).toStrictEqual(sortedOriginalNames);
  }
  /**
   * Fetches all data for a specific product by index and stores it in the state.
   *
   * @param {number} productIndex - Index of the product to retrieve.
   * @returns {Promise<void>}
   */
  async storeAllDataForProductInState(productIndex) {
    const [id, productData] =
      await InventoryItem.allProductDataByIndex(productIndex);
    productsState.addProduct(id, productData);
  }

  /**
   * Adds product in cart from the Inventory page based on the product's index
   * from the all products Array
   * @param {Number} productIndex
   */
  async addToCartFromInventoryPage(productIndex) {
    let currentUrl = await browser.getUrl();
    if (currentUrl.includes(innerProductPath)) {
      await InnerProductPage.navigateToInventoryPage();
    }
    await (
      await InventoryItem.inventoryItemAddToCartBtn(productIndex)
    ).waitForExist();
    await (
      await InventoryItem.inventoryItemAddToCartBtn(productIndex)
    ).waitForClickable();
    await this.storeAllDataForProductInState(productIndex);
    await (await InventoryItem.inventoryItemAddToCartBtn(productIndex)).click();
  }

  /**
   * Removes a product from cart from the Inventory page based on the product id, as stored in State.
   * @param {Number} productID
   */
  async removeFromCartFromInventoryPage(productID) {
    const storedProductData = productsState.getProduct(productID);
    const allProductsOnPage = await InventoryItem.getAllProducts();
    for (let i = 0; i < allProductsOnPage.length; i++) {
      let name = await (await InventoryItem.inventoryItemName(i)).getText();
      if (storedProductData.name === name) {
        (await InventoryItem.inventoryItemRemoveFromCartBtn(i)).click();
        await (
          await InventoryItem.inventoryItemAddToCartBtn(i)
        ).waitForDisplayed();
        productsState.removeProduct(productID);
        return productsState.storeRemovedProductID(productID);
      }
    }
    throw new Error(
      `No products on the card page matched Product with if '${productID}' and name '${storedProductData.name}'`
    );
  }
}
export default new InventoryPage();
