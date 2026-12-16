import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

const businessPublicSelect = {
  id: true,
  name: true,
  uniqueCode: true,
  createdAt: true,
  receiptPaperWidthMm: true,
  printReceiptAfterSale: true,
  phone: true,
  email: true,
  address: true,
  poBox: true,
  tin: true,
  vrn: true,
  ownerName: true,
  logoDataUrl: true,
  dashboardDynamicBackground: true,
  dashboardWeatherEffects: true,
  dashboardSeasonalTheme: true,
} as const;

@Injectable()
export class BusinessesRepository {
  constructor(private readonly prisma: PrismaService) {}

  canSignIn(business: {
    isActive: boolean;
    subscriptionExpiresAt: Date | null;
  }) {
    return (
      business.isActive &&
      (!business.subscriptionExpiresAt ||
        business.subscriptionExpiresAt.getTime() > Date.now())
    );
  }

  findByUniqueCode(uniqueCode: string) {
    return this.prisma.business.findUnique({ where: { uniqueCode } });
  }

  findById(id: string) {
    return this.prisma.business.findUnique({ where: { id } });
  }

  updateById(
    id: string,
    data: {
      name?: string;
      ownerName?: string | null;
      phone?: string | null;
      address?: string | null;
      isActive?: boolean;
      subscriptionExpiresAt?: Date;
    },
  ) {
    return this.prisma.business.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        uniqueCode: true,
        isActive: true,
        ownerName: true,
        phone: true,
        address: true,
        subscriptionExpiresAt: true,
        createdAt: true,
      },
    });
  }

  findPublicProfile(businessPk: string) {
    return this.prisma.business.findUniqueOrThrow({
      where: { id: businessPk },
      select: businessPublicSelect,
    });
  }

  updatePublicProfile(
    businessPk: string,
    data: {
      name?: string;
      ownerName?: string | null;
      phone?: string | null;
      email?: string | null;
      address?: string | null;
      poBox?: string | null;
      tin?: string | null;
      vrn?: string | null;
      logoDataUrl?: string | null;
      receiptPaperWidthMm?: number | null;
      printReceiptAfterSale?: boolean;
      dashboardDynamicBackground?: boolean;
      dashboardWeatherEffects?: boolean;
      dashboardSeasonalTheme?: boolean;
    },
  ) {
    return this.prisma.business.update({
      where: { id: businessPk },
      data,
      select: businessPublicSelect,
    });
  }

  /** Load minimal fields after JWT claims */
  findByIdForAuth(id: string) {
    return this.prisma.business.findUnique({
      where: { id },
      select: {
        id: true,
        uniqueCode: true,
        isActive: true,
        ownerName: true,
        phone: true,
        address: true,
        subscriptionExpiresAt: true,
      },
    });
  }

  findManyOrdered() {
    return this.prisma.business.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        uniqueCode: true,
        isActive: true,
        ownerName: true,
        phone: true,
        address: true,
        subscriptionExpiresAt: true,
        createdAt: true,
      },
    });
  }

  createBusiness(data: {
    name: string;
    uniqueCode: string;
    passwordHash: string;
    subscriptionExpiresAt?: Date;
    ownerName?: string;
    phone?: string;
    address?: string;
  }) {
    return this.prisma.business.create({
      data,
      select: {
        id: true,
        name: true,
        uniqueCode: true,
        isActive: true,
        ownerName: true,
        phone: true,
        address: true,
        subscriptionExpiresAt: true,
        createdAt: true,
      },
    });
  }

  setActive(id: string, isActive: boolean) {
    return this.prisma.business.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        uniqueCode: true,
        isActive: true,
        subscriptionExpiresAt: true,
        createdAt: true,
      },
    });
  }

  findAllUniqueCodes() {
    return this.prisma.business.findMany({
      select: { uniqueCode: true },
    });
  }
}
