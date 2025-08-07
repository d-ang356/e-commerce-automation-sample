import { CommonUtils } from "../../src/utils/commonUtils";
import {paths} from "./paths.js";
const innerPath = `${paths.innerProductPage}.html`;
export const notFoundMessage = "ITEM NOT FOUND";
export const incorrectPaths = [
  {
    description: "Correct path and query parameter with empty value",
    path: innerPath,
    queryParam: "?id",
    paramValue: ""
  },
  {
    description: "Correct path and query parameter with random int value",
    path: innerPath,
    queryParam: "?id",
    paramValue: CommonUtils.getRandomInteger()
  },
  {
    description: "Correct path and query parameter with random string value",
    path: innerPath,
    queryParam: "?id",
    paramValue: CommonUtils.getRandomString(4)
  },
  {
    description: "Correct path and incorrect random  query param and random value",
    path: innerPath,
    queryParam: `?${CommonUtils.getRandomString(2)}`,
    paramValue: CommonUtils.getRandomString(4),
  },
  {
    description: "Correct path and incomplete query param",
    path: innerPath,
    queryParam: "?",
    paramValue: ""
  },
   {
    description: "Correct path and missing parameter and value",
    path: innerPath,
    queryParam: "",
    paramValue: ""
  },
  {
    description: "Incorrect path without extension and missing parameter and value",
    path: "test",
    queryParam: "",
    paramValue: ""
  },
  {
    description: "Incorrect path with extension and missing parameter and value",
    path: "test.html",
    queryParam: "",
    paramValue: ""
  }
]