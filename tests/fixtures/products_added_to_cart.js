import InventoryItem from "../../src/components/InventoryItemComponent.js";
import CartPage from "../../src/pages/cartPage.js";
import { CommonUtils } from "../../src/utils/commonUtils.js";

/**
 * Fixture that ensures that a chosen number of random products is added to cart from
 * different places (Inventory Page and Inner Product Pages respectively) and all product data
 * is added in State
 * @param {Number} numberOfProducts The desired number of random products to be added to cart.
 */
export const productsInCartFixture = async (numberOfProducts) => {
  const products = await InventoryItem.getAllProducts();
  const productIndices = CommonUtils.pickRandomIndices(products, numberOfProducts);
  await CartPage.addToCartRandomProducts(productIndices);
};
