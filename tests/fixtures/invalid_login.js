import { standardUser, invalidUser } from "./user_data";
import { paths } from "./paths.js";

export const incorrectLoginCases = [
  {
    description: "Empty username and password",
    credentials: {
      username: "",
      password: "",
    },
    expectedError: "Epic sadface: Username is required",
  },
  {
    description: "Empty username and valid password",
    credentials: {
      username: "",
      password: standardUser.password,
    },
    expectedError: "Epic sadface: Username is required",
  },
  {
    description: "Empty username and invalid password",
    credentials: {
      username: "",
      password: invalidUser.password,
    },
    expectedError: "Epic sadface: Username is required",
  },
  {
    description: "Valid username and empty password",
    credentials: {
      username: standardUser.username,
      password: "",
    },
    expectedError: "Epic sadface: Password is required",
  },
  {
    description: "Invalid username and empty password",
    credentials: {
      username: invalidUser.username,
      password: "",
    },
    expectedError: "Epic sadface: Password is required",
  },
  {
    description: "Valid username and invalid password",
    credentials: {
      username: standardUser.username,
      password: invalidUser.password,
    },
    expectedError:
      "Epic sadface: Username and password do not match any user in this service",
  },
  {
    description: "Invalid username and valid password",
    credentials: {
      username: invalidUser.username,
      password: standardUser.password,
    },
    expectedError:
      "Epic sadface: Username and password do not match any user in this service",
  },
   {
    description: "Invalid username and invalid password",
    credentials: invalidUser,
    expectedError:
      "Epic sadface: Username and password do not match any user in this service",
  },
];

export const nonLoggedErrorInternalPages = {
  errorMessage: (pageName) => `Epic sadface: You can only access '/${pageName}.html' when you are logged in.`,
  urls: Object.values(paths),
  urlExtension: ".html", 
  defaultQueryParamIndex: 1
}
