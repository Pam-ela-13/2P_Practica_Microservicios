import { Test, TestingModule } from '@nestjs/testing';
import { calcularTotalesFactura, FacturaService } from './factura.service.js';
import { ProductoClienteService } from '../../services/producto-cliente.service.js';
import { ClienteService } from '../../services/cliente.service.js';

describe('FacturaService', () => {
  let service: FacturaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FacturaService,
        { provide: ProductoClienteService, useValue: { consultar: vi.fn() } },
        { provide: ClienteService, useValue: { verificarCliente: vi.fn() } },
      ],
    }).compile();

    service = module.get<FacturaService>(FacturaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('calculates 15% VAT on the subtotal after discount', () => {
    const totals = calcularTotalesFactura(
      [
        { codigo: 1, cod_producto: 10, cantidad: 2, subtotal: 19.99 },
        { codigo: 2, cod_producto: 11, cantidad: 1, subtotal: 5.005 },
      ],
      2,
    );

    expect(totals).toEqual({ total: 25, iva: 3.45, total_a_pagar: 26.45 });
  });

  it('sets invoice totals to zero when it has no details', () => {
    expect(calcularTotalesFactura([], 0)).toEqual({
      total: 0,
      iva: 0,
      total_a_pagar: 0,
    });
  });

  it('does not apply a discount beyond the invoice subtotal', () => {
    expect(
      calcularTotalesFactura(
        [{ codigo: 1, cod_producto: 10, cantidad: 1, subtotal: 5 }],
        10,
      ),
    ).toEqual({ total: 5, iva: 0, total_a_pagar: 0 });
  });
});
