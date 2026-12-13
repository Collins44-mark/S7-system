import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateBusinessDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  /** Subscription length in calendar months. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  subscriptionMonths?: number;

  @IsOptional()
  @IsDateString()
  subscriptionExpiresAt?: string;
}
