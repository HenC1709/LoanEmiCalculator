# CuotaClara

Calculadora web de préstamos sobre saldo insoluto (EMI), simulador de abonos anticipados a capital y libro mayor de amortización, construida con **ASP.NET Core (.NET 10 Razor Pages)**, **C#**, **CSS** y **JavaScript**.

## Qué incluye

- **Cálculo de cuota mensual (EMI):** soporta capital entre 100 y 100,000,000, tasa nominal anual entre 0% y 60% (incluido el caso de meses sin intereses al 0%) y plazos de 1 a 480 meses (hasta 40 años).
- **Perfiles editables de referencia:** Hipotecario (20 años), Automotriz (5 años), Personal (3 años) y Meses sin intereses (0%).
- **Abonos extra a capital:** simula pagos adicionales mensuales, anuales o un abono único en un mes específico, eligiendo entre **Reducir plazo total** o **Reducir cuota mensual**.
- **Amortización y exportación:** resumen anual, detalle mes a mes con filtro por año, gráfico SVG de evolución anual y descarga en CSV (`UTF-8` con BOM).
- **Comparador de escenarios:** guarda hasta tres simulaciones en la sesión para comparar cuota, interés total y plazo efectivo lado a lado.
- **Accesibilidad y temas:** modo claro por defecto, conmutador a modo oscuro, navegación completa por teclado y diseño adaptable a escritorio, tableta y móvil.

## Requisitos

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) (solo para compilar y correr desde código fuente).

## Cómo iniciar el proyecto

Desde la carpeta raíz del repositorio:

```powershell
dotnet run --project src/LoanEmiCalculator.Web
```

Abre en tu navegador:

```text
http://localhost:5094
```

## Cómo ejecutar las pruebas

```powershell
dotnet run --project tests/LoanEmiCalculator.Tests
```

La suite valida 16 aserciones sobre la fórmula EMI estándar, préstamos al 0%, conciliación del saldo final a `0.00`, estrategias `ReduceTenure` y `ReduceEmi`, validaciones de rango y exportación CSV.

## Compartir sin instalar .NET (Windows x64)

Para generar una carpeta lista para comprimir y enviar a otra persona en Windows sin que tenga que instalar el SDK:

```powershell
dotnet publish src/LoanEmiCalculator.Web -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o ./dist
```

Quien la reciba solo debe descomprimir la carpeta y ejecutar `LoanEmiCalculator.Web.exe` (abrirá el servidor local en el puerto indicado en consola, por defecto `http://localhost:5000`).

## Estructura del proyecto

- `src/LoanEmiCalculator.Web/Domain/LoanCalculationService.cs`: motor financiero, validaciones y generación de CSV.
- `src/LoanEmiCalculator.Web/Models/LoanModels.cs`: modelos de entrada y resultados.
- `src/LoanEmiCalculator.Web/Pages/Index.cshtml`: interfaz principal renderizada en servidor.
- `src/LoanEmiCalculator.Web/wwwroot/css/site.css`: sistema de estilos claro/oscuro y diseño responsivo.
- `src/LoanEmiCalculator.Web/wwwroot/js/calculator.js`: sincronización de controles, gráficos SVG, pestañas, comparador y llamadas API.
- `src/LoanEmiCalculator.Web/Program.cs`: configuración web y endpoints `POST /api/loan/calculate` y `POST /api/loan/export-csv`.
- `tests/LoanEmiCalculator.Tests/Program.cs`: pruebas unitarias del motor de cálculo.
- `DESIGN.md`: decisiones visuales, paleta verificada y reglas de diseño.
