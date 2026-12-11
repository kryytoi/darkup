import Link from "next/link";
import { LogIn } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import "./collection.css";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-head collection-head">
      <div>
        <h1>{title}</h1>
        {description && <p className="sub">{description}</p>}
      </div>
      {children}
    </header>
  );
}
export function Guest({
  path,
  children,
}: {
  path: string;
  children: ReactNode;
}) {
  return (
    <section className="panel collection-guest">
      <p>{children}</p>
      <Button asChild>
        <Link href={"/login?next=" + path}>
          <LogIn />
          Войти
        </Link>
      </Button>
    </section>
  );
}
export function formatDate(value: Date | string, time = false) {
  const format = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "UTC",
  });
  return format.format(new Date(value)) + (time ? " UTC" : "");
}
