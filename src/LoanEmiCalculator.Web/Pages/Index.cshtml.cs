using System.Text.Json;
using System.Text.Json.Serialization;
using LoanEmiCalculator.Web.Domain;
using LoanEmiCalculator.Web.Models;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace LoanEmiCalculator.Web.Pages;

public sealed class IndexModel(LoanCalculationService calculator) : PageModel
{
    private static readonly JsonSerializerOptions ClientJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    public LoanCalculationRequest InitialRequest { get; private set; } = new();
    public LoanCalculationResult InitialResult { get; private set; } = default!;
    public string InitialResultJson { get; private set; } = "{}";

    public void OnGet()
    {
        InitialRequest = new LoanCalculationRequest
        {
            Principal = 120_000m,
            AnnualInterestRate = 8.5m,
            TenureMonths = 240,
            StartYear = 2026,
            StartMonth = 12,
            ExtraMonthlyPayment = 0m,
            ExtraYearlyPayment = 0m,
            OneTimePayment = 0m,
            OneTimePaymentMonth = 12,
            Strategy = PrepaymentStrategy.ReduceTenure
        };

        InitialResult = calculator.Calculate(InitialRequest);
        InitialResultJson = JsonSerializer.Serialize(InitialResult, ClientJsonOptions);
    }
}
