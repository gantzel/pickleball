import "./deploy-defaults";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendMail } from "@/server/mailer";
import { getT } from "@/lib/i18n-react";
import { demoWithoutMail } from "./deploy-defaults";

/**
 * Better Auth: email/password, database sessions, password reset and
 * built-in rate limiting (stored in Postgres so it works across instances).
 * The `role` column is deliberately NOT exposed to Better Auth, so it can
 * never be set through sign-up or profile-update requests.
 */
export const auth = betterAuth({
  appName: "Copenhagen Pickleball Collective",
  baseURL: process.env.APP_URL ?? process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      rateLimit: schema.rateLimit,
    },
  }),
  databaseHooks: {
    user: {
      create: {
        // Closed for new accounts until the club opens (admin setting); the sign-up page says "coming soon".
        before: async () => {
          const { signupsOpen } = await import("@/server/settings");
          if (!(await signupsOpen())) {
            const t = await getT();
            throw new APIError("FORBIDDEN", { message: t("Det er ikke muligt at oprette en konto endnu.") });
          }
        },
        // New accounts await the club's approval; admins are told (see membership.ts).
        after: async (u) => {
          try {
            const { onNewAccount } = await import("@/server/admin");
            await onNewAccount(u.id);
          } catch (e) {
            console.error("[auth] new-account hook failed", e);
          }
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    // Members must confirm they own the email address before they can log in.
    requireEmailVerification: !demoWithoutMail(),
    maxPasswordLength: 128,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      const t = await getT();
      await sendMail({
        to: user.email,
        subject: t("Nulstil din adgangskode — Copenhagen Pickleball Collective"),
        text: t(`Hej ${user.name}\n\nKlik på linket for at vælge en ny adgangskode. Linket virker i 1 time:\n${url}\n\nHar du ikke bedt om det, kan du se bort fra denne mail.`),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // re-sends the link if an unverified member tries to log in
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      const t = await getT();
      await sendMail({
        to: user.email,
        subject: t("Bekræft din e-mail — Copenhagen Pickleball Collective"),
        text: t(`Hej ${user.name}\n\nKlik på linket for at bekræfte din e-mail og aktivere din konto. Linket virker i 24 timer:\n${url}\n\nHar du ikke oprettet en konto, kan du se bort fra denne mail.`),
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: process.env.NODE_ENV !== "test",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 10 },
      "/request-password-reset": { window: 900, max: 3 },
      "/reset-password": { window: 900, max: 5 },
      "/send-verification-email": { window: 900, max: 3 },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});
