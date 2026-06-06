import "./globals.css";
import "./theme.css";

import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { fontVariables } from "./fonts";

export const metadata = {
  title: "Graduation Concierge — Star Global Academic",
  description: "Keep Calm & Graduate Like a Star.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale}>
      {/* `.apg` + the font variables apply the Apogee design system to every route group. */}
      <body className={`apg ${fontVariables}`}>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
