import { CommonUtils } from "../utils/commonUtils.js";
import InnerProductPage from "./innerProductPage.js";
import InventoryPage from "./inventoryPage.js";
import { paths } from "../../tests/fixtures/paths.js";
const cartPagePath = `${paths.cartPage}.html`;
const inventoryPagePath = `${paths.inventoryPage}.html`;

class CartPage {
  // Selectors
  get shoppingCartQuantityBadge() {
    return $("span.shopping_cart_badge");
  }

  get shoppingCartLink() {
    return $("#shopping_cart_container");
  }

  get productDetailsInCart() {
    return $$(".cart_item");
  }

  get continueShoppingBtn() {
    return $("#continue-shopping");
  }

  get checkoutBtn() {
    return $("#checkout");
  }
  //Methods

  /**
   * Retrieves the section that contains all the information about products in cart. Used in all of the below methods to get additional data.
   * @param {number} index - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the cart item element holding the details of the targeted by index product.
   */
  async productInCartByIndex(index) {
    let products = this.productDetailsInCart;
    return products[index].$(".cart_item_label");
  }

  /**
   * Retrieves the name of the product in cart
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the element holding the name of the targeted by index product.
   */
  async getProductName(productIndex) {
    return (await this.productInCartByIndex(productIndex)).$(
      ".inventory_item_name"
    );
  }

  /**
   * Retrieves the description of the product in cart
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the element holding the description of the targeted by index product.
   */
  async getProductDescription(productIndex) {
    return (await this.productInCartByIndex(productIndex)).$(
      ".inventory_item_desc"
    );
  }

  /**
   * Retrieves the price of the product in cart
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the element holding the price of the targeted by index product.
   */
  async getProductPrice(productIndex) {
    return (await this.productInCartByIndex(productIndex)).$(
      ".inventory_item_price"
    );
  }

  /**
   * Retrieves the remove from cart button of the product in cart
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the element holding the remove from cart button of the targeted by index product.
   */
  async getRemoveProductBtn(productIndex) {
    return (await this.productInCartByIndex(productIndex)).$("[id^=remove-]");
  }

  /**
   * Retrieves the inner url of the product in cart
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<WebElement>} A promise that resolves to the element holding the inner url of the targeted by index product.
   */
  async getInnerUrl(productIndex) {
    return (await this.productInCartByIndex(productIndex)).$(
      "[id$='_title_link']"
    );
  }

  /**
   * Retrieves all the product details for the targeted by index product and stores them in an object.
   * @param {number} productIndex - Index of the product in cart based on the all products elements array.
   * @returns {Promise<[Number, Object]>} A promise that resolves to a tuple containing the id of the product and its product details stored in an object.
   */
  async getProductDetails(productIndex) {
    const productUrlElement = await this.getInnerUrl(productIndex);
    const idAttr = await productUrlElement.getAttribute("id");
    const productId = CommonUtils.extractNumber(idAttr);

    const price = await (await this.getProductPrice(productIndex)).getText();
    const description = await (
      await this.getProductDescription(productIndex)
    ).getText();
    const name = await (await this.getProductName(productIndex)).getText();

    const productData = {
      id: productId,
      price,
      description,
      name,
      innerPageUrlQueryParam: `?id=${productId}`,
    };

    return [productId, productData];
  }
  /**
   * Verifies the cart contains the expected amount of products.
   * @param {Number} expectedQuantity 
   */
  async verifyCartQuantity(expectedQuantity) {
    const actualQuantity = await this.shoppingCartQuantityBadge.getText();
    expect(Number(actualQuantity)).toEqual(expectedQuantity);
  }

  /**
   * Method to add random products to cart based on their indexes from the all products in cart array.
   * Based on the odd or even order in the Array the product will be added to cart from the Inner or Inventory pages.
   * @param {Array<Number>} productIndexes - Array holding the indexes chosen for adding to cart.
   */
  async addToCartRandomProducts(productIndexes) {
    for (let i = 0; i < productIndexes.length; i++) {
      i % 2 == 0
        ? await InnerProductPage.addToCartFromInnerPage(productIndexes[i])
        : await InventoryPage.addToCartFromInventoryPage(productIndexes[i]);
    }
  }

  /**
   * Navigates to the shopping cart page
   */
  async navigateToCart() {
    await this.shoppingCartLink.click();
  }

  /**
   * Compares a product's info from State to the actual data in the Cart page
   * @param {Number} productIndex - The index of the product so that it could be grabbed from the Array of all products.
   */
  async compareProductData(productIndex) {
    const [id, productData] = await this.getProductDetails(productIndex);
    const storedProductData = productsState.getProduct(id);
    if (!storedProductData) {
        throw new Error(`No stored product data found for product ID: ${id}`);
    }
    for (let key in storedProductData) {
      if (key == "imageSrc") {
        continue;
      } else {
        expect(productData[key]).toStrictEqual(storedProductData[key]);
      }
    }
  }
  /**
   * Stores all details per product in an object.
   * @returns {Promise<Object>} The object with all the details of a product per product found in the cart page.
   */
  async allProductDataInCart() {
    const products = this.productDetailsInCart;
    const allProductData = {};
    for (let i = 0; i < (await products.length); i++) {
      const [id, productData] = await this.getProductDetails(i);
      allProductData[id] = productData;
    }
    return allProductData;
  }

  /**
   * Checks if a product is in cart
   * @param {Number} productId - The ido of the product.
   * @param {Boolean} isProductPresent - If true the method will assert that the product is in Cart.
   */
  async productInCart(productId, isProductPresent) {
    const currentUrl = await browser.getUrl();
    if (!currentUrl.includes(cartPagePath)) {
      await this.navigateToCart();
    }
    const allProductsInCart = await this.allProductDataInCart();
    const targetProduct = allProductsInCart[productId] ?? null;
    isProductPresent
      ? expect(targetProduct).not.toBe(null)
      : expect(targetProduct).toBe(null);
  }

  /**
   * Removes a product from cart from the Cart page based on the product id, as stored in State.
   * @param {Number} productID
   */
  async removeFromCartFromCartPage(productID) {
    const storedProductData = productsState.getProduct(productID);
    const allProductsOnPage = this.productDetailsInCart;
    const initialCount = await (allProductsOnPage).length;
    for (let i = 0; i < (await allProductsOnPage.length); i++) {
      let name = await (await this.getProductName(i)).getText();
      if (storedProductData.name === name) {
        const removeBtn = await this.getRemoveProductBtn(i);
        await removeBtn.click();
         await browser.waitUntil(
        async () => {
          const currentCount = await (this.productDetailsInCart).length;
          return currentCount === initialCount - 1 || currentCount === 0;
        },
        {
          timeout: 5000,
          timeoutMsg: `Cart didn’t drop from ${initialCount} items after removing ${productID}`
        }
      );
        await this.productInCart(productID, false);
        return productsState.removeProduct(productID);
      }
    }
    throw new Error(
      `No products on the card page matched Product with if '${productID}' and name '${storedProductData.name}'`
    );
  }

  /**
   * Verifies that the user is successfully redirected to the Inventory page from Cart
   */
  async verifyNavigationToInventoryPage() {
    const current_url = await browser.getUrl();
    expect(current_url.includes(inventoryPagePath)).toBe(true);
  }

  /**
   * Verifies the Cart page has no products at all
   */
  async verifyCartPageEmpty() {
    const allProducts = await (this.productDetailsInCart).length;
    expect(allProducts).toEqual(0);
  }

  /**
   * Verifies that the Checkout Button is not clickable when the Cart is empty
   */
  async verifyCheckoutBtnInactive() {
    const checkoutBtn = this.checkoutBtn;
    const isClickable = await checkoutBtn.isClickable();
    expect(isClickable).toBe(false);
  }

}

export default new CartPage();
