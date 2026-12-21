import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { getItemById } from "@/lib/queries";
import { ItemForm } from "@/components/items/item-form";
import { DeleteItemButton } from "@/components/items/delete-item-button";

export const metadata: Metadata = { title: "Edit Item" };

export default async function EditItemPage({
  params,
}: PageProps<"/items/[id]/edit">) {
  const { id } = await params;
  const user = await getCurrentUser();
  const item = await getItemById(id);

  if (!item) notFound();
  if (item.owner_id !== user.id) redirect(`/items/${item.id}`);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="page-title">Edit item</h1>
          <p className="page-description">
            Update the details of your listing. You can also delete it if it is
            not lent out.
          </p>
        </div>
        <DeleteItemButton
          itemId={item.id}
          itemName={item.name}
          onDeletedHref="/my-stuff"
        />
      </div>
      <ItemForm item={item} ownerName={user.name} />
    </div>
  );
}
