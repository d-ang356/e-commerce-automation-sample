import { CommonUtils } from "../utils/commonUtils.js";
class InventoryItem {
  // Selectors

  get allInventoryItems() {
    return $$(".inventory_item");
  }
  // Methods
  /**
   * Retrieves the list of all inventory items.
   *
   * @returns {Promise<Array>} An array containing all inventory item elements.
   */
  async getAllProducts() {
    return this.allInventoryItems;
  }
  /**
   * Fetches a specific inventory item element by its index.
   *
   * @param {number} index - The index of the inventory item.
   * @returns {Promise<Element>} The inventory item element at the given index.
   */
  async inventoryItemByIndex(index) {
    let inventories = this.allInventoryItems;
    return inventories[index];
  }
  /**
   * Retrieves the image element of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The image element within the inventory item.
   */
  async inventoryItemImage(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      "img.inventory_item_img"
    );
  }
  /**
   * Retrieves the name element of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The name element of the inventory item.
   */
  async inventoryItemName(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      ".inventory_item_name"
    );
  }
  /**
   * Retrieves the description element of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The description element of the inventory item.
   */
  async inventoryItemDescription(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      ".inventory_item_desc"
    );
  }
  /**
   * Retrieves the price element of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The price element of the inventory item.
   */
  async inventoryItemPrice(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      ".inventory_item_price"
    );
  }
  /**
   * Retrieves the "Add to Cart" button element for the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The "Add to Cart" button element.
   */
  async inventoryItemAddToCartBtn(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      "button[id^='add-to-cart-']"
    );
  }
  /**
   * Retrieves the "Remove from Cart" button element for the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The "Remove from Cart" button element.
   */
  async inventoryItemRemoveFromCartBtn(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      "button[id^='remove-']"
    );
  }
  /**
   * Retrieves the internal URL link element via the image area of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The image link element of the inventory item.
   */
  async inventoryItemInnerURLByImgUrl(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      "[id$='_img_link']"
    );
  }
  /**
   * Retrieves the internal URL link element via the title area of the inventory item.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<Element>} The title link element of the inventory item.
   */
  async inventoryItemInnerURLByTitleUrl(parentIndex) {
    return (await this.inventoryItemByIndex(parentIndex)).$(
      "[id$='_title_link']"
    );
  }
  /**
   * Collects all relevant product data for a specific inventory item.
   *
   * Extracts product ID, name, description, price, image source, and query parameter for inner page navigation.
   *
   * @param {number} parentIndex - The index of the parent inventory item.
   * @returns {Promise<[number, Object]>} A tuple where the first item is the product ID,
   *   and the second item is a product data object containing name, description, price, imageSrc,
   *   and inner page URL query parameter.
   */
  async allProductDataByIndex(parentIndex) {
    const productUrlElement =
      await this.inventoryItemInnerURLByTitleUrl(parentIndex);
    const idAttr = await productUrlElement.getAttribute("id");
    const productId = CommonUtils.extractNumber(idAttr);

    const price = await (await this.inventoryItemPrice(parentIndex)).getText();
    const description = await (
      await this.inventoryItemDescription(parentIndex)
    ).getText();
    const name = await (await this.inventoryItemName(parentIndex)).getText();
    const imageSrc = await (
      await this.inventoryItemImage(parentIndex)
    ).getAttribute("src");

    const productData = {
      id: productId,
      price,
      description,
      name,
      imageSrc,
      innerPageUrlQueryParam: `?id=${productId}`,
    };

    return [productId, productData];
  }
}

export default new InventoryItem();
