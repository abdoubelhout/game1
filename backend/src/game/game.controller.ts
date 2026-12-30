import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GameService, RecordSessionInput } from './game.service';

@Controller('game')
export class GameController {
  constructor(private readonly game: GameService) {}

  // Public — the player's browser reports the outcome of each round itself.
  @Post('sessions')
  record(@Body() body: RecordSessionInput) {
    return this.game.recordSession(body);
  }

  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  list(@Query('limit') limit?: string) {
    return this.game.list(limit ? Number(limit) : undefined);
  }
}
