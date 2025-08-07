import { CommonUtils } from "../../src/utils/commonUtils";

export const incorrectCheckoutCases = [
  {
    description: "Empty firstName, lastName and zip",
    customerInformation: {
      firstName: "",
      lastName: "",
      zip: ""
    },
    expectedError: "Error: First Name is required",
  },
  {
    description: "Valid firstName (special symbols included). Empty lastName and zip",
    customerInformation: {
      firstName: CommonUtils.getRandomString(10, true),
      lastName: "",
      zip: ""
    },
    expectedError: "Error: Last Name is required",
  },
  {
    description: "Valid firstName and lastName (special symbols included). Empty zip",
    customerInformation: {
      firstName: CommonUtils.getRandomString(10, true),
      lastName: CommonUtils.getRandomString(10, true),
      zip: ""
    },
    expectedError: "Error: Postal Code is required",
  }
]