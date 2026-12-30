import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SettingsInput, SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  // Public — the game page and the admin login screen both need the
  // current theme (colors + logo) before anyone is authenticated.
  @Get()
  get() {
    return this.settings.get();
  }

  @UseGuards(JwtAuthGuard)
  @Put()
  update(@Body() body: SettingsInput) {
    return this.settings.update(body);
  }
}
