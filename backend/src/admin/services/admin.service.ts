import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { BusinessesRepository } from '../../auth/repositories/businesses.repository';
import type { CreateBusinessDto } from '../dto/create-business.dto';
import type { UpdateBusinessDto } from '../dto/update-business.dto';

@Injectable()
export class AdminService {
  constructor(private readonly businesses: BusinessesRepository) {}

  listBusinesses() {
    return this.businesses.findManyOrdered();
  }

  async createBusiness(dto: CreateBusinessDto) {
    if (
      dto.subscriptionMonths !== undefined &&
      dto.subscriptionExpiresAt !== undefined
    ) {
      throw new BadRequestException(
        'Choose a subscription duration or a custom expiry, not both',
      );
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const uniqueCode = await this.allocateNextUniqueCode();
    let subscriptionExpiresAt = dto.subscriptionMonths
      ? this.addMonths(new Date(), dto.subscriptionMonths)
      : undefined;
    if (dto.subscriptionExpiresAt !== undefined) {
      subscriptionExpiresAt = new Date(dto.subscriptionExpiresAt);
      if (subscriptionExpiresAt <= new Date()) {
        throw new BadRequestException('Custom subscription expiry must be in the future');
      }
    }
    try {
      return await this.businesses.createBusiness({
        name: dto.name.trim(),
        uniqueCode,
        passwordHash,
        subscriptionExpiresAt,
        ownerName: dto.ownerName?.trim() || undefined,
        phone: dto.phone?.trim() || undefined,
        address: dto.address?.trim() || undefined,
      });
    } catch {
      throw new BadRequestException('Could not create business (try again)');
    }
  }

  async updateBusiness(id: string, dto: UpdateBusinessDto) {
    const row = await this.businesses.findById(id);
    if (!row) {
      throw new NotFoundException('Business not found');
    }
    if (
      dto.subscriptionMonths !== undefined &&
      dto.subscriptionExpiresAt !== undefined
    ) {
      throw new BadRequestException(
        'Choose a subscription duration or a custom expiry, not both',
      );
    }
    if (
      dto.isActive === false &&
      (dto.subscriptionMonths !== undefined || dto.subscriptionExpiresAt !== undefined)
    ) {
      throw new BadRequestException(
        'A subscription can only be assigned to an active business',
      );
    }

    const data: {
      name?: string;
      ownerName?: string | null;
      phone?: string | null;
      address?: string | null;
      isActive?: boolean;
      subscriptionExpiresAt?: Date;
    } = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.ownerName !== undefined) {
      data.ownerName = dto.ownerName.trim() || null;
    }
    if (dto.phone !== undefined) {
      data.phone = dto.phone.trim() || null;
    }
    if (dto.address !== undefined) {
      data.address = dto.address.trim() || null;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }
    if (dto.subscriptionMonths !== undefined) {
      const now = new Date();
      const base =
        row.subscriptionExpiresAt && row.subscriptionExpiresAt > now
          ? row.subscriptionExpiresAt
          : now;
      data.subscriptionExpiresAt = this.addMonths(base, dto.subscriptionMonths);
      data.isActive = true;
    }
    if (dto.subscriptionExpiresAt !== undefined) {
      const expiresAt = new Date(dto.subscriptionExpiresAt);
      if (expiresAt <= new Date()) {
        throw new BadRequestException('Custom subscription expiry must be in the future');
      }
      data.subscriptionExpiresAt = expiresAt;
      data.isActive = true;
    }
    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Provide name and/or isActive');
    }
    return this.businesses.updateById(id, data);
  }

  private addMonths(from: Date, months: number): Date {
    const expiresAt = new Date(from);
    expiresAt.setMonth(expiresAt.getMonth() + months);
    return expiresAt;
  }

  /** Sequential S7-XXXX — max numeric suffix + 1, padded to 4 digits */
  private async allocateNextUniqueCode(): Promise<string> {
    const rows = await this.businesses.findAllUniqueCodes();
    let max = 0;
    for (const { uniqueCode } of rows) {
      const m = /^S7-(\d+)$/.exec(uniqueCode);
      if (m) {
        max = Math.max(max, parseInt(m[1], 10));
      }
    }
    const next = max + 1;
    if (next > 9999) {
      throw new BadRequestException(
        'Business ID sequence exhausted (max S7-9999)',
      );
    }
    return `S7-${String(next).padStart(4, '0')}`;
  }
}
