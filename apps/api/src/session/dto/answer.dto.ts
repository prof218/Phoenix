import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class AnswerDto {
  @IsString()
  @IsNotEmpty()
  screenId!: string;

  @IsOptional()
  answer!: any;
}
