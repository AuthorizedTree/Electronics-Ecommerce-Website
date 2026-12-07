
import {

    describe,

    it,

    expect

} from "vitest";

import api from "../../services/api.js";


async function captureRequest(method) {

    return api.request({

        method,

        url: "/csrf-header-test",

        // Inspect the final Axios request
        // without making a network request.
        adapter: async config => ({

            data: null,

            status: 200,

            statusText: "OK",

            headers: {},

            config

        })

    });
}


describe("Axios CSRF Request Headers", () => {

    for (const method of [

        "post",

        "put",

        "patch",

        "delete"

    ]) {

        it(`includes CSRF headers on ${method} requests`, async () => {

            const response =
                await captureRequest(method);

            expect(

                response.config.headers.get(
                    "X-CSRF-Protection"
                )

            ).toBe("1");
        });
    }


    for (const method of [

        "get",

        "head",

        "options"

    ]) {

        it(`omits CSRF headers on ${method} requests`, async () => {

            const response =
                await captureRequest(method);

            expect(

                response.config.headers.has(
                    "X-CSRF-Protection"
                )

            ).toBe(false);
        });
    }


    it("preserves credentialed requests", async () => {

        const response =
            await captureRequest("post");

        expect(

            response.config.withCredentials

        ).toBe(true);
    });

});
