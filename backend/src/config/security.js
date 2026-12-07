
const ONE_YEAR_SECONDS =
    365 * 24 * 60 * 60;


// Build the API security header configuration
export function getSecurityConfig(
    env = process.env
) {

    const isProduction =
        env.NODE_ENV === "production";

    return {

        contentSecurityPolicy: {

            useDefaults: false,

            directives: {

                defaultSrc: ["'none'"],

                baseUri: ["'none'"],

                frameAncestors: ["'none'"],

                formAction: ["'none'"],

                objectSrc: ["'none'"],

                scriptSrc: ["'none'"],

                styleSrc: ["'none'"],

                imgSrc: ["'none'"],

                connectSrc: ["'none'"],

                upgradeInsecureRequests:
                    isProduction ? [] : null

            }

        },

        strictTransportSecurity:

            isProduction

                ? {

                    maxAge: ONE_YEAR_SECONDS,

                    includeSubDomains: false,

                    preload: false

                }

                : false,

        crossOriginResourcePolicy: {

            policy: "same-origin"

        },

        crossOriginOpenerPolicy: {

            policy: "same-origin"

        },

        crossOriginEmbedderPolicy: false,

        referrerPolicy: {

            policy: "no-referrer"

        },

        xFrameOptions: {

            action: "deny"

        },

        xContentTypeOptions: true,

        xPoweredBy: true,

        xXssProtection: true,

        xDnsPrefetchControl: {

            allow: false

        },

        xPermittedCrossDomainPolicies: {

            permittedPolicies: "none"

        }

    };
}
