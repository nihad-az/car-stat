import Link from "next/link";

const LINKS = {
  Product: [
    { label: "Compare cars", href: "/compare" },
    { label: "Home", href: "/" },
  ],
  Author: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/nihad-ibrahimli/" },
    { label: "GitHub", href: "https://github.com/nihad-az" },
    { label: "Portfolio", href: "https://nihad.az/" },
  ],
  Support: [
    { label: "Contact", href: "mailto:hello@nihad.az?subject=CarStat%20inquiry" },
    { label: "Report a data error", href: "mailto:hello@nihad.az?subject=CarStat%20data%20error" },
  ],
};

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <p className="text-lg font-bold tracking-tight">
            Car<span className="text-accent">Stat</span>
          </p>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Compare cars by performance, efficiency and practicality, and get a clear answer on which
            one suits you.
          </p>
        </div>
        {Object.entries(LINKS).map(([title, links]) => (
          <div key={title}>
            <h2 className="text-sm font-semibold">{title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("/") ? (
                    <Link href={link.href} className="text-muted transition hover:text-accent">
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      className="text-muted transition hover:text-accent"
                      {...(link.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} CarStat · Built by Nihad Ibrahimli
      </div>
    </footer>
  );
}
