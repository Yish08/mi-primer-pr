import Category from "../models/Category.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

const LOW_STOCK_THRESHOLD = 5;
const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const toLocalDayKey = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

const toLocalMonthKey = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// Cobrado = pagada y no cancelada; Por cobrar = activa (no cancelada) pendiente de pago
const isPaidSale = (order) =>
  order.status !== "cancelled" && order.paymentStatus === "paid";

const isPendingReceivable = (order) =>
  order.status !== "cancelled" && order.paymentStatus !== "paid";

const getPaidDate = (order) =>
  order.paidAt || order.updatedAt || order.createdAt || new Date();

const createEmptyPeriod = (keyField, keyValue) => ({
  [keyField]: keyValue,
  revenue: 0,
  orders: 0,
  paidRevenue: 0,
  paidOrders: 0,
  pendingRevenue: 0,
  pendingOrders: 0,
  totalRevenue: 0,
  totalOrders: 0,
  items: 0,
});

const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      totalCategories,
      products,
      users,
      orders,
    ] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments(),
      Order.countDocuments(),
      Category.countDocuments(),
      Product.find().populate("category", "name").sort({ createdAt: -1 }),
      User.find().select("-password -refreshTokenId").sort({ createdAt: -1 }),
      Order.find()
        .sort({ createdAt: -1 })
        .populate("user", "name email")
        .populate("products.productId", "name price imagesUrl")
        .populate("address")
        .populate("paymentMethod", "type last4 cardHolderName"),
    ]);

    const paidOrders = orders.filter(isPaidSale);
    const pendingReceivableOrders = orders.filter(isPendingReceivable);

    const totalRevenue = paidOrders.reduce(
      (sum, order) => sum + (Number(order.totalPrice) || 0),
      0,
    );
    const pendingRevenue = pendingReceivableOrders.reduce(
      (sum, order) => sum + (Number(order.totalPrice) || 0),
      0,
    );
    const averageOrderValue =
      paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    // Salud de inventario
    let outOfStockCount = 0;
    let lowStockCount = 0;
    let inStockCount = 0;
    const categoryCountMap = new Map();

    for (const product of products) {
      const stock = Number(product.stock) || 0;
      if (stock <= 0) outOfStockCount += 1;
      else if (stock <= LOW_STOCK_THRESHOLD) lowStockCount += 1;
      else inStockCount += 1;

      const catName = product.category?.name || "Sin categoría";
      const prev = categoryCountMap.get(catName) || {
        name: catName,
        count: 0,
        stock: 0,
      };
      prev.count += 1;
      prev.stock += stock;
      categoryCountMap.set(catName, prev);
    }

    // Órdenes por estado, por mes y por día (separando Cobrado vs Por cobrar)
    const statusMap = Object.fromEntries(
      ORDER_STATUSES.map((status) => [status, 0]),
    );
    const revenueByMonthMap = new Map();
    const ordersByDayMap = new Map();
    const productSalesMap = new Map();

    const now = new Date();
    const todayKey = toLocalDayKey(now);
    const thirtyDaysAgo = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 29,
    );
    const thirtyDaysAgoKey = toLocalDayKey(thirtyDaysAgo);

    for (const order of orders) {
      const status = order.status || "pending";
      statusMap[status] = (statusMap[status] || 0) + 1;

      const paid = isPaidSale(order);
      const pending = isPendingReceivable(order);
      if (!paid && !pending) {
        continue;
      }

      const eventDate = paid
        ? getPaidDate(order)
        : order.createdAt || new Date();
      const dayKey = toLocalDayKey(eventDate);
      const monthKey = toLocalMonthKey(eventDate);
      const orderTotal = Number(order.totalPrice) || 0;
      const orderItemsCount = (order.products || []).reduce(
        (sum, it) => sum + (Number(it.quantity) || 0),
        0,
      );

      const prevDay =
        ordersByDayMap.get(dayKey) || createEmptyPeriod("date", dayKey);
      const prevMonth =
        revenueByMonthMap.get(monthKey) ||
        createEmptyPeriod("period", monthKey);

      if (paid) {
        prevDay.paidRevenue += orderTotal;
        prevDay.paidOrders += 1;
        prevDay.revenue = prevDay.paidRevenue;
        prevDay.orders = prevDay.paidOrders;

        prevMonth.paidRevenue += orderTotal;
        prevMonth.paidOrders += 1;
        prevMonth.revenue = prevMonth.paidRevenue;
        prevMonth.orders = prevMonth.paidOrders;

        for (const item of order.products || []) {
          const prodId = String(item.productId?._id || item.productId || "");
          if (!prodId) continue;
          const prodName = item.productId?.name || "Producto";
          const prevProd = productSalesMap.get(prodId) || {
            productId: prodId,
            name: prodName,
            unitsSold: 0,
            revenue: 0,
          };
          const qty = Number(item.quantity) || 0;
          const price = Number(item.price) || 0;
          prevProd.unitsSold += qty;
          prevProd.revenue += qty * price;
          productSalesMap.set(prodId, prevProd);
        }
      } else if (pending) {
        prevDay.pendingRevenue += orderTotal;
        prevDay.pendingOrders += 1;

        prevMonth.pendingRevenue += orderTotal;
        prevMonth.pendingOrders += 1;
      }

      prevDay.totalRevenue = prevDay.paidRevenue + prevDay.pendingRevenue;
      prevDay.totalOrders = prevDay.paidOrders + prevDay.pendingOrders;
      prevDay.items += orderItemsCount;
      ordersByDayMap.set(dayKey, prevDay);

      prevMonth.totalRevenue =
        prevMonth.paidRevenue + prevMonth.pendingRevenue;
      prevMonth.totalOrders = prevMonth.paidOrders + prevMonth.pendingOrders;
      prevMonth.items += orderItemsCount;
      revenueByMonthMap.set(monthKey, prevMonth);
    }

    const ordersByStatus = ORDER_STATUSES.map((status) => ({
      status,
      count: statusMap[status] || 0,
    }));

    const revenueByMonth = Array.from(revenueByMonthMap.values())
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-6);

    const ordersByDay = Array.from(ordersByDayMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    // Ventas de los últimos 30 días (incluye el día de hoy para ver cambios al instante)
    const last30Map = new Map();
    for (const dayEntry of ordersByDay) {
      if (dayEntry.date >= thirtyDaysAgoKey && dayEntry.date <= todayKey) {
        last30Map.set(dayEntry.date, dayEntry);
      }
    }
    if (!last30Map.has(todayKey)) {
      last30Map.set(todayKey, createEmptyPeriod("date", todayKey));
    }
    const salesLast30Days = Array.from(last30Map.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    const productsByCategory = Array.from(categoryCountMap.values()).sort(
      (a, b) => b.count - a.count,
    );

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    const adminUsersCount = users.filter((u) => u.role === "admin").length;
    const customerUsersCount = users.length - adminUsersCount;

    res.status(200).json({
      totalProducts,
      totalUsers,
      totalOrders,
      totalCategories,
      totals: {
        products: totalProducts,
        users: totalUsers,
        orders: totalOrders,
        paidOrders: paidOrders.length,
        pendingOrders: pendingReceivableOrders.length,
        categories: totalCategories,
        totalRevenue,
        pendingRevenue,
        averageOrderValue,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        adminUsersCount,
        customerUsersCount,
      },
      charts: {
        ordersByStatus,
        revenueByMonth,
        ordersByDay,
        salesLast30Days,
        productsByCategory,
        topProducts,
      },
      products,
      users,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

export { getAdminStats };
