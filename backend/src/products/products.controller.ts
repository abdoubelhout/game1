import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  // Public — the game board only ever needs the active product set.
  @Get()
  listActive() {
    return this.products.listActive();
  }

  @UseGuards(JwtAuthGuard)
  @Get('all')
  listAll() {
    return this.products.listAll();
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() body: { name: string; sku: string; imageUrl?: string }) {
    return this.products.create(body);
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: { name?: string; sku?: string; imageUrl?: string; active?: boolean; sortOrder?: number },
  ) {
    return this.products.update(Number(id), body);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.products.remove(Number(id));
  }
}
