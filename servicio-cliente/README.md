# servicio-cliente

## Documentación de la API

Con el servicio ejecutándose, abre Swagger UI en
<http://localhost:3001/docs/clientes>. La especificación OpenAPI en JSON está
disponible en <http://localhost:3001/docs/clientes/json>. Para probar rutas,
autoriza Swagger con un JWT Bearer válido.

La documentación solo está habilitada cuando `ENVIRONMENT=development`; con
`ENVIRONMENT=production`, estas rutas responden 404.

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

To type check:

```bash
bun check
```

Run `bun fmt` to format the code.

This project was created using `bun init` in bun v1.4.4. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
