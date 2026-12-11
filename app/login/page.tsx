import { AuthScreen, type AuthQuery } from "@/components/lobby/auth-screen";
export const metadata = { title: "Вход" };
export default function Page({ searchParams }: { searchParams: AuthQuery }) {
  return <AuthScreen mode="login" searchParams={searchParams} />;
}
