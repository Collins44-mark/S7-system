import { Injectable } from '@nestjs/common';
import { ReportsRepository } from '../repositories/reports.repository';
import type { BusinessPrincipal } from '../../common/decorators/current-user.decorator';
import { OrderStatus, Prisma } from '../../prisma/generated-imports';
import type { ReportPeriod } from '../types/report-period';

export type { ReportPeriod } from '../types/report-period';

@Injectable()
export class ReportsService {
  constructor(private readonly reports: ReportsRepository) {}

  async dashboard(user: BusinessPrincipal, from?: string, to?: string) {
    const businessPk = user.sub;

    const items = await this.reports.findItemsForDashboard(businessPk);

    let totalUnits = 0;
    let stockValue = new Prisma.Decimal(0);
    let lowStockCount = 0;

    for (const it of items) {
      totalUnits += Number(it.quantity.toString());
      stockValue = stockValue.add(
        new Prisma.Decimal(it.buyingPrice.toString()).mul(it.quantity),
      );
      if (it.quantity.gt(0) && it.quantity.lte(it.lowStockThreshold)) {
        lowStockCount += 1;
      }
    }

    const today = this.reports.rangeForPeriod('daily');
    const requestedStart = from ? new Date(from) : null;
    const requestedEnd = to ? new Date(to) : null;
    const hasDateRange =
      requestedStart != null &&
      requestedEnd != null &&
      !Number.isNaN(requestedStart.getTime()) &&
      !Number.isNaN(requestedEnd.getTime());

    const orderWhere: Prisma.OrderWhereInput = {
      businessId: businessPk,
      status: { not: OrderStatus.CANCELLED },
      ...(hasDateRange
        ? { createdAt: { gte: requestedStart, lte: requestedEnd } }
        : {}),
    };
    const [profitAgg, discountAgg, expenseAgg] = await Promise.all([
      this.reports.aggregateOrderItemsForOrders(orderWhere),
      this.reports.aggregateDiscount(orderWhere),
      this.reports.aggregateExpenses(
        businessPk,
        hasDateRange ? requestedStart : undefined,
        hasDateRange ? requestedEnd : undefined,
      ),
    ]);

    // The date filter controls the financial summary only. Recent orders keep
    // their existing "today" behaviour, and stock figures are always current.
    const recentOrders = await this.reports.findRecentOrders(
      businessPk,
      4,
      today.start,
      today.end,
    );

    return {
      totalItemSkus: items.length,
      totalUnitsInStock: totalUnits,
      stockValue: stockValue.toString(),
      totalProfitAllTime: new Prisma.Decimal(
        profitAgg._sum.lineProfit?.toString() ?? '0',
      )
        .sub(new Prisma.Decimal(discountAgg._sum.discount?.toString() ?? '0'))
        .toString(),
      expensesTotal: expenseAgg._sum.amount?.toString() ?? '0',
      lowStockCount,
      recentOrders,
    };
  }

  async sales(
    user: BusinessPrincipal,
    period?: ReportPeriod,
    from?: string,
    to?: string,
  ) {
    const businessPk = user.sub;
    let start: Date;
    let end: Date;
    if (from && to) {
      start = new Date(from);
      end = new Date(to);
    } else {
      const r = this.reports.rangeForPeriod(period ?? 'daily');
      start = r.start;
      end = r.end;
    }

    const orderWhere: Prisma.OrderWhereInput = {
      businessId: businessPk,
      status: { not: OrderStatus.CANCELLED },
      createdAt: { gte: start, lte: end },
    };

    const salesSum = await this.reports.aggregateSales(orderWhere);
    const discountAgg = await this.reports.aggregateDiscount(orderWhere);

    const itemAgg = await this.reports.aggregateOrderItemsForOrders(
      orderWhere,
    );

    const lineTotal = new Prisma.Decimal(
      itemAgg._sum.lineTotal?.toString() ?? '0',
    );
    const lineProfit = new Prisma.Decimal(
      itemAgg._sum.lineProfit?.toString() ?? '0',
    );
    const costOfGoodsSold = lineTotal.sub(lineProfit);

    return {
      period: period ?? 'custom',
      start: start.toISOString(),
      end: end.toISOString(),
      totalSales: salesSum._sum.totalAmount?.toString() ?? '0',
      totalProfit: lineProfit
        .sub(new Prisma.Decimal(discountAgg._sum.discount?.toString() ?? '0'))
        .toString(),
      costOfGoodsSold: costOfGoodsSold.toString(),
      itemsSold: itemAgg._sum.quantity?.toString() ?? '0',
    };
  }

  async timeseries(user: BusinessPrincipal, period: ReportPeriod) {
    const { start, end } = this.reports.rangeForPeriod(period);
    const orders = await this.reports.findOrdersInRange(
      user.sub,
      start,
      end,
    );
    const ids = orders.map((o: { id: string }) => o.id);
    const profitByOrder = new Map<string, Prisma.Decimal>();
    if (ids.length) {
      const groups = await this.reports.groupProfitByOrder(ids);
      for (const g of groups) {
        profitByOrder.set(
          g.orderId,
          g._sum.lineProfit ?? new Prisma.Decimal(0),
        );
      }
    }
    const bucket = new Map<
      string,
      { sales: Prisma.Decimal; profit: Prisma.Decimal }
    >();
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const cur = bucket.get(key) ?? {
        sales: new Prisma.Decimal(0),
        profit: new Prisma.Decimal(0),
      };
      cur.sales = cur.sales.add(new Prisma.Decimal(o.totalAmount.toString()));
      cur.profit = cur.profit.add(
        (profitByOrder.get(o.id) ?? new Prisma.Decimal(0)).sub(
          new Prisma.Decimal(o.discount.toString()),
        ),
      );
      bucket.set(key, cur);
    }
    const dates = [...bucket.keys()].sort();
    return {
      dates,
      sales: dates.map((d) => bucket.get(d)!.sales.toString()),
      profit: dates.map((d) => bucket.get(d)!.profit.toString()),
    };
  }

  async restocks(
    user: BusinessPrincipal,
    period?: ReportPeriod,
    from?: string,
    to?: string,
  ) {
    let fromD: Date | undefined;
    let toD: Date | undefined;
    if (from && to) {
      fromD = new Date(from);
      toD = new Date(to);
    } else if (period) {
      const range = this.reports.rangeForPeriod(period);
      fromD = range.start;
      toD = range.end;
    }
    const rows = await this.reports.findRestocks(user.sub, fromD, toD);
    return rows.map((row) => {
      const total = row.logs.reduce(
        (sum, log) => sum.add(new Prisma.Decimal(log.quantity.toString())),
        new Prisma.Decimal(0),
      );
      return {
        id: row.id,
        number: `RST-${String(row.sequence).padStart(2, '0')}`,
        createdAt: row.createdAt,
        notes: row.notes,
        totalQuantity: total.toString(),
        lines: row.logs.map((log) => ({
          id: log.id,
          name: log.item.name,
          unit: log.item.unit,
          quantity: log.quantity.toString(),
          quantityBefore: log.quantityBefore?.toString() ?? null,
          quantityAfter: log.quantityAfter?.toString() ?? null,
        })),
      };
    });
  }
}
