const expensesInput = document.querySelector("#monthly-expenses");
const savingsInput = document.querySelector("#current-savings");
const contributionInput = document.querySelector("#monthly-contribution");
const coverageButtons = [...document.querySelectorAll("[data-months]")];

const targetAmount = document.querySelector("#target-amount");
const targetDescription = document.querySelector("#target-description");
const currentSavingsResult = document.querySelector("#current-savings-result");
const fundGap = document.querySelector("#fund-gap");
const timeToGoal = document.querySelector("#time-to-goal");
const progressRing = document.querySelector("#progress-ring");
const progressPercent = document.querySelector("#progress-percent");
const fundStatus = document.querySelector("#fund-status");
const timelineFill = document.querySelector("#timeline-fill");
const timelineMarker = document.querySelector("#timeline-marker");
const timelineEnd = document.querySelector("#timeline-end");
const completionLabel = document.querySelector("#completion-label");
const tipTitle = document.querySelector("#tip-title");
const tipCopy = document.querySelector("#tip-copy");
const saveStatus = document.querySelector("#save-status");
const themeButton = document.querySelector("#theme-button");
const themeLabel = themeButton.querySelector("span");

const fundForm = document.querySelector("#fund-form");
const ALLOWED_COVERAGE = [3, 6, 12];
let coverageMonths = 6;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  themeButton.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  themeButton.title = isDark ? "Switch to light theme" : "Switch to dark theme";
  writeStorage("emergencyFundTheme", theme);
}

const savedTheme = readStorage("emergencyFundTheme");
applyTheme(savedTheme === "light" ? "light" : "dark");

themeButton.addEventListener("click", () => {
  const icon = themeButton.querySelector(".theme-icon");
  icon.classList.remove("spinning");
  void icon.offsetWidth;
  icon.classList.add("spinning");
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  window.setTimeout(() => icon.classList.remove("spinning"), 430);
});

function numberValue(input) {
  return Math.max(0, Number(input.value) || 0);
}

function formatCurrency(value) {
  return `Rs ${Math.round(value).toLocaleString("en-LK")}`;
}

function formatMonths(months) {
  if (months === 0) return "Fund complete";
  return `${months} ${months === 1 ? "month" : "months"}`;
}

function calculate() {
  const expenses = numberValue(expensesInput);
  const savings = numberValue(savingsInput);
  const contribution = numberValue(contributionInput);

  const target = expenses * coverageMonths;
  const gap = Math.max(0, target - savings);
  const progress = target > 0 ? Math.min(100, (savings / target) * 100) : 0;
  const hasTarget = expenses > 0;
  const monthsNeeded = !hasTarget ? null : gap === 0 ? 0 : contribution > 0 ? Math.ceil(gap / contribution) : null;

  targetAmount.textContent = formatCurrency(target);
  targetDescription.textContent = hasTarget
    ? `${coverageMonths} months of essential expenses`
    : "Enter expenses to set your target";
  currentSavingsResult.textContent = formatCurrency(savings);
  fundGap.textContent = formatCurrency(gap);
  timeToGoal.textContent = !hasTarget ? "Add expenses" : monthsNeeded === null ? "Add a contribution" : formatMonths(monthsNeeded);
  progressPercent.textContent = `${Math.round(progress)}%`;
  progressRing.style.setProperty("--progress", progress.toFixed(1));

  if (!hasTarget) {
    fundStatus.textContent = "Add expenses";
  } else if (gap === 0) {
    fundStatus.textContent = "Ready";
  } else if (progress >= 50) {
    fundStatus.textContent = "Halfway";
  } else {
    fundStatus.textContent = "Building";
  }

  const timelinePercent = monthsNeeded === null ? 0 : monthsNeeded === 0 ? 100 : Math.min(100, progress);
  timelineFill.style.width = `${timelinePercent}%`;
  timelineMarker.style.left = `${timelinePercent}%`;
  timelineEnd.textContent = !hasTarget ? "Set expenses" : monthsNeeded === null ? "Not set" : formatMonths(monthsNeeded);
  completionLabel.textContent = !hasTarget ? "Set expenses" : monthsNeeded === null ? "Set contribution" : formatMonths(monthsNeeded);

  if (!hasTarget) {
    tipTitle.textContent = "Start with your expenses";
    tipCopy.textContent = "Enter your essential monthly expenses to set a fund target.";
  } else if (gap === 0) {
    tipTitle.textContent = "Your fund is ready";
    tipCopy.textContent = "Keep this money separate and protected for essential emergencies.";
  } else if (contribution > 0) {
    tipTitle.textContent = "Your next milestone";
    tipCopy.textContent = `Save ${formatCurrency(contribution)} each month to reach your ${coverageMonths}-month fund.`;
  } else {
    tipTitle.textContent = "Choose a monthly amount";
    tipCopy.textContent = "Add a regular contribution to estimate how quickly you can reach your goal.";
  }
}

coverageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    coverageButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    coverageMonths = Number(button.dataset.months);
    saveStatus.textContent = "";
    calculate();
  });
});

[expensesInput, savingsInput, contributionInput].forEach((input) => {
  input.addEventListener("input", () => {
    saveStatus.textContent = "";
    calculate();
  });
});

fundForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

document.querySelector("#save-button").addEventListener("click", () => {
  const plan = {
    expenses: expensesInput.value,
    savings: savingsInput.value,
    contribution: contributionInput.value,
    coverageMonths
  };
  const saved = writeStorage("emergencyFundPlan", JSON.stringify(plan));
  saveStatus.textContent = saved
    ? "Plan saved on this device."
    : "Could not save plan on this device.";
});

document.querySelector("#load-button").addEventListener("click", () => {
  const stored = readStorage("emergencyFundPlan");
  if (!stored) {
    saveStatus.textContent = "No saved plan found.";
    return;
  }

  let plan;
  try {
    plan = JSON.parse(stored);
  } catch {
    saveStatus.textContent = "Saved plan data is invalid.";
    return;
  }

  if (!plan || typeof plan !== "object") {
    saveStatus.textContent = "Saved plan data is invalid.";
    return;
  }

  const parsedExpenses = Number(plan.expenses);
  const parsedSavings = Number(plan.savings);
  const parsedContribution = Number(plan.contribution);
  const parsedCoverage = Number(plan.coverageMonths);

  expensesInput.value = Number.isFinite(parsedExpenses) && parsedExpenses >= 0 ? String(parsedExpenses) : "0";
  savingsInput.value = Number.isFinite(parsedSavings) && parsedSavings >= 0 ? String(parsedSavings) : "0";
  contributionInput.value = Number.isFinite(parsedContribution) && parsedContribution >= 0 ? String(parsedContribution) : "0";
  coverageMonths = ALLOWED_COVERAGE.includes(parsedCoverage) ? parsedCoverage : 6;

  coverageButtons.forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.months) === coverageMonths);
  });

  calculate();
  saveStatus.textContent = "Saved plan loaded.";
});

document.querySelector("#reset-button").addEventListener("click", () => {
  expensesInput.value = "0";
  savingsInput.value = "0";
  contributionInput.value = "0";
  coverageMonths = 6;
  coverageButtons.forEach((button) => button.classList.toggle("active", button.dataset.months === "6"));
  saveStatus.textContent = "";
  calculate();
});

calculate();
