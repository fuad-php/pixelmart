"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

/**
 * Better Auth browser client.
 *
 * - `jwtClient()` adds `authClient.token()` which asks the Next.js auth handler for a
 *   short-lived EdDSA-signed JWT. The Express API verifies it against `/api/auth/jwks`.
 * - `inferAdditionalFields` types the custom `role` and `status` user fields.
 *
 * No `baseURL` is passed so the client always talks to the origin that served the page
 * (localhost in development, the Vercel URL in production).
 */
export const authClient = createAuthClient({
  plugins: [jwtClient(), inferAdditionalFields<typeof auth>()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
export default authClient;
