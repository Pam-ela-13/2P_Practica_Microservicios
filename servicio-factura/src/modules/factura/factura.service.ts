import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { CrearFacturaInput, Factura } from '../../models/factura.model.js';
import { DetalleFactura } from '../../models/detalle-factura.model.js';


import { ProductoClienteService } from '../../services/producto-cliente.service.js';
import { ClienteService } from '../../services/cliente.service.js';

@Injectable()
export class FacturaService {
    constructor(
        private readonly productoCliente: ProductoClienteService,
        private readonly clienteService: ClienteService,
    ) { }

    //esto es solo de factura
    async crear(data: CrearFacturaInput) {
        const factura = await db.orm.Factura.where({ codigo: data.codigo }).first();
        if (factura) {
            throw new ConflictException('Código ya existente');
        }
        if (!data.detalles_factura?.length) {
            throw new BadRequestException('La factura debe incluir al menos un producto');
        }
        const descuento = data.descuento ?? 0;
        if (!Number.isFinite(descuento) || descuento < 0) {
            throw new BadRequestException('El descuento debe ser un monto válido y no negativo');
        }
        await this.clienteService.verificarCliente(data.cod_cliente);
        const detalles = await Promise.all(data.detalles_factura.map(async (detalle, index) => {
            if (
                !Number.isInteger(detalle.cod_producto) ||
                detalle.cod_producto <= 0 ||
                !Number.isInteger(detalle.cantidad) ||
                detalle.cantidad <= 0
            ) {
                throw new BadRequestException('Cada producto debe tener un código válido y una cantidad entera mayor que cero');
            }
            const producto = await this.productoCliente.consultar(detalle.cod_producto);
            return {
                codigo: index + 1,
                cod_producto: detalle.cod_producto,
                cantidad: detalle.cantidad,
                subtotal: redondearMoneda(detalle.cantidad * producto.precio),
            };
        }));
        const montos = calcularTotalesFactura(detalles, descuento);
        return db.orm.Factura.create({
            ...data,
            fecha: new Date(data.fecha),
            detalles_factura: detalles,
            ...montos,
        });
    }

    async listar() {
        const facturas = await db.orm.Factura.all();
        return facturas.map((factura) => ({
            ...factura,
            ...calcularTotalesFactura(
                factura.detalles_factura ?? [],
                factura.descuento ?? 0,
            ),
        }));
    }

    async consultar(codigo: string) {
        const factura = await db.orm.Factura.where({ codigo: codigo }).first();
        if (!factura) {
            throw new NotFoundException('Factura no encontrada');
        }
        return {
            ...factura,
            ...calcularTotalesFactura(
                factura.detalles_factura ?? [],
                factura.descuento ?? 0,
            ),
        };

    }
    //actualizar solo debe actualizar ciertas cosas, solo patch, solo se puede esditar  
    // No se puede actualizar el código de la factura
    //es patch por el partial
    async actualizar(codigo: string, data: Partial<Factura>) {
        const facturaActual = await this.consultar(codigo);
        const detalles = data.detalles_factura ?? facturaActual.detalles_factura ?? [];
        const descuento = data.descuento ?? facturaActual.descuento ?? 0;
        const cambios: Record<string, unknown> = { ...data };
        if (data.fecha) {
            cambios.fecha = new Date(data.fecha);
        }
        Object.assign(cambios, calcularTotalesFactura(detalles, descuento));
        const factura = await db.orm.Factura.where({ codigo: codigo }).update(cambios);
        if (!factura) {
            throw new NotFoundException('Factura no encontrada');
        }
        return factura;

    }

    //eliminar
    async eliminar(codigo: string) {
        await this.consultar(codigo);
        await db.orm.Factura.where({ codigo }).delete();
        return { mensaje: `Factura eliminada correctamente` };
    }



    //debo tener en cuenta que debo acceder a otro servicio para obtener el precio del producto, y calcular el subtotal, y luego actualizar el total de la factura
    //detalle de factura, debe ingresar el cod_factura, cod_producto, cantidad 
    async agregarDetalle(codigo: string, detalle: Omit<DetalleFactura, 'codigo' | 'subtotal'>) {
        const factura = await this.consultar(codigo);
        const producto = await this.productoCliente.consultar(detalle.cod_producto);
        const detallesExistentes = factura.detalles_factura ?? [];

        const nuevoDetalle: DetalleFactura = {
            ...detalle,
            codigo: detallesExistentes.reduce((maximo, actual) => Math.max(maximo, actual.codigo), 0) + 1,
            subtotal: redondearMoneda(detalle.cantidad * producto.precio),
        };

        return this.actualizarDetalles(factura, [...detallesExistentes, nuevoDetalle]);
    }

    //
    async actualizarDetalleFactura(codigo: string, codigoDetalle: number, data: Partial<DetalleFactura>) {
        const factura = await this.consultar(codigo);
        const detallesActuales = factura.detalles_factura ?? [];
        const detalle = detallesActuales.find((d) => d.codigo === codigoDetalle);
        if (!detalle) {
            throw new NotFoundException('Detalle no encontrado');
        }

        const cambios = { ...detalle, ...data, codigo: codigoDetalle };
        cambios.subtotal = await this.calcularSubtotal(cambios.cod_producto, cambios.cantidad);

        return this.actualizarDetalles(factura, detallesActuales.map((d) =>
                d.codigo === codigoDetalle ? cambios : d
            ));
    }

    //
    async eliminarDetalle(codigo: string, codigoDetalle: number) {
        const factura = await this.consultar(codigo);
        const detalles = (factura.detalles_factura ?? [])
            .filter(detalle => detalle.codigo !== codigoDetalle);

        if (detalles.length === (factura.detalles_factura ?? []).length) {
            throw new NotFoundException('Detalle de factura no encontrado');
        }

        return this.actualizarDetalles(factura, detalles);
    }

    // calcular subtotal automaticamente (precio x cantidad)
    public async calcularSubtotal(cod_producto: number, cantidad: number) {
        const producto = await this.productoCliente.consultar(cod_producto);
        return redondearMoneda(producto.precio * cantidad);
    }


    //
    private async actualizarDetalles(factura: Factura, detalles: DetalleFactura[]) {
        const montos = calcularTotalesFactura(
            detalles,
            factura.descuento ?? 0,
        );

        return db.orm.Factura.where({ codigo: factura.codigo }).update({
            detalles_factura: detalles,
            ...montos,
        });
    }

}

function redondearMoneda(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function calcularTotalesFactura(
    detalles: readonly DetalleFactura[],
    descuento: number,
): Pick<Factura, 'total' | 'iva' | 'total_a_pagar'> {
    const total = redondearMoneda(
        detalles.reduce((acumulado, detalle) =>
            acumulado + redondearMoneda(detalle.subtotal), 0),
    );
    if (!Number.isFinite(descuento) || descuento < 0) {
        throw new BadRequestException('El descuento debe ser un monto válido y no negativo');
    }

    const descuentoAplicado = Math.min(redondearMoneda(descuento), total);
    const baseImponible = redondearMoneda(total - descuentoAplicado);
    const iva = redondearMoneda(baseImponible * 0.15);

    return {
        total,
        iva,
        total_a_pagar: redondearMoneda(baseImponible + iva),
    };
}
