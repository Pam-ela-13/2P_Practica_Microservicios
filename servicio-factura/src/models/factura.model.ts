import { DetalleFactura } from "./detalle-factura.model";

export interface CrearFacturaInput {
  codigo: string;
  fecha: string | Date;
  cod_cliente: number;
  descuento: number;
  detalles_factura: readonly Pick<DetalleFactura, "cod_producto" | "cantidad">[];
}

export interface Factura {
  codigo: string;
  fecha: string | Date;
  cod_cliente: number;
  total: number;
  descuento: number;
  iva: number;
  total_a_pagar: number;
  detalles_factura: readonly DetalleFactura[];
}

