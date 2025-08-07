import { CommonUtils } from "../utils/commonUtils.js";
import InventoryItem from "../components/InventoryItemComponent.js";
import { paths } from "../../tests/fixtures/paths.js";
const inventoryPath = `${paths.inventoryPage}.html`;
const innerPagePath = `${paths.innerProductPage}.html`;

class InnerProductPage {
  // Selectors

  get innerImg() {
    return $("img.inventory_details_img");
  }

  get innerName() {
    return $("div.inventory_details_name");
  }

  get innerDescription() {
    return $("div.inventory_details_desc");
  }

  get innerPrice() {
    return $("div.inventory_details_price");
  }

  get innerAddToCart() {
    return $("#add-to-cart");
  }

  get innerRemoveFromCart() {
    return $("#remove");
  }

  get backToProducts() {
    return $("#back-to-products");
  }

  //Methods

  /**
   * Compares the product data extracted from the inner product page with the previously stored state.
   *
   * Retrieves product details using DOM elements and validates them against stored product data
   * using a strict equality assertion.
   *
   * @returns {Promise<void>}
   */
  async compareProductDataToOuterPage() {
    const id = CommonUtils.getQueryParameterFromUrl(await browser.getUrl());
    const productData = {
      id: id,
      price: await this.innerPrice.getText(),
      description: await this.innerDescription.getText(),
      name: await this.innerName.getText(),
      imageSrc: await this.innerImg.getAttribute("src"),
      innerPageUrlQueryParam: `?id=${id}`,
    };
    const storedProductData = productsState.getProduct(id);
    expect(productData).toStrictEqual(storedProductData);
  }
  /**
   * Extracts product data from the inner page and adds it to the product state.
   *
   * @returns {Promise<void>}
   */
  async addProductToStateFromInnerPage() {
    const id = CommonUtils.getQueryParameterFromUrl(await browser.getUrl());
    const productData = {
      id: id,
      price: await this.innerPrice.getText(),
      description: await this.innerDescription.getText(),
      name: await this.innerName.getText(),
      imageSrc: await this.innerImg.getAttribute("src"),
      innerPageUrlQueryParam: `?id=${id}`,
    };
    productsState.addProduct(id, productData);
  }
  /**
   * Navigates to the inner product page by clicking the title URL element.
   *
   * Uses different click strategies based on the browser to ensure compatibility.
   *
   * @param {number} productIndex - Index of the product in the inventory list.
   * @returns {Promise<void>}
   */
  async navigateToInnerPage(productIndex) {
    const browserName = browser.capabilities.browserName;
    const linkToInnerPage =
      await InventoryItem.inventoryItemInnerURLByTitleUrl(productIndex);
    await linkToInnerPage.waitForDisplayed();
    await linkToInnerPage.waitForClickable();
    await linkToInnerPage.moveTo();
    if (browserName === "firefox") {
      await browser.execute((element) => element.click(), linkToInnerPage);
    } else {
      await linkToInnerPage.click();
    }
  }
  /**
   * Verifies the message displayed on a "Not Found" page.
   *
   * Navigates to a custom path and validates whether the expected error message appears.
   *
   * @param {string} path - Relative URL path to visit.
   * @param {string} expectedMessage - Expected text content of the error message.
   * @returns {Promise<void>}
   */
  async verifyNotFoundPageMessage(path, expectedMessage) {
    await browser.url(`/${path}`);
    const messageExists = await this.innerName.isExisting();
    if (!messageExists) {
      await expect(this.innerName).toExist();
    } else {
      const message = await this.innerName.getText();
      expect(message).toEqual(expectedMessage);
    }
  }
  /**
   * Verifies that price and add-to-cart elements are absent on a "Not Found" page.
   *
   * @param {string} path - Relative URL path to check.
   * @returns {Promise<void>}
   */
  async verifyNotFoundPageStructure(path) {
    await browser.url(`/${path}`);
    const priceDetected = await this.innerPrice.isExisting();
    const addToCartDetected = await this.innerAddToCart.isExisting();
    expect([priceDetected, addToCartDetected]).toStrictEqual([false, false]);
  }
  /**
   * Adds a product to cart from its inner detail page.
   *
   * Navigates to the inner page if needed, waits for relevant elements,
   * updates the state, and performs the click action.
   *
   * @param {number} productIndex - Index of the product to add.
   * @returns {Promise<void>}
   */
  async addToCartFromInnerPage(productIndex) {
    let currentUrl = await browser.getUrl();
    if (currentUrl.includes(inventoryPath)) {
      await this.navigateToInnerPage(productIndex);
    }
    await this.innerAddToCart.waitForDisplayed();
    await this.innerAddToCart.waitForClickable();
    await this.addProductToStateFromInnerPage();
    await this.innerAddToCart.click();
  }
  /**
   * Navigates back to the inventory listing page from a product detail view.
   *
   * Ensures the URL contains the inventory path after clicking the navigation element.
   *
   * @returns {Promise<void>}
   */
  async navigateToInventoryPage() {
    await this.backToProducts.click();
    let currentUrl = await browser.getUrl();
    expect(currentUrl).toContain(inventoryPath);
  }

  /**
   * Removes a product from cart from the Inner page based on the product id, as stored in State.
   * @param {Number} productID
   */
  async removeFromCartFromInventoryPage(productID) {
    const storedProductData = productsState.getProduct(productID);
    await browser.url(`/${innerPagePath}?id=${storedProductData.id}`);
    await this.innerRemoveFromCart.click();
    await this.innerAddToCart.waitForDisplayed();
    productsState.removeProduct(productID);
    productsState.storeRemovedProductID(productID);
  }
}

export default new InnerProductPage();
