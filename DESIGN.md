# DESIGN.md - CuotaClara (Calculadora de Préstamos EMI y Amortización)

## Identidad y Personalidad
- **Nombre de marca:** CuotaClara (marca tipográfica sin logotipo figurativo inventado, conforme a R-23).
- **Concepto visual:** Cuaderno contable editorial contemporáneo. Sustituye la frialdad genérica de los paneles fintech oscuros por la claridad táctil del papel marfil, tinta carbón, filetes contables finos y cifras tabulares alineadas al milímetro.
- **Dial declarado:** `ENERGY 2 / RHYTHM 2 / MOTION 2`
- **Motivo de identidad (Identity Motif):** Filete superior doble de libro mayor (`border-top` doble de 3px + 1px) acompañado de numeración de sección en cifras tabulares (`01`, `02`, `03`, `04`) y distinción visual doble (color + trama diagonal SVG) entre Capital e Interés.

## Paleta de Color (R-29: 2 colores base + 1 acento + neutros)
### Modo Claro (Por defecto)
- Papel base (`--bg-canvas`): `#FAF7F2`
- Hoja activa (`--bg-surface`): `#FFFFFF`
- Papel secundario (`--bg-subtle`): `#F1ECE3`
- Tinta principal (`--text-primary`): `#1A1917`
- Tinta secundaria (`--text-secondary`): `#4F4B44`
- Borde de control interactivo (`--border-strong`): `#787166` (ratio >= 3:1 sobre fondos claros, WCAG 1.4.11)
- Filete divisorio decorativo (`--border-hairline`): `#DCD5C9`
- Color base 1 - Capital / Acción primaria (`--brand-primary`): `#14533B` (verde bosque contable, texto `#FFFFFF`)
- Color base 2 - Interés / Costo financiero (`--interest-color`): `#9A3B1E` (terracota tostado)
- Acento - Ahorro por abono extra (`--accent-brass`): `#7C4D12` sobre fondo `#FDF3E3`
- Error semántico: texto `#991B1B`, borde `#B91C1C`, fondo `#FEF2F2`

### Modo Oscuro (Alternativa completa y verificada, R-21 y R-34)
- Pizarra base (`--bg-canvas`): `#141413`
- Hoja elevada (`--bg-surface`): `#1E1D1B`
- Pizarra secundaria (`--bg-subtle`): `#282623`
- Tinta principal (`--text-primary`): `#F5F1EA`
- Tinta secundaria (`--text-secondary`): `#C4BDB2`
- Borde de control interactivo (`--border-strong`): `#8E867B` (ratio >= 3:1 sobre fondos oscuros)
- Filete divisorio decorativo (`--border-hairline`): `#36332F`
- Color base 1 - Capital / Acción primaria (`--brand-primary`): `#52C497` (texto oscuro `#111614` sobre botón primario)
- Color base 2 - Interés / Costo financiero (`--interest-color`): `#F08C69`
- Acento - Ahorro por abono extra (`--accent-brass`): `#F2BA68` sobre `#332818`
- Error semántico: texto `#FCA5A5`, borde `#F87171`, fondo `#311818`

## Tipografía (R-06)
- **Titulares editoriales:** Pila serif de libro impreso (`'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Georgia, serif`) elegida para aportar peso de publicación financiera sin bloqueo de red ni salto tipográfico (CLS cero, R-40).
- **Cuerpo e interfaz:** Pila sans humanista de sistema (`'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif`) por su legibilidad abierta en etiquetas de formulario y tablas densas.
- **Cifras y tablas:** `font-variant-numeric: tabular-nums lining-nums` aplicado a todos los importes, tasas, porcentajes y columnas de amortización para que las unidades y decimales queden alineados verticalmente al comparar meses.

## Composición y Ritmo (RHYTHM 2, R-05)
1. **Cabecera compacta:** Marca tipográfica `CuotaClara`, navegación real a las cuatro secciones existentes (`#calculadora`, `#abonos`, `#amortizacion`, `#escenarios`), selector de moneda local referencial y conmutador funcional Claro/Oscuro. En móvil se adapta a barra compacta con menú desplegable etiquetado `"Menú"`.
2. **Sección 01 (`#calculadora`) - Mesa de Cálculo Asimétrica (2 columnas 5fr / 7fr en escritorio):** A la izquierda, controles de préstamo con tipos rápidos (Hipotecario, Automotriz, Personal, Libre), entradas numéricas sincronizadas con deslizadores y botones `- / +` accesibles sin arrastrar (WCAG 2.5.7). A la derecha, recibo protagonista con la Cuota Mensual EMI como único punto focal, desglose de Capital vs. Interés con barra apilada con trama SVG y curva anual de saldo.
3. **Sección 02 (`#abonos`) - Banda Horizontal de Estrategia de Abonos Extra:** Rompe la retícula anterior con una franja a ancho completo sobre papel secundario (`--bg-subtle`) que permite simular abonos extra mensuales, anuales o un pago único en un mes específico, eligiendo entre **Reducir plazo** o **Reducir cuota mensual**, y mostrando el ahorro exacto de intereses y meses recortados.
4. **Sección 03 (`#amortizacion`) - Libro Mayor de Amortización:** Tabla contable con cambio de vista **Anual / Mensual**, filtro por año, exportación real a CSV y estados explícitos de carga, vacío y error de validación (R-27). En móvil se transforma con intención en tarjetas contables plegables o tabla con contenedor desplazable señalizado sin desbordar jamás el `viewport` (R-03).
5. **Sección 04 (`#escenarios`) - Comparador Directo de Escenarios Guardados:** Permite fijar hasta 3 simulaciones reales hechas por la persona en la sesión para comparar cuota, tasa, plazo e interés total lado a lado, con estado vacío honesto cuando aún no se ha guardado ninguna simulación.

## Registro de Decisiones en Una Línea (R-31)
- **Color:** Usamos papel marfil (`#FAF7F2`), verde bosque (`#14533B`) y terracota (`#9A3B1E`) para evocar contabilidad impresa clara y distinguir capital de interés sin fatigarse la vista.
- **Layout:** Combinamos una mesa de trabajo asimétrica 5:7, una banda horizontal de estrategia de prepago y un libro mayor tabular para seguir el orden mental real de quien evalúa una deuda.
- **Tipografía:** Combinamos serif editorial en encabezados con sans legible y números tabulares estrictos para separar narrativa financiera de aritmética exacta.
- **Espaciado:** Aplicamos escala fluida con `clamp()` que respira en escritorio y reduce relleno a la mitad en móvil sin bajar ningún objetivo táctil de 44x44 px.
- **Superficies y sombras:** Limitamos la sombra suave únicamente a la hoja del recibo principal para señalar jerarquía primaria, manteniendo el resto plano con bordes nítidos (R-12).
- **Gráficos e iconos:** Empleamos gráficos SVG nativos con tramas diferenciadas (sólido vs. rayado diagonal) para que la proporción capital/interés se entienda incluso sin percibir el color.
- **Animación (MOTION 2):** Usamos transiciones cortas (`180ms ease-out`) en barras de proporción y cambios de pestaña para guiar la mirada hacia el impacto del cálculo, desactivadas bajo `prefers-reduced-motion: reduce` (R-19, R-39).
