import Link from "next/link";

export function BrandMark() {
  return (
    <Link
      href="/"
      className="focus-visible:ring-ring focus-visible:ring-offset-background flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      aria-label="Apogee — home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/apogee-logo-horizontal-inverse.svg"
        alt="Apogee — by Venew Dynamics"
        className="h-auto w-32"
        width={128}
        height={44}
      />
    </Link>
  );
}
