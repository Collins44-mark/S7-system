import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateBusinessDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  /** Extends the subscription from its current expiry, or from today when expired. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  subscriptionMonths?: number;

  /** An explicit expiry for a custom subscription. */
  @IsOptional()
  @IsDateString()
  subscriptionExpiresAt?: string;
}
