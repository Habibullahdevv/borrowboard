import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/current-user";
import { ItemForm } from "@/components/items/item-form";

export const metadata: Metadata = { title: "List an Item" };

export default async function NewItemPage() {
  const user = await getCurrentUser();

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">List an item</h1>
          <p className="page-description">
            Share something you own so other students can request it.
          </p>
        </div>
      </div>
      <ItemForm ownerName={user.name} />
    </div>
  );
}
