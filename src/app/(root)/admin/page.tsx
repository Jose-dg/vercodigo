import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { actorIsPlatform, requireAuthenticatedActor } from "@/lib/auth/actor";

export default async function AdminPage() {
  if (!actorIsPlatform(await requireAuthenticatedActor())) notFound();

  return (
    <div className="space-y-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Administración</h1>
      <Link className={buttonVariants({ variant: "outline" })} href="/admin/solicitudes">
        Solicitudes de cuenta
      </Link>
      <Link className={buttonVariants({ variant: "outline", className: "ml-2" })} href="/marketing/configuracion">
        Configuración de marketing
      </Link>
    </div>
  );
}
