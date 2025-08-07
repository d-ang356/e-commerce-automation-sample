import InnerProductPage from "../../src/pages/innerProductPage.js";
import LoginPage from "../../src/pages/loginPage.js";
import { standardUser } from "../fixtures/user_data.js";
import {
    notFoundMessage,
    incorrectPaths,
} from "../fixtures/not_found_data.js";

describe("SauceDemo 404 Page Tests", () => {
    beforeEach(async () => {
        await allure.step("Perform login", async () => {
            await LoginPage.login(standardUser.username, standardUser.password);
        });
    });

    afterEach(async () => {
        await browser.reloadSession();
    });

    it("TC-013: should get landed on the 404 page when accessing incorrect url", async () => {
        for (const testCase of incorrectPaths) {
            await allure.step(
                `Verify the 404 message for case: "${testCase.description}"`,
                async () => {
                    let finalPath = `${testCase.path}${testCase.queryParam}${testCase.paramValue}`;
                    await InnerProductPage.verifyNotFoundPageMessage(finalPath, notFoundMessage)
                }
            );
        }
    });

    it("TC-014: should check that the 404 page is not similar to the inner product page", async () => {
        await allure.step(
              "Verify there is no price and no Add to Cart button on the 404 page",
              async () => {
                const testCase = incorrectPaths[0];
                const finalPath = `${testCase.path}${testCase.queryParam}${testCase.paramValue}`;
                await InnerProductPage.verifyNotFoundPageStructure(finalPath);
              }
            );
    })

});