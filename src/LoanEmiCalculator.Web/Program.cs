using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using LoanEmiCalculator.Web.Domain;
using LoanEmiCalculator.Web.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorPages();
builder.Services.AddSingleton<LoanCalculationService>();
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

var app = builder.Build();

app.UseStaticFiles();
app.UseRouting();

app.MapPost("/api/loan/calculate", (LoanCalculationRequest request, LoanCalculationService calculator) =>
{
    var errors = calculator.Validate(request);
    if (errors.Count > 0)
    {
        return Results.ValidationProblem(errors, title: "Revisa los valores ingresados antes de calcular.");
    }

    var result = calculator.Calculate(request);
    return Results.Ok(result);
});

app.MapPost("/api/loan/export-csv", (LoanCalculationRequest request, LoanCalculationService calculator) =>
{
    var errors = calculator.Validate(request);
    if (errors.Count > 0)
    {
        return Results.ValidationProblem(errors, title: "Corrige los campos marcados antes de exportar el archivo CSV.");
    }

    var result = calculator.Calculate(request);
    var csv = calculator.ExportCsv(result);
    var preamble = Encoding.UTF8.GetPreamble();
    var body = Encoding.UTF8.GetBytes(csv);
    var payload = new byte[preamble.Length + body.Length];
    Buffer.BlockCopy(preamble, 0, payload, 0, preamble.Length);
    Buffer.BlockCopy(body, 0, payload, preamble.Length, body.Length);

    return Results.File(payload, "text/csv; charset=utf-8", "amortizacion-cuotaclara.csv");
});

app.MapRazorPages();

app.Run();

public partial class Program;
