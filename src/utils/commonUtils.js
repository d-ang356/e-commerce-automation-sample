export class CommonUtils {
  /**
   * Extracts the first number found in a string like 'item_4_title_link' (This is the attribute that stores the product ID).
   * @param {String} input - The input string to extract the number from.
   * @returns {Number|null} The extracted number, or null if none found.
   */
  static extractNumber(input) {
    const match = input.match(/_(\d+)_/);
    return match ? parseInt(match[1], 10) : null;
  }

  /**
   * Sorts prices in ascending and descending order. The method also handles the currency dollar sign.
   * @param {Array} prices - Prices array that will undergo sorting.
   * @param {Boolean} ascending value based on which the returned array will be sorted in ascending or descendging order.
   * @returns {Array} sortedPrices - Returns the sorted array
   */
  static sortPrices(prices, ascending = true) {
    const pricesArray = prices.map((price) =>
      parseFloat(price.replace("$", ""))
    ); // Convert to numbers for accurate sorting
    const sortedPrices = [...pricesArray].sort((a, b) => {
      if (ascending) {
        return a - b;
      } else {
        return b - a;
      }
    });

    return sortedPrices
      .map((price) => price.toFixed(2))
      .map((price) => "$" + price);
  }

  /**
   * Sorts products' names/titles in ascending and descending order.
   * @param {Array} names  - Names/Tittles array that will undergo sorting.
   * @param {Boolean} ascending value based on which the returned array will be sorted in ascending or descendging order.
   * @returns {Array} sortedNames - Returns the sorted array
   */
  static sortNames(names, ascending = true) {
    const namesArray = names.map((name) => name);
    const sortedNames = [...namesArray].sort((a, b) => {
      if (ascending) {
        return a.localeCompare(b);
      } else {
        return b.localeCompare(a);
      }
    });

    return sortedNames;
  }

  /**
   * Extracts the number from the first query parameter in a provided URL.
   * Suitable for the URLs of the inner pages for each product.
   * @param {String} url - The url that needs handling.
   * @returns {Number|null} The extracted number, or null if none found.
   */
  static getQueryParameterFromUrl(url) {
    const match = url.match(/[?&][^=]*=(\d+)/);
    return match ? Number(match[1]) : null;
  }

  /**
   * Generates a random integer for vaious usage.
   * @param {Number} min - The minimum value boundary
   * @param {Number} max - The maximum value boundary
   * @returns {Number} The generated random integer
   */
  static getRandomInteger(min = 10, max = 1000) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generates a random string for vaious usage.
   * @param {Number} length - The desired string length
   * @param {Boolean} includeSpecial - if true special characters will be included to the random string
   * @returns {String} The generated random string
   */
  static getRandomString = (length = 10, includeSpecial = false) => {
    let chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    if (includeSpecial) {
      const specialChars = "!@#$%^&*()_+-=[]{}|;:,.<>?";
      const germanChars = "ÄÖÜäöüß";
      const chineseChars = "的一是不了人我有在他这为之大来以个中上们";

      chars += specialChars + germanChars + chineseChars;
    }

    return Array.from(
      { length },
      () => chars[Math.floor(Math.random() * chars.length)]
    ).join("");
  };

  /**
   * Picks a specified number of unique indices from an array (usually multiple WebdriverIO elements) and adds them as values in a new array.
   *
   * @param {Array} arr The input array.
   * @param {Number} count The number of unique indices to pick.
   * @returns {Array} array A new array containing the selected indices.
   */
  static pickRandomIndices(arr, count) {
    const indices = new Set();
    while (indices.size < count) {
      const randomIndex = Math.floor(Math.random() * arr.length);
      indices.add(randomIndex);
    }

    const result = Array.from(indices);
    return result;
  }

  /**
   * Calculates the tax with round up.
   * @param {Number} amount the net amout to which the tax must be added
   * @param {Number} taxRate the tax rate - by default it is 8%
   * @returns {Object} object that contains the rounded up tax rate and final amount for comparison purposes
   */
  static calculateTotalWithTax(amount, taxRate = 8) {
    const rateDecimal = taxRate / 100;
    const taxAmount = amount * rateDecimal;
    const total = amount + taxAmount;
    return {
      total: total.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
    };
  }
}
