
const MINUTE = 60 * 1000;

const HOUR = 60 * MINUTE;


// Centralized authentication rate limiting policies
export const RATE_LIMIT_POLICIES = Object.freeze({

    loginIp: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 30

    }),

    loginAccountIp: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 5

    }),

    loginAccount: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 20

    }),

    registration: Object.freeze({

        windowMs: HOUR,

        limit: 5

    }),

    refresh: Object.freeze({

        windowMs: MINUTE,

        limit: 30

    }),

    passwordChange: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 5

    }),

    sessionRevocation: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 20

    }),

    profileUpdate: Object.freeze({

        windowMs: 15 * MINUTE,

        limit: 20

    })

});
