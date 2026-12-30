import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { SettingsModule } from './settings/settings.module';
import { ProductsModule } from './products/products.module';
import { GameModule } from './game/game.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UploadsController } from './common/uploads.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    DatabaseModule,
    AuthModule,
    SettingsModule,
    ProductsModule,
    GameModule,
    DashboardModule,
  ],
  controllers: [UploadsController],
})
export class AppModule {}
