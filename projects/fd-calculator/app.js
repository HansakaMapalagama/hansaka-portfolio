const form = document.querySelector("#fd-form");
const principalInput = document.querySelector("#principal");
const rateInput = document.querySelector("#rate");
const termInput = document.querySelector("#term");
const termUnit = document.querySelector("#term-unit");
const frequencyInput = document.querySelector("#frequency");
const frequencyField = document.querySelector("#frequency-field");
const themeButton = document.querySelector("#theme-button");
const themeIcon = themeButton.querySelector(".theme-icon");
const themeLabel = themeButton.querySelector("span");
let previousTermUnit = termUnit.value;

function formatRs(value) {
  return `Rs ${value.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function getTermMonths() {
  const term = Math.max(0, Number(termInput.value) || 0);
  return Math.round(termUnit.value === "years" ? term * 12 : term);
}

function getMaturityDate(months) {
  const today = new Date();
  const targetMonth = today.getMonth() + months;
  const target = new Date(today.getFullYear(), targetMonth, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(today.getDate(), lastDay));
  return target.toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" });
}

function resetResults() {
  document.querySelector("#maturity-label").textContent = "MATURITY AMOUNT";
  document.querySelector("#maturity-amount").textContent = formatRs(0);
  document.querySelector("#maturity-caption").textContent = "Enter valid deposit details";
  document.querySelector("#interest-earned").textContent = formatRs(0);
  document.querySelector("#interest-caption").textContent = "Enter valid deposit details";
  document.querySelector("#interest-payout").textContent = formatRs(0);
  document.querySelector("#payout-caption").textContent = "No estimate yet";
  document.querySelector("#total-received").textContent = formatRs(0);
  document.querySelector("#maturity-date").textContent = "—";
  document.querySelector("#term-caption").textContent = "Enter a term of at least 1 month";
  document.querySelector("#breakdown-subtitle").textContent = "Enter valid deposit details";
  document.querySelector("#starting-amount").textContent = formatRs(0);
  document.querySelector("#effective-rate-label").textContent = "Effective annual return";
  document.querySelector("#effective-rate").textContent = "0.00%";
  document.querySelector("#gross-interest").textContent = formatRs(0);
}

function calculate(showValidation = true) {
  const validationMessage = document.querySelector("#validation-message");
  const option = form.querySelector('input[name="interest-option"]:checked').value;
  const termMonths = getTermMonths();

  frequencyField.classList.toggle("is-hidden", option !== "compound");
  termInput.max = termUnit.value === "years" ? "10" : "120";
  document.querySelectorAll("[data-months]").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.months) === termMonths);
  });

  if (!principalInput.validity.valid || !rateInput.validity.valid || !termInput.validity.valid || termMonths < 1) {
    validationMessage.textContent = showValidation
      ? "Enter a deposit, rate from 0% to 100%, and a term of at least 1 month."
      : "";
    resetResults();
    return;
  }
  validationMessage.textContent = "";

  const principal = Number(principalInput.value);
  const annualRate = Number(rateInput.value);
  const years = termMonths / 12;
  const compoundingFrequency = Number(frequencyInput.value);
  const annualRateDecimal = annualRate / 100;

  let interestEarned = 0;
  let maturityAmount = principal;
  let payoutText = "At maturity";
  let payoutCaption = "Reinvested with principal";
  let interestCaption = "Compounded until maturity";
  let breakdownText = `${compoundingFrequency === 12 ? "Monthly" : compoundingFrequency === 4 ? "Quarterly" : "Annual"} compounding`;

  if (option === "compound" && compoundingFrequency > 0) {
    const periods = compoundingFrequency * years;
    maturityAmount = principal * Math.pow(1 + annualRateDecimal / compoundingFrequency, periods);
    interestEarned = maturityAmount - principal;
  } else if (option === "monthly" || option === "quarterly") {
    interestEarned = principal * annualRateDecimal * years;
    maturityAmount = principal;
    if (option === "monthly") {
      payoutText = formatRs(interestEarned / termMonths);
      payoutCaption = "Estimated monthly interest";
      breakdownText = "Simple interest paid monthly";
    } else {
      const fullQuarterPayout = (principal * annualRateDecimal) / 4;
      const remainderMonths = termMonths % 3;
      if (termMonths < 3) {
        payoutText = formatRs(interestEarned);
        payoutCaption = `Paid at end of ${termMonths}-mo term`;
      } else if (remainderMonths === 0) {
        payoutText = formatRs(fullQuarterPayout);
        payoutCaption = "Estimated quarterly interest";
      } else {
        payoutText = formatRs(fullQuarterPayout);
        payoutCaption = `Per full quarter; final ${remainderMonths}-mo payout smaller`;
      }
      breakdownText = "Simple interest paid quarterly";
    }
    interestCaption = "Paid out over the deposit term";
  }

  const totalReceived = maturityAmount + (option === "compound" ? 0 : interestEarned);
  const effectiveReturn = principal > 0 && years > 0
    ? (Math.pow(totalReceived / principal, 1 / years) - 1) * 100
    : 0;
  const displayedReturn = principal === 0
    ? 0
    : option === "compound" ? effectiveReturn : annualRate;

  document.querySelector("#maturity-amount").textContent = formatRs(maturityAmount);
  document.querySelector("#maturity-label").textContent = option === "compound" ? "MATURITY AMOUNT" : "PRINCIPAL AT MATURITY";
  document.querySelector("#maturity-caption").textContent = option === "compound"
    ? "Principal and compounded interest"
    : "Interest is paid out during the term";
  document.querySelector("#interest-earned").textContent = formatRs(interestEarned);
  document.querySelector("#interest-caption").textContent = interestCaption;
  document.querySelector("#interest-payout").textContent = payoutText;
  document.querySelector("#payout-caption").textContent = payoutCaption;
  document.querySelector("#total-received").textContent = formatRs(totalReceived);
  document.querySelector("#maturity-date").textContent = termMonths > 0 ? getMaturityDate(termMonths) : "—";
  document.querySelector("#term-caption").textContent = `After ${termMonths} ${termMonths === 1 ? "month" : "months"}`;
  document.querySelector("#breakdown-subtitle").textContent = breakdownText;
  document.querySelector("#starting-amount").textContent = formatRs(principal);
  document.querySelector("#effective-rate-label").textContent = option === "compound"
    ? "Effective annual return"
    : "Annual interest rate";
  document.querySelector("#effective-rate").textContent = `${displayedReturn.toFixed(2)}%`;
  document.querySelector("#gross-interest").textContent = formatRs(interestEarned);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculate();
});

[principalInput, rateInput, termInput, frequencyInput].forEach((input) => {
  input.addEventListener("input", calculate);
  input.addEventListener("change", calculate);
});

termUnit.addEventListener("change", () => {
  const currentMonths = previousTermUnit === "years"
    ? (Number(termInput.value) || 0) * 12
    : Number(termInput.value) || 0;

  if (termUnit.value === "years") {
    termInput.min = "0";
    termInput.max = "10";
    termInput.step = "0.01";
    termInput.value = (currentMonths / 12).toFixed(2);
  } else {
    termInput.min = "0";
    termInput.max = "120";
    termInput.step = "1";
    termInput.value = currentMonths === 0
      ? "0"
      : String(Math.min(120, Math.max(1, Math.round(currentMonths))));
  }

  previousTermUnit = termUnit.value;
  calculate();
});

form.querySelectorAll('input[name="interest-option"]').forEach((input) => {
  input.addEventListener("change", calculate);
});

document.querySelectorAll("[data-months]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-months]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    termUnit.value = "months";
    previousTermUnit = "months";
    termInput.min = "0";
    termInput.max = "120";
    termInput.step = "1";
    termInput.value = button.dataset.months;
    calculate();
  });
});

termInput.addEventListener("input", () => {
  document.querySelectorAll("[data-months]").forEach((button) => {
    const buttonMonths = Number(button.dataset.months);
    const currentMonths = getTermMonths();
    button.classList.toggle("active", buttonMonths === currentMonths);
  });
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeLabel.textContent = isDark ? "Light" : "Dark";
  themeButton.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isDark ? "#111a24" : "#edf3f6");
  }
  try {
    localStorage.setItem("fdCalculatorTheme", theme);
  } catch (error) {
    console.error("Could not save theme preference.", error);
  }
}

try {
  setTheme(localStorage.getItem("fdCalculatorTheme") === "light" ? "light" : "dark");
} catch (error) {
  setTheme("dark");
  console.error("Could not read theme preference.", error);
}

themeButton.addEventListener("click", () => {
  themeIcon.classList.remove("spinning");
  void themeIcon.offsetWidth;
  themeIcon.classList.add("spinning");
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  window.setTimeout(() => themeIcon.classList.remove("spinning"), 430);
});

calculate(false);
