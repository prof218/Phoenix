import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { SessionModule } from './session/session.module';

@Module({
  imports: [PrismaModule, SessionModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
