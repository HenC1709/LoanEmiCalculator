using System.Globalization;
using System.Text;
using LoanEmiCalculator.Web.Models;

namespace LoanEmiCalculator.Web.Domain;

public sealed class LoanCalculationService
{
    private static readonly string[] SpanishMonths =
    [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
    ];

    private static readonly string[] ShortSpanishMonths =
    [
        "ene", "feb", "mar", "abr", "may", "jun",
        "jul", "ago", "sep", "oct", "nov", "dic"
    ];

    public Dictionary<string, string[]> Validate(LoanCalculationRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (request.Principal < 100m || request.Principal > 100_000_000m)
        {
            errors["principal"] = ["Ingresa un capital entre 100 y 100,000,000."];
        }

        if (request.AnnualInterestRate < 0m || request.AnnualInterestRate > 60m)
        {
            errors["annualInterestRate"] = ["La tasa anual debe estar entre 0% y 60%."];
        }

        if (request.TenureMonths < 1 || request.TenureMonths > 480)
        {
            errors["tenureMonths"] = ["El plazo debe estar entre 1 y 480 meses (hasta 40 años)."];
        }

        if (request.StartYear < 2000 || request.StartYear > 2100)
        {
            errors["startYear"] = ["El año de inicio debe estar entre 2000 y 2100."];
        }

        if (request.StartMonth < 1 || request.StartMonth > 12)
        {
            errors["startMonth"] = ["El mes de inicio debe estar entre 1 y 12."];
        }

        if (request.ExtraMonthlyPayment < 0m || request.ExtraMonthlyPayment > request.Principal)
        {
            errors["extraMonthlyPayment"] = ["El abono mensual extra debe ser mayor o igual a 0 y no superar el capital."];
        }

        if (request.ExtraYearlyPayment < 0m || request.ExtraYearlyPayment > request.Principal)
        {
            errors["extraYearlyPayment"] = ["El abono anual extra debe ser mayor o igual a 0 y no superar el capital."];
        }

        if (request.OneTimePayment < 0m || request.OneTimePayment > request.Principal)
        {
            errors["oneTimePayment"] = ["El abono único debe ser mayor o igual a 0 y no superar el capital."];
        }

        if (request.OneTimePayment > 0m && (request.OneTimePaymentMonth < 1 || request.OneTimePaymentMonth > request.TenureMonths))
        {
            errors["oneTimePaymentMonth"] = [$"El mes del abono único debe estar entre 1 y {request.TenureMonths}."];
        }

        return errors;
    }

    public LoanCalculationResult Calculate(LoanCalculationRequest request)
    {
        var errors = Validate(request);
        if (errors.Count > 0)
        {
            var firstMessage = errors.Values.First().First();
            throw new ArgumentException(firstMessage);
        }

        var baselineRequest = request with
        {
            ExtraMonthlyPayment = 0m,
            ExtraYearlyPayment = 0m,
            OneTimePayment = 0m
        };

        var baselineRows = BuildSchedule(baselineRequest, out var baseEmi, out _);
        var hasPrepayment = request.ExtraMonthlyPayment > 0m || request.ExtraYearlyPayment > 0m || request.OneTimePayment > 0m;

        IReadOnlyList<MonthlyInstallmentRow> effectiveRows;
        decimal finalEmi;

        if (hasPrepayment)
        {
            effectiveRows = BuildSchedule(request, out _, out finalEmi);
        }
        else
        {
            effectiveRows = baselineRows;
            finalEmi = baseEmi;
        }

        var totalInterestBaseline = baselineRows.Sum(r => r.InterestPortion);
        var totalInterestEffective = effectiveRows.Sum(r => r.InterestPortion);
        var totalExtraPaid = effectiveRows.Sum(r => r.ExtraPayment);
        var totalPaymentBaseline = RoundCurrency(request.Principal + totalInterestBaseline);
        var totalPaymentEffective = RoundCurrency(request.Principal + totalInterestEffective);
        var interestSaved = Math.Max(0m, RoundCurrency(totalInterestBaseline - totalInterestEffective));

        var effectiveMonths = effectiveRows.Count;
        var monthsSaved = Math.Max(0, request.TenureMonths - effectiveMonths);

        var principalShare = totalPaymentEffective > 0m
            ? Math.Round(request.Principal / totalPaymentEffective * 100m, 1, MidpointRounding.AwayFromZero)
            : 100m;
        var interestShare = Math.Max(0m, 100m - principalShare);

        var lastBaseline = baselineRows[^1];
        var lastEffective = effectiveRows[^1];

        var yearlySchedule = BuildYearlySummary(effectiveRows, request.Principal);

        return new LoanCalculationResult(
            PrincipalAmount: RoundCurrency(request.Principal),
            AnnualInterestRate: Math.Round(request.AnnualInterestRate, 3, MidpointRounding.AwayFromZero),
            OriginalMonths: request.TenureMonths,
            EffectiveMonths: effectiveMonths,
            MonthsSaved: monthsSaved,
            BaseMonthlyEmi: baseEmi,
            FinalMonthlyEmi: finalEmi,
            TotalInterestBaseline: totalInterestBaseline,
            TotalInterestEffective: totalInterestEffective,
            InterestSaved: interestSaved,
            TotalExtraPaid: totalExtraPaid,
            TotalPaymentBaseline: totalPaymentBaseline,
            TotalPaymentEffective: totalPaymentEffective,
            PrincipalSharePercent: principalShare,
            InterestSharePercent: interestShare,
            PayoffLabelBaseline: $"{SpanishMonths[lastBaseline.CalendarMonth - 1]} {lastBaseline.CalendarYear}",
            PayoffLabelEffective: $"{SpanishMonths[lastEffective.CalendarMonth - 1]} {lastEffective.CalendarYear}",
            Strategy: request.Strategy,
            MonthlySchedule: effectiveRows,
            YearlySchedule: yearlySchedule);
    }

    public string ExportCsv(LoanCalculationResult result)
    {
        var sb = new StringBuilder();
        sb.AppendLine("Mes,Año Crédito,Periodo,Saldo Inicial,Cuota Programada,Capital,Interés,Abono Extra,Desembolso Total,Saldo Final,Capital Acumulado,Interés Acumulado");

        foreach (var row in result.MonthlySchedule)
        {
            sb.AppendLine(string.Join(",",
                row.MonthNumber.ToString(CultureInfo.InvariantCulture),
                row.YearNumber.ToString(CultureInfo.InvariantCulture),
                $"\"{row.PeriodLabel}\"",
                row.OpeningBalance.ToString("F2", CultureInfo.InvariantCulture),
                row.ScheduledPayment.ToString("F2", CultureInfo.InvariantCulture),
                row.PrincipalPortion.ToString("F2", CultureInfo.InvariantCulture),
                row.InterestPortion.ToString("F2", CultureInfo.InvariantCulture),
                row.ExtraPayment.ToString("F2", CultureInfo.InvariantCulture),
                row.TotalOutflow.ToString("F2", CultureInfo.InvariantCulture),
                row.ClosingBalance.ToString("F2", CultureInfo.InvariantCulture),
                row.CumulativePrincipal.ToString("F2", CultureInfo.InvariantCulture),
                row.CumulativeInterest.ToString("F2", CultureInfo.InvariantCulture)));
        }

        return sb.ToString();
    }

    public static decimal ComputeMonthlyEmi(decimal principal, decimal monthlyRate, int months)
    {
        if (months <= 0 || principal <= 0m)
        {
            return 0m;
        }

        // Zero-interest loans divide principal evenly to avoid 0/0 in the power formula.
        if (monthlyRate <= 0m)
        {
            return RoundCurrency(principal / months);
        }

        var r = (double)monthlyRate;
        var factor = Math.Pow(1.0 + r, months);
        var rawEmi = (double)principal * r * factor / (factor - 1.0);
        return RoundCurrency((decimal)rawEmi);
    }

    private static List<MonthlyInstallmentRow> BuildSchedule(
        LoanCalculationRequest request,
        out decimal initialEmi,
        out decimal latestEmi)
    {
        var monthlyRate = request.AnnualInterestRate / 12m / 100m;
        initialEmi = ComputeMonthlyEmi(request.Principal, monthlyRate, request.TenureMonths);
        latestEmi = initialEmi;

        var rows = new List<MonthlyInstallmentRow>(request.TenureMonths);
        var balance = RoundCurrency(request.Principal);
        var currentEmi = initialEmi;
        var cumulativePrincipal = 0m;
        var cumulativeInterest = 0m;

        for (var month = 1; month <= request.TenureMonths && balance > 0m; month++)
        {
            var openingBalance = balance;
            var interest = monthlyRate > 0m
                ? RoundCurrency(openingBalance * monthlyRate)
                : 0m;

            var isFinalMonth = month == request.TenureMonths;
            decimal scheduledPayment;
            decimal principalPortion;

            // Reconcile last installment or small remaining balance so closing balance hits 0.00.
            if (isFinalMonth || openingBalance + interest <= currentEmi)
            {
                principalPortion = openingBalance;
                scheduledPayment = RoundCurrency(principalPortion + interest);
            }
            else
            {
                scheduledPayment = currentEmi;
                principalPortion = RoundCurrency(scheduledPayment - interest);
            }

            var remainingAfterScheduled = RoundCurrency(openingBalance - principalPortion);
            var desiredExtra = 0m;

            if (remainingAfterScheduled > 0m)
            {
                desiredExtra += request.ExtraMonthlyPayment;
                if (request.ExtraYearlyPayment > 0m && month % 12 == 0)
                {
                    desiredExtra += request.ExtraYearlyPayment;
                }
                if (request.OneTimePayment > 0m && month == request.OneTimePaymentMonth)
                {
                    desiredExtra += request.OneTimePayment;
                }
            }

            var appliedExtra = Math.Min(remainingAfterScheduled, RoundCurrency(desiredExtra));
            var closingBalance = RoundCurrency(remainingAfterScheduled - appliedExtra);
            var totalOutflow = RoundCurrency(scheduledPayment + appliedExtra);

            cumulativePrincipal = RoundCurrency(cumulativePrincipal + principalPortion + appliedExtra);
            cumulativeInterest = RoundCurrency(cumulativeInterest + interest);

            var offsetMonths = (request.StartMonth - 1) + (month - 1);
            var calendarYear = request.StartYear + (offsetMonths / 12);
            var calendarMonth = (offsetMonths % 12) + 1;
            var yearNumber = ((month - 1) / 12) + 1;
            var periodLabel = $"{ShortSpanishMonths[calendarMonth - 1]} {calendarYear}";

            rows.Add(new MonthlyInstallmentRow(
                MonthNumber: month,
                YearNumber: yearNumber,
                CalendarYear: calendarYear,
                CalendarMonth: calendarMonth,
                PeriodLabel: periodLabel,
                OpeningBalance: openingBalance,
                ScheduledPayment: scheduledPayment,
                PrincipalPortion: principalPortion,
                InterestPortion: interest,
                ExtraPayment: appliedExtra,
                TotalOutflow: totalOutflow,
                ClosingBalance: closingBalance,
                CumulativePrincipal: cumulativePrincipal,
                CumulativeInterest: cumulativeInterest));

            balance = closingBalance;

            // Under ReduceEmi, recalculate future monthly installments over the remaining term after any extra payment.
            var remainingMonths = request.TenureMonths - month;
            if (request.Strategy == PrepaymentStrategy.ReduceEmi && appliedExtra > 0m && balance > 0m && remainingMonths > 0)
            {
                currentEmi = ComputeMonthlyEmi(balance, monthlyRate, remainingMonths);
                latestEmi = currentEmi;
            }
        }

        return rows;
    }

    private static List<YearlySummaryRow> BuildYearlySummary(
        IReadOnlyList<MonthlyInstallmentRow> monthlyRows,
        decimal totalPrincipal)
    {
        return monthlyRows
            .GroupBy(r => r.YearNumber)
            .Select(group =>
            {
                var first = group.First();
                var last = group.Last();
                var principalPaid = RoundCurrency(group.Sum(x => x.PrincipalPortion));
                var extraPaid = RoundCurrency(group.Sum(x => x.ExtraPayment));
                var interestPaid = RoundCurrency(group.Sum(x => x.InterestPortion));
                var totalPaid = RoundCurrency(group.Sum(x => x.TotalOutflow));
                var paidOffPercent = totalPrincipal > 0m
                    ? Math.Round((totalPrincipal - last.ClosingBalance) / totalPrincipal * 100m, 1, MidpointRounding.AwayFromZero)
                    : 100m;

                return new YearlySummaryRow(
                    YearNumber: group.Key,
                    CalendarYear: first.CalendarYear,
                    OpeningBalance: first.OpeningBalance,
                    PrincipalPaid: principalPaid,
                    ExtraPaid: extraPaid,
                    InterestPaid: interestPaid,
                    TotalPaid: totalPaid,
                    ClosingBalance: last.ClosingBalance,
                    PaidOffPercent: paidOffPercent);
            })
            .ToList();
    }

    private static decimal RoundCurrency(decimal value) =>
        Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
