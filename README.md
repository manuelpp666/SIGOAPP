# SIGO-Pataz · Sistema Inteligente de Gestión y Optimización de Metas (POA 2026)
**Asociación Pataz — La Libertad, Perú**  
*Cerebro analítico integrado entre la App Offline de campo/almacenes (P1), el ERP contable (SISGEAP), la API Oficial de Interoperabilidad del SENAMHI (v1.2.0) y el modelo de Machine Learning `modelo_sigo_pataz.pkl` (scikit-learn 1.6.1).*

---

## Instalación para desarrollo

### Requisitos

- Node.js 18 o posterior y npm.
- Python 3.10 o posterior y pip.
- Git, si se obtiene el proyecto clonando el repositorio.

### 1. Obtener el código

```bash
git clone <URL_DEL_REPOSITORIO>
cd SIGOAPP
```

Si se entrega una copia del código en vez de un repositorio, descomprimirla y abrir una terminal en la carpeta `SIGOAPP`.

### 2. Instalar dependencias del frontend

```bash
npm ci
```

### 3. Preparar e instalar el backend

En Windows PowerShell:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
```

En macOS o Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
```

Edita `backend/.env` y reemplaza `SENAMHI_API_KEY` por una clave válida obtenida de una fuente autorizada. No compartas ni subas ese archivo. Sin una clave, el sistema intenta obtener clima de Open-Meteo y, si no hay conexión, utiliza los datos locales de respaldo.

### 4. Iniciar la aplicación

Con el entorno virtual activado, ejecuta desde la raíz:

```bash
npm run dev
```

Abre <http://localhost:5173>. La API está disponible en <http://localhost:8000> y su documentación interactiva en <http://localhost:8000/docs>. Para compilar solo el frontend, ejecuta `npm run build`.

### Modelo y datos privados

El `.gitignore` excluye `backend/modelo_sigo_pataz.pkl` y el dataset `dataset_sigo_pataz_v2_3.csv` para evitar compartir artefactos o datos que pueden ser privados. Si el archivo del modelo no está disponible, el backend inicia con su estimador de contingencia, que no equivale al modelo validado. Comparte esos archivos únicamente por un canal autorizado cuando corresponda.

---

## 🚀 Arquitectura Monolítica Unificada (Un solo comando `npm run dev`)

La plataforma cuenta con un stack full-stack moderno:
- **Frontend:** React 18 + Vite + Tailwind CSS + Recharts + Lucide Icons (`http://localhost:5173`).
- **Backend:** FastAPI + Uvicorn + scikit-learn 1.6.1 + pandas + requests + python-dotenv (`http://localhost:8000`).
- **Proxy Inverso:** Vite redirige automáticamente `/api/*` hacia `http://localhost:8000/*` sin problemas de CORS.

### 1. Iniciar toda la plataforma
```bash
npm run dev
```
Inicia concurrentemente el servidor de Vite (`http://localhost:5173`) y la API FastAPI (`http://localhost:8000/api`).

### 2. Endpoints del Backend FastAPI (`/backend`)
- `GET /api/cartera`: Devuelve los 10 proyectos del POA 2026 evaluados en vivo con `modelo_sigo_pataz.pkl` y clima real de SENAMHI.
- `POST /api/registrar-campo`: Registra un avance de campo (App P1), audita sobrestimaciones y calcula la capacidad segura p85.
- `POST /api/simular-what-if`: Simula escenarios gerenciales efímeros (Recomendación Automática IA vs Selección Manual) con clima real de SENAMHI.
- `POST /api/proyectos/{id}/aprobar-decision`: Aprueba oficialmente la decisión gerencial para el proyecto.
- `GET /api/respaldo-modelo`: Devuelve indicadores ejecutivos de validación, criterios de prioridad y regla de gobierno.
- `GET /api/health`: Estado de salud del backend y confirmación de carga del modelo.

### 3. Compilación de Producción
```bash
npm run build
```

---

## 🎨 Paleta de Colores Institucional Estricta

- **Verde Bosque Institucional (`#1A4D3E`)**: Barra lateral, branding, botones primarios, pestañas activas.
- **Verde Oscuro Texto (`#0A3426`)**: Textos de badges y subtítulos ejecutivos.
- **Menta Suave (`#E1EEE7`)**: Chips de viabilidad y fondos de sincronización.
- **Verde Grisáceo (`#E8EDE9`)**: Contenedores de pestañas y botones secundarios.
- **Verde Claro sobre Verde (`#E7FFFB`)**: Subtítulos dentro de tarjetas activas.
- **Crema Ámbar (`#FFF4E6`)**: Banner de alerta de desbalance y precaución técnica.
- **Naranja (`#F67901`)**: Franja izquierda de advertencia.
- **Naranja Texto (`#D77009`)**: Números de badge y advertencias moderadas.
- **Rojo Carmesí (`#B62F2C`)**: Alertas de riesgo crítico o quiebre de stock.
- **Verde Esmeralda (`#1B6B3A`)**: Indicador de viabilidad óptima (≥80%).
- **Neutros**: Gris de fondo (`#F0F1F3`), blanco puro (`#FFFFFF`), bordes de 1px (`#E3E5E7`), texto principal (`#111F1A`) y texto secundario (`#5A605C`).

---

## 🏛️ Vistas y Ajustes Realizados

1. **Barra Superior Global (Header):**
   - Botón verde bosque: **`+ Registrar Reporte Campo (App P1)`** que abre el modal interactivo de sincronización y llama a `POST /api/registrar-campo`.
   - Selectores reactivos de Base Logística (*Todas*, *Base Lavasen*, *Base Marañón*, *Base Pataz*) y Eje Estratégico.
2. **Vista 1: Resumen General:**
   - Altura de contenedor ampliada (`max-h-[370px]`) para que la 5ta tarjeta (*Mejoramiento Canal JASS*) se visualice completa y sin cortes.
3. **Vista 2: Viabilidad y Clima:**
   - Encabezado de columna 3 actualizado a **`3. CLIMA Y AVISOS SENAMHI`**.
   - Datos reales de temperatura mínima (°C), precipitación (mm), nivel de aviso (Nivel 0–4) y fuente API oficial.
   - En *"Detalle >"*, desglose exacto de inferencia del `.pkl` (`Proyección IA` vs `Capacidad Segura -3.91%`) y botón funcional *"Aprobar Decisión"*.
4. **Vista 3: Auditoría de Metas IA:**
   - Gráfico de barras normalizado con rotación a 35° en el eje X para mostrar **las 10 etiquetas completas** sin omitir ninguna.
   - Datos de barras y panel de auditoría alimentados directamente de la inferencia del modelo.
5. **Vista 4: Simulador What-If:**
   - **Clima Real Bloqueado:** Tarjeta informativa *"Condición Climática Real (API SENAMHI)"* según la base logística activa.
   - **Selector de Modo:** *Recomendación Automática IA* vs *Selección Manual de Proyecto*.
   - **Flujo Efímero:** Botón *"Descartar y Cambiar Proyecto"* (limpia la simulación temporal) y *"Guardar Escenario en Bitácora"* (asigna correlativos `ESC-01`, `ESC-02`...).
