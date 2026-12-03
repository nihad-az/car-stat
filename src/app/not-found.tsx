import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">That page took a wrong turn.</p>
      <Link href="/compare" className="btn-primary mt-8">
        Compare cars
      </Link>
    </div>
  );
}
