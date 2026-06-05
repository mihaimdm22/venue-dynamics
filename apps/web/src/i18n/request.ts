import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export default getRequestConfig(async () => {
  const store = await cookies();
  const locale = store.get("locale")?.value === "ro" ? "ro" : "en";
  // eslint-disable-next-line no-unsanitized/method -- locale is validated to "en" | "ro"
  const messages = (await import(`../../messages/${locale}.json`)).default;
  return { locale, messages };
});
