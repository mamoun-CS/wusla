import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import SubscriberForm from "@/components/SubscriberForm";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const x = await prisma.subscriber.findFirst({
    where: { id, deletedAt: null },
  });
  if (!x) notFound();
  return (
    <>
      <PageHeader title={`تعديل ${x.name}`} />
      <div className="page-body">
        <SubscriberForm
          id={id}
          initial={{
            name: x.name,
            phone: x.phone,
            address: x.address || "",
            plan: x.plan,
            monthlyFee: Number(x.monthlyFee),
            expiryDate: x.expiryDate.toISOString(),
            notes: x.notes || "",
          }}
        />
      </div>
    </>
  );
}
