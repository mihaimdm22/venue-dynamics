import Link from "next/link";

export function BrandMark() {
  return (
    <Link
      href="/"
      className="focus-visible:ring-ring flex items-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
      aria-label="Apogee — home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/apogee-logo-horizontal-inverse.svg"
        alt="Apogee — by Venew Dynamics"
        className="h-7 w-auto"
        width={140}
        height={28}
      />
    </Link>
  );
}
