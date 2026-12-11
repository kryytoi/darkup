import { snapshot } from "@/lib/server/snapshot";
import { Guest, PageHeader } from "@/components/collection/shared";
import { Inventory } from "@/components/collection/inventory";
export const metadata = { title: "Инвентарь" };
export default async function InventoryPage() {
  const p = await snapshot();
  return (
    <>
      <PageHeader
        title="Инвентарь"
        description="Ваши скины, коллекционные подарки и рамки профиля."
      />
      {p ? (
        <Inventory
          items={p.items.map((i) => ({
            id: i.id,
            definition: i.definition,
            level: i.level,
            earned: i.createdAt.toISOString(),
          }))}
          avatar={p.avatar}
          frame={p.avatarFrame}
        />
      ) : (
        <Guest path="/inventory">
          Войдите, чтобы посмотреть свои предметы.
        </Guest>
      )}
    </>
  );
}
