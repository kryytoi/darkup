import { AuthScreen, type AuthQuery } from "@/components/lobby/auth-screen";
export const metadata = { title: "Регистрация" };
export default function Page({ searchParams }: { searchParams: AuthQuery }) {
  return <AuthScreen mode="register" searchParams={searchParams} />;
}
