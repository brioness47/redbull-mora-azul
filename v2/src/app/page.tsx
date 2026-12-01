import { Arranque, BrilloCursor, Coreografia, EscenaCliente } from "@/components/Base";
import Encabezado from "@/components/secciones/Encabezado";
import Inicio from "@/components/secciones/Inicio";
import { Campus, Detalle, Energia, Primavera, Sabor } from "@/components/secciones/Historia";
import Opina from "@/components/secciones/Opina";
import Pie from "@/components/secciones/Pie";

export default function Pagina() {
  return (
    <>
      <Arranque />
      <BrilloCursor />
      <EscenaCliente />
      <Encabezado />
      <main>
        <Inicio />
        <Detalle />
        <Sabor />
        <Energia />
        <Primavera />
        <Campus />
        <Opina />
      </main>
      <Pie />
      <Coreografia />
    </>
  );
}
