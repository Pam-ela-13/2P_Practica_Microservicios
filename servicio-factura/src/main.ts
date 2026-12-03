import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  if (process.env.ENVIRONMENT === 'development') {
    const config = new DocumentBuilder()
      .setTitle('Servicio de facturas')
      .setDescription('API para administrar facturas y sus detalles.')
      .setVersion('1.0.0')
      .addTag('Facturas')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'BearerAuth'
      )
      .addSecurityRequirements('BearerAuth')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs/facturas', app, document, {
      jsonDocumentUrl: 'docs/facturas/openapi.json',
      swaggerUrl: '/docs/facturas/openapi.json'
    });
  }
  await app.listen(process.env.PORT ?? 3003, '0.0.0.0');
}
await bootstrap();
