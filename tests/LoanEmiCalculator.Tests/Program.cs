using LoanEmiCalculator.Web.Domain;
using LoanEmiCalculator.Web.Models;

var service = new LoanCalculationService();
var passed = 0;

void Assert(bool condition, string testName)
{
    if (!condition)
    {
        Console.Error.WriteLine($"FAIL: {testName}");
        Environment.Exit(1);
    }
    passed++;
    Console.WriteLine($"PASS: {testName}");
}

// 1. Standard mortgage EMI formula check ($120,000 at 8.5% for 240 months -> $1,041.39)
var standard = service.Calculate(new LoanCalculationRequest
{
    Principal = 120_000m,
    AnnualInterestRate = 8.5m,
    TenureMonths = 240,
    StartYear = 2026,
    StartMonth = 12
});
Assert(standard.BaseMonthlyEmi == 1041.39m, "Standard 20-year mortgage EMI equals 1041.39");
Assert(standard.MonthlySchedule.Count == 240, "Standard schedule generates 240 installments");
Assert(standard.MonthlySchedule[^1].ClosingBalance == 0.00m, "Final installment reconciles closing balance to 0.00");
Assert(standard.YearlySchedule.Count == 20, "Annual summary groups into 20 loan years");

// 2. Zero-interest edge case ($3,600 at 0% for 12 months -> $300.00/month, $0.00 interest)
var zeroRate = service.Calculate(new LoanCalculationRequest
{
    Principal = 3_600m,
    AnnualInterestRate = 0m,
    TenureMonths = 12
});
Assert(zeroRate.BaseMonthlyEmi == 300.00m, "Zero-interest loan divides principal evenly");
Assert(zeroRate.TotalInterestEffective == 0.00m, "Zero-interest loan charges zero interest");
Assert(zeroRate.MonthlySchedule[^1].ClosingBalance == 0.00m, "Zero-interest loan ends at 0.00 balance");

// 3. Prepayment strategy ReduceTenure cuts months and saves interest
var reduceTenure = service.Calculate(new LoanCalculationRequest
{
    Principal = 120_000m,
    AnnualInterestRate = 8.5m,
    TenureMonths = 240,
    ExtraMonthlyPayment = 200m,
    Strategy = PrepaymentStrategy.ReduceTenure
});
Assert(reduceTenure.EffectiveMonths < 240, "ReduceTenure shortens total loan duration");
Assert(reduceTenure.MonthsSaved > 60, "Extra $200/month cuts over 5 years on 20-year loan");
Assert(reduceTenure.InterestSaved > 40_000m, "Extra $200/month saves over $40,000 in interest");
Assert(reduceTenure.MonthlySchedule[^1].ClosingBalance == 0.00m, "Prepaid schedule ends at exact 0.00 balance");

// 4. Prepayment strategy ReduceEmi lowers monthly installment while keeping full term
var reduceEmi = service.Calculate(new LoanCalculationRequest
{
    Principal = 120_000m,
    AnnualInterestRate = 8.5m,
    TenureMonths = 240,
    OneTimePayment = 20_000m,
    OneTimePaymentMonth = 12,
    Strategy = PrepaymentStrategy.ReduceEmi
});
Assert(reduceEmi.EffectiveMonths == 240, "ReduceEmi preserves the 240-month horizon");
Assert(reduceEmi.FinalMonthlyEmi < reduceEmi.BaseMonthlyEmi, "ReduceEmi lowers monthly installment after lump-sum payment");
Assert(reduceEmi.InterestSaved > 0m, "ReduceEmi still saves total interest");

// 5. Validation catches invalid inputs cleanly
var validationErrors = service.Validate(new LoanCalculationRequest
{
    Principal = 10m,
    AnnualInterestRate = -1m,
    TenureMonths = 600
});
Assert(validationErrors.ContainsKey("principal") && validationErrors.ContainsKey("annualInterestRate") && validationErrors.ContainsKey("tenureMonths"),
    "Validator flags out-of-range principal, rate, and tenure");

// 6. CSV export includes headers and all rows
var csv = service.ExportCsv(zeroRate);
var csvLines = csv.Trim().Split('\n');
Assert(csvLines.Length == 13, "CSV export contains header plus 12 monthly rows");

Console.WriteLine($"All {passed} assertions passed.");
