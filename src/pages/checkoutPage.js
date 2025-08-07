import { paths } from "../../tests/fixtures/paths.js";
import { CommonUtils } from "../utils/commonUtils.js";
import CartPage from "./cartPage.js";
import { checkoutData } from "../../tests/fixtures/checkout_data.js";

const checkoutStepOne = `${paths.checkoutFirstStep}.html`;
const checkoutSecondStep = `${paths.checkoutSecondStep}.html`;
const checkoutComplete = `${paths.checkoutComplete}.html`;
const inventoryPath = `${paths.inventoryPage}.html`
const cartPagePath = `${paths.cartPage}.html`;

class CheckoutPage {
  // Selectors
  get firstNameInput() {
    return $("#first-name");
  }

  get lastNameInput() {
    return $("#last-name");
  }

  get postalCodeZipInput() {
    return $("#postal-code");
  }

  get continueBtn() {
    return $("#continue");
  }

  get errorMessageSection() {
    return $(".error-message-container");
  }

  get cancelBtn() {
    return $("#cancel");
  }

  get summaryInfo() {
    return $(".summary_info");
  }

  get completedCheckoutHeader() {
    return $(".complete-header")
  }

  get completedCheckoutMsg() {
    return $(".complete-text")
  }

  get finishBtn() {
    return $("#finish");
  }

  get backToProducts() {
    return $("#back-to-products");
  }



  //Methods

  /**
   * Enters targetValue in a targetInput on the checkout page
   * @param {String} targetInput the input that must receive the value - must be firstName, lastName or zip.
   * @param {String} targetValue  the value to be entered
   */
  async typeDataInCheckoutForm(targetInput, targetValue) {
    const firstName = this.firstNameInput;
    const lastName = this.lastNameInput;
    const zip = this.postalCodeZipInput;
    switch(targetInput){
        case "firstName":
            await firstName.addValue(targetValue);
            break;
        case "lastName":
            await lastName.addValue(targetValue);
            break;
        case "zip":
            await zip.addValue(targetValue);
            break;
        default:
            throw new Error(`Invalid value '${targetInput}' for targetInput provided!. targetInput must be firstName, lastName or zip.`);
    }
  }

  /**
   * Proceeds to the second step of the checkout process
   */
  async proceedToCheckoutSecondStep() {
    await this.continueBtn.click();
  }

  /**
   * Generates an object with the values for the Summary info
   * @returns {Promise <Object>} the Payment Summary info object
   */
  async getSummaryInfo() {
    const summary = this.summaryInfo;
    const summaryData = {
        paymentInfo: await (summary.$("[data-test='payment-info-value']")).getText(),
        shippingInfo: await (summary.$("[data-test='shipping-info-value']")).getText(),
        itemTotal: await (summary.$("[data-test='subtotal-label']")).getText(),
        tax: await (summary.$("[data-test='tax-label']")).getText(),
        total: await (summary.$("[data-test='total-label']")).getText()
    }
    return summaryData;
  }

  /**
   * Stores all details per product in an object.
   * @returns {Promise<Object>} The object with all the details of a product per product found in the checkout page.
   */
  async allProductDataOnCheckout() {
    return await CartPage.allProductDataInCart();
  }

  /**
   * Compares the product data on the Checkout page to the product data in state
   */
  async compareProductStatetoCheckoutData() {
    const productData = await this.allProductDataOnCheckout();
    for (let productId  in productData) {
      let storedProductData = productsState.getProduct(productId);
    if (!storedProductData) {
        throw new Error(`No stored product data found for product ID: ${productId}`);
    }
    for (let key in storedProductData) {
      if (key == "imageSrc") {
        continue;
      } else {
        expect(productData[productId][key]).toStrictEqual(storedProductData[key]);
      }
    }
    }
  }

  /**
   * Compares the expected error message on the checkout information with the expected values 
   * @param {String} error_msg - expected error message to verify
   */
  async verifyIncorrectCheckoutInformationData(error_msg) {
    await expect(this.errorMessageSection).toBeDisplayed();
    let errorText = await this.errorMessageSection.getText();
    await expect(errorText).toEqual(error_msg);
  }

  
  /**
   * 
   * @param {String} step - Current phase of the checkout process by selection of the checkout button. Must be one of: step1, cancelStepOne, cancelStepTwo, home, step2, step3
   */
  async verifyUrlChange(step) {
    const currentUrl = await browser.getUrl();
    let condition = false;
    switch(step){
      case "step1":
        condition = currentUrl.includes(checkoutStepOne);
        break;
      case "cancelStepOne":
        condition = currentUrl.includes(cartPagePath);
        break;
      case "cancelStepTwo":
      case "home":
        condition = currentUrl.includes(inventoryPath);
        break;
      case "step2":
        condition = currentUrl.includes(checkoutSecondStep);
        break;
      case "step3":
        condition = currentUrl.includes(checkoutComplete);
        break;
      default:
        throw new Error(`Invalid step parameter value '${step}' provided. Must be one of step1, cancelStepOne, cancelStepTwo, home, step2, step3`);
    }
    expect(condition).toBe(true);
  }

  /**
   * Verifies the summary section of the checkout process
   */
  async verifySummaryInfo() {
    const productData = await this.allProductDataOnCheckout();
    let netTotal = 0;
    for (let productId in productData) {
      netTotal += parseFloat(productData[productId].price.replace('$', ''));
    }
    const calculations = CommonUtils.calculateTotalWithTax(netTotal);
    const summary = await this.getSummaryInfo();
    
    expect(summary.paymentInfo).toEqual(checkoutData.cardInfo);
    expect(summary.shippingInfo).toEqual(checkoutData.deliveryInfo);
    
    const expectedNetValue = `Item total: $${netTotal}`;
    const expectedTaxValue = `Tax: $${calculations.taxAmount}`;
    const expectedTotalValue = `Total: $${calculations.total}`;
    
    expect(summary.itemTotal).toEqual(expectedNetValue);
    expect(summary.tax).toEqual(expectedTaxValue);
    expect(summary.total).toEqual(expectedTotalValue);
  }

  /**
   * Verifies the final checkout screen
   */
  async veirifyCheckoutCompleted() {
      const header = await this.completedCheckoutHeader.getText();
      const msg = await this.completedCheckoutMsg.getText();
      expect(header).toEqual(checkoutData.successHeader);
      expect(msg).toEqual(checkoutData.confirmationMsg);
  }

}

export default new CheckoutPage();
