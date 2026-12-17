import { Fragment, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Badge from "../components/common/Badge/Badge";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage/ErrorMessage";
import Icon from "../components/common/Icon/Icon";
import Loading from "../components/common/Loading/Loading";
import { getFetchErrorMessage } from "../hooks/useFetch";
import { getAdminStats, updateOrderStatus } from "../services/adminService";
import "./AdminProducts.css";
import "./AdminDashboard.css";

const PLACEHOLDER_IMAGE = "/img/products/placeholder.svg";
const LOW_STOCK_THRESHOLD = 5;

const ORDER_STATUS_META = {
  pending: { label: "Pendiente", color: "#f59e0b", variant: "warning" },
  processing: { label: "En proceso", color: "#3eb7ea", variant: "info" },
  shipped: { label: "Enviado", color: "#8677b5", variant: "info" },
  delivered: { label: "Entregado", color: "#79bf87", variant: "success" },
  cancelled: { label: "Cancelado", color: "#dc2626", variant: "error" },
};

const PAYMENT_STATUS_META = {
  pending: { label: "Pendiente", variant: "warning" },
  paid: { label: "Pagado", variant: "success" },
  failed: { label: "Fallido", variant: "error" },
  refunded: { label: "Reembolsado", variant: "info" },
};

const PAYMENT_TYPE_LABELS = {
  credit_card: "Tarjeta de crédito",
  debit_card: "Tarjeta de débito",
  paypal: "PayPal",
  bank_transfer: "Transferencia bancaria",
  cash_on_delivery: "Pago contra entrega",
};

const formatMoney = (value = 0) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

const formatDateTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const formatPeriodLabel = (period) => {
  if (!period || !period.includes("-")) return period || "";
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("es-MX", { month: "short", year: "2-digit" });
};

const formatDayLabel = (dayStr) => {
  if (!dayStr || !dayStr.includes("-")) return dayStr || "";
  const [year, month, day] = dayStr.split("-");
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("orders");
  const [dailyRange, setDailyRange] = useState("30d");
  const [dailyMetric, setDailyMetric] = useState("revenue");
  const [selectedDailyDate, setSelectedDailyDate] = useState(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [productStockFilter, setProductStockFilter] = useState("all");
  const [userRoleFilter, setUserRoleFilter] = useState("all");

  // Detalle de orden seleccionada + edición rápida de estado y pago
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [draftStatus, setDraftStatus] = useState("");
  const [draftPaymentStatus, setDraftPaymentStatus] = useState("");
  const [orderSaveFeedback, setOrderSaveFeedback] = useState(null);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: getAdminStats,
  });

  const error = queryError
    ? getFetchErrorMessage(queryError, {
        preferBackendMessage: true,
        defaultErrorMessage: "No se pudieron cargar las métricas del panel",
      })
    : null;

  const updateOrderMutation = useMutation({
    mutationFn: ({ orderId, status, paymentStatus }) =>
      updateOrderStatus(orderId, { status, paymentStatus }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      setOrderSaveFeedback({
        type: "success",
        text: "Orden actualizada y gráficas recalculadas.",
      });
    },
    onError: (err) => {
      setOrderSaveFeedback({
        type: "error",
        text:
          err.response?.data?.message ||
          "No se pudo actualizar el estado de la orden.",
      });
    },
  });

  const savingOrder = updateOrderMutation.isPending;

  const totals = data?.totals || {};
  const charts = data?.charts || {};
  const products = useMemo(() => data?.products || [], [data]);
  const orders = useMemo(() => data?.orders || [], [data]);
  const users = useMemo(() => data?.users || [], [data]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === "all") return orders;
    return orders.filter((order) => order.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => String(o._id) === String(selectedOrderId)) || null,
    [orders, selectedOrderId],
  );

  const filteredProducts = useMemo(() => {
    if (productStockFilter === "out") {
      return products.filter((p) => (Number(p.stock) || 0) <= 0);
    }
    if (productStockFilter === "low") {
      return products.filter((p) => {
        const s = Number(p.stock) || 0;
        return s > 0 && s <= LOW_STOCK_THRESHOLD;
      });
    }
    return products;
  }, [products, productStockFilter]);

  const filteredUsers = useMemo(() => {
    if (userRoleFilter === "all") return users;
    return users.filter((u) => u.role === userRoleFilter);
  }, [users, userRoleFilter]);

  const handleSelectOrder = (order) => {
    const orderId = String(order._id);
    if (String(selectedOrderId) === orderId) {
      setSelectedOrderId(null);
      setOrderSaveFeedback(null);
      return;
    }
    setSelectedOrderId(orderId);
    setDraftStatus(order.status || "pending");
    setDraftPaymentStatus(order.paymentStatus || "pending");
    setOrderSaveFeedback(null);
  };

  const handleSaveOrderChanges = () => {
    if (!selectedOrder || savingOrder) return;
    setOrderSaveFeedback(null);
    updateOrderMutation.mutate({
      orderId: selectedOrder._id,
      status: draftStatus,
      paymentStatus: draftPaymentStatus,
    });
  };

  // Cálculos para la gráfica de dona SVG (órdenes por estado)
  const donutSegments = useMemo(() => {
    const items = charts.ordersByStatus || [];
    const total = items.reduce((sum, item) => sum + item.count, 0);
    if (total === 0) return [];
    const circumference = 2 * Math.PI * 52;
    let offset = 0;

    return items
      .filter((item) => item.count > 0)
      .map((item) => {
        const fraction = item.count / total;
        const dash = fraction * circumference;
        const segment = {
          ...item,
          percentage: Math.round(fraction * 100),
          color: ORDER_STATUS_META[item.status]?.color || "#6b7280",
          label: ORDER_STATUS_META[item.status]?.label || item.status,
          dashArray: `${dash} ${circumference - dash}`,
          dashOffset: -offset,
        };
        offset += dash;
        return segment;
      });
  }, [charts.ordersByStatus]);

  const revenueSeries = charts.revenueByMonth || [];
  const maxRevenue = Math.max(
    ...revenueSeries.map((item) =>
      Math.max(item.paidRevenue ?? item.revenue ?? 0, item.pendingRevenue ?? 0),
    ),
    1,
  );

  const dailySeries =
    dailyRange === "30d"
      ? charts.salesLast30Days || charts.ordersByDay || []
      : charts.ordersByDay || [];

  const maxDailyValue = Math.max(
    ...dailySeries.map((item) =>
      dailyMetric === "orders"
        ? Math.max(item.paidOrders ?? item.orders ?? 0, item.pendingOrders ?? 0)
        : Math.max(
            item.paidRevenue ?? item.revenue ?? 0,
            item.pendingRevenue ?? 0,
          ),
    ),
    1,
  );

  const bestDay = dailySeries.reduce(
    (best, item) =>
      !best ||
      (item.paidRevenue ?? item.revenue ?? 0) >
        (best.paidRevenue ?? best.revenue ?? 0)
        ? item
        : best,
    null,
  );

  const dailyTotals = dailySeries.reduce(
    (acc, item) => ({
      paidOrders: acc.paidOrders + (item.paidOrders ?? item.orders ?? 0),
      paidRevenue: acc.paidRevenue + (item.paidRevenue ?? item.revenue ?? 0),
      pendingOrders: acc.pendingOrders + (item.pendingOrders ?? 0),
      pendingRevenue: acc.pendingRevenue + (item.pendingRevenue ?? 0),
    }),
    { paidOrders: 0, paidRevenue: 0, pendingOrders: 0, pendingRevenue: 0 },
  );

  const activeDailyItem =
    (selectedDailyDate &&
      dailySeries.find((item) => item.date === selectedDailyDate)) ||
    dailySeries[dailySeries.length - 1] ||
    null;

  const categorySeries = charts.productsByCategory || [];
  const maxCategoryCount = Math.max(
    ...categorySeries.map((item) => item.count || 0),
    1,
  );

  const topProducts = charts.topProducts || [];

  if (loading) {
    return (
      <div className="admin-page">
        <Loading message="Cargando métricas del panel..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-page">
        <ErrorMessage message={error}>
          <div style={{ marginTop: "12px" }}>
            <Button onClick={refetch}>Reintentar</Button>
          </div>
        </ErrorMessage>
      </div>
    );
  }

  const selectedSubtotal = selectedOrder
    ? (selectedOrder.products || []).reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0,
      )
    : 0;
  const selectedShipping = Number(selectedOrder?.shippingCost) || 0;
  const selectedTotal = Number(selectedOrder?.totalPrice) || 0;
  const selectedTax = Math.max(
    selectedTotal - selectedSubtotal - selectedShipping,
    0,
  );

  return (
    <div className="admin-page admin-dashboard">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>Dashboard de métricas</h1>
          <p className="admin-subtitle">
            Resumen en tiempo real de ventas pagadas, inventario y clientes de eShop.
          </p>
        </div>
        <div className="dashboard-header-actions">
          <Button variant="outline" onClick={refetch}>
            Actualizar
          </Button>
          <Button onClick={() => navigate("/admin/products/new")}>
            Crear producto
          </Button>
        </div>
      </header>

      {/* 1. TARJETAS KPI PRINCIPALES */}
      <section className="dashboard-kpi-grid" aria-label="Métricas principales">
        <article className="dashboard-kpi-card">
          <div className="dashboard-kpi-head">
            <span className="dashboard-kpi-label">Productos en catálogo</span>
            <span className="dashboard-kpi-icon kpi-blue" aria-hidden="true">
              <Icon name="package" size={20} />
            </span>
          </div>
          <p className="dashboard-kpi-value" data-testid="kpi-products">
            {data?.totalProducts ?? 0}
          </p>
          <p className="dashboard-kpi-meta">
            {totals.outOfStockCount || 0} agotados · {totals.lowStockCount || 0}{" "}
            con stock bajo
          </p>
        </article>

        <article className="dashboard-kpi-card">
          <div className="dashboard-kpi-head">
            <span className="dashboard-kpi-label">Usuarios registrados</span>
            <span className="dashboard-kpi-icon kpi-purple" aria-hidden="true">
              <Icon name="user" size={20} />
            </span>
          </div>
          <p className="dashboard-kpi-value" data-testid="kpi-users">
            {data?.totalUsers ?? 0}
          </p>
          <p className="dashboard-kpi-meta">
            {totals.customerUsersCount || 0} clientes ·{" "}
            {totals.adminUsersCount || 0} admins
          </p>
        </article>

        <article className="dashboard-kpi-card">
          <div className="dashboard-kpi-head">
            <span className="dashboard-kpi-label">Órdenes totales</span>
            <span className="dashboard-kpi-icon kpi-pink" aria-hidden="true">
              <Icon name="shoppingCart" size={20} />
            </span>
          </div>
          <p className="dashboard-kpi-value" data-testid="kpi-orders">
            {data?.totalOrders ?? 0}
          </p>
          <p className="dashboard-kpi-meta">
            {totals.paidOrders ?? 0} pagadas ·{" "}
            {(charts.ordersByStatus || []).find((s) => s.status === "pending")
              ?.count || 0}{" "}
            pendientes
          </p>
        </article>

        <article className="dashboard-kpi-card">
          <div className="dashboard-kpi-head">
            <span className="dashboard-kpi-label">Ingresos cobrados</span>
            <span className="dashboard-kpi-icon kpi-green" aria-hidden="true">
              <Icon name="tag" size={20} />
            </span>
          </div>
          <p className="dashboard-kpi-value" data-testid="kpi-revenue">
            {formatMoney(totals.totalRevenue)}
          </p>
          <p className="dashboard-kpi-meta">
            Por cobrar: {formatMoney(totals.pendingRevenue)} · Ticket prom.:{" "}
            {formatMoney(totals.averageOrderValue)}
          </p>
        </article>
      </section>

      {/* 2. GRÁFICAS Y ESTADÍSTICAS */}
      <section className="dashboard-charts-grid" aria-label="Gráficas de eShop">
        {/* Gráfica principal: Ventas de los últimos 30 días (Cobrado vs Por cobrar + tooltip al pasar el mouse) */}
        <article className="dashboard-panel dashboard-panel--wide">
          <div className="dashboard-panel-head dashboard-panel-head--row">
            <div>
              <h2>
                {dailyRange === "30d"
                  ? "Ventas de los últimos 30 días"
                  : "Compras por día (histórico)"}
              </h2>
              <p className="muted">
                Separado entre lo cobrado y lo que está por cobrar. Pasa el
                mouse o toca cualquier día para ver el detalle completo.
              </p>
            </div>
            <div className="dashboard-chart-controls">
              <div className="dashboard-filters" role="group" aria-label="Periodo">
                <button
                  type="button"
                  className={`filter-chip ${dailyRange === "30d" ? "active" : ""}`}
                  onClick={() => setDailyRange("30d")}
                >
                  Últimos 30 días
                </button>
                <button
                  type="button"
                  className={`filter-chip ${dailyRange === "all" ? "active" : ""}`}
                  onClick={() => setDailyRange("all")}
                >
                  Histórico
                </button>
              </div>
              <div className="dashboard-filters" role="group" aria-label="Métrica diaria">
                <button
                  type="button"
                  className={`filter-chip ${dailyMetric === "revenue" ? "active" : ""}`}
                  onClick={() => setDailyMetric("revenue")}
                >
                  Ingresos ($)
                </button>
                <button
                  type="button"
                  className={`filter-chip ${dailyMetric === "orders" ? "active" : ""}`}
                  onClick={() => setDailyMetric("orders")}
                >
                  # Órdenes
                </button>
              </div>
            </div>
          </div>

          <div className="chart-legend-row">
            <div className="chart-series-legend">
              <span className="series-legend-item">
                <span className="series-swatch series-swatch--paid" />
                Cobrado: <strong>{formatMoney(dailyTotals.paidRevenue)}</strong> (
                {dailyTotals.paidOrders})
              </span>
              <span className="series-legend-item">
                <span className="series-swatch series-swatch--pending" />
                Por cobrar:{" "}
                <strong>{formatMoney(dailyTotals.pendingRevenue)}</strong> (
                {dailyTotals.pendingOrders})
              </span>
            </div>
            {bestDay && (bestDay.paidRevenue ?? bestDay.revenue ?? 0) > 0 && (
              <span className="inv-pill inv-ok">
                Mejor día cobrado: <strong>{formatDayLabel(bestDay.date)}</strong> (
                {formatMoney(bestDay.paidRevenue ?? bestDay.revenue)})
              </span>
            )}
          </div>

          {dailySeries.length > 0 ? (
            <div
              className="bar-chart bar-chart--daily"
              role="img"
              aria-label="Gráfica de ventas cobradas y por cobrar por día"
            >
              {dailySeries.map((item) => {
                const paidRev = item.paidRevenue ?? item.revenue ?? 0;
                const pendingRev = item.pendingRevenue ?? 0;
                const paidCount = item.paidOrders ?? item.orders ?? 0;
                const pendingCount = item.pendingOrders ?? 0;
                const dayTotalRev = paidRev + pendingRev;
                const dayTotalCount = paidCount + pendingCount;

                const paidMetricVal =
                  dailyMetric === "orders" ? paidCount : paidRev;
                const pendingMetricVal =
                  dailyMetric === "orders" ? pendingCount : pendingRev;

                const paidHeight =
                  paidMetricVal > 0
                    ? Math.max(
                        Math.round((paidMetricVal / maxDailyValue) * 100),
                        10,
                      )
                    : 0;
                const pendingHeight =
                  pendingMetricVal > 0
                    ? Math.max(
                        Math.round((pendingMetricVal / maxDailyValue) * 100),
                        10,
                      )
                    : 0;

                const isSelectedDay = activeDailyItem?.date === item.date;

                return (
                  <div
                    key={item.date}
                    className={`bar-chart-col bar-chart-col--daily bar-chart-col--interactive${
                      isSelectedDay ? " is-selected" : ""
                    }`}
                    tabIndex={0}
                    onClick={() => setSelectedDailyDate(item.date)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedDailyDate(item.date);
                      }
                    }}
                  >
                    {/* Tooltip detallado al pasar el mouse */}
                    <div className="bar-tooltip" role="tooltip">
                      <strong className="bar-tooltip-title">
                        {formatDayLabel(item.date)}
                      </strong>
                      <div className="bar-tooltip-row">
                        <span>
                          <i className="series-dot series-swatch--paid" />
                          Cobrado
                        </span>
                        <strong>
                          {formatMoney(paidRev)} ({paidCount})
                        </strong>
                      </div>
                      <div className="bar-tooltip-row">
                        <span>
                          <i className="series-dot series-swatch--pending" />
                          Por cobrar
                        </span>
                        <strong>
                          {formatMoney(pendingRev)} ({pendingCount})
                        </strong>
                      </div>
                      <div className="bar-tooltip-row bar-tooltip-row--total">
                        <span>Total del día</span>
                        <strong>
                          {formatMoney(dayTotalRev)} ({dayTotalCount})
                        </strong>
                      </div>
                    </div>

                    <span className="bar-chart-amount">
                      {dailyMetric === "orders"
                        ? `${dayTotalCount}`
                        : formatMoney(dayTotalRev)}
                    </span>

                    <div className="bar-chart-pair">
                      <div className="bar-chart-track bar-chart-track--narrow">
                        <div
                          className="bar-chart-fill bar-chart-fill--daily"
                          style={{ height: `${paidHeight}%` }}
                        />
                      </div>
                      <div className="bar-chart-track bar-chart-track--narrow">
                        <div
                          className="bar-chart-fill bar-chart-fill--pending"
                          style={{ height: `${pendingHeight}%` }}
                        />
                      </div>
                    </div>

                    <span className="bar-chart-label">
                      {formatDayLabel(item.date)}
                    </span>
                    <span className="bar-chart-sub">
                      {paidCount} cob · {pendingCount} pend
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="dashboard-empty">
              Todavía no hay ventas en este periodo.
            </p>
          )}

          {activeDailyItem && (
            <div className="bar-mobile-detail" aria-live="polite">
              <span className="bar-mobile-detail-title">
                Detalle del {formatDayLabel(activeDailyItem.date)}
              </span>
              <div className="bar-mobile-detail-items">
                <span className="bar-mobile-detail-item">
                  <i className="series-dot series-swatch--paid" />
                  Cobrado:{" "}
                  <strong>
                    {formatMoney(
                      activeDailyItem.paidRevenue ??
                        activeDailyItem.revenue ??
                        0,
                    )}{" "}
                    ({activeDailyItem.paidOrders ?? activeDailyItem.orders ?? 0})
                  </strong>
                </span>
                <span className="bar-mobile-detail-item">
                  <i className="series-dot series-swatch--pending" />
                  Por cobrar:{" "}
                  <strong>
                    {formatMoney(activeDailyItem.pendingRevenue ?? 0)} (
                    {activeDailyItem.pendingOrders ?? 0})
                  </strong>
                </span>
                <span className="bar-mobile-detail-item">
                  Total:{" "}
                  <strong>
                    {formatMoney(
                      (activeDailyItem.paidRevenue ??
                        activeDailyItem.revenue ??
                        0) + (activeDailyItem.pendingRevenue ?? 0),
                    )}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </article>

        {/* Gráfica de barras: evolución mensual (Cobrado vs Por cobrar + tooltip) */}
        <article className="dashboard-panel">
          <div className="dashboard-panel-head">
            <div>
              <h2>Evolución mensual</h2>
              <p className="muted">
                Cobrado vs. por cobrar por mes (pasa el mouse para ver detalle)
              </p>
            </div>
          </div>

          {revenueSeries.length > 0 ? (
            <div className="bar-chart" role="img" aria-label="Gráfica de ventas por mes">
              {revenueSeries.map((item) => {
                const paidRev = item.paidRevenue ?? item.revenue ?? 0;
                const pendingRev = item.pendingRevenue ?? 0;
                const paidCount = item.paidOrders ?? item.orders ?? 0;
                const pendingCount = item.pendingOrders ?? 0;
                const paidHeight =
                  paidRev > 0
                    ? Math.max(Math.round((paidRev / maxRevenue) * 100), 10)
                    : 0;
                const pendingHeight =
                  pendingRev > 0
                    ? Math.max(Math.round((pendingRev / maxRevenue) * 100), 10)
                    : 0;
                return (
                  <div
                    key={item.period}
                    className="bar-chart-col bar-chart-col--interactive"
                    tabIndex={0}
                  >
                    <div className="bar-tooltip" role="tooltip">
                      <strong className="bar-tooltip-title">
                        {formatPeriodLabel(item.period)}
                      </strong>
                      <div className="bar-tooltip-row">
                        <span>
                          <i className="series-dot series-swatch--paid" />
                          Cobrado
                        </span>
                        <strong>
                          {formatMoney(paidRev)} ({paidCount})
                        </strong>
                      </div>
                      <div className="bar-tooltip-row">
                        <span>
                          <i className="series-dot series-swatch--pending" />
                          Por cobrar
                        </span>
                        <strong>
                          {formatMoney(pendingRev)} ({pendingCount})
                        </strong>
                      </div>
                      <div className="bar-tooltip-row bar-tooltip-row--total">
                        <span>Total</span>
                        <strong>{formatMoney(paidRev + pendingRev)}</strong>
                      </div>
                    </div>

                    <span className="bar-chart-amount">
                      {formatMoney(paidRev + pendingRev)}
                    </span>
                    <div className="bar-chart-pair">
                      <div className="bar-chart-track bar-chart-track--narrow">
                        <div
                          className="bar-chart-fill"
                          style={{ height: `${paidHeight}%` }}
                        />
                      </div>
                      <div className="bar-chart-track bar-chart-track--narrow">
                        <div
                          className="bar-chart-fill bar-chart-fill--pending"
                          style={{ height: `${pendingHeight}%` }}
                        />
                      </div>
                    </div>
                    <span className="bar-chart-label">
                      {formatPeriodLabel(item.period)}
                    </span>
                    <span className="bar-chart-sub">
                      {paidCount + pendingCount}{" "}
                      {paidCount + pendingCount === 1 ? "orden" : "órdenes"}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="dashboard-empty">
              Todavía no hay ventas para graficar.
            </p>
          )}
        </article>

        {/* Gráfica de dona SVG: órdenes por estado */}
        <article className="dashboard-panel">
          <div className="dashboard-panel-head">
            <div>
              <h2>Órdenes por estado</h2>
              <p className="muted">Distribución actual del flujo de pedidos</p>
            </div>
          </div>

          {donutSegments.length > 0 ? (
            <div className="donut-layout">
              <div className="donut-svg-wrap">
                <svg viewBox="0 0 140 140" className="donut-svg" aria-hidden="true">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="16"
                    opacity="0.35"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.status}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 70 70)"
                    />
                  ))}
                </svg>
                <div className="donut-center">
                  <strong>{data?.totalOrders ?? 0}</strong>
                  <span>Órdenes</span>
                </div>
              </div>

              <ul className="donut-legend">
                {(charts.ordersByStatus || []).map((item) => {
                  const meta = ORDER_STATUS_META[item.status] || {
                    label: item.status,
                    color: "#6b7280",
                  };
                  const pct =
                    data?.totalOrders > 0
                      ? Math.round((item.count / data.totalOrders) * 100)
                      : 0;
                  return (
                    <li key={item.status}>
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="legend-name">{meta.label}</span>
                      <strong className="legend-count">{item.count}</strong>
                      <span className="legend-pct">{pct}%</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="dashboard-empty">
              Aún no hay órdenes registradas en la tienda.
            </p>
          )}
        </article>

        {/* Barras horizontales: productos por categoría + salud de inventario */}
        <article className="dashboard-panel">
          <div className="dashboard-panel-head">
            <div>
              <h2>Inventario por categoría</h2>
              <p className="muted">Cantidad de productos y stock disponible</p>
            </div>
          </div>

          <div className="inventory-summary">
            <span className="inv-pill inv-ok">
              Disponibles: <strong>{totals.inStockCount || 0}</strong>
            </span>
            <span className="inv-pill inv-low">
              Stock bajo: <strong>{totals.lowStockCount || 0}</strong>
            </span>
            <span className="inv-pill inv-out">
              Agotados: <strong>{totals.outOfStockCount || 0}</strong>
            </span>
          </div>

          {categorySeries.length > 0 ? (
            <div className="hbar-list">
              {categorySeries.map((cat) => {
                const widthPct = Math.max(
                  Math.round((cat.count / maxCategoryCount) * 100),
                  8,
                );
                return (
                  <div key={cat.name} className="hbar-row">
                    <div className="hbar-head">
                      <span>{cat.name}</span>
                      <span className="muted">
                        {cat.count} prod · {cat.stock} uds
                      </span>
                    </div>
                    <div className="hbar-track">
                      <div
                        className="hbar-fill"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="dashboard-empty">No hay productos categorizados.</p>
          )}
        </article>

        {/* Top productos más vendidos */}
        <article className="dashboard-panel">
          <div className="dashboard-panel-head">
            <div>
              <h2>Top productos vendidos</h2>
              <p className="muted">Productos con mayor demanda en ventas pagadas</p>
            </div>
          </div>

          {topProducts.length > 0 ? (
            <ol className="top-products-list">
              {topProducts.map((prod, idx) => (
                <li key={prod.productId} className="top-product-item">
                  <span className="top-product-rank">#{idx + 1}</span>
                  <div className="top-product-info">
                    <strong>{prod.name}</strong>
                    <span className="muted">
                      {prod.unitsSold}{" "}
                      {prod.unitsSold === 1 ? "unidad vendida" : "unidades vendidas"}
                    </span>
                  </div>
                  <span className="top-product-revenue">
                    {formatMoney(prod.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dashboard-empty">
              Los productos más vendidos aparecerán aquí al cobrar pedidos.
            </p>
          )}
        </article>
      </section>

      {/* 3. DESGLOSE COMPLETO (ÓRDENES, PRODUCTOS Y USUARIOS) */}
      <section className="dashboard-panel dashboard-breakdown">
        <div className="dashboard-tabs-bar">
          <div className="dashboard-tabs" role="tablist" aria-label="Desglose de datos">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "orders"}
              className={`dashboard-tab ${activeTab === "orders" ? "active" : ""}`}
              onClick={() => setActiveTab("orders")}
            >
              Órdenes ({orders.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "products"}
              className={`dashboard-tab ${activeTab === "products" ? "active" : ""}`}
              onClick={() => setActiveTab("products")}
            >
              Productos ({products.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "users"}
              className={`dashboard-tab ${activeTab === "users" ? "active" : ""}`}
              onClick={() => setActiveTab("users")}
            >
              Usuarios ({users.length})
            </button>
          </div>

          {activeTab === "orders" && (
            <div className="dashboard-filters">
              <button
                type="button"
                className={`filter-chip ${orderStatusFilter === "all" ? "active" : ""}`}
                onClick={() => setOrderStatusFilter("all")}
              >
                Todas
              </button>
              {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-chip ${orderStatusFilter === key ? "active" : ""}`}
                  onClick={() => setOrderStatusFilter(key)}
                >
                  {meta.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === "products" && (
            <div className="dashboard-filters">
              <button
                type="button"
                className={`filter-chip ${productStockFilter === "all" ? "active" : ""}`}
                onClick={() => setProductStockFilter("all")}
              >
                Todos
              </button>
              <button
                type="button"
                className={`filter-chip ${productStockFilter === "low" ? "active" : ""}`}
                onClick={() => setProductStockFilter("low")}
              >
                Stock bajo
              </button>
              <button
                type="button"
                className={`filter-chip ${productStockFilter === "out" ? "active" : ""}`}
                onClick={() => setProductStockFilter("out")}
              >
                Agotados
              </button>
            </div>
          )}

          {activeTab === "users" && (
            <div className="dashboard-filters">
              <button
                type="button"
                className={`filter-chip ${userRoleFilter === "all" ? "active" : ""}`}
                onClick={() => setUserRoleFilter("all")}
              >
                Todos
              </button>
              <button
                type="button"
                className={`filter-chip ${userRoleFilter === "customer" ? "active" : ""}`}
                onClick={() => setUserRoleFilter("customer")}
              >
                Clientes
              </button>
              <button
                type="button"
                className={`filter-chip ${userRoleFilter === "admin" ? "active" : ""}`}
                onClick={() => setUserRoleFilter("admin")}
              >
                Admins
              </button>
            </div>
          )}
        </div>

        {/* TAB: ÓRDENES + DETALLE DESPLEGABLE */}
        {activeTab === "orders" && (
          <>
            <p className="muted dashboard-table-hint">
              Haz clic en cualquier orden para ver el detalle completo (productos,
              dirección, método de pago y totales) y actualizar su estado o pago.
            </p>
            <div className="dashboard-table-wrap">
              {filteredOrders.length > 0 ? (
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Pedido</th>
                      <th>Cliente</th>
                      <th>Fecha</th>
                      <th>Artículos</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Pago</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.status] || {
                        label: order.status || "Pendiente",
                        variant: "info",
                      };
                      const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
                        label: order.paymentStatus || "Pendiente",
                        variant: "warning",
                      };
                      const itemsCount = (order.products || []).reduce(
                        (sum, item) => sum + (Number(item.quantity) || 1),
                        0,
                      );
                      const isSelected =
                        String(selectedOrderId) === String(order._id);

                      return (
                        <Fragment key={order._id}>
                          <tr
                            className={`order-row-clickable ${isSelected ? "selected" : ""}`}
                            onClick={() => handleSelectOrder(order)}
                          >
                            <td>
                              <strong>
                                #{String(order._id).slice(-6).toUpperCase()}
                              </strong>
                            </td>
                            <td>
                              <div className="cell-stack">
                                <span>{order.user?.name || "Usuario"}</span>
                                <small className="muted">
                                  {order.user?.email || "—"}
                                </small>
                              </div>
                            </td>
                            <td>{formatDate(order.createdAt)}</td>
                            <td>{itemsCount}</td>
                            <td>
                              <strong>{formatMoney(order.totalPrice)}</strong>
                            </td>
                            <td>
                              <Badge
                                text={statusMeta.label}
                                variant={statusMeta.variant}
                              />
                            </td>
                            <td>
                              <Badge
                                text={payMeta.label}
                                variant={payMeta.variant}
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="order-detail-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectOrder(order);
                                }}
                              >
                                {isSelected ? "Ocultar ▲" : "Ver detalle ▼"}
                              </button>
                            </td>
                          </tr>

                          {/* DETALLE DESPLEGADO JUSTO DEBAJO DE LA ORDEN SELECCIONADA */}
                          {isSelected && (
                            <tr className="order-detail-row">
                              <td colSpan={8} className="order-detail-row-cell">
                                <div
                                  className="order-detail-drawer"
                                  data-testid="admin-order-detail"
                                  aria-label="Detalle completo de la orden"
                                >
                                  <div className="order-detail-head">
                                    <div>
                                      <p className="eyebrow">Detalle de la orden</p>
                                      <h3>
                                        Pedido #
                                        {String(order._id).slice(-6).toUpperCase()} —{" "}
                                        {order.user?.name || "Cliente"}
                                      </h3>
                                      <p className="muted">
                                        ID: <code>{order._id}</code> · Creada:{" "}
                                        {formatDateTime(order.createdAt)}
                                        {order.paidAt &&
                                          ` · Pagada: ${formatDateTime(order.paidAt)}`}
                                      </p>
                                    </div>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => setSelectedOrderId(null)}
                                    >
                                      Cerrar detalle
                                    </Button>
                                  </div>

                                  {/* 1. Qué compró el cliente, precio de cada producto y subtotal */}
                                  <div className="order-detail-products">
                                    <h4>
                                      Productos que compró el cliente (
                                      {(order.products || []).length})
                                    </h4>
                                    {(order.products || []).length > 0 ? (
                                      <table className="dashboard-table">
                                        <thead>
                                          <tr>
                                            <th>Producto</th>
                                            <th>Cantidad</th>
                                            <th>Precio unitario</th>
                                            <th>Subtotal</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {(order.products || []).map((item, idx) => {
                                            const prod = item.productId || {};
                                            const qty = Number(item.quantity) || 1;
                                            const unitPrice =
                                              Number(item.price ?? prod.price) || 0;
                                            return (
                                              <tr
                                                key={`${order._id}-${prod._id || idx}`}
                                              >
                                                <td>
                                                  <div className="cell-product">
                                                    <img
                                                      src={
                                                        prod.imagesUrl?.[0] ||
                                                        PLACEHOLDER_IMAGE
                                                      }
                                                      alt={prod.name || "Producto"}
                                                      className="cell-thumb"
                                                      onError={(e) => {
                                                        e.currentTarget.src =
                                                          PLACEHOLDER_IMAGE;
                                                      }}
                                                    />
                                                    <strong>
                                                      {prod.name || "Producto"}
                                                    </strong>
                                                  </div>
                                                </td>
                                                <td>{qty}</td>
                                                <td>{formatMoney(unitPrice)}</td>
                                                <td>
                                                  <strong>
                                                    {formatMoney(unitPrice * qty)}
                                                  </strong>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    ) : (
                                      <p className="muted">
                                        Esta orden no tiene productos registrados.
                                      </p>
                                    )}
                                  </div>

                                  {/* 2. Resumen del total + Datos de entrega y pago */}
                                  <div className="order-detail-bottom">
                                    <div className="order-detail-grid">
                                      <div className="order-detail-card">
                                        <h4>Cliente</h4>
                                        <p>
                                          <strong>
                                            {order.user?.name || "Usuario"}
                                          </strong>
                                        </p>
                                        <p className="muted">
                                          {order.user?.email || "—"}
                                        </p>
                                      </div>

                                      <div className="order-detail-card">
                                        <h4>Dirección de envío</h4>
                                        {order.address ? (
                                          <>
                                            <p>
                                              <strong>{order.address.name}</strong>
                                            </p>
                                            <p>{order.address.address}</p>
                                            <p className="muted">
                                              {order.address.city}
                                              {order.address.state
                                                ? `, ${order.address.state}`
                                                : ""}{" "}
                                              · CP {order.address.postalCode}
                                            </p>
                                            <p className="muted">
                                              {order.address.country}
                                              {order.address.phone
                                                ? ` · Tel: ${order.address.phone}`
                                                : ""}
                                            </p>
                                          </>
                                        ) : (
                                          <p className="muted">
                                            Sin dirección registrada.
                                          </p>
                                        )}
                                      </div>

                                      <div className="order-detail-card">
                                        <h4>Método de pago</h4>
                                        {order.paymentMethod ? (
                                          <>
                                            <p>
                                              <strong>
                                                {PAYMENT_TYPE_LABELS[
                                                  order.paymentMethod.type
                                                ] || order.paymentMethod.type}
                                              </strong>
                                            </p>
                                            {order.paymentMethod.cardHolderName && (
                                              <p>
                                                Titular:{" "}
                                                {order.paymentMethod.cardHolderName}
                                              </p>
                                            )}
                                            {order.paymentMethod.last4 && (
                                              <p className="muted">
                                                Terminación: ****{" "}
                                                {order.paymentMethod.last4}
                                              </p>
                                            )}
                                          </>
                                        ) : (
                                          <p className="muted">
                                            Sin método de pago registrado.
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <div className="order-detail-totals">
                                      <div className="order-total-row">
                                        <span>Subtotal de productos</span>
                                        <span>{formatMoney(selectedSubtotal)}</span>
                                      </div>
                                      <div className="order-total-row">
                                        <span>IVA / Impuestos</span>
                                        <span>{formatMoney(selectedTax)}</span>
                                      </div>
                                      <div className="order-total-row">
                                        <span>Envío</span>
                                        <span>
                                          {selectedShipping === 0
                                            ? "Gratis"
                                            : formatMoney(selectedShipping)}
                                        </span>
                                      </div>
                                      <div className="order-total-row order-total-row--final">
                                        <strong>Total de la orden</strong>
                                        <strong>
                                          {formatMoney(selectedTotal)}
                                        </strong>
                                      </div>
                                    </div>
                                  </div>

                                  {/* 3. Controles para cambiar estado de envío y pago */}
                                  <div className="order-status-editor">
                                    <div className="order-editor-field">
                                      <label htmlFor="admin-order-status">
                                        Estado de envío
                                      </label>
                                      <select
                                        id="admin-order-status"
                                        className="input-field"
                                        value={draftStatus}
                                        onChange={(e) =>
                                          setDraftStatus(e.target.value)
                                        }
                                      >
                                        {Object.entries(ORDER_STATUS_META).map(
                                          ([key, meta]) => (
                                            <option key={key} value={key}>
                                              {meta.label}
                                            </option>
                                          ),
                                        )}
                                      </select>
                                    </div>

                                    <div className="order-editor-field">
                                      <label htmlFor="admin-order-payment">
                                        Estado de pago
                                      </label>
                                      <select
                                        id="admin-order-payment"
                                        className="input-field"
                                        value={draftPaymentStatus}
                                        onChange={(e) =>
                                          setDraftPaymentStatus(e.target.value)
                                        }
                                      >
                                        {Object.entries(PAYMENT_STATUS_META).map(
                                          ([key, meta]) => (
                                            <option key={key} value={key}>
                                              {meta.label}
                                            </option>
                                          ),
                                        )}
                                      </select>
                                    </div>

                                    <Button
                                      onClick={handleSaveOrderChanges}
                                      disabled={savingOrder}
                                    >
                                      {savingOrder
                                        ? "Guardando..."
                                        : "Guardar cambios"}
                                    </Button>
                                  </div>

                                  {orderSaveFeedback && (
                                    <p
                                      className={`order-feedback order-feedback--${orderSaveFeedback.type}`}
                                      role="status"
                                    >
                                      {orderSaveFeedback.text}
                                    </p>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="dashboard-empty">No hay órdenes con este filtro.</p>
              )}
            </div>
          </>
        )}

        {/* TAB: PRODUCTOS */}
        {activeTab === "products" && (
          <div className="dashboard-table-wrap">
            {filteredProducts.length > 0 ? (
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const stock = Number(product.stock) || 0;
                    const badge =
                      stock <= 0
                        ? { text: "Agotado", variant: "error" }
                        : stock <= LOW_STOCK_THRESHOLD
                          ? { text: "Stock bajo", variant: "warning" }
                          : { text: "Disponible", variant: "success" };
                    return (
                      <tr key={product._id}>
                        <td>
                          <div className="cell-product">
                            <img
                              src={product.imagesUrl?.[0] || PLACEHOLDER_IMAGE}
                              alt={product.name}
                              className="cell-thumb"
                              onError={(e) => {
                                e.currentTarget.src = PLACEHOLDER_IMAGE;
                              }}
                            />
                            <div className="cell-stack">
                              <strong>{product.name}</strong>
                              {product.description && (
                                <small className="muted cell-truncate">
                                  {product.description}
                                </small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          {product.category?.name ? (
                            <Badge text={product.category.name} variant="info" />
                          ) : (
                            <span className="muted">Sin categoría</span>
                          )}
                        </td>
                        <td>
                          <strong>{formatMoney(product.price)}</strong>
                        </td>
                        <td>
                          <div className="cell-inline">
                            <span>{stock}</span>
                            <Badge text={badge.text} variant={badge.variant} />
                          </div>
                        </td>
                        <td>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              navigate(`/admin/products/${product._id}/edit`)
                            }
                          >
                            Editar
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="dashboard-empty">
                No hay productos que coincidan con este filtro.
              </p>
            )}
          </div>
        )}

        {/* TAB: USUARIOS */}
        {activeTab === "users" && (
          <div className="dashboard-table-wrap">
            {filteredUsers.length > 0 ? (
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Correo</th>
                    <th>Teléfono</th>
                    <th>Rol</th>
                    <th>Registro</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <div className="cell-user">
                          <span className="cell-avatar" aria-hidden="true">
                            {getInitials(user.name)}
                          </span>
                          <strong>{user.name}</strong>
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>{user.phone || <span className="muted">—</span>}</td>
                      <td>
                        <Badge
                          text={user.role === "admin" ? "Administrador" : "Cliente"}
                          variant={user.role === "admin" ? "info" : "success"}
                        />
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="dashboard-empty">
                No hay usuarios registrados con este filtro.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
