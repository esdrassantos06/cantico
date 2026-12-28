import Link from "next/link";
import { StatusCode, StatusScreen } from "@/components/system/status-screen";

export default function NotFound() {
  return (
    <StatusScreen
      mark={<StatusCode>404</StatusCode>}
      title="Página não encontrada"
      description="O endereço pode estar incompleto ou a página já não existe. Volta ao início para continuares de onde estavas."
      actions={
        <>
          <Link href="/" prefetch className="btn btn-primary">
            Voltar ao início
          </Link>
          <Link href="/repertorio" prefetch className="btn btn-outline">
            Abrir repertório
          </Link>
        </>
      }
    />
  );
}
