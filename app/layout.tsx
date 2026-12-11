import type { Metadata, Viewport } from "next";
import "@fontsource-variable/onest/wght.css";
import "@fontsource-variable/rubik/wght.css";
import "./globals.css";
import "./theme.css";
import { Shell } from "@/components/shell";
import { snapshot } from "@/lib/server/snapshot";
export const metadata: Metadata = {
  title: { default: "darkup · Зимние аркады", template: "%s · darkup" },
  description:
    "Четыре зимние аркады, коллекционные скины и ежедневные награды.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#191d30",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const p = await snapshot();
  return (
    <html lang="ru">
      <body>
        <Shell
          user={
            p
              ? {
                  name: p.username,
                  avatar: p.avatar,
                  balance: p.balance,
                  sound: p.sound,
                  ready: p.quests.filter(
                    (q) => !q.claimed && q.progress >= q.goal,
                  ).length,
                }
              : null
          }
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
