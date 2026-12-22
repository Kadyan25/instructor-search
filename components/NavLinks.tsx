"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Search" },
  { href: "/instructors", label: "Instructors" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="flex gap-1">
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              active ? "bg-white text-teal-900" : "text-teal-50 hover:bg-teal-800"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </div>
  );
}
