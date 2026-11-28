using System.Text.Json.Serialization;

namespace LoanEmiCalculator.Web.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum PrepaymentStrategy
{
    ReduceTenure,
    ReduceEmi
}

public sealed record LoanCalculationRequest
{
    public decimal Principal { get; init; } = 120_000m;
    public decimal AnnualInterestRate { get; init; } = 8.5m;
    public int TenureMonths { get; init; } = 240;
    public int StartYear { get; init; } = 2026;
    public int StartMonth { get; init; } = 12;
    public decimal ExtraMonthlyPayment { get; init; } = 0m;
    public decimal ExtraYearlyPayment { get; init; } = 0m;
    public decimal OneTimePayment { get; init; } = 0m;
    public int OneTimePaymentMonth { get; init; } = 12;
    public PrepaymentStrategy Strategy { get; init; } = PrepaymentStrategy.ReduceTenure;
}

public sealed record MonthlyInstallmentRow(
    int MonthNumber,
    int YearNumber,
    int CalendarYear,
    int CalendarMonth,
    string PeriodLabel,
    decimal OpeningBalance,
    decimal ScheduledPayment,
    decimal PrincipalPortion,
    decimal InterestPortion,
    decimal ExtraPayment,
    decimal TotalOutflow,
    decimal ClosingBalance,
    decimal CumulativePrincipal,
    decimal CumulativeInterest);

public sealed record YearlySummaryRow(
    int YearNumber,
    int CalendarYear,
    decimal OpeningBalance,
    decimal PrincipalPaid,
    decimal ExtraPaid,
    decimal InterestPaid,
    decimal TotalPaid,
    decimal ClosingBalance,
    decimal PaidOffPercent);

public sealed record LoanCalculationResult(
    decimal PrincipalAmount,
    decimal AnnualInterestRate,
    int OriginalMonths,
    int EffectiveMonths,
    int MonthsSaved,
    decimal BaseMonthlyEmi,
    decimal FinalMonthlyEmi,
    decimal TotalInterestBaseline,
    decimal TotalInterestEffective,
    decimal InterestSaved,
    decimal TotalExtraPaid,
    decimal TotalPaymentBaseline,
    decimal TotalPaymentEffective,
    decimal PrincipalSharePercent,
    decimal InterestSharePercent,
    string PayoffLabelBaseline,
    string PayoffLabelEffective,
    PrepaymentStrategy Strategy,
    IReadOnlyList<MonthlyInstallmentRow> MonthlySchedule,
    IReadOnlyList<YearlySummaryRow> YearlySchedule);
