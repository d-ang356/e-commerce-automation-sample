import { BaseStateManager } from "./baseStateManager.js";

export class ProductsState extends BaseStateManager {
  constructor() {
    super();
  }

  /**
   * Add a product to the state
   * @param {string} productId - Product ID
   * @param {Object} productData - Product data {price, description, stock, etc.}
   * @returns {ProductsState} This instance for chaining
   */
  addProduct(productId, productData) {
    this.set(`products.${productId}`, {
      id: productId,
      price: productData.price || 0,
      description: productData.description || "",
      name: productData.name || "",
      imageSrc: productData.imgSrc || "",
      innerPageUrlQueryParam: productData.innerPageUrl || "",
      ...productData,
    });
    return this;
  }

  /**
   * Add a product prices to the state
   * @param {Array} productPrices - Array of extracted product prices
   * @returns {ProductsState} This instance for chaining
   */
  addProductPrices(productPrices) {
    this.set("originalPrices", productPrices);
    return this;
  }

  /**
   * Add a product names/titles to the state
   * @param {Array} productNames - Array of extracted product names
   * @returns {ProductsState} This instance for chaining
   */
  addProductNames(productNames) {
    this.set("originalNames", productNames);
    return this;
  }

  /**
   * Store product IDs removed from cart to the state
   * @param {Number} removedID - ID of product removed from cart
   * @returns {ProductsState} This instance for chaining
   */
  storeRemovedProductID(removedID) {
    let removedIDs = this.get("removedIDs");

    if (!removedIDs) {
      removedIDs = new Set();
    }

    removedIDs.add(removedID);
    this.set("removedIDs", removedIDs);

    return this;
  }

  /**
   * Get product by ID
   * @param {string} productId - Product ID
   * @returns {Object|undefined} Product data
   */
  getProduct(productId) {
    return this.get(`products.${productId}`);
  }

  /**
   * Get all products
   * @returns {Object} All products
   */
  getAllProducts() {
    return this.get("products") || {};
  }

  /**
   * Get all products as an array
   * @returns {Object[]} Array of product objects
   */
  getProductsArray() {
    const products = this.getAllProducts();
    return Object.values(products);
  }

  /**
   * Remove product
   * @param {string} productId - Product ID
   * @returns {ProductsState} This instance for chaining
   */
  removeProduct(productId) {
    this.delete(`products.${productId}`);
    return this;
  }
}
