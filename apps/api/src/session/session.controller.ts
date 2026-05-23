import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { SessionService } from './session.service';
import { StartSessionDto } from './dto/start-session.dto';
import { AnswerDto } from './dto/answer.dto';

@Controller('session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('start')
  startSession(@Body() dto: StartSessionDto) {
    return this.sessionService.startSession(dto);
  }

  @Post(':id/answer')
  submitAnswer(
    @Param('id') id: string,
    @Body() dto: AnswerDto,
  ) {
    return this.sessionService.submitAnswer(id, dto);
  }

  @Get(':id')
  getSession(@Param('id') id: string) {
    return this.sessionService.getSession(id);
  }
}
