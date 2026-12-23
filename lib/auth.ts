import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/pixelmart";
const dbName = process.env.MONGODB_DB_NAME || "pixelmart";
const baseURL = (process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

// Reuse one MongoClient across hot reloads in development.
const globalForAuth = globalThis as unknown as { __pixelmartMongo?: MongoClient };
const mongoClient = globalForAuth.__pixelmartMongo ?? new MongoClient(mongoUri, { maxPoolSize: 10 });
if (process.env.NODE_ENV !== "production") globalForAuth.__pixelmartMongo = mongoClient;

// No `client` option: keeps the adapter free of multi-document transactions so it
// works on standalone MongoDB as well as Atlas.
const db = mongoClient.db(dbName);

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const toObjectId = (value: unknown) => {
  if (value instanceof ObjectId) return value;
  if (typeof value === "string" && /^[a-f\d]{24}$/i.test(value)) return new ObjectId(value);
  return null;
};

const PASSWORD_RULE_MESSAGE =
  "Password must be at least 6 characters and include at least one uppercase and one lowercase letter.";

export const auth = betterAuth({
  appName: "PixelMart",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    autoSignIn: true,
  },

  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : undefined,

  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },

  // Better Auth only runs its limiter in production. Its defaults (100 req/min globally, 3
  // sign-ins per 10s per IP) lock out shared-NAT offices and normal dashboard navigation,
  // where every full page load calls /get-session and /token. Keep brute-force protection
  // on the credential endpoints but raise the ceilings. (Express has its own API limiter.)
  rateLimit: {
    enabled: true,
    window: 60,
    max: 300,
    customRules: {
      "/sign-in/email": { window: 60, max: 20 },
      "/sign-up/email": { window: 60, max: 20 },
    },
  },

  user: {
    additionalFields: {
      // `input: false` means clients can never set these during sign-up or update-user.
      role: {
        type: "string",
        defaultValue: "buyer",
        input: false,
      },
      status: {
        type: "string",
        defaultValue: "active",
        input: false,
      },
    },
  },

  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          // Blocked accounts can never obtain a new session (email/password or Google).
          const _id = toObjectId(session.userId);
          if (!_id) return;
          const user = await db.collection("user").findOne({ _id }, { projection: { status: 1 } });
          if (user?.status === "blocked") {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked by an administrator. Please contact support.",
            });
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const password = String((ctx.body as { password?: string } | undefined)?.password ?? "");
        if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
          throw new APIError("BAD_REQUEST", { message: PASSWORD_RULE_MESSAGE });
        }
      }

      if (ctx.path === "/token") {
        // Never mint an API token for a blocked account, even if an old session cookie still exists.
        // (The Express API re-checks the user on every request as well.)
        const resolved = await getSessionFromCtx(ctx);
        const _id = resolved?.user?.id ? toObjectId(resolved.user.id) : null;
        if (_id) {
          const user = await db.collection("user").findOne({ _id }, { projection: { status: 1 } });
          if (user?.status === "blocked") {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked by an administrator. Please contact support.",
              code: "ACCOUNT_BLOCKED",
            });
          }
        }
      }

      if (ctx.path === "/sign-in/email") {
        const email = String((ctx.body as { email?: string } | undefined)?.email ?? "")
          .trim()
          .toLowerCase();
        if (email) {
          const user = await db.collection("user").findOne({ email }, { projection: { status: 1 } });
          if (user?.status === "blocked") {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked by an administrator. Please contact support.",
            });
          }
        }
      }
    }),
  },

  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: "15m",
      },
    }),
    // Must stay last so cookies set by server-side auth calls are forwarded.
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
export default auth;
