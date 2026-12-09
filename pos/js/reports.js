// =====================================================================
// PIXEL BY MALIYA POS — DETAILED MULTI-PERIOD & PRINTABLE REPORTS ENGINE
// Supports Daily, Weekly, Monthly, 6-Month, and Yearly reports across
// all business presets with live + operational event ledgers & A4 print.
// =====================================================================
(function (global) {
  'use strict';

  const REPORT_PERIODS = [
    { id: 'daily', label: 'Daily Report', short: 'Daily', days: 1, subtitle: 'Full day shift ledger, hourly sales & cash drawer reconciliation' },
    { id: 'weekly', label: 'Weekly Report', short: 'Weekly (7D)', days: 7, subtitle: '7-day sales velocity, day-by-day summary & category mix' },
    { id: 'monthly', label: 'Monthly Report', short: 'Monthly (30D)', days: 30, subtitle: '30-day performance breakdown, P&L & complete order register' },
    { id: 'half_year', label: '6-Month Report', short: '6 Months', days: 180, subtitle: 'Half-year executive financial trajectory & product leaders' },
    { id: 'yearly', label: 'Yearly Report', short: 'Yearly (1Y)', days: 365, subtitle: 'Full 12-month & quarterly annual financial statement' }
  ];

  const CURRENCIES = {
    LKR: { code: 'LKR', symbol: 'Rs.', name: 'Sri Lankan Rupee (LKR)', rate: 1 },
    USD: { code: 'USD', symbol: '$', name: 'US Dollar (USD)', rate: 1 / 300 },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro (EUR)', rate: 1 / 325 },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound (GBP)', rate: 1 / 380 },
    AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham (AED)', rate: 1 / 82 },
    SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)', rate: 1 / 225 },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (AUD)', rate: 1 / 195 }
  };

  const reportState = {
    period: 'daily',
    dateStr: toIsoDate(new Date()),
    currency: 'LKR',
    search: '',
    lastReport: null
  };

  function toIsoDate(d) {
    const dt = d instanceof Date ? d : new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function activeCurrency() {
    return CURRENCIES[reportState.currency] || CURRENCIES.LKR;
  }

  function fmtMoney(n) {
    const cur = activeCurrency();
    const val = Number(n || 0) * cur.rate;
    const prefix = cur.symbol.endsWith(' ') ? cur.symbol : (cur.symbol === 'Rs.' ? 'Rs. ' : cur.symbol);
    return prefix + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function makeRng(seedNum) {
    let s = seedNum >>> 0 || 987654321;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function getReportableBusinesses() {
    return (typeof BUSINESS_ORDER !== 'undefined' ? BUSINESS_ORDER : [])
      .filter(id => id !== 'distribution' && BUSINESS_PRESETS[id])
      .map(id => BUSINESS_PRESETS[id]);
  }

  /**
   * Generates deterministic daily bills for any calendar date so Daily/Weekly/Monthly reports
   * showcase full morning-afternoon-evening activity, merged cleanly with live session orders.
   */
  function synthesizeDayOrders(biz, catalog, dateStr, liveOrdersOnDay) {
    const result = [...liveOrdersOnDay];
    const minTargetCount = 7;
    if (result.length >= minTargetCount || !catalog.length) {
      return result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    const rng = makeRng(hashSeed(`${biz.id}:${dateStr}:day`));
    const need = minTargetCount - result.length;
    const shiftHours = [9, 10, 12, 14, 16, 18, 20, 21];
    const payPool = ['CASH', 'CARD', 'UPI', 'CASH', 'CARD'];
    const baseNum = 2100 + (hashSeed(`${biz.id}:${dateStr}`) % 700);
    const customers = typeof ORDER_CUSTOMER_POOL !== 'undefined'
      ? ORDER_CUSTOMER_POOL
      : ['Walk-in Customer', 'Kasun Perera', 'Nimali Fernando', 'Saman Silva', 'Dilani Jayasuriya', 'Ruwan Dias', 'Amaya Rathnayake'];

    for (let i = 0; i < need; i++) {
      const hr = shiftHours[i % shiftHours.length];
      const min = Math.floor(rng() * 52) + 4;
      const itemCount = 1 + Math.floor(rng() * 3);
      const picked = {};
      const items = [];

      for (let k = 0; k < itemCount; k++) {
        const prod = catalog[Math.floor(rng() * catalog.length)];
        const qty = 1 + (prod.price < 2000 ? Math.floor(rng() * 2) : 0);
        if (picked[prod.id]) {
          picked[prod.id].quantity += qty;
          picked[prod.id].total = Number((picked[prod.id].quantity * prod.price).toFixed(2));
        } else {
          const entry = {
            product_id: prod.id,
            name: prod.name,
            emoji: prod.emoji || '📦',
            category: prod.category || 'General',
            quantity: qty,
            unit_price: Number(prod.price),
            total: Number((prod.price * qty).toFixed(2))
          };
          picked[prod.id] = entry;
          items.push(entry);
        }
      }

      const subtotal = items.reduce((s, it) => s + it.total, 0);
      const discount = (i % 3 === 0) ? Number((subtotal * 0.05).toFixed(2)) : 0;
      const tax = Number(((subtotal - discount) * 0.08).toFixed(2));
      const total = Number((subtotal - discount + tax).toFixed(2));
      const createdAt = `${dateStr}T${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`;
      const cust = customers[(i + Math.floor(rng() * customers.length)) % customers.length];

      result.push({
        id: `INV-${baseNum + i}`,
        order_number: baseNum + i,
        customer_name: cust,
        items,
        subtotal: Number(subtotal.toFixed(2)),
        tax_amount: tax,
        discount_amount: discount,
        total_amount: total,
        total,
        payment_method: payPool[(i + Math.floor(rng() * payPool.length)) % payPool.length],
        status: 'COMPLETED',
        created_at: createdAt,
        isLive: false
      });
    }

    return result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }

  /**
   * Ensures every order item includes category metadata from the active store catalog.
   */
  function enrichOrderCategories(order, catalog) {
    const items = (order.items || []).map(it => {
      if (it.category) return it;
      const found = catalog.find(p => p.id === it.product_id || p.name === it.name);
      return { ...it, category: found ? found.category : 'General' };
    });
    return { ...order, items };
  }

  /**
   * Builds industry-specific operational events ("what happened during the day / period").
   */
  function buildOperationalEvents(biz, store, orders, periodExpenses, periodMeta) {
    const events = [];
    const totalSales = orders.reduce((s, o) => s + Number(o.total ?? o.total_amount ?? 0), 0);
    const totalExp = periodExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const topOrder = [...orders].sort((a, b) => Number(b.total ?? b.total_amount) - Number(a.total ?? a.total_amount))[0];

    events.push({
      time: periodMeta.id === 'daily' ? '08:30 AM' : 'Opening Balance',
      type: 'Register',
      badge: 'emerald',
      title: 'POS Register & Cash Float Initialized',
      detail: `Cash drawer opened cleanly for ${biz.name} with ${fmtMoney(15000)} float.`
    });

    if (topOrder) {
      const cust = topOrder.customer_name || topOrder.customer || 'Walk-in Customer';
      events.push({
        time: periodMeta.id === 'daily' ? formatTimeShort(topOrder.created_at) : (topOrder.created_at || '').slice(0, 10),
        type: 'High Value',
        badge: 'amber',
        title: `Highest Bill Recorded (${topOrder.id})`,
        detail: `${cust} purchased ${(topOrder.items || []).length} line item(s) worth ${fmtMoney(topOrder.total ?? topOrder.total_amount)} via ${topOrder.payment_method || 'CASH'}.`
      });
    }

    const lowStock = (store.catalog || []).filter(p => {
      const qty = Number(p.stock_quantity ?? p.stock ?? 0);
      return qty <= 20 && qty < 900;
    });
    if (lowStock.length > 0) {
      events.push({
        time: periodMeta.id === 'daily' ? '02:15 PM' : 'Inventory Audit',
        type: 'Stock Alert',
        badge: 'rose',
        title: `${lowStock.length} Item(s) Flagged Low Stock`,
        detail: lowStock.slice(0, 3).map(p => `${p.name} (${p.stock_quantity ?? p.stock ?? 0} left)`).join(', ')
      });
    }

    // Industry-tailored operational milestones
    const mods = store.modules || {};
    if (biz.id === 'restaurant') {
      const occupiedTables = (mods.tables || biz.tables || []).filter(t => t.status === 'OCCUPIED').length;
      const activeRooms = (mods.rooms || biz.rooms || []).filter(r => r.status === 'OCCUPIED').length;
      events.push({
        time: periodMeta.id === 'daily' ? '07:45 PM' : 'Floor Service',
        type: 'Hospitality',
        badge: 'sky',
        title: 'Dining & Kitchen Service Activity',
        detail: `${occupiedTables} dining table(s) active during peak service${activeRooms ? ` and ${activeRooms} guest room(s) checked-in` : ''}.`
      });
    } else if (biz.id === 'phone' || biz.id === 'computer') {
      const repairs = mods.repairs || [
        { device: biz.id === 'phone' ? 'iPhone 14 Screen' : 'Laptop SSD Upgrade', status: 'Completed' },
        { device: biz.id === 'phone' ? 'Battery Health Swap' : 'Thermal Paste & Cleaning', status: 'In Progress' }
      ];
      events.push({
        time: periodMeta.id === 'daily' ? '04:20 PM' : 'Service Desk',
        type: 'Repairs & Warranty',
        badge: 'sky',
        title: `${repairs.length} Repair / Technical Service Ticket(s)`,
        detail: repairs.slice(0, 2).map(r => `${r.device || r.title || 'Service Job'} (${r.status || 'Active'})`).join(' · ')
      });
    } else if (biz.id === 'pharmacy' || biz.id === 'grocery') {
      const expiringSoon = (store.catalog || []).filter(p => Number(p.months || 99) <= 1);
      events.push({
        time: periodMeta.id === 'daily' ? '11:30 AM' : 'Batch Watch',
        type: 'Expiry Check',
        badge: 'amber',
        title: 'Batch & Shelf Expiry Verification',
        detail: expiringSoon.length
          ? `${expiringSoon.length} perishable/batch item(s) prioritized for FIFO clearance: ${expiringSoon.slice(0, 2).map(x => x.name).join(', ')}.`
          : 'All shelf batches inspected and within safe expiry thresholds.'
      });
    } else if (biz.id === 'salon') {
      const appts = (store.appointments || []).length || 6;
      events.push({
        time: periodMeta.id === 'daily' ? '03:00 PM' : 'Bookings',
        type: 'Appointments',
        badge: 'sky',
        title: `${appts} Salon & Spa Appointment(s) Tracked`,
        detail: 'Walk-in and pre-booked hair, facial, and bridal styling slots serviced on schedule.'
      });
    } else if (biz.id === 'online') {
      events.push({
        time: periodMeta.id === 'daily' ? '05:30 PM' : 'Dispatch',
        type: 'Fulfillment',
        badge: 'sky',
        title: 'Courier Waybills & COD Manifest Synced',
        detail: 'Orders packed, courier pickups scheduled, and COD settlements reconciled.'
      });
    } else {
      events.push({
        time: periodMeta.id === 'daily' ? '05:15 PM' : 'Operations',
        type: 'Store Ops',
        badge: 'sky',
        title: 'Inventory Valuation & Barcode Sync',
        detail: `${(store.catalog || []).length} active catalog SKUs synced with live billing terminal.`
      });
    }

    if (periodExpenses.length > 0) {
      events.push({
        time: periodMeta.id === 'daily' ? '06:40 PM' : 'Expenses',
        type: 'Outflow',
        badge: 'rose',
        title: `${periodExpenses.length} Expense Entry(ies) Logged`,
        detail: `Total cash/bank outflow of ${fmtMoney(totalExp)} (${periodExpenses.slice(0, 2).map(e => e.title).join(', ')}).`
      });
    }

    events.push({
      time: periodMeta.id === 'daily' ? '09:30 PM' : 'Closing Audit',
      type: 'Closing',
      badge: 'emerald',
      title: `${periodMeta.short} Financial Audit Completed`,
      detail: `${orders.length} completed bill(s) generating ${fmtMoney(totalSales)} gross revenue.`
    });

    return events;
  }

  function formatTimeShort(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  function buildAggregatedMetrics(orders, expenses, catalog) {
    let grossSubtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalRevenue = 0;
    const paymentMix = {};
    const categoryMix = {};
    const productStats = {};

    orders.forEach(o => {
      const ordTotal = Number(o.total ?? o.total_amount ?? 0);
      const ordDisc = Number(o.discount_amount || 0);
      const ordTax = Number(o.tax_amount || 0);
      const ordSub = Number(o.subtotal ?? (ordTotal - ordTax + ordDisc));
      grossSubtotal += ordSub;
      totalDiscount += ordDisc;
      totalTax += ordTax;
      totalRevenue += ordTotal;

      const pm = (o.payment_method || 'CASH').toUpperCase();
      if (!paymentMix[pm]) paymentMix[pm] = { amount: 0, count: 0 };
      paymentMix[pm].amount += ordTotal;
      paymentMix[pm].count += 1;

      (o.items || []).forEach(it => {
        const lineRev = Number(it.total ?? (Number(it.unit_price || 0) * Number(it.quantity || 1)));
        const cat = it.category || 'General';
        if (!categoryMix[cat]) categoryMix[cat] = { amount: 0, qty: 0 };
        categoryMix[cat].amount += lineRev;
        categoryMix[cat].qty += Number(it.quantity || 1);

        const prodRef = catalog.find(p => p.id === it.product_id || p.name === it.name);
        const unitCost = prodRef ? Number(prodRef.cost || prodRef.price * 0.65) : Number(it.unit_price || 0) * 0.65;
        const pKey = it.name || 'Item';
        if (!productStats[pKey]) {
          productStats[pKey] = {
            name: pKey,
            emoji: it.emoji || (prodRef && prodRef.emoji) || '📦',
            category: cat,
            qty: 0,
            revenue: 0,
            estCost: 0
          };
        }
        productStats[pKey].qty += Number(it.quantity || 1);
        productStats[pKey].revenue += lineRev;
        productStats[pKey].estCost += unitCost * Number(it.quantity || 1);
      });
    });

    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    const topProducts = Object.values(productStats).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
    const topCategories = Object.entries(categoryMix)
      .map(([name, v]) => ({ name, amount: v.amount, qty: v.qty }))
      .sort((a, b) => b.amount - a.amount);

    return {
      grossSubtotal,
      totalDiscount,
      totalTax,
      totalRevenue,
      totalExpenses,
      netProfit,
      profitMargin,
      avgOrderValue: orders.length ? totalRevenue / orders.length : 0,
      paymentMix,
      topCategories,
      topProducts
    };
  }

  /**
   * Builds complete report payload for ANY business preset and ANY of the 5 requested periods.
   */
  function buildPeriodReportData(periodId, selectedDateStr) {
    const biz = getBusiness();
    const store = loadStore();
    const catalog = store.catalog || [];
    const liveOrders = (store.orders || []).map(o => enrichOrderCategories(o, catalog));
    const storeExpenses = store.expenses || [];
    const periodMeta = REPORT_PERIODS.find(p => p.id === periodId) || REPORT_PERIODS[0];
    const targetDate = selectedDateStr || toIsoDate(new Date());
    const anchorDate = new Date(`${targetDate}T12:00:00`);

    let orders = [];
    let expenses = [];
    let breakdownTitle = '';
    let breakdownRows = [];
    let rangeLabel = '';

    if (periodMeta.id === 'daily') {
      const liveForDay = liveOrders.filter(o => (o.created_at || '').slice(0, 10) === targetDate);
      orders = synthesizeDayOrders(biz, catalog, targetDate, liveForDay).map(o => enrichOrderCategories(o, catalog));

      const liveExpDay = storeExpenses.filter(e => e.expense_date === targetDate);
      if (liveExpDay.length > 0) {
        expenses = liveExpDay;
      } else if (storeExpenses.length > 0) {
        const refExp = storeExpenses[0];
        expenses = [
          { id: 'exp-day-1', title: refExp.title + ' (Daily Allocation)', category: refExp.category || 'Operations', amount: Number((Number(refExp.amount || 12000) * 0.14).toFixed(2)), expense_date: targetDate },
          { id: 'exp-day-2', title: 'Daily Utilities & Petty Cash', category: 'Utilities', amount: 1850.00, expense_date: targetDate }
        ];
      }

      rangeLabel = anchorDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      breakdownTitle = 'Hourly Shift Sales Breakdown (Selected Day)';
      const buckets = [
        { label: 'Morning Shift (08:00 – 12:00)', min: 0, max: 12 },
        { label: 'Afternoon Shift (12:00 – 16:00)', min: 12, max: 16 },
        { label: 'Evening Peak (16:00 – 20:00)', min: 16, max: 20 },
        { label: 'Late Shift (20:00 – 24:00)', min: 20, max: 24 }
      ];
      breakdownRows = buckets.map(b => {
        const subset = orders.filter(o => {
          const hr = new Date(o.created_at).getHours();
          return hr >= b.min && hr < b.max;
        });
        const rev = subset.reduce((s, o) => s + Number(o.total ?? o.total_amount ?? 0), 0);
        const disc = subset.reduce((s, o) => s + Number(o.discount_amount || 0), 0);
        const tax = subset.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
        return { period: b.label, count: subset.length, revenue: rev, discount: disc, tax, expense: 0, net: rev };
      });
    } else if (periodMeta.id === 'weekly') {
      const startDt = new Date(anchorDate);
      startDt.setDate(startDt.getDate() - 6);
      rangeLabel = `${startDt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} – ${anchorDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
      breakdownTitle = 'Day-by-Day Weekly Sales & Profit Breakdown (7 Days)';

      for (let d = 6; d >= 0; d--) {
        const dt = new Date(anchorDate);
        dt.setDate(dt.getDate() - d);
        const ds = toIsoDate(dt);
        const liveDay = liveOrders.filter(o => (o.created_at || '').slice(0, 10) === ds);
        const dayOrders = synthesizeDayOrders(biz, catalog, ds, liveDay).map(o => enrichOrderCategories(o, catalog));
        orders.push(...dayOrders);

        const dayRev = dayOrders.reduce((s, o) => s + Number(o.total ?? o.total_amount ?? 0), 0);
        const dayDisc = dayOrders.reduce((s, o) => s + Number(o.discount_amount || 0), 0);
        const dayTax = dayOrders.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
        const dayExp = Number(((storeExpenses[d % Math.max(1, storeExpenses.length)]?.amount || 18000) * 0.16).toFixed(2));
        breakdownRows.push({
          period: dt.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
          count: dayOrders.length,
          revenue: dayRev,
          discount: dayDisc,
          tax: dayTax,
          expense: dayExp,
          net: dayRev - dayExp
        });
      }

      expenses = storeExpenses.map((e, i) => ({
        ...e,
        amount: Number((Number(e.amount || 0) * 0.28).toFixed(2)),
        expense_date: breakdownRows[Math.min(i, breakdownRows.length - 1)] ? targetDate : e.expense_date
      }));
    } else if (periodMeta.id === 'monthly') {
      const startDt = new Date(anchorDate);
      startDt.setDate(startDt.getDate() - 29);
      rangeLabel = `${startDt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} – ${anchorDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
      breakdownTitle = 'Week-by-Week Monthly Performance (30 Days)';

      // Merge live store orders + ensure Today is rich
      const todayLive = liveOrders.filter(o => (o.created_at || '').slice(0, 10) === targetDate);
      const enrichedToday = synthesizeDayOrders(biz, catalog, targetDate, todayLive);
      const olderOrders = liveOrders.filter(o => (o.created_at || '').slice(0, 10) !== targetDate);
      orders = [...olderOrders, ...enrichedToday]
        .map(o => enrichOrderCategories(o, catalog))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      expenses = [...storeExpenses];

      // Build 4 clean weekly buckets spanning the 30-day window
      for (let w = 0; w < 4; w++) {
        const wOrders = orders.filter((_, idx) => idx % 4 === w);
        const wRev = wOrders.reduce((s, o) => s + Number(o.total ?? o.total_amount ?? 0), 0);
        const wDisc = wOrders.reduce((s, o) => s + Number(o.discount_amount || 0), 0);
        const wTax = wOrders.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
        const wExp = Number((expenses.reduce((s, e) => s + Number(e.amount || 0), 0) / 4).toFixed(2));
        breakdownRows.push({
          period: `Week ${w + 1} (${w === 3 ? 'Latest Week' : 'Days ' + (w * 7 + 1) + '–' + ((w + 1) * 7)})`,
          count: wOrders.length,
          revenue: wRev,
          discount: wDisc,
          tax: wTax,
          expense: wExp,
          net: wRev - wExp
        });
      }
    } else {
      // 6 Months (6 months) or Yearly (12 months)
      const numMonths = periodMeta.id === 'half_year' ? 6 : 12;
      const startMonthDt = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - (numMonths - 1), 1);
      rangeLabel = `${startMonthDt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })} – ${anchorDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`;
      breakdownTitle = periodMeta.id === 'half_year'
        ? '6-Month Financial & Sales Statement (Month-by-Month)'
        : '12-Month Annual Financial & Operations Statement (Jan – Dec)';

      const baseMonthStats = buildAggregatedMetrics(liveOrders, storeExpenses, catalog);
      const baseRev = Math.max(baseMonthStats.totalRevenue, 180000);
      const baseExp = Math.max(baseMonthStats.totalExpenses, 95000);
      const baseOrders = Math.max(liveOrders.length, 26);

      // Start representative ledger with actual live orders in the current month
      orders = [...liveOrders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const rng = makeRng(hashSeed(`${biz.id}:${periodMeta.id}:${anchorDate.getFullYear()}`));
      const seasonalBoost = [0.88, 0.92, 0.96, 1.08, 0.94, 0.98, 1.02, 1.05, 0.99, 1.06, 1.15, 1.28];

      expenses = [];
      let totalScaleFactor = 0;

      for (let m = 0; m < numMonths; m++) {
        const dt = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - (numMonths - 1 - m), 1);
        const factor = seasonalBoost[dt.getMonth()] * (0.94 + rng() * 0.14);
        totalScaleFactor += factor;
        const mOrders = m === numMonths - 1 ? baseOrders : Math.max(18, Math.round(baseOrders * factor));
        const mRev = m === numMonths - 1 ? baseRev : Number((baseRev * factor).toFixed(2));
        const mDisc = Number((mRev * 0.032).toFixed(2));
        const mTax = Number((mRev * 0.074).toFixed(2));
        const mExp = m === numMonths - 1 ? baseExp : Number((baseExp * (0.92 + rng() * 0.16)).toFixed(2));

        breakdownRows.push({
          period: dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
          count: mOrders,
          revenue: mRev,
          discount: mDisc,
          tax: mTax,
          expense: mExp,
          net: mRev - mExp
        });
      }

      // Scale aggregated expenses proportionally over 6M / 12M and reconcile summary totals
      const avgFactor = totalScaleFactor;
      expenses = storeExpenses.map(e => ({
        ...e,
        title: `${e.title} (${numMonths}-Month Total)`,
        amount: Number((Number(e.amount || 0) * avgFactor).toFixed(2)),
        expense_date: `${numMonths}M Period`
      }));

      // Summarize multi-month ledger + keep recent bills detailed
      const summaryStats = breakdownRows.reduce((acc, r) => {
        acc.count += r.count;
        acc.revenue += r.revenue;
        acc.discount += r.discount;
        acc.tax += r.tax;
        acc.expense += r.expense;
        return acc;
      }, { count: 0, revenue: 0, discount: 0, tax: 0, expense: 0 });

      const exactExpensesTotal = expenses.length
        ? expenses.reduce((s, e) => s + Number(e.amount || 0), 0)
        : summaryStats.expense;

      const multiPeriodBase = buildAggregatedMetrics(orders, expenses, catalog);
      const scale = multiPeriodBase.totalRevenue > 0 ? (summaryStats.revenue / multiPeriodBase.totalRevenue) : numMonths;

      const scaledPayments = {};
      Object.entries(multiPeriodBase.paymentMix).forEach(([k, v]) => {
        scaledPayments[k] = { amount: Number((v.amount * scale).toFixed(2)), count: Math.round(v.count * scale) };
      });
      const scaledCategories = multiPeriodBase.topCategories.map(c => ({
        name: c.name,
        amount: Number((c.amount * scale).toFixed(2)),
        qty: Math.round(c.qty * scale)
      }));
      const scaledProducts = multiPeriodBase.topProducts.map(p => ({
        ...p,
        qty: Math.round(p.qty * scale),
        revenue: Number((p.revenue * scale).toFixed(2)),
        estCost: Number((p.estCost * scale).toFixed(2))
      }));

      const metrics = {
        grossSubtotal: summaryStats.revenue - summaryStats.tax + summaryStats.discount,
        totalDiscount: summaryStats.discount,
        totalTax: summaryStats.tax,
        totalRevenue: summaryStats.revenue,
        totalExpenses: exactExpensesTotal,
        netProfit: summaryStats.revenue - exactExpensesTotal,
        profitMargin: summaryStats.revenue > 0 ? ((summaryStats.revenue - exactExpensesTotal) / summaryStats.revenue) * 100 : 0,
        avgOrderValue: summaryStats.count > 0 ? summaryStats.revenue / summaryStats.count : 0,
        totalOrdersCount: summaryStats.count,
        paymentMix: scaledPayments,
        topCategories: scaledCategories,
        topProducts: scaledProducts
      };

      const events = buildOperationalEvents(biz, store, orders, expenses, periodMeta);
      return {
        biz,
        store,
        periodMeta,
        targetDate,
        rangeLabel,
        generatedAt: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        breakdownTitle,
        breakdownRows,
        orders,
        expenses,
        metrics,
        events
      };
    }

    const metrics = buildAggregatedMetrics(orders, expenses, catalog);
    metrics.totalOrdersCount = orders.length;
    const events = buildOperationalEvents(biz, store, orders, expenses, periodMeta);

    return {
      biz,
      store,
      periodMeta,
      targetDate,
      rangeLabel,
      generatedAt: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      breakdownTitle,
      breakdownRows,
      orders: [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
      expenses,
      metrics,
      events
    };
  }

  function renderPeriodControls(biz) {
    const shops = getReportableBusinesses();
    const shopOptions = shops.map(s => `<option value="${s.id}" ${s.id === biz.id ? 'selected' : ''}>${escHtml(s.emoji + ' ' + s.name)}</option>`).join('');
    const curOptions = Object.values(CURRENCIES).map(c => `<option value="${c.code}" ${c.code === reportState.currency ? 'selected' : ''}>${escHtml(c.code)} (${escHtml(c.symbol.trim())})</option>`).join('');
    const periodButtons = REPORT_PERIODS.map(p => {
      const active = reportState.period === p.id;
      return `
        <button type="button" onclick="window.setPosReportPeriod('${p.id}')"
          class="px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
            active
              ? 'btn-primary text-white shadow-md scale-[1.02]'
              : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
          }">
          ${escHtml(p.short)}
        </button>`;
    }).join('');

    return `
      <div class="glass-panel p-4 sm:p-5 rounded-2xl space-y-4 no-print">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-1">
            <h2 class="text-xl font-black text-white flex items-center gap-2">
              <i class="fa-solid fa-file-invoice-dollar text-primary"></i>
              <span>Business Reports &amp; Detailed Statements</span>
            </h2>
            <p class="text-xs text-slate-400">Select any industry shop, timeframe (Daily, Weekly, Monthly, 6 Months, Yearly) &amp; display currency to inspect activity and print an A4 statement.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="window.exportPosReportCsv()" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 transition-all">
              <i class="fa-solid fa-file-csv text-emerald-400"></i> Export CSV
            </button>
            <button type="button" onclick="window.printFullBusinessReport()" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white-force font-extrabold text-xs shadow-lg transition-all">
              <i class="fa-solid fa-print"></i> Print Full A4 Report
            </button>
          </div>
        </div>

        <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div class="flex flex-wrap items-center gap-2">
            ${periodButtons}
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <div class="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
              <i class="fa-solid fa-store text-primary text-xs"></i>
              <select id="rep-shop-select" onchange="window.changePosReportShop(this.value)" class="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer">
                ${shopOptions}
              </select>
            </div>
            <div class="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
              <i class="fa-solid fa-coins text-emerald-400 text-xs"></i>
              <select id="rep-currency-select" onchange="window.setPosReportCurrency(this.value)" class="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer">
                ${curOptions}
              </select>
            </div>
            <div class="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
              <i class="fa-regular fa-calendar text-amber-400 text-xs"></i>
              <input id="rep-date-input" type="date" value="${escHtml(reportState.dateStr)}" onchange="window.setPosReportDate(this.value)" class="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer">
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderPrintableSheet(data) {
    const { biz, periodMeta, rangeLabel, generatedAt, breakdownTitle, breakdownRows, orders, expenses, metrics, events } = data;
    const filteredOrders = reportState.search.trim()
      ? orders.filter(o => {
          const q = reportState.search.toLowerCase();
          const itemStr = (o.items || []).map(i => i.name).join(' ').toLowerCase();
          return (o.id || '').toLowerCase().includes(q)
            || (o.customer_name || '').toLowerCase().includes(q)
            || (o.payment_method || '').toLowerCase().includes(q)
            || itemStr.includes(q);
        })
      : orders;

    const cashCollected = (metrics.paymentMix.CASH && metrics.paymentMix.CASH.amount) || 0;
    const cardCollected = (metrics.paymentMix.CARD && metrics.paymentMix.CARD.amount) || 0;
    const digitalCollected = ((metrics.paymentMix.UPI && metrics.paymentMix.UPI.amount) || 0) + ((metrics.paymentMix.QR && metrics.paymentMix.QR.amount) || 0);
    const openingFloat = periodMeta.id === 'daily' ? 15000 : 0;
    const cashExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const expectedDrawerCash = Math.max(0, openingFloat + cashCollected - (periodMeta.id === 'daily' ? cashExpenses : 0));

    const badgeStyleMap = {
      emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      rose: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      sky: 'bg-sky-500/15 text-sky-400 border-sky-500/30'
    };

    const paymentEntries = Object.entries(metrics.paymentMix).sort((a, b) => b[1].amount - a[1].amount);

    return `
      <div id="report-printable-sheet" class="space-y-6">
        <!-- Official Report Masthead -->
        <div class="glass-panel p-6 rounded-2xl rep-card rep-masthead border border-white/10">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-2xl btn-primary flex items-center justify-center text-white text-xl shadow-md shrink-0">
                <i class="fa-solid ${escHtml(biz.icon)}"></i>
              </div>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-lg sm:text-xl font-black text-white">${escHtml(biz.name)} — ${escHtml(periodMeta.label)}</h3>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase">${escHtml(periodMeta.short)}</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">${escHtml(biz.storeName)} · ${escHtml(biz.tagline)}</p>
              </div>
            </div>
            <div class="text-left md:text-right text-xs space-y-0.5">
              <div class="font-bold text-slate-200"><span class="text-slate-400 font-semibold">Period:</span> ${escHtml(rangeLabel)}</div>
              <div class="text-slate-400">Generated: ${escHtml(generatedAt)}</div>
              <div class="text-slate-400">Currency: ${escHtml(activeCurrency().name)}</div>
            </div>
          </div>

          <!-- 6 Executive KPI Summary Cells -->
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Gross Revenue</div>
              <div class="text-base font-black text-emerald-400 mt-1">${fmtMoney(metrics.totalRevenue)}</div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Total Bills / Orders</div>
              <div class="text-base font-black text-white mt-1">${metrics.totalOrdersCount}</div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Avg. Order Value</div>
              <div class="text-base font-black text-sky-400 mt-1">${fmtMoney(metrics.avgOrderValue)}</div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Discounts &amp; Tax</div>
              <div class="text-xs font-bold text-amber-400 mt-1">Disc: ${fmtMoney(metrics.totalDiscount)}</div>
              <div class="text-[11px] font-semibold text-slate-300">Tax: ${fmtMoney(metrics.totalTax)}</div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Operating Expenses</div>
              <div class="text-base font-black text-rose-400 mt-1">${fmtMoney(metrics.totalExpenses)}</div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 rep-kpi">
              <div class="text-[10px] font-bold uppercase text-slate-400">Net Operating Profit</div>
              <div class="text-base font-black ${metrics.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'} mt-1">${fmtMoney(metrics.netProfit)}</div>
              <div class="text-[10px] font-bold text-slate-400">Margin: ${metrics.profitMargin.toFixed(1)}%</div>
            </div>
          </div>
        </div>

        ${periodMeta.id === 'daily' ? `
        <!-- Daily Cash Drawer Reconciliation -->
        <div class="glass-panel p-5 rounded-2xl rep-card">
          <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
            <i class="fa-solid fa-vault text-emerald-400"></i> End-of-Day Cash Register &amp; Settlement Reconciliation (${escHtml(rangeLabel)})
          </h4>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-white/5 border border-white/10">
              <span class="text-slate-400 block text-[10px] uppercase font-bold">Opening Float</span>
              <span class="text-sm font-black text-white mt-0.5 block">${fmtMoney(openingFloat)}</span>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10">
              <span class="text-slate-400 block text-[10px] uppercase font-bold">Cash Sales Inflow</span>
              <span class="text-sm font-black text-emerald-400 mt-0.5 block">+ ${fmtMoney(cashCollected)}</span>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10">
              <span class="text-slate-400 block text-[10px] uppercase font-bold">Card &amp; Digital Bank</span>
              <span class="text-sm font-black text-sky-400 mt-0.5 block">${fmtMoney(cardCollected + digitalCollected)}</span>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10">
              <span class="text-slate-400 block text-[10px] uppercase font-bold">Cash Paid Out (Exp)</span>
              <span class="text-sm font-black text-rose-400 mt-0.5 block">- ${fmtMoney(cashExpenses)}</span>
            </div>
            <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <span class="text-emerald-300 block text-[10px] uppercase font-bold">Expected Drawer Cash</span>
              <span class="text-sm font-black text-emerald-400 mt-0.5 block">${fmtMoney(expectedDrawerCash)}</span>
            </div>
          </div>
        </div>
        ` : ''}

        <!-- Period Breakdown + Operational Event Log -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 glass-panel p-5 rounded-2xl rep-card overflow-x-auto">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-table-list text-primary"></i> ${escHtml(breakdownTitle)}
            </h4>
            <table class="w-full text-left text-xs text-slate-300">
              <thead class="text-[10px] uppercase bg-white/5 text-slate-400 border-b border-white/10">
                <tr>
                  <th class="px-3 py-2">Period Window</th>
                  <th class="px-3 py-2 text-center">Bills</th>
                  <th class="px-3 py-2 text-right">Revenue</th>
                  <th class="px-3 py-2 text-right">Expenses</th>
                  <th class="px-3 py-2 text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                ${breakdownRows.map(r => `
                  <tr class="border-b border-white/5">
                    <td class="px-3 py-2 font-bold text-white">${escHtml(r.period)}</td>
                    <td class="px-3 py-2 text-center font-semibold">${r.count}</td>
                    <td class="px-3 py-2 text-right text-emerald-400 font-bold">${fmtMoney(r.revenue)}</td>
                    <td class="px-3 py-2 text-right text-rose-400">${fmtMoney(r.expense)}</td>
                    <td class="px-3 py-2 text-right font-extrabold ${r.net >= 0 ? 'text-white' : 'text-rose-400'}">${fmtMoney(r.net)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="lg:col-span-5 glass-panel p-5 rounded-2xl rep-card">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-clipboard-check text-amber-400"></i> Store Activity &amp; Event Summary
            </h4>
            <div class="space-y-2.5">
              ${events.map(ev => `
                <div class="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                  <div class="flex items-center justify-between gap-2 mb-0.5">
                    <span class="font-bold text-white">${escHtml(ev.title)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[9px] font-bold border ${badgeStyleMap[ev.badge] || badgeStyleMap.sky} shrink-0">${escHtml(ev.time)}</span>
                  </div>
                  <p class="text-[11px] text-slate-400 leading-relaxed">${escHtml(ev.detail)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Payment Channels + Category Mix -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="glass-panel p-5 rounded-2xl rep-card">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-credit-card text-sky-400"></i> Payment Method Breakdown
            </h4>
            <div class="space-y-3">
              ${paymentEntries.length ? paymentEntries.map(([method, info]) => {
                const pct = metrics.totalRevenue > 0 ? (info.amount / metrics.totalRevenue) * 100 : 0;
                return `
                  <div>
                    <div class="flex justify-between text-xs mb-1">
                      <span class="font-bold text-white">${escHtml(method)} <span class="text-slate-400 font-normal">(${info.count} bills)</span></span>
                      <span class="font-bold text-emerald-400">${fmtMoney(info.amount)} <span class="text-slate-400 font-semibold">(${pct.toFixed(1)}%)</span></span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                      <div class="h-2 rounded-full bg-primary" style="width:${Math.min(100, pct).toFixed(1)}%"></div>
                    </div>
                  </div>`;
              }).join('') : '<p class="text-xs text-slate-400">No payment records in this period.</p>'}
            </div>
          </div>

          <div class="glass-panel p-5 rounded-2xl rep-card">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-layer-group text-emerald-400"></i> Revenue by Category
            </h4>
            <div class="space-y-3">
              ${metrics.topCategories.slice(0, 6).map(cat => {
                const pct = metrics.totalRevenue > 0 ? (cat.amount / metrics.totalRevenue) * 100 : 0;
                return `
                  <div>
                    <div class="flex justify-between text-xs mb-1">
                      <span class="font-bold text-white">${escHtml(cat.name)} <span class="text-slate-400 font-normal">(${cat.qty} units)</span></span>
                      <span class="font-bold text-emerald-400">${fmtMoney(cat.amount)} <span class="text-slate-400 font-semibold">(${pct.toFixed(1)}%)</span></span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                      <div class="h-2 rounded-full bg-emerald-500" style="width:${Math.min(100, pct).toFixed(1)}%"></div>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Top Products & Operating Expenses -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="glass-panel p-5 rounded-2xl rep-card overflow-x-auto">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-trophy text-amber-400"></i> Top Selling Items / Services
            </h4>
            <table class="w-full text-left text-xs text-slate-300">
              <thead class="text-[10px] uppercase bg-white/5 text-slate-400 border-b border-white/10">
                <tr>
                  <th class="px-3 py-2">Item / Service</th>
                  <th class="px-3 py-2 text-center">Qty</th>
                  <th class="px-3 py-2 text-right">Sales</th>
                  <th class="px-3 py-2 text-right">Est. Margin</th>
                </tr>
              </thead>
              <tbody>
                ${metrics.topProducts.map(p => `
                  <tr class="border-b border-white/5">
                    <td class="px-3 py-2 font-bold text-white">${escHtml(p.emoji)} ${escHtml(p.name)}</td>
                    <td class="px-3 py-2 text-center font-semibold">${p.qty}</td>
                    <td class="px-3 py-2 text-right font-bold text-emerald-400">${fmtMoney(p.revenue)}</td>
                    <td class="px-3 py-2 text-right text-slate-300">${fmtMoney(Math.max(0, p.revenue - p.estCost))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="glass-panel p-5 rounded-2xl rep-card overflow-x-auto">
            <h4 class="font-bold text-slate-200 text-sm mb-3 flex items-center gap-2">
              <i class="fa-solid fa-money-bill-trend-up text-rose-400"></i> Operating Expenses &amp; Cash Outflows
            </h4>
            <table class="w-full text-left text-xs text-slate-300">
              <thead class="text-[10px] uppercase bg-white/5 text-slate-400 border-b border-white/10">
                <tr>
                  <th class="px-3 py-2">Description</th>
                  <th class="px-3 py-2">Category</th>
                  <th class="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${expenses.map(ex => `
                  <tr class="border-b border-white/5">
                    <td class="px-3 py-2 font-bold text-white">${escHtml(ex.title)}</td>
                    <td class="px-3 py-2 text-slate-400">${escHtml(ex.category || 'Operations')}</td>
                    <td class="px-3 py-2 text-right font-bold text-rose-400">- ${fmtMoney(ex.amount)}</td>
                  </tr>
                `).join('')}
                <tr class="bg-white/5 font-extrabold">
                  <td colspan="2" class="px-3 py-2 text-white">Total Period Expenses</td>
                  <td class="px-3 py-2 text-right text-rose-400">- ${fmtMoney(metrics.totalExpenses)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Complete Transaction-by-Transaction Register -->
        <div class="glass-panel p-5 rounded-2xl rep-card rep-card-flow overflow-x-auto">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h4 class="font-bold text-slate-200 text-sm flex items-center gap-2">
                <i class="fa-solid fa-receipt text-primary"></i> Detailed Transaction Ledger (${filteredOrders.length} Records)
              </h4>
              <p class="text-[11px] text-slate-400">Complete invoice-by-invoice breakdown of items, discounts, taxes, and payments.</p>
            </div>
            <div class="relative no-print">
              <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
              <input id="rep-search-input" type="text" value="${escHtml(reportState.search)}" oninput="window.filterPosReportOrders(this.value)" placeholder="Filter invoice, customer, item..." class="pl-8 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-primary w-60">
            </div>
          </div>

          <table class="w-full text-left text-xs text-slate-300 rep-ledger-table">
            <thead class="text-[10px] uppercase bg-white/5 text-slate-400 border-b border-white/10">
              <tr>
                <th class="px-2.5 py-2">Invoice</th>
                <th class="px-2.5 py-2">Date &amp; Time</th>
                <th class="px-2.5 py-2">Customer</th>
                <th class="px-2.5 py-2">Items Purchased</th>
                <th class="px-2.5 py-2">Pay</th>
                <th class="px-2.5 py-2 text-right">Disc</th>
                <th class="px-2.5 py-2 text-right">Total</th>
                <th class="px-2.5 py-2 text-right no-print">Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${filteredOrders.slice(0, 60).map((ord, idx) => {
                const itemsTxt = (ord.items || []).map(it => `${it.quantity}x ${it.name}`).join(', ');
                return `
                  <tr class="border-b border-white/5">
                    <td class="px-2.5 py-2 font-bold text-primary">${escHtml(ord.id)}</td>
                    <td class="px-2.5 py-2 text-slate-400">${escHtml(formatDateTime(ord.created_at))}</td>
                    <td class="px-2.5 py-2 font-semibold text-white">${escHtml(ord.customer_name || 'Walk-in Customer')}</td>
                    <td class="px-2.5 py-2 text-slate-300">${escHtml(itemsTxt || 'POS Sale')}</td>
                    <td class="px-2.5 py-2"><span class="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-bold">${escHtml(ord.payment_method || 'CASH')}</span></td>
                    <td class="px-2.5 py-2 text-right text-amber-400">${Number(ord.discount_amount || 0) > 0 ? '- ' + fmtMoney(ord.discount_amount) : '—'}</td>
                    <td class="px-2.5 py-2 text-right font-extrabold text-emerald-400">${fmtMoney(ord.total ?? ord.total_amount)}</td>
                    <td class="px-2.5 py-2 text-right no-print">
                      <button type="button" onclick="window.openReportOrderReceipt(${idx})" class="px-2 py-1 rounded bg-white/10 hover:bg-primary hover:text-white text-[10px] font-bold transition-colors">View</button>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Print-Ready Official Authorization Sign-Off -->
        <div class="glass-panel p-5 rounded-2xl rep-card rep-signoff">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-xs">
            <div class="border-t border-slate-500/40 pt-2">
              <div class="font-bold text-white">Prepared By</div>
              <div class="text-slate-400">Cashier / Shift Supervisor</div>
            </div>
            <div class="border-t border-slate-500/40 pt-2">
              <div class="font-bold text-white">Verified By</div>
              <div class="text-slate-400">Store Manager / Accountant</div>
            </div>
            <div class="border-t border-slate-500/40 pt-2 text-left sm:text-right">
              <div class="font-bold text-white">${escHtml(biz.storeName)} · Pixel POS</div>
              <div class="text-slate-400">${global.PIXEL_HOLIDAY_ACTIVE !== false ? '🎄 Merry Christmas &amp; Happy 2027 Statement' : 'Official Business Operations Statement'}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderFullReportsTab() {
    const container = document.getElementById('tab-reports');
    if (!container) return;

    const data = buildPeriodReportData(reportState.period, reportState.dateStr);
    reportState.lastReport = data;

    container.innerHTML = renderPeriodControls(data.biz) + renderPrintableSheet(data);

    // Keep legacy KPI summary IDs synced cleanly if anything reads them
    const revEl = document.getElementById('rep-revenue');
    if (revEl) revEl.innerText = fmtMoney(data.metrics.totalRevenue);
  }

  global.setPosReportPeriod = function (periodId) {
    reportState.period = periodId;
    renderFullReportsTab();
  };

  global.setPosReportCurrency = function (code) {
    if (!code || !CURRENCIES[code]) return;
    reportState.currency = code;
    renderFullReportsTab();
  };

  global.setPosReportDate = function (dateStr) {
    if (!dateStr) return;
    reportState.dateStr = dateStr;
    renderFullReportsTab();
  };

  global.changePosReportShop = function (bizId) {
    if (!bizId || !BUSINESS_PRESETS[bizId]) return;
    setBusinessId(bizId);
    renderBusinessSwitcher();
    if (typeof applyTheme === 'function') applyTheme(getBusiness());
    const nameEl = document.getElementById('sidebar-store-name');
    const typeEl = document.getElementById('sidebar-store-type');
    if (nameEl) nameEl.innerText = getBusiness().storeName;
    if (typeEl) typeEl.innerText = getBusiness().name;
    renderFullReportsTab();
    if (typeof toast === 'function') {
      toast(`Loaded ${getBusiness().name} reports`, 'info');
    }
  };

  global.filterPosReportOrders = function (query) {
    reportState.search = query || '';
    const sheet = document.getElementById('report-printable-sheet');
    if (!sheet || !reportState.lastReport) {
      renderFullReportsTab();
      return;
    }
    const activeEl = document.activeElement;
    const caret = activeEl && activeEl.id === 'rep-search-input' ? activeEl.selectionStart : null;
    sheet.outerHTML = renderPrintableSheet(reportState.lastReport);
    const input = document.getElementById('rep-search-input');
    if (input) {
      input.focus();
      if (caret !== null) input.setSelectionRange(caret, caret);
    }
  };

  global.openReportOrderReceipt = function (index) {
    if (!reportState.lastReport) return;
    const q = reportState.search.trim().toLowerCase();
    const list = q
      ? reportState.lastReport.orders.filter(o =>
          (o.id || '').toLowerCase().includes(q)
          || (o.customer_name || '').toLowerCase().includes(q)
          || (o.payment_method || '').toLowerCase().includes(q)
          || (o.items || []).map(i => i.name).join(' ').toLowerCase().includes(q)
        )
      : reportState.lastReport.orders;
    const ord = list[index];
    if (ord && typeof showReceiptModalDirect === 'function') {
      showReceiptModalDirect(ord);
    }
  };

  global.printFullBusinessReport = function () {
    if (!reportState.lastReport) renderFullReportsTab();
    const wasDark = document.documentElement.classList.contains('dark');
    if (wasDark) document.documentElement.classList.remove('dark');
    document.body.classList.add('printing-full-report');
    const cleanup = () => {
      document.body.classList.remove('printing-full-report');
      if (wasDark) document.documentElement.classList.add('dark');
      global.removeEventListener('afterprint', cleanup);
    };
    global.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      global.print();
      setTimeout(cleanup, 1200);
    }, 80);
  };

  global.exportPosReportCsv = function () {
    if (!reportState.lastReport) renderFullReportsTab();
    const d = reportState.lastReport;
    if (!d) return;
    const rows = [
      ['Report', `${d.biz.name} - ${d.periodMeta.label}`],
      ['Period', d.rangeLabel],
      ['Gross Revenue', d.metrics.totalRevenue.toFixed(2)],
      ['Operating Expenses', d.metrics.totalExpenses.toFixed(2)],
      ['Net Profit', d.metrics.netProfit.toFixed(2)],
      [],
      ['Invoice', 'Date & Time', 'Customer', 'Payment', 'Discount', 'Tax', 'Total', 'Items']
    ];
    d.orders.forEach(o => {
      const items = (o.items || []).map(i => `${i.quantity}x ${i.name}`).join(' | ');
      rows.push([
        o.id,
        formatDateTime(o.created_at),
        o.customer_name || 'Walk-in Customer',
        o.payment_method || 'CASH',
        Number(o.discount_amount || 0).toFixed(2),
        Number(o.tax_amount || 0).toFixed(2),
        Number(o.total ?? o.total_amount ?? 0).toFixed(2),
        items
      ]);
    });
    const csv = rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${d.biz.id}-${d.periodMeta.id}-report-${d.targetDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (typeof toast === 'function') toast('Report exported to CSV', 'success');
  };

  global.openPosReportsDirect = function (bizId) {
    const targetBiz = bizId || getBusinessId() || 'grocery';
    if (typeof chooseBusiness === 'function') {
      chooseBusiness(targetBiz);
    }
    setTimeout(() => {
      if (typeof switchTab === 'function') switchTab('reports');
    }, 60);
  };

  global.renderPosFullReports = renderFullReportsTab;
  global.getPosReportSnapshot = () => reportState.lastReport;
})(window);
