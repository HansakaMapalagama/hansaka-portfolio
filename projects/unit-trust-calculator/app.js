const form = document.querySelector("#projection-form");
const segmentButtons = document.querySelectorAll(".segment");
const monthlyField = document.querySelector("#monthly-field");
const yearsField = document.querySelector("#years-field");
const daysField = document.querySelector("#days-field");
const yearsInput = document.querySelector("#years");
const yearsOutput = document.querySelector("#years-output");
const daysInput = document.querySelector("#days");
const daysOutput = document.querySelector("#days-output");
const errorMessage = document.querySelector("#error-message");
const actionStatus = document.querySelector("#action-status");
const canvas = document.querySelector("#growth-chart");
const ctx = canvas.getContext("2d");
const themeToggle = document.querySelector("#theme-toggle");
const themeLabel = document.querySelector("#theme-label");
const currentDate = document.querySelector("#current-date");
const currentTime = document.querySelector("#current-time");

let mode = "years";
let baseAnnualReturn = 0;
let isPrinting = false;

const dateFormatter = new Intl.DateTimeFormat("en-LK", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("en-LK", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

function updateClock() {
  const now = new Date();
  currentDate.textContent = dateFormatter.format(now);
  currentTime.textContent = timeFormatter.format(now);
}

updateClock();
window.setInterval(updateClock, 1_000);

let savedTheme = null;
try {
  savedTheme = localStorage.getItem("investment-planner-theme");
} catch {
  savedTheme = null;
}
if (savedTheme === "light" || savedTheme === "dark") {
  document.documentElement.dataset.theme = savedTheme;
}

function updateThemeToggle() {
  const isDark = document.documentElement.dataset.theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  try {
    localStorage.setItem("investment-planner-theme", nextTheme);
  } catch {
    actionStatus.textContent = "Theme changed for this session only.";
  }
  updateThemeToggle();
  calculateProjection();
});
updateThemeToggle();

let displayCurrency = "LKR";
const currencySymbols = { LKR: "Rs", USD: "$", EUR: "€", GBP: "£" };

function formatCurrency(value) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(safeValue);
  return `${currencySymbols[displayCurrency] || displayCurrency}\u00a0${formatted}`;
}

function updateCurrencyMarkers() {
  document.querySelectorAll(".currency").forEach((marker) => {
    marker.textContent = currencySymbols[displayCurrency] || displayCurrency;
  });
}

function renderProjectedBalance(value) {
  const element = document.querySelector("#projected-balance");
  const formatted = formatCurrency(value);
  const decimalIndex = formatted.lastIndexOf(".");

  if (decimalIndex === -1) {
    element.textContent = formatted;
    return;
  }

  const mainValue = formatted.slice(0, decimalIndex);
  const decimals = formatted.slice(decimalIndex + 1);
  const finalDigit = decimals.slice(-1);
  const precedingDigits = formatted.slice(decimalIndex, -1);
  element.innerHTML =
    `${mainValue}<span>${precedingDigits}</span><span class="projected-decimals">${finalDigit}</span>`;
}

function calculateFutureBalance(startingBalance, monthlyContribution, annualReturnPercent, years) {
  if (![startingBalance, monthlyContribution, annualReturnPercent].every(Number.isFinite)) {
    throw new Error("All values must be valid numbers.");
  }
  if (startingBalance < 0 || monthlyContribution < 0) {
    throw new Error("Balance and contribution cannot be negative.");
  }
  if (annualReturnPercent <= -100) {
    throw new Error("Annual return must be greater than -100%.");
  }
  if (!Number.isInteger(years) || years < 0) {
    throw new Error("Number of years must be a whole number.");
  }

  const months = years * 12;
  if (months === 0) return startingBalance;

  const monthlyReturn = Math.expm1(Math.log1p(annualReturnPercent / 100) / 12);
  if (monthlyReturn === 0) {
    return startingBalance + monthlyContribution * months;
  }

  const exponent = months * Math.log1p(monthlyReturn);
  const balance =
    startingBalance * Math.exp(exponent) +
    monthlyContribution * Math.expm1(exponent) / monthlyReturn;

  if (!Number.isFinite(balance)) {
    throw new Error("Projected balance is too large to calculate.");
  }
  return balance;
}

function calculateFutureDayBalance(startingBalance, annualReturnPercent, days) {
  if (!Number.isFinite(startingBalance) || !Number.isFinite(annualReturnPercent)) {
    throw new Error("All values must be valid numbers.");
  }
  if (startingBalance < 0) {
    throw new Error("Current balance cannot be negative.");
  }
  if (annualReturnPercent <= -100) {
    throw new Error("Annual return must be greater than -100%.");
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error("Number of days must be a positive whole number.");
  }
  const projected = startingBalance * Math.exp(
    Math.log1p(annualReturnPercent / 100) * days / 365
  );
  if (!Number.isFinite(projected)) throw new Error("Projected balance is too large to calculate.");
  return projected;
}

function readInputs() {
  const startingBalance = Number(document.querySelector("#starting-balance").value);
  const monthlyContribution = mode === "years"
    ? Number(document.querySelector("#monthly-contribution").value)
    : 0;
  const annualReturn = Number(document.querySelector("#annual-return").value);
  const years = Number(yearsInput.value);
  const days = Number(daysInput.value);
  const inflation = Number(document.querySelector("#inflation-rate").value);
  const fee = Number(document.querySelector("#annual-fee").value);
  const tax = Number(document.querySelector("#tax-rate").value);
  const target = Number(document.querySelector("#target-value").value);

  if (![startingBalance, monthlyContribution, annualReturn, inflation, fee, tax, target].every(Number.isFinite)) {
    throw new Error("Please enter valid values in all fields.");
  }
  if (inflation < 0 || fee < 0 || tax < 0 || tax > 100 || target < 0) {
    throw new Error("Inflation, fees, tax and target must be valid percentages or amounts.");
  }
  return { startingBalance, monthlyContribution, annualReturn, years, days, inflation, fee, tax, target };
}

function calculateRequiredMonthlyContribution(startingBalance, annualReturn, years, target, taxPercent) {
  if (!target) return 0;
  if (years === 0) return null;

  const netMonthly = Math.expm1(Math.log1p(annualReturn / 100) / 12);
  const taxRate = taxPercent / 100;
  const months = years * 12;

  if (netMonthly === 0) {
    return Math.max(0, (target - startingBalance) / months);
  }

  const growthFactor = Math.exp(months * Math.log1p(netMonthly));
  const contributionFactor = Math.expm1(months * Math.log1p(netMonthly)) / netMonthly;
  if (!Number.isFinite(contributionFactor) || contributionFactor <= 0) {
    throw new Error("Required contribution is too large to calculate.");
  }

  const untaxedRequired = Math.max(0, (target - startingBalance * growthFactor) / contributionFactor);
  if (taxRate === 0) {
    if (!Number.isFinite(untaxedRequired)) throw new Error("Required contribution is too large to calculate.");
    return untaxedRequired;
  }

  const taxedContributionFactor = contributionFactor * (1 - taxRate) + months * taxRate;
  const afterTaxStartingBalance = startingBalance *
    (growthFactor * (1 - taxRate) + taxRate);
  if (!Number.isFinite(taxedContributionFactor) || taxedContributionFactor <= 0) {
    throw new Error("Required contribution is too large to calculate.");
  }

  const taxedRequired = Math.max(0, (target - afterTaxStartingBalance) / taxedContributionFactor);
  const grossBalanceAtTaxed = startingBalance * growthFactor + taxedRequired * contributionFactor;
  const investedAtTaxed = startingBalance + taxedRequired * months;
  const required = grossBalanceAtTaxed >= investedAtTaxed ? taxedRequired : untaxedRequired;

  if (!Number.isFinite(required)) throw new Error("Required contribution is too large to calculate.");
  return required;
}

function updateAdvancedResults(values, projected, invested) {
  const inflationBase = values.inflation || 0;
  const inflationPeriod = mode === "day"
    ? (values.days || 0) / 365
    : (values.years || 0);
  const inflationFactor = Math.pow(1 + inflationBase / 100, inflationPeriod);
  const realValue = inflationBase >= 0 && inflationFactor > 0
    ? projected / inflationFactor
    : projected;

  document.querySelector("#real-value").textContent = formatCurrency(realValue);
  document.querySelector("#real-value-note").textContent =
    `At ${inflationBase}% inflation`;

  const targetElement = document.querySelector("#target-status");
  if (!values.target) {
    document.querySelector("#required-contribution").textContent = formatCurrency(0);
    targetElement.textContent = "Set a target to compare";
  } else if (mode === "day") {
    document.querySelector("#required-contribution").textContent = "N/A";
    targetElement.textContent = `Target: ${formatCurrency(values.target)}`;
  } else {
    const netReturn = (values.annualReturn || 0) - (values.fee || 0);
    const required = calculateRequiredMonthlyContribution(
      values.startingBalance,
      netReturn,
      values.years,
      values.target,
      values.tax
    );
    document.querySelector("#required-contribution").textContent =
      required === null ? "N/A" : formatCurrency(required);
    const gap = values.target - projected;
    if (required === null) {
      targetElement.textContent = gap <= 0
        ? `Target exceeded by ${formatCurrency(Math.abs(gap))}`
        : `${formatCurrency(gap)} needed immediately (0 years selected)`;
    } else {
      targetElement.textContent = gap <= 0
        ? `Target exceeded by ${formatCurrency(Math.abs(gap))}`
        : `${formatCurrency(gap)} remaining to target`;
    }
  }
}

function renderBreakdown(values, modeType) {
  const body = document.querySelector("#breakdown-body");
  body.replaceChildren();
  const taxRate = (values.tax || 0) / 100;
  const rows = [];

  if (modeType === "day") {
    const periods = Math.min(values.days, 12);
    for (let i = 0; i <= periods; i++) {
      const elapsed = periods === 0 ? 0 : Math.round(values.days * i / periods);
      const gross = elapsed === 0
        ? values.startingBalance
        : calculateFutureDayBalance(
          values.startingBalance,
          (values.annualReturn || 0) - (values.fee || 0),
          elapsed
        );
      const grossGrowth = gross - values.startingBalance;
      const net = values.startingBalance +
        (grossGrowth >= 0 ? grossGrowth * (1 - taxRate) : grossGrowth);
      rows.push({
        year: elapsed === 0 ? "Today" : `${elapsed}d`,
        invested: values.startingBalance,
        growth: net - values.startingBalance,
        balance: net,
      });
    }
  } else {
    for (let year = 0; year <= values.years; year++) {
      const gross = calculateFutureBalance(
        values.startingBalance,
        values.monthlyContribution,
        (values.annualReturn || 0) - (values.fee || 0),
        year
      );
      const invested = values.startingBalance + values.monthlyContribution * year * 12;
      const grossGrowth = gross - invested;
      const net = invested +
        (grossGrowth >= 0 ? grossGrowth * (1 - taxRate) : grossGrowth);
      rows.push({
        year: String(year),
        invested,
        growth: net - invested,
        balance: net,
      });
    }
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML =
      `<td>${row.year}</td><td>${formatCurrency(row.invested)}</td>` +
      `<td>${formatCurrency(row.growth)}</td><td>${formatCurrency(row.balance)}</td>`;
    body.appendChild(tr);
  });
}

function clearProjectionOutputs() {
  document.querySelector("#projected-balance").textContent = "—";
  document.querySelector("#total-invested").textContent = "—";
  document.querySelector("#estimated-growth").textContent = "—";
  document.querySelector("#real-value").textContent = "—";
  document.querySelector("#real-value-note").textContent = "Fix input errors to calculate";
  document.querySelector("#required-contribution").textContent = "—";
  document.querySelector("#target-status").textContent = "—";
  document.querySelector("#breakdown-body").replaceChildren();
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width || canvas.width, rect.height || canvas.height);
}

function updateBreakdownHeading(modeType) {
  const title = document.querySelector("#breakdown-title");
  const subtitle = document.querySelector("#breakdown-subtitle");
  const periodHeader = document.querySelector("#breakdown-period-header");
  if (modeType === "day") {
    title.textContent = "Daily breakdown";
    subtitle.textContent = "Day-by-day balance projection";
    periodHeader.textContent = "Day";
  } else {
    title.textContent = "Annual breakdown";
    subtitle.textContent = "Year-by-year balance and contributions";
    periodHeader.textContent = "Year";
  }
}

function calculateProjection() {
  try {
    errorMessage.textContent = "";
    const values = readInputs();
    updateBreakdownHeading(mode);

    if (mode === "day") {
      const netAnnualReturn = values.annualReturn - values.fee;
      const projectedGross = calculateFutureDayBalance(
        values.startingBalance,
        netAnnualReturn,
        values.days
      );
      const grossGrowth = projectedGross - values.startingBalance;
      const projected = values.startingBalance +
        (grossGrowth >= 0 ? grossGrowth * (1 - values.tax / 100) : grossGrowth);
      renderProjectedBalance(projected);
      document.querySelector("#total-invested").textContent = formatCurrency(values.startingBalance);
      document.querySelector("#estimated-growth").textContent = formatCurrency(projected - values.startingBalance);
      document.querySelector("#result-title").textContent =
        `Estimated balance after ${values.days} ${values.days === 1 ? "day" : "days"}`;
      document.querySelector("#chart-caption").textContent =
        `Daily return · focused scale · ${values.days} ${values.days === 1 ? "day" : "days"}`;

      const chartPoints = [values.startingBalance];
      const investedPoints = [values.startingBalance];
      const labels = ["Today"];
      const chartSteps = Math.min(values.days, 12);

      for (let i = 1; i <= chartSteps; i++) {
        const elapsedDays = Math.round((values.days * i) / chartSteps);
        const grossPoint = calculateFutureDayBalance(
          values.startingBalance,
          netAnnualReturn,
          elapsedDays
        );
        const pointGrowth = grossPoint - values.startingBalance;
        chartPoints.push(values.startingBalance +
          (pointGrowth >= 0 ? pointGrowth * (1 - values.tax / 100) : pointGrowth));
        investedPoints.push(values.startingBalance);
        labels.push(`${elapsedDays}d`);
      }
      drawChart(chartPoints, investedPoints, labels);
      updateAdvancedResults(values, projected, values.startingBalance);
      renderBreakdown(values, "day");
      return true;
    }

    const netAnnualReturn = values.annualReturn - values.fee;
    const projectedGross = calculateFutureBalance(
      values.startingBalance,
      values.monthlyContribution,
      netAnnualReturn,
      values.years
    );
    const totalContributed = values.startingBalance + values.monthlyContribution * values.years * 12;
    if (!Number.isFinite(totalContributed)) throw new Error("Total invested amount is too large to calculate.");
    const grossGrowth = projectedGross - totalContributed;
    const projected = totalContributed +
      (grossGrowth >= 0 ? grossGrowth * (1 - values.tax / 100) : grossGrowth);

    renderProjectedBalance(projected);
    document.querySelector("#total-invested").textContent = formatCurrency(totalContributed);
    document.querySelector("#estimated-growth").textContent = formatCurrency(projected - totalContributed);
    document.querySelector("#result-title").textContent =
      `Estimated balance after ${values.years} ${values.years === 1 ? "year" : "years"}`;
    document.querySelector("#chart-caption").textContent = "Monthly estimate · focused scale";

    const chartValues = { ...values, annualReturn: netAnnualReturn };
    updateAdvancedResults(values, projected, totalContributed);
    drawYearChart(chartValues);
    renderBreakdown(values, "year");
    return true;
  } catch (error) {
    errorMessage.textContent = error.message;
    clearProjectionOutputs();
    return false;
  }
}

function drawYearChart(values) {
  const maxMonths = values.years * 12;
  const pointCount = values.years === 0 ? 1 : Math.min(11, values.years + 1);
  const points = [];
  const investedPoints = [];
  const labels = [];
  const monthlyReturn = Math.expm1(Math.log1p(values.annualReturn / 100) / 12);

  for (let i = 0; i < pointCount; i++) {
    const month = values.years === 0 ? 0 : Math.round((maxMonths * i) / (pointCount - 1));
    let balance;
    if (monthlyReturn === 0) {
      balance = values.startingBalance + values.monthlyContribution * month;
    } else {
      const exponent = month * Math.log1p(monthlyReturn);
      balance = values.startingBalance * Math.exp(exponent) +
        values.monthlyContribution * Math.expm1(exponent) / monthlyReturn;
    }
    const invested = values.startingBalance + values.monthlyContribution * month;
    const grossGrowth = balance - invested;
    const netBalance = invested +
      (grossGrowth >= 0
        ? grossGrowth * (1 - (values.tax || 0) / 100)
        : grossGrowth);
    points.push(netBalance);
    investedPoints.push(invested);
    if (month === 0) {
      labels.push("0");
    } else {
      const exactYear = month / 12;
      labels.push(Number.isInteger(exactYear) ? `${exactYear}y` : `${exactYear.toFixed(1)}y`);
    }
  }

  if (pointCount === 1) {
    drawChart(points, investedPoints, ["0"]);
  } else {
    drawChart(points, investedPoints, labels);
  }
}

function drawChart(projectedPoints, investedPoints, labels) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const width = rect.width;
  const height = rect.height;
  const padding = { top: 18, right: 12, bottom: 28, left: 58 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const allValues = projectedPoints.concat(investedPoints);
  const allValuesAreZero = allValues.every((value) => value === 0);
  let minValue = Math.min(...allValues);
  let maxValue = Math.max(...allValues);
  if (minValue === maxValue) {
    const paddingValue = Math.max(Math.abs(minValue) * 0.05, 1);
    minValue = Math.max(0, minValue - paddingValue);
    maxValue += paddingValue;
  }
  const valueRange = maxValue - minValue;

  ctx.clearRect(0, 0, width, height);
  ctx.font = '9px "Manrope", sans-serif';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const useDarkPalette = !isPrinting && document.documentElement.dataset.theme === "dark";
  const gridColor = useDarkPalette ? "#304253" : "#dce5dd";
  const labelColor = useDarkPalette ? "#9aabba" : "#62736b";
  const projectedLineColor = useDarkPalette ? "#70c4a4" : "#2c7a67";
  const investedLineColor = useDarkPalette ? "#88add3" : "#5d7fa3";

  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (plotHeight * i) / 4;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
    const value = maxValue - valueRange * (i / 4);
    ctx.fillStyle = labelColor;
    ctx.fillText(allValuesAreZero ? "0" : compactNumber(value, valueRange), padding.left - 8, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  labels.forEach((label, i) => {
    if (labels.length > 8 && i % 2 !== 0 && i !== labels.length - 1) return;
    const x = padding.left + (plotWidth * i) / Math.max(1, labels.length - 1);
    ctx.fillStyle = labelColor;
    ctx.fillText(label, x, height - padding.bottom + 10);
  });

  drawArea(projectedPoints, padding, plotWidth, plotHeight, minValue, valueRange);
  drawLine(projectedPoints, projectedLineColor, padding, plotWidth, plotHeight, minValue, valueRange);
  drawLine(investedPoints, investedLineColor, padding, plotWidth, plotHeight, minValue, valueRange);
}

function drawArea(points, padding, plotWidth, plotHeight, minValue, valueRange) {
  if (points.length < 2) return;
  ctx.beginPath();
  points.forEach((value, i) => {
    const x = padding.left + (plotWidth * i) / (points.length - 1);
    const y = padding.top + plotHeight - ((value - minValue) / valueRange) * plotHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineTo(padding.left + plotWidth, padding.top + plotHeight);
  ctx.lineTo(padding.left, padding.top + plotHeight);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + plotHeight);
  gradient.addColorStop(0, "rgba(44, 122, 103, 0.16)");
  gradient.addColorStop(1, "rgba(44, 122, 103, 0)");
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawLine(points, color, padding, plotWidth, plotHeight, minValue, valueRange) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  points.forEach((value, i) => {
    const x = padding.left + (plotWidth * i) / Math.max(1, points.length - 1);
    const y = padding.top + plotHeight - ((value - minValue) / valueRange) * plotHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function compactNumber(value, valueRange) {
  const absValue = Math.abs(value);
  if (absValue >= 1000000) {
    return `${(value / 1000000).toFixed(valueRange >= 100000 ? 1 : 2)}M`;
  }
  if (absValue >= 1000) {
    return `${(value / 1000).toFixed(valueRange >= 10000 ? 1 : 2)}K`;
  }
  return `${Math.round(value)}`;
}

segmentButtons.forEach((button) => {
  button.addEventListener("click", () => {
    segmentButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    mode = button.dataset.mode;
    monthlyField.style.display = mode === "day" ? "none" : "block";
    yearsField.style.display = mode === "day" ? "none" : "block";
    daysField.style.display = mode === "day" ? "block" : "none";
    calculateProjection();
  });
});

yearsInput.addEventListener("input", () => {
  yearsOutput.value = `${yearsInput.value} ${yearsInput.value === "1" ? "year" : "years"}`;
});

daysInput.addEventListener("input", () => {
  daysOutput.value = `${daysInput.value} ${daysInput.value === "1" ? "day" : "days"}`;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculateProjection();
});

form.addEventListener("input", () => {
  if (errorMessage.textContent) errorMessage.textContent = "";
  if (actionStatus.textContent) actionStatus.textContent = "";
  calculateProjection();
});

window.addEventListener("resize", calculateProjection);

document.querySelectorAll(".scenario-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".scenario-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    const scenario = button.dataset.scenario;
    const base = baseAnnualReturn;
    if (scenario === "conservative") {
      document.querySelector("#annual-return").value = String(Math.max(-99.999, base - 4));
    } else if (scenario === "balanced") {
      document.querySelector("#annual-return").value = String(base);
    } else if (scenario === "aggressive") {
      document.querySelector("#annual-return").value = String(base + 4);
    }
    calculateProjection();
  });
});

document.querySelectorAll(".number-step").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.closest(".input-wrap").querySelector("input");
    const step = Number(input.step) || 1;
    const currentValue = input.value === "" ? 0 : Number(input.value);
    const nextValue = button.dataset.step === "up"
      ? currentValue + step
      : currentValue - step;
    const min = input.min === "" ? -Infinity : Number(input.min);
    const max = input.max === "" ? Infinity : Number(input.max);
    const precision = (input.step.split(".")[1] || "").length;

    input.value = String(Number(Math.min(max, Math.max(min, nextValue)).toFixed(precision)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
});

document.querySelector("#currency-select").addEventListener("change", (event) => {
  displayCurrency = event.target.value;
  updateCurrencyMarkers();
  calculateProjection();
});

const annualReturnInput = document.querySelector("#annual-return");
baseAnnualReturn = Number(annualReturnInput.value) || 0;
annualReturnInput.addEventListener("input", () => {
  baseAnnualReturn = Number(annualReturnInput.value) || 0;
  document.querySelectorAll(".scenario-button").forEach((item) => item.classList.remove("active"));
  document.querySelector('[data-scenario="balanced"]').classList.add("active");
});

document.querySelector("#table-toggle").addEventListener("click", (event) => {
  const tableWrap = document.querySelector("#table-wrap");
  const isHidden = tableWrap.hidden;
  tableWrap.hidden = !isHidden;
  event.target.textContent = isHidden ? "Hide table" : "View table";
  event.target.setAttribute("aria-expanded", String(isHidden));
});

document.querySelector("#save-plan").addEventListener("click", () => {
  const plan = {};
  form.querySelectorAll("input, select").forEach((field) => {
    plan[field.id] = field.value;
  });
  plan.mode = mode;
  plan.scenario = document.querySelector(".scenario-button.active")?.dataset.scenario || "balanced";
  plan.baseAnnualReturn = baseAnnualReturn;
  try {
    localStorage.setItem("fundwise-plan", JSON.stringify(plan));
    errorMessage.textContent = "";
    actionStatus.textContent = "Plan saved locally.";
  } catch {
    errorMessage.textContent = "";
    actionStatus.textContent = "Could not save plan in this browser.";
  }
});

document.querySelector("#load-plan").addEventListener("click", () => {
  let saved = null;
  try {
    saved = localStorage.getItem("fundwise-plan");
  } catch {
    actionStatus.textContent = "Saved plans are unavailable in this browser.";
    return;
  }
  if (!saved) {
    actionStatus.textContent = "No saved plan found.";
    return;
  }

  try {
    const plan = JSON.parse(saved);
    Object.entries(plan).forEach(([id, value]) => {
      if (id === "mode" || id === "scenario" || id === "baseAnnualReturn") return;
      const field = document.querySelector(`#${id}`);
      if (field) field.value = value;
    });

    if (plan.mode === "day" || plan.mode === "years") {
      mode = plan.mode;
      document.querySelectorAll(".segment").forEach((item) => {
        item.classList.toggle("active", item.dataset.mode === mode);
      });
      monthlyField.style.display = mode === "day" ? "none" : "block";
      yearsField.style.display = mode === "day" ? "none" : "block";
      daysField.style.display = mode === "day" ? "block" : "none";
    }

    document.querySelectorAll(".scenario-button").forEach((item) => {
      item.classList.toggle("active", item.dataset.scenario === plan.scenario);
    });
    displayCurrency = document.querySelector("#currency-select").value;
    updateCurrencyMarkers();
    const savedBase = Number(plan.baseAnnualReturn);
    baseAnnualReturn = Number.isFinite(savedBase)
      ? savedBase
      : (Number(document.querySelector("#annual-return").value) || 0);
    yearsOutput.value = `${yearsInput.value} ${yearsInput.value === "1" ? "year" : "years"}`;
    daysOutput.value = `${daysInput.value} ${daysInput.value === "1" ? "day" : "days"}`;
    errorMessage.textContent = "";
    actionStatus.textContent = "Plan loaded.";
    calculateProjection();
  } catch {
    actionStatus.textContent = "Saved plan could not be loaded.";
  }
});

document.querySelector("#export-csv").addEventListener("click", () => {
  const periodLabel = mode === "day" ? "Day" : "Year";
  const rows = [[periodLabel, "Invested", "Growth", "Balance"]];
  document.querySelectorAll("#breakdown-body tr").forEach((tr) => {
    rows.push([...tr.querySelectorAll("td")].map((td) => td.textContent));
  });
  const csv = "\uFEFF" + rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "fundwise-projection.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
});

window.addEventListener("beforeprint", () => {
  isPrinting = true;
  calculateProjection();
});

window.addEventListener("afterprint", () => {
  isPrinting = false;
  calculateProjection();
});

document.querySelector("#print-report").addEventListener("click", () => {
  if (!calculateProjection()) return;
  updatePrintReport();
  isPrinting = true;
  calculateProjection();
  window.print();
  isPrinting = false;
  calculateProjection();
});

function updatePrintReport() {
  const values = readInputs();
  const period = mode === "day"
    ? `${values.days} ${values.days === 1 ? "day" : "days"}`
    : `${values.years} ${values.years === 1 ? "year" : "years"}`;
  const activeScenario =
    document.querySelector(".scenario-button.active")?.dataset.scenario || "custom";
  const assumptions = [
    `Period: ${period}  ·  Starting balance: ${formatCurrency(values.startingBalance)}` +
      (mode === "years" ? `  ·  Monthly contribution: ${formatCurrency(values.monthlyContribution)}` : ""),
    `Return: ${values.annualReturn}% (${activeScenario})  ·  Inflation: ${values.inflation}%` +
      `  ·  Annual fee: ${values.fee}%  ·  Tax on gains: ${values.tax}%` +
      (values.target ? `  ·  Target: ${formatCurrency(values.target)}` : ""),
  ];

  document.querySelector("#print-generated-at").textContent =
    `Prepared ${dateFormatter.format(new Date())}`;
  document.querySelector("#print-assumptions").textContent = assumptions.join("\n");
}

calculateProjection();
