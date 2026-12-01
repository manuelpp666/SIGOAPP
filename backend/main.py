"""
SIGO-Pataz - Backend FastAPI & Inferencia Machine Learning
Asociación Pataz • POA 2026
Integración con modelo_sigo_pataz.pkl (scikit-learn 1.6.1) y API Oficial de Interoperabilidad SENAMHI v1.2.0
"""

import os
import time
import json
import logging
import unicodedata
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from pathlib import Path

import joblib
import pandas as pd
import numpy as np
import requests
from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Configurar logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("sigo_pataz_backend")

# Cargar variables de entorno
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")

SENAMHI_API_KEY = os.getenv("SENAMHI_API_KEY", "").strip()
SENAMHI_BASE_URL = "https://interoperabilidad.senamhi.gob.pe/api"

# --------------------------------------------------------------------------
# 1. CARGA DEL MODELO MACHINE LEARNING (modelo_sigo_pataz.pkl)
# --------------------------------------------------------------------------
MODEL_PATHS = [
    BASE_DIR / "modelo_sigo_pataz.pkl",
    BASE_DIR.parent / "modelo_sigo_pataz.pkl",
]

model_data: Optional[Dict[str, Any]] = None
ml_pipeline = None
MARGEN_SEGURIDAD_P85 = 3.91  # Valor de respaldo según calibración p85

for p in MODEL_PATHS:
    if p.exists():
        try:
            model_data = joblib.load(p)
            ml_pipeline = model_data.get("pipeline")
            MARGEN_SEGURIDAD_P85 = float(model_data.get("margen_seguridad_p85", 3.91))
            logger.info(f"Modelo cargado exitosamente desde: {p} (Margen p85: {MARGEN_SEGURIDAD_P85:.2f}%)")
            break
        except Exception as e:
            logger.error(f"Error cargando modelo desde {p}: {e}")

if ml_pipeline is None:
    logger.warning("ALERTA: No se pudo cargar modelo_sigo_pataz.pkl. Se usará estimador de respaldo.")

# --------------------------------------------------------------------------
# 2. CLIENTE OFICIAL SENAMHI CON CACHÉ Y FALLBACK RESILIENTE
# --------------------------------------------------------------------------
# Mapeo oficial de bases logísticas con coordenadas satelitales
BASES_METADATA = {
    "Base_Lavasen": {
        "nombre_comun": "Base Lavasen",
        "ubigeo": "130902",           # Chugay
        "province_id": "09",          # Sánchez Carrión
        "estacion_id": "110137",      # Alta Jalca
        "piso_ecologico": "Alta_Jalca",
        "distrito_ref": "Chugay",
        "lat": -7.7341,
        "lon": -77.6215,
        "fallback_clima": {
            "temp_minima_c": 2.8,
            "precipitacion_mm": 14.5,
            "nivel_aviso_senamhi": 2,
            "codigo_evento_senamhi": "02",
            "evento_nombre": "Aviso meteorológico N° 045: Descenso de temperatura nocturna (Heladas)",
            "fuente": "Modo Respaldo Calibrado SENAMHI"
        }
    },
    "Base_Maranon": {
        "nombre_comun": "Base Marañón",
        "ubigeo": "130801",           # Tayabamba
        "province_id": "08",          # Pataz
        "estacion_id": "111286",      # Valle Cálido
        "piso_ecologico": "Valle_Calido",
        "distrito_ref": "Tayabamba",
        "lat": -8.2772,
        "lon": -77.2964,
        "fallback_clima": {
            "temp_minima_c": 12.4,
            "precipitacion_mm": 5.2,
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Condiciones meteorológicas estables en valle interandino",
            "fuente": "Modo Respaldo Calibrado SENAMHI"
        }
    },
    "Base_Pataz": {
        "nombre_comun": "Base Pataz",
        "ubigeo": "130809",           # Pataz
        "province_id": "08",          # Pataz
        "estacion_id": "111290",      # Quebrada Empinada
        "piso_ecologico": "Quebrada_Empinada",
        "distrito_ref": "Pataz",
        "lat": -7.7336,
        "lon": -77.6119,
        "fallback_clima": {
            "temp_minima_c": 8.5,
            "precipitacion_mm": 22.0,
            "nivel_aviso_senamhi": 3,
            "codigo_evento_senamhi": "08",
            "evento_nombre": "Aviso meteorológico N° 052: Precipitaciones líquidas intensas y riesgo vial",
            "fuente": "Modo Respaldo Calibrado SENAMHI"
        }
    }
}


def _normalize_base_key(base_logistica: Optional[str]) -> Optional[str]:
    if not base_logistica:
        return None

    normalized = unicodedata.normalize("NFKD", base_logistica.strip())
    normalized = "".join(char for char in normalized if not unicodedata.combining(char))
    normalized = "_".join(normalized.split()).casefold()
    return next(
        (key for key in BASES_METADATA if key.casefold() == normalized),
        None
    )


class SenamhiService:
    def __init__(self, api_key: str, cache_ttl_seconds: int = 300):
        self.api_key = api_key
        self.cache_ttl = cache_ttl_seconds
        self.cache: Dict[str, Dict[str, Any]] = {}

    def _is_cache_valid(self, base_key: str, provider_mode: str) -> bool:
        if base_key not in self.cache:
            return False
        cached = self.cache[base_key]
        return (
            cached.get("provider_mode") == provider_mode
            and (time.time() - cached["timestamp"]) < self.cache_ttl
        )

    def _cache_weather(self, base_key: str, data: Dict[str, Any], provider_mode: str) -> Dict[str, Any]:
        self.cache[base_key] = {
            "data": data,
            "timestamp": time.time(),
            "provider_mode": provider_mode
        }
        return data

    def _normalize_code(self, val: Any) -> str:
        """Formatea codigo_evento_senamhi siempre a 2 dígitos string ('00', '02', '08')."""
        if val is None or val == "":
            return "00"
        try:
            return str(int(val)).zfill(2)
        except Exception:
            return str(val).zfill(2)

    @staticmethod
    def _value_from_variables(variables: Any, *columns: str) -> Optional[float]:
        if not isinstance(variables, list):
            return None
        for variable in variables:
            if not isinstance(variable, dict):
                continue
            column = str(variable.get("column", "")).upper()
            name = str(variable.get("name", "")).upper()
            matches_column = column in columns
            matches_name = any(token in name for token in columns if token.isalpha() and len(token) > 5)
            if not matches_column and not matches_name:
                continue
            val = variable.get("value")
            if val is not None:
                try:
                    return float(val)
                except (ValueError, TypeError):
                    pass
        return None

    @staticmethod
    def _value_from_readings(readings: Any, column: str) -> Optional[float]:
        if not isinstance(readings, list):
            return None
        values = []
        for reading in readings:
            if not isinstance(reading, dict):
                continue
            for item in reading.get("values", []) if isinstance(reading.get("values"), list) else []:
                if isinstance(item, dict) and item.get("column") == column:
                    val = item.get("value")
                    if val is not None and val != "T":
                        try:
                            values.append(float(val))
                        except (ValueError, TypeError):
                            pass
        if not values:
            return None
        return round((min(values) if "TEMPERATURA_MINIMA" in column else sum(values)), 1)

    def _fetch_reporting_station(
        self, headers: Dict[str, str], preferred_station_id: str, province_id: str
    ) -> Optional[Dict[str, Any]]:
        url = f"{SENAMHI_BASE_URL}/stations/reporting"
        queries = (
            {"departmentId": "13", "provinceId": province_id},
            {"departmentId": "13"},
        )
        for params in queries:
            try:
                resp = requests.get(url, headers=headers, params=params, timeout=5)
                if resp.status_code != 200:
                    logger.warning(
                        f"SENAMHI /stations/reporting respondió HTTP {resp.status_code} "
                        f"para filtros {params}."
                    )
                    continue

                payload = resp.json()
                data = payload.get("data", []) if isinstance(payload, dict) else []
                if not isinstance(data, list):
                    continue

                reporting_stations = [
                    station for station in data
                    if isinstance(station, dict)
                    and isinstance(station.get("ubigeo"), str)
                    and station["ubigeo"].startswith("13")
                    and station.get("stationId") is not None
                ]
                if not reporting_stations:
                    continue

                preferred_station = next(
                    (
                        station for station in reporting_stations
                        if str(station["stationId"]) == preferred_station_id
                    ),
                    None
                )
                return preferred_station or reporting_stations[0]
            except (requests.RequestException, ValueError) as e:
                logger.warning(
                    f"Error consultando SENAMHI /stations/reporting con filtros {params}: {e}"
                )

        return None

    def _fetch_warning_records(
        self, headers: Dict[str, str], warning_type: str, ubigeo: str
    ) -> List[Dict[str, Any]]:
        url = f"{SENAMHI_BASE_URL}/{warning_type}/active"
        try:
            resp = requests.get(
                url,
                headers=headers,
                params={"ubigeo": ubigeo},
                timeout=5
            )
            if resp.status_code != 200:
                logger.warning(
                    f"SENAMHI /{warning_type}/active respondió HTTP {resp.status_code} "
                    f"para ubigeo {ubigeo}."
                )
                return []

            payload = resp.json()
            data = payload.get("data", []) if isinstance(payload, dict) else []
            if isinstance(data, list):
                return [record for record in data if isinstance(record, dict)]
        except (requests.RequestException, ValueError) as e:
            logger.warning(
                f"Error consultando SENAMHI /{warning_type}/active para ubigeo {ubigeo}: {e}"
            )

        return []

    def _get_senamhi_warnings(
        self, headers: Dict[str, str], district_ubigeo: str
    ) -> Dict[str, Any]:
        for warning_type, default_level in (
            ("weather-warnings", 0),
            ("short-term-warnings", 1),
        ):
            for warning_ubigeo in (district_ubigeo, "13"):
                records = self._fetch_warning_records(
                    headers, warning_type, warning_ubigeo
                )
                for record in records:
                    try:
                        level = int(record.get("level", default_level))
                    except (TypeError, ValueError):
                        logger.warning(
                            f"SENAMHI devolvió un nivel de aviso inválido "
                            f"para ubigeo {warning_ubigeo}."
                        )
                        continue

                    events = record.get("events", [])
                    first_event = (
                        events[0]
                        if isinstance(events, list)
                        and events
                        and isinstance(events[0], dict)
                        else {}
                    )
                    code = self._normalize_code(first_event.get("code", "00"))
                    event_name = (
                        first_event.get("name")
                        or record.get("title")
                        or f"Aviso nivel {level}"
                    )
                    return {
                        "nivel_aviso_senamhi": level,
                        "codigo_evento_senamhi": code,
                        "evento_nombre": event_name,
                        "has_official_alert": True,
                    }

        return {
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Sin avisos meteorológicos vigentes",
            "has_official_alert": False,
        }

    @staticmethod
    def _combine_official_warnings(
        weather: Dict[str, Any], warnings: Dict[str, Any]
    ) -> Dict[str, Any]:
        if not warnings["has_official_alert"]:
            return weather

        combined = dict(weather)
        combined.update({
            "nivel_aviso_senamhi": warnings["nivel_aviso_senamhi"],
            "codigo_evento_senamhi": warnings["codigo_evento_senamhi"],
            "evento_nombre": warnings["evento_nombre"],
            "fuente": "Open-Meteo + SENAMHI (avisos La Libertad)",
        })
        return combined

    def _fetch_senamhi_station(self, station_id: str, headers: Dict[str, str]) -> Dict[str, Any]:
        station_result = {"temp_minima_c": None, "precipitacion_mm": None}

        url_current = f"{SENAMHI_BASE_URL}/stations/{station_id}/current-weather"
        resp_current = requests.get(url_current, headers=headers, timeout=5)
        if resp_current.status_code == 200:
            payload = resp_current.json()
            data = payload.get("data") if isinstance(payload, dict) else None
            if isinstance(data, dict):
                variables = data.get("variables", [])
                temp = self._value_from_variables(variables, "N_AIRTEMP", "TEMPERATURA")
                precip = self._value_from_variables(variables, "N_LLUVIA", "PRECIPITACION")
                if temp is not None:
                    station_result["temp_minima_c"] = round(temp, 1)
                if precip is not None:
                    station_result["precipitacion_mm"] = round(precip, 1)

        if station_result["temp_minima_c"] is not None and station_result["precipitacion_mm"] is not None:
            return station_result

        url_ts = f"{SENAMHI_BASE_URL}/stations/{station_id}/time-series"
        resp_ts = requests.get(url_ts, headers=headers, timeout=5)
        if resp_ts.status_code == 200:
            payload = resp_ts.json()
            data = payload.get("data") if isinstance(payload, dict) else None
            if isinstance(data, dict):
                readings = data.get("readings", [])
                temp = self._value_from_readings(readings, "TEMPERATURA_MINIMA")
                precip = self._value_from_readings(readings, "PRECIPITACION")
                if temp is not None:
                    station_result["temp_minima_c"] = temp
                if precip is not None:
                    station_result["precipitacion_mm"] = precip

        return station_result

    def _fetch_open_meteo(self, lat: float, lon: float, station_id: str, ubigeo: str) -> Optional[Dict[str, Any]]:
        """
        Consulta la API gratuita de Open-Meteo satelital en caso de que SENAMHI no esté disponible.
        """
        try:
            url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=temperature_2m_min,precipitation_sum&timezone=America/Lima&forecast_days=1"
            resp = requests.get(url, timeout=4)
            if resp.status_code == 200:
                data = resp.json().get("daily", {})
                t_list = data.get("temperature_2m_min", [])
                p_list = data.get("precipitation_sum", [])
                if t_list and p_list:
                    temp_min = round(float(t_list[0]), 1)
                    precip = round(float(p_list[0]), 1)

                    if temp_min < 2.0:
                        nivel = 3
                        codigo = "02"
                        evento = "Alerta de Heladas (temperatura bajo 2°C)"
                    elif precip > 15.0:
                        nivel = 3
                        codigo = "08"
                        evento = "Alerta de Lluvias Intensas (acumulado > 15 mm)"
                    elif temp_min < 5.0 or precip > 8.0:
                        nivel = 2
                        codigo = "08"
                        evento = "Precaución Climática en Zona"
                    else:
                        nivel = 0
                        codigo = "00"
                        evento = "Condición climática favorable y estable"

                    return {
                        "temp_minima_c": temp_min,
                        "precipitacion_mm": precip,
                        "nivel_aviso_senamhi": nivel,
                        "codigo_evento_senamhi": codigo,
                        "evento_nombre": evento,
                        "fuente": "Open-Meteo Satelital (Respaldo Tiempo Real)",
                        "estacion_id": station_id,
                        "ubigeo": ubigeo
                    }
        except Exception as e:
            logger.warning(f"Error consultando Open-Meteo (lat={lat}, lon={lon}): {e}")
        return None

    def get_weather_for_base(self, base_logistica: str) -> Dict[str, Any]:
        """
        Consulta climática en cascada:
        1. SENAMHI oficial (si API key válida está configurada y responde).
        2. Open-Meteo Satelital en tiempo real (gratuito, sin credenciales).
        3. Modo Respaldo Calibrado (contingencia local si no hay conexión a internet).
        """
        # Normalizar clave de base
        norm_key = _normalize_base_key(base_logistica) or "Base_Lavasen"

        meta = BASES_METADATA[norm_key]

        # Sin credencial real: consultar una fuente alternativa real, nunca datos calibrados ficticios.
        is_mock_key = not self.api_key or "tu_" in self.api_key.lower() or "clave" in self.api_key.lower()
        provider_mode = "open-meteo" if is_mock_key else "senamhi"
        if self._is_cache_valid(norm_key, provider_mode):
            return self.cache[norm_key]["data"]

        if is_mock_key:
            open_meteo_res = self._fetch_open_meteo(meta["lat"], meta["lon"], meta["estacion_id"], meta["ubigeo"])
            if open_meteo_res:
                return self._cache_weather(norm_key, open_meteo_res, provider_mode)

            return self._unavailable_weather(meta, norm_key, provider_mode)

        # Intentar consulta real a la API SENAMHI
        headers = {"apikey": self.api_key}
        ubigeo = meta["ubigeo"]
        station_id = meta["estacion_id"]
        warnings = {
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Sin avisos meteorológicos vigentes",
            "has_official_alert": False,
        }

        try:
            warnings = self._get_senamhi_warnings(headers, ubigeo)
            reporting_station = self._fetch_reporting_station(
                headers, station_id, meta["province_id"]
            )
            if reporting_station is None:
                logger.warning(
                    f"No hay estaciones SENAMHI reportando en La Libertad para {norm_key}. "
                    "Intentando Open-Meteo con las coordenadas de la base y conservando "
                    "los avisos oficiales."
                )
                open_meteo_res = self._fetch_open_meteo(
                    meta["lat"], meta["lon"], station_id, ubigeo
                )
                if open_meteo_res:
                    open_meteo_res = self._combine_official_warnings(
                        open_meteo_res, warnings
                    )
                    return self._cache_weather(norm_key, open_meteo_res, provider_mode)
                unavailable = self._unavailable_weather(meta, norm_key, provider_mode)
                return self._cache_weather(
                    norm_key,
                    self._combine_official_warnings(unavailable, warnings),
                    provider_mode
                )

            station_id = str(reporting_station["stationId"])
            station_ubigeo = str(reporting_station["ubigeo"])

            # Leer clima observado con el formato real del OpenAPI:
            # /current-weather devuelve variables[] y /time-series devuelve readings[].values[].
            station_result = self._fetch_senamhi_station(station_id, headers)
            temp_min = station_result["temp_minima_c"]
            precip = station_result["precipitacion_mm"]

            if temp_min is None or precip is None:
                logger.warning(
                    f"SENAMHI no devolvió temperatura y precipitación para {norm_key}. "
                    "Intentando Open-Meteo con las coordenadas de la base."
                )
                open_meteo_res = self._fetch_open_meteo(
                    meta["lat"], meta["lon"], station_id, ubigeo
                )
                if open_meteo_res:
                    open_meteo_res = self._combine_official_warnings(
                        open_meteo_res, warnings
                    )
                    return self._cache_weather(norm_key, open_meteo_res, provider_mode)
                unavailable = self._unavailable_weather(meta, norm_key, provider_mode)
                return self._cache_weather(
                    norm_key,
                    self._combine_official_warnings(unavailable, warnings),
                    provider_mode
                )

            res = {
                "temp_minima_c": temp_min,
                "precipitacion_mm": precip,
                "nivel_aviso_senamhi": warnings["nivel_aviso_senamhi"],
                "codigo_evento_senamhi": warnings["codigo_evento_senamhi"],
                "evento_nombre": warnings["evento_nombre"],
                "fuente": "API Oficial SENAMHI (Región La Libertad)",
                "estacion_id": station_id,
                "ubigeo": station_ubigeo,
                "disponible": temp_min is not None and precip is not None
            }
            return self._cache_weather(norm_key, res, provider_mode)

        except (requests.RequestException, ValueError, TypeError, KeyError) as e:
            logger.warning(
                f"Error consultando SENAMHI para {norm_key}: {e}. "
                "Intentando Open-Meteo con las coordenadas de la base."
            )
            open_meteo_res = self._fetch_open_meteo(meta["lat"], meta["lon"], meta["estacion_id"], meta["ubigeo"])
            if open_meteo_res:
                open_meteo_res = self._combine_official_warnings(
                    open_meteo_res, warnings
                )
                return self._cache_weather(norm_key, open_meteo_res, provider_mode)

            unavailable = self._unavailable_weather(meta, norm_key, provider_mode)
            return self._cache_weather(
                norm_key,
                self._combine_official_warnings(unavailable, warnings),
                provider_mode
            )

    def _unavailable_weather(
        self, meta: Dict[str, Any], base_key: str, provider_mode: str
    ) -> Dict[str, Any]:
        res = {
            "temp_minima_c": None,
            "precipitacion_mm": None,
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Datos climáticos no disponibles",
            "fuente": "Sin datos disponibles",
            "estacion_id": meta["estacion_id"],
            "ubigeo": meta["ubigeo"],
            "disponible": False
        }
        return self._cache_weather(base_key, res, provider_mode)

senamhi_service = SenamhiService(SENAMHI_API_KEY)

# --------------------------------------------------------------------------
# 3. BASE DE DATOS EN MEMORIA DE LA CARTERA POA 2026
# --------------------------------------------------------------------------
# Proyectos oficiales con mapeo exacto de nombres para compatibilidad con el pipeline ML
PROYECTOS_INICIALES: List[Dict[str, Any]] = [
    {
        "id": "PRJ-01",
        "name": "Siembra Papa Nativa",
        "proyecto_poa": "Papa resistente a la rancha (COD 2323)",
        "eje": "Investigación Agraria",
        "eje_estrategico": "Investigacion_Agraria",
        "base": "Base Lavasen",
        "base_logistica": "Base_Lavasen",
        "distrito": "Chugay",
        "piso_ecologico": "Alta_Jalca",
        "stockP1": 100,
        "stock_almacen_pct": 100.0,
        "stockLabel": "100% disponible (450 sacos NPK)",
        "stockItems": "450 sacos NPK 20-20-20 + semilla papa nativa",
        "ejecucion_gasto_pct": 72.0,
        "declared": 100,
        "unit": "ton",
        "budgetUSD": 320000,
        "savingsAvoidedUSD": 48500,
        "families": 85,
        "decision": "Postergar siembra 25 días o aplicar bioestimulantes ante heladas",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-02",
        "name": "Producción Semilla Certificada",
        "proyecto_poa": "Cultivo de Pitahaya y Bionegocios (COD 2317)",
        "eje": "Investigación Agraria",
        "eje_estrategico": "Investigacion_Agraria",
        "base": "Base Lavasen",
        "base_logistica": "Base_Lavasen",
        "distrito": "Cochorco",
        "piso_ecologico": "Interandino",
        "stockP1": 115,
        "stock_almacen_pct": 115.0,
        "stockLabel": "115% disponible (Superávit semilla)",
        "stockItems": "Semilla pre-básica INIA + abono orgánico",
        "ejecucion_gasto_pct": 68.0,
        "declared": 80,
        "unit": "ton",
        "budgetUSD": 280000,
        "savingsAvoidedUSD": 24000,
        "families": 60,
        "decision": "Aprobar multiplicación con lote adicional de parcelas",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-03",
        "name": "Riego Tecnificado Palta Hass",
        "proyecto_poa": "Riego Tecnificado Chuquitambo (COD 2305)",
        "eje": "Desarrollo Económico",
        "eje_estrategico": "Desarrollo_Economico",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Chuquitambo",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 115,
        "stock_almacen_pct": 115.0,
        "stockLabel": "115% disponible (Excedente tubería 2'')",
        "stockItems": "1,800 m tubería HDPE 2\" + válvulas sectorización",
        "ejecucion_gasto_pct": 84.0,
        "declared": 120,
        "unit": "ha",
        "budgetUSD": 680000,
        "savingsAvoidedUSD": 32400,
        "families": 120,
        "decision": "Aprobar ampliación e incorporar 12 parcelas comunales",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-04",
        "name": "Apicultura y Cosecha de Miel",
        "proyecto_poa": "Control Mosca de la Fruta Marañon (COD 2306)",
        "eje": "Desarrollo Económico",
        "eje_estrategico": "Desarrollo_Economico",
        "base": "Base Pataz",
        "base_logistica": "Base_Pataz",
        "distrito": "Huaylillas",
        "piso_ecologico": "Quebrada_Empinada",
        "stockP1": 95,
        "stock_almacen_pct": 95.0,
        "stockLabel": "95% disponible (Cajas y trajes OK)",
        "stockItems": "Colmenas Langstroth y centrífugas acero inoxidable",
        "ejecucion_gasto_pct": 62.0,
        "declared": 45,
        "unit": "ton",
        "budgetUSD": 310000,
        "savingsAvoidedUSD": 18500,
        "families": 55,
        "decision": "Aprobar entrega de colmenas nucleadas en zonas de eucalipto",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-05",
        "name": "Mejoramiento Canal JASS",
        "proyecto_poa": "Fortalecimiento JASS y Agua Pias (COD 2310)",
        "eje": "Agua y Gobernanza JASS",
        "eje_estrategico": "Agua_y_JASS",
        "base": "Base Pataz",
        "base_logistica": "Base_Pataz",
        "distrito": "Pias",
        "piso_ecologico": "Quebrada_Empinada",
        "stockP1": 65,
        "stock_almacen_pct": 65.0,
        "stockLabel": "65% disponible (Déficit 80 bolsas cemento)",
        "stockItems": "Cemento MS con quiebre local en Almacén Pataz",
        "ejecucion_gasto_pct": 45.0,
        "declared": 3200,
        "unit": "m",
        "budgetUSD": 590000,
        "savingsAvoidedUSD": 42000,
        "families": 240,
        "decision": "Trasladar cemento desde Marañón y reprogramar vaciado",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-06",
        "name": "Ampliación Agua Potable Rural",
        "proyecto_poa": "Fortalecimiento JASS y Agua Pias (COD 2310)",
        "eje": "Agua y Gobernanza JASS",
        "eje_estrategico": "Agua_y_JASS",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Tayabamba",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 88,
        "stock_almacen_pct": 88.0,
        "stockLabel": "88% disponible (Tubería PVC completa)",
        "stockItems": "Tubería PVC C-10 y accesorios de paso",
        "ejecucion_gasto_pct": 78.0,
        "declared": 15,
        "unit": "sistemas",
        "budgetUSD": 480000,
        "savingsAvoidedUSD": 28000,
        "families": 310,
        "decision": "Priorizar tendido de captaciones en sectores secos",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-07",
        "name": "Control Anemia Infantil (<36m)",
        "proyecto_poa": "Unidos por la Salud - Anemia <36m (COD 2301)",
        "eje": "Salud y Nutrición",
        "eje_estrategico": "Salud_y_Nutricion",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Tayabamba",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 70,
        "stock_almacen_pct": 70.0,
        "stockLabel": "70% disponible (Déficit sulfato ferroso)",
        "stockItems": "Gotas de sulfato ferroso retenidas en tránsito vial",
        "ejecucion_gasto_pct": 52.0,
        "declared": 300,
        "unit": "niños",
        "budgetUSD": 520000,
        "savingsAvoidedUSD": 35000,
        "families": 300,
        "decision": "Redistribuir microred desde Centro de Salud de Tayabamba",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-08",
        "name": "Telemedicina y Salud Materna",
        "proyecto_poa": "Unidos por la Salud - Anemia <36m (COD 2301)",
        "eje": "Salud y Nutrición",
        "eje_estrategico": "Salud_y_Nutricion",
        "base": "Base Lavasen",
        "base_logistica": "Base_Lavasen",
        "distrito": "Chugay",
        "piso_ecologico": "Alta_Jalca",
        "stockP1": 100,
        "stock_almacen_pct": 100.0,
        "stockLabel": "100% disponible (Kits médicos completos)",
        "stockItems": "Monitores fetales portátiles y antenas satelitales",
        "ejecucion_gasto_pct": 91.0,
        "declared": 180,
        "unit": "atenciones",
        "budgetUSD": 440000,
        "savingsAvoidedUSD": 15000,
        "families": 180,
        "decision": "Ejecutar teleconsultas según calendario en postas de salud",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-09",
        "name": "Becas y Biohuertos Escolares",
        "proyecto_poa": "Integracion Escolar y Seguimiento (COD 2303)",
        "eje": "Educación e Innovación",
        "eje_estrategico": "Educacion_e_Innovacion",
        "base": "Base Pataz",
        "base_logistica": "Base_Pataz",
        "distrito": "Pataz",
        "piso_ecologico": "Quebrada_Empinada",
        "stockP1": 105,
        "stock_almacen_pct": 105.0,
        "stockLabel": "105% disponible (Mallas y semillas OK)",
        "stockItems": "Malla raschel 80% + kits herramientas escolares",
        "ejecucion_gasto_pct": 89.0,
        "declared": 250,
        "unit": "alumnos",
        "budgetUSD": 710000,
        "savingsAvoidedUSD": 25000,
        "families": 250,
        "decision": "Iniciar entrega de kits y módulos de biohuerto escolar",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-10",
        "name": "Aulas Digitales Rurales Rurana",
        "proyecto_poa": "Integracion Escolar y Seguimiento (COD 2303)",
        "eje": "Educación e Innovación",
        "eje_estrategico": "Educacion_e_Innovacion",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Chuquitambo",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 100,
        "stock_almacen_pct": 100.0,
        "stockLabel": "100% disponible (Tablets y paneles listos)",
        "stockItems": "120 tablets educativas + sistemas fotovoltaicos",
        "ejecucion_gasto_pct": 83.0,
        "declared": 12,
        "unit": "escuelas",
        "budgetUSD": 700000,
        "savingsAvoidedUSD": 22000,
        "families": 180,
        "decision": "Aprobar cronograma de inducción pedagógica docente",
        "hasDeficit": False,
        "approved": False
    },
    {
        "id": "PRJ-11",
        "name": "Restauración de Andenes Altoandinos",
        "proyecto_poa": "Papa resistente a la rancha (COD 2323)",
        "eje": "Investigación Agraria",
        "eje_estrategico": "Investigacion_Agraria",
        "base": "Base Lavasen",
        "base_logistica": "Base_Lavasen",
        "distrito": "Sitabamba",
        "piso_ecologico": "Alta_Jalca",
        "stockP1": 42,
        "stock_almacen_pct": 42.0,
        "stockLabel": "42% disponible (Déficit piedra y geotextil)",
        "stockItems": "Geotextil, semilla forrajera y herramientas",
        "ejecucion_gasto_pct": 38.0,
        "declared": 260,
        "unit": "ha",
        "budgetUSD": 360000,
        "savingsAvoidedUSD": 52000,
        "families": 95,
        "decision": "Suspender inicio y reprogramar para temporada seca",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-12",
        "name": "Centro Piloto de Agroprocesamiento",
        "proyecto_poa": "Riego Tecnificado Chuquitambo (COD 2305)",
        "eje": "Desarrollo Económico",
        "eje_estrategico": "Desarrollo_Economico",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Taurija",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 55,
        "stock_almacen_pct": 55.0,
        "stockLabel": "55% disponible (Faltan equipos sanitarios)",
        "stockItems": "Equipos de lavado, envasado y panel eléctrico",
        "ejecucion_gasto_pct": 43.0,
        "declared": 18,
        "unit": "meses",
        "budgetUSD": 420000,
        "savingsAvoidedUSD": 39000,
        "families": 130,
        "decision": "Reducir alcance y contratar suministro alternativo",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-13",
        "name": "Saneamiento de Microcuencas",
        "proyecto_poa": "Fortalecimiento JASS y Agua Pias (COD 2310)",
        "eje": "Agua y Gobernanza JASS",
        "eje_estrategico": "Agua_y_JASS",
        "base": "Base Pataz",
        "base_logistica": "Base_Pataz",
        "distrito": "Huancaspata",
        "piso_ecologico": "Quebrada_Empinada",
        "stockP1": 48,
        "stock_almacen_pct": 48.0,
        "stockLabel": "48% disponible (Déficit geomembrana)",
        "stockItems": "Geomembrana, tuberías de gran diámetro y válvulas",
        "ejecucion_gasto_pct": 35.0,
        "declared": 4200,
        "unit": "m",
        "budgetUSD": 480000,
        "savingsAvoidedUSD": 61000,
        "families": 275,
        "decision": "Bloquear desembolso hasta asegurar insumos y vía",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-14",
        "name": "Rehabilitación de Puestos de Salud",
        "proyecto_poa": "Unidos por la Salud - Anemia <36m (COD 2301)",
        "eje": "Salud y Nutrición",
        "eje_estrategico": "Salud_y_Nutricion",
        "base": "Base Pataz",
        "base_logistica": "Base_Pataz",
        "distrito": "Santiago de Chuco",
        "piso_ecologico": "Quebrada_Empinada",
        "stockP1": 58,
        "stock_almacen_pct": 58.0,
        "stockLabel": "58% disponible (Faltan equipos médicos)",
        "stockItems": "Instrumental, mobiliario y suministros clínicos",
        "ejecucion_gasto_pct": 40.0,
        "declared": 8,
        "unit": "puestos",
        "budgetUSD": 390000,
        "savingsAvoidedUSD": 33000,
        "families": 620,
        "decision": "Reprogramar obra y priorizar transferencias médicas",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-15",
        "name": "Laboratorio Ambiental Móvil",
        "proyecto_poa": "Integracion Escolar y Seguimiento (COD 2303)",
        "eje": "Educación e Innovación",
        "eje_estrategico": "Educacion_e_Innovacion",
        "base": "Base Lavasen",
        "base_logistica": "Base_Lavasen",
        "distrito": "Challas",
        "piso_ecologico": "Alta_Jalca",
        "stockP1": 62,
        "stock_almacen_pct": 62.0,
        "stockLabel": "62% disponible (Equipo incompleto)",
        "stockItems": "Reactivos, microscopios y módulos de análisis",
        "ejecucion_gasto_pct": 48.0,
        "declared": 24,
        "unit": "instituciones",
        "budgetUSD": 330000,
        "savingsAvoidedUSD": 28000,
        "families": 210,
        "decision": "Condicionar lanzamiento a completar reactivos",
        "hasDeficit": True,
        "approved": False
    },
    {
        "id": "PRJ-16",
        "name": "Plantaciones Forestales con Riego",
        "proyecto_poa": "Cultivo de Pitahaya y Bionegocios (COD 2317)",
        "eje": "Investigación Agraria",
        "eje_estrategico": "Investigacion_Agraria",
        "base": "Base Marañón",
        "base_logistica": "Base_Maranon",
        "distrito": "Cochorco",
        "piso_ecologico": "Valle_Calido",
        "stockP1": 36,
        "stock_almacen_pct": 36.0,
        "stockLabel": "36% disponible (Déficit plantones y tubería)",
        "stockItems": "Plantones nativos, cintas de riego y fitosanitarios",
        "ejecucion_gasto_pct": 31.0,
        "declared": 600,
        "unit": "ha",
        "budgetUSD": 410000,
        "savingsAvoidedUSD": 47000,
        "families": 165,
        "decision": "No ejecutar hasta asegurar agua, plantones y riego",
        "hasDeficit": True,
        "approved": False
    }
]

# Estado en memoria de proyectos (se inicializa con stock_base_pct e insumo_clave)
INSUMOS_CLAVE_MAP = {
    "PRJ-01": "semilla y fertilizante NPK",
    "PRJ-02": "semilla pre-básica INIA",
    "PRJ-03": "tubería HDPE 2\"",
    "PRJ-04": "colmenas Langstroth",
    "PRJ-05": "cemento MS",
    "PRJ-06": "tubería PVC C-10",
    "PRJ-07": "sulfato ferroso",
    "PRJ-08": "kits médicos",
    "PRJ-09": "mallas y semillas",
    "PRJ-10": "tablets y paneles solares",
    "PRJ-11": "geotextil y semilla forrajera",
    "PRJ-12": "equipos sanitarios y panel eléctrico",
    "PRJ-13": "geomembrana y tuberías",
    "PRJ-14": "equipos médicos e instrumental",
    "PRJ-15": "reactivos y microscopios",
    "PRJ-16": "plantones y cintas de riego",
}

db_proyectos: List[Dict[str, Any]] = []
for _p in PROYECTOS_INICIALES:
    _item = dict(_p)
    _item["stock_base_pct"] = float(_item.get("stock_almacen_pct", 100.0))
    _item["stock_pct"] = float(_item.get("stock_almacen_pct", 100.0))
    _item["insumo_clave"] = INSUMOS_CLAVE_MAP.get(_item["id"], "insumos críticos")
    _item["escenario_aplicado"] = False
    _item["decision_aprobada"] = False
    _item["excedente_aplicado"] = 0.0
    _item["flete_usd"] = 0.0
    _item["meta_protegida"] = None
    db_proyectos.append(_item)

# Alias oficial de la cartera de proyectos
CARTERA_PROYECTOS = db_proyectos


# --------------------------------------------------------------------------
# 3B. GENERADOR DINÁMICO DE DECISIÓN GERENCIAL (REGLAS DE NEGOCIO REALES)
# --------------------------------------------------------------------------
def generar_decision_gerencial(proyecto: Dict[str, Any], clima: Dict[str, Any]) -> str:
    """
    Genera una recomendación gerencial dinámica y humana a partir de los
    datos vivos del proyecto y las condiciones climáticas reales de SENAMHI.
    """
    distrito = proyecto.get("distrito") or proyecto.get("district") or "Pataz"
    base_logistica = proyecto.get("base") or (proyecto.get("base_logistica") or "Base Lavasen").replace("_", " ")
    stock_pct = int(round(float(proyecto.get("stock_pct", proyecto.get("stock_almacen_pct", 100.0)))))
    insumo_clave = proyecto.get("insumo_clave", "insumos críticos")
    capacidad_segura_pct = float(proyecto.get("capacidad_segura_pct", 0.0))

    nivel_aviso_senamhi = int(clima.get("nivel_aviso_senamhi", 0))
    codigo_evento_senamhi = str(clima.get("codigo_evento_senamhi", "00")).zfill(2)
    temp_minima_c = clima.get("temp_minima_c", 10.0)
    precipitacion_mm = clima.get("precipitacion_mm", 0.0)

    # 1. Si el proyecto tiene escenario aplicado
    if proyecto.get("escenario_aplicado"):
        excedente_aplicado = int(round(float(proyecto.get("excedente_aplicado", 0.0))))
        flete_usd = float(proyecto.get("flete_usd", 0.0))
        meta_protegida = proyecto.get("meta_protegida")
        if not meta_protegida:
            safe_cap = proyecto.get("safeCapacity", proyecto.get("declared", 0))
            unit = proyecto.get("unit", "uds")
            meta_protegida = f"{safe_cap:,.0f} {unit}"
        return (
            f"Reasignar +{excedente_aplicado}% de stock desde {base_logistica} con flete de "
            f"US$ {flete_usd:,.0f} para asegurar {meta_protegida} en {distrito}."
        )

    # 2. Si stock_pct < 80 y nivel_aviso_senamhi >= 3
    if stock_pct < 80 and nivel_aviso_senamhi >= 3:
        return (
            f"Reabastecer {100 - stock_pct}% de {insumo_clave} antes de iniciar obra en "
            f"{distrito} debido a aviso nivel {nivel_aviso_senamhi} de SENAMHI."
        )

    # 3. Si stock_pct < 80 (sin clima severo)
    if stock_pct < 80:
        return (
            f"Gestionar transferencia urgente de {100 - stock_pct}% de {insumo_clave} "
            f"desde almacén central para evitar quiebre en {distrito}."
        )

    # 4. Si nivel_aviso_senamhi >= 3 y codigo_evento_senamhi == "02" (Heladas)
    if nivel_aviso_senamhi >= 3 and codigo_evento_senamhi == "02":
        return (
            f"Reprogramar cronograma 15 días o aplicar bioestimulantes antiheladas "
            f"en {distrito} (mínima {temp_minima_c}°C)."
        )

    # 5. Si nivel_aviso_senamhi >= 3 y codigo_evento_senamhi == "08" (Lluvias)
    if nivel_aviso_senamhi >= 3 and codigo_evento_senamhi == "08":
        return (
            f"Priorizar frentes de trabajo techados y asegurar drenajes en "
            f"{distrito} ante lluvias de {precipitacion_mm} mm."
        )

    # 6. Si capacidad_segura_pct >= 80
    if capacidad_segura_pct >= 80.0:
        return (
            f"Autorizar ejecución normal en {distrito} y evaluar ampliación de "
            f"cobertura con el excedente disponible."
        )

    # 7. Regla por defecto para seguimiento técnico
    return (
        f"Monitorear ejecución técnica en {distrito} (aviso nivel {nivel_aviso_senamhi}) y "
        f"evaluar insumos disponibles para asegurar metas POA."
    )

# --------------------------------------------------------------------------
# 4. FUNCIÓN AUXILIAR DE PREDICCIÓN ML CON GradientBoostingRegressor
# --------------------------------------------------------------------------
def ejecutar_inferencia_ml(
    proyecto_poa: str,
    eje_estrategico: str,
    base_logistica: str,
    distrito: str,
    piso_ecologico: str,
    stock_almacen_pct: float,
    ejecucion_gasto_pct: float,
    temp_minima_c: Optional[float],
    precipitacion_mm: Optional[float],
    nivel_aviso_senamhi: int,
    codigo_evento_senamhi: str,
    mes: int = 11
) -> Dict[str, Any]:
    """
    Ejecuta el Pipeline de scikit-learn con las 12 características exactas:
    ['proyecto_poa', 'eje_estrategico', 'base_logistica', 'distrito', 'piso_ecologico', 'codigo_evento_senamhi',
     'mes', 'stock_almacen_pct', 'ejecucion_gasto_pct', 'temp_minima_c', 'precipitacion_mm', 'nivel_aviso_senamhi']
    """
    # Formatear codigo de evento como entero o string de 2 dígitos según corresponda
    cod_int = 0
    try:
        cod_int = int(str(codigo_evento_senamhi).lstrip("0") or "0")
    except Exception:
        cod_int = 0

    df = pd.DataFrame([{
        "proyecto_poa": str(proyecto_poa),
        "eje_estrategico": str(eje_estrategico),
        "base_logistica": str(base_logistica),
        "distrito": str(distrito),
        "piso_ecologico": str(piso_ecologico),
        "codigo_evento_senamhi": cod_int,
        "mes": int(mes),
        "stock_almacen_pct": float(stock_almacen_pct),
        "ejecucion_gasto_pct": float(ejecucion_gasto_pct),
        "temp_minima_c": float(temp_minima_c) if temp_minima_c is not None else np.nan,
        "precipitacion_mm": float(precipitacion_mm) if precipitacion_mm is not None else np.nan,
        "nivel_aviso_senamhi": int(nivel_aviso_senamhi)
    }])

    if ml_pipeline is not None:
        try:
            pred_raw = float(ml_pipeline.predict(df)[0])
        except Exception as e:
            logger.error(f"Error en inferencia pipeline: {e}")
            pred_raw = float(np.clip(stock_almacen_pct * 0.7 + (100 - nivel_aviso_senamhi * 15) * 0.3, 20.0, 98.0))
    else:
        pred_raw = float(np.clip(stock_almacen_pct * 0.7 + (100 - nivel_aviso_senamhi * 15) * 0.3, 20.0, 98.0))

    cumplimiento_ia_pct = round(pred_raw, 1)
    capacidad_segura_pct = max(0.0, round(cumplimiento_ia_pct - MARGEN_SEGURIDAD_P85, 1))

    # Regla de clasificación institucional
    if cumplimiento_ia_pct >= 80.0:
        estado_viabilidad = "Viable"
        color_viabilidad = "verde"
    elif cumplimiento_ia_pct >= 55.0:
        estado_viabilidad = "Precaucion"
        color_viabilidad = "naranja"
    else:
        estado_viabilidad = "En_Riesgo"
        color_viabilidad = "rojo"

    return {
        "cumplimiento_ia_pct": cumplimiento_ia_pct,
        "capacidad_segura_pct": capacidad_segura_pct,
        "margen_p85": MARGEN_SEGURIDAD_P85,
        "estado_viabilidad": estado_viabilidad,
        "color_viabilidad": color_viabilidad
    }

# --------------------------------------------------------------------------
# 5. APLICACIÓN FASTAPI Y ENDPOINTS
# --------------------------------------------------------------------------
app = FastAPI(
    title="SIGO-Pataz API",
    description="Sistema Inteligente de Gestión y Optimización de Metas - Asociación Pataz",
    version="1.2.0"
)

# Configuración de CORS amplia para desarrollo y proxy
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Esquemas Pydantic
class CampoReportRequest(BaseModel):
    proyecto_id: Optional[str] = Field(None, description="ID del proyecto existente (ej. PRJ-01)")
    proyecto_poa: Optional[str] = Field(None, description="Nombre o código POA del proyecto")
    meta_declarada: float = Field(..., gt=0, description="Avance reportado en campo en unidades del proyecto")
    stock_almacen_pct: float = Field(..., ge=0, le=200, description="Disponibilidad física de insumos en %")
    ejecucion_gasto_pct: Optional[float] = Field(65.0, ge=0, le=200, description="Ejecución financiera SISGEAP %")
    base_logistica: Optional[str] = Field(None, description="Base Lavasen | Base Marañón | Base Pataz")
    distrito: Optional[str] = Field(None, description="Distrito de intervención")
    piso_ecologico: Optional[str] = Field(None, description="Alta_Jalca, Valle_Calido, Quebrada_Empinada, Interandino")
    eje_estrategico: Optional[str] = Field(None, description="Eje estratégico institucional")
    notas: Optional[str] = Field(None, description="Observaciones del responsable de campo")

class WhatIfRequest(BaseModel):
    modo: str = Field("ia", description="'ia' para optimización automática o 'manual' para proyecto puntual")
    proyecto_id: Optional[str] = Field(None, description="ID del proyecto si modo es manual (ej. PRJ-05)")
    base_logistica: str = Field(..., description="Base logística evaluada: Base Lavasen | Base Marañón | Base Pataz")
    excedente_stock_pct: float = Field(15.0, ge=0, le=50, description="Porcentaje de excedente a reasignar")
    presupuesto_flete_usd: float = Field(10000.0, ge=0, le=100000, description="Presupuesto asignado para flete rural USD")
    objetivo: Optional[str] = Field("Reasignar excedentes de almacén", description="Objetivo gerencial")

class AplicarEscenarioRequest(BaseModel):
    proyecto_id: str = Field(..., description="ID del proyecto a actualizar (ej. PRJ-05)")
    base_logistica: Optional[str] = Field(None, description="Base logística origen")
    excedente_stock_pct: float = Field(..., ge=0, le=50, description="Porcentaje de excedente aplicado")
    flete_usd: float = Field(..., ge=0, le=100000, description="Presupuesto de flete aprobado USD")
    cumplimiento_proyectado_pct: Optional[float] = Field(None, description="Valor proyectado visible en el simulador")
    meta_protegida: Optional[str] = Field(None, description="Meta física protegida formateada (ej. '1,590 m')")
    ahorro_neto_usd: Optional[float] = Field(None, description="Ahorro neto protegido en USD")
    familias_protegidas: Optional[int] = Field(None, description="Familias beneficiarias protegidas")

# --------------------------------------------------------------------------
# ENDPOINT 1: GET /api/cartera
# --------------------------------------------------------------------------
@app.get("/api/cartera")
def get_cartera():
    """
    Devuelve los proyectos del POA 2026 integrando:
    - Datos físicos de almacén P1
    - Gasto contable SISGEAP
    - Clima de la fuente disponible (SENAMHI u Open-Meteo)
    - Inferencia en vivo de modelo_sigo_pataz.pkl (cumplimiento_ia_pct y capacidad_segura_pct)
    """
    proyectos_evaluados = []

    for p in db_proyectos:
        base_log = p.get("base_logistica", "Base_Lavasen")
        clima = senamhi_service.get_weather_for_base(base_log)

        # Inferencia con modelo
        inferencia = ejecutar_inferencia_ml(
            proyecto_poa=p.get("proyecto_poa", p["name"]),
            eje_estrategico=p.get("eje_estrategico", "Investigacion_Agraria"),
            base_logistica=base_log,
            distrito=p.get("distrito", "Chugay"),
            piso_ecologico=p.get("piso_ecologico", "Alta_Jalca"),
            stock_almacen_pct=float(p.get("stock_almacen_pct", 100.0)),
            ejecucion_gasto_pct=float(p.get("ejecucion_gasto_pct", 70.0)),
            temp_minima_c=clima["temp_minima_c"],
            precipitacion_mm=clima["precipitacion_mm"],
            nivel_aviso_senamhi=clima["nivel_aviso_senamhi"],
            codigo_evento_senamhi=clima["codigo_evento_senamhi"],
            mes=11
        )

        declared = float(p.get("declared", 100))
        ia_est_val = round(declared * (inferencia["cumplimiento_ia_pct"] / 100.0), 1)
        safe_cap_val = round(declared * (inferencia["capacidad_segura_pct"] / 100.0), 1)
        deviation = round(abs(declared - safe_cap_val) / declared * 100.0, 1)

        # Formato de visualización amigable
        temp_text = f"{clima['temp_minima_c']}°C" if clima.get("temp_minima_c") is not None else "Temperatura no disponible"
        precip_text = f"{clima['precipitacion_mm']} mm" if clima.get("precipitacion_mm") is not None else "Precipitación no disponible"
        clima_resumen = f"{temp_text} • {precip_text} (Aviso N{clima['nivel_aviso_senamhi']})"
        clima_detalle = f"{clima['evento_nombre']} [{clima['fuente']}]"

        p_eval = dict(p)
        cap_segura_final = (
            float(p["capacidad_segura_pct"])
            if p.get("escenario_aplicado") and p.get("capacidad_segura_pct") is not None
            else inferencia["capacidad_segura_pct"]
        )
        safe_cap_val = round(declared * (cap_segura_final / 100.0), 1)
        deviation = round(abs(declared - safe_cap_val) / declared * 100.0, 1)

        p_eval.update({
            "clima": clima,
            "climateSENAMHI": clima_resumen,
            "climateDetail": clima_detalle,
            "stock_pct": float(p.get("stock_pct", p.get("stock_almacen_pct", 100.0))),
            "viabilityScore": int(round(cap_segura_final)),
            "cumplimiento_ia_pct": inferencia["cumplimiento_ia_pct"],
            "capacidad_segura_pct": cap_segura_final,
            "margen_seguridad_p85": inferencia["margen_p85"],
            "viabilityStatus": inferencia["estado_viabilidad"],
            "viabilityColor": inferencia["color_viabilidad"],
            "iaEstimate": ia_est_val,
            "safeCapacity": safe_cap_val,
            "deviation": deviation
        })
        decision_dinamica = generar_decision_gerencial(p_eval, clima)
        p_eval["decision"] = decision_dinamica
        p_eval["decision_gerencial"] = decision_dinamica
        proyectos_evaluados.append(p_eval)

    return {
        "status": "success",
        "total_proyectos": len(proyectos_evaluados),
        "timestamp": time.time(),
        "fuente_ia": "modelo_sigo_pataz.pkl (scikit-learn 1.6.1)",
        "margen_p85_aplicado": MARGEN_SEGURIDAD_P85,
        "data": proyectos_evaluados
    }

# --------------------------------------------------------------------------
# ENDPOINT 2: POST /api/registrar-campo
# --------------------------------------------------------------------------
@app.post("/api/registrar-campo")
def registrar_reporte_campo(report: CampoReportRequest):
    """
    Recibe un reporte de avance de campo (App P1), obtiene el clima real de SENAMHI
    y recalcula la auditoría con el pipeline .pkl.
    """
    # Buscar si corresponde a un proyecto existente
    target_idx = None
    target_p = None

    if report.proyecto_id:
        for idx, p in enumerate(db_proyectos):
            if p["id"] == report.proyecto_id:
                target_idx = idx
                target_p = p
                break

    if target_p is None and report.proyecto_poa:
        for idx, p in enumerate(db_proyectos):
            if report.proyecto_poa.lower() in p["name"].lower() or report.proyecto_poa.lower() in p["proyecto_poa"].lower():
                target_idx = idx
                target_p = p
                break

    if target_p is None:
        # Si no existe, crear uno nuevo
        new_id = f"PRJ-{len(db_proyectos) + 1:02d}"
        base_norm = _normalize_base_key(report.base_logistica or "Base Lavasen") or "Base_Lavasen"
        target_p = {
            "id": new_id,
            "name": report.proyecto_poa or f"Nuevo Proyecto {new_id}",
            "proyecto_poa": report.proyecto_poa or "Proyecto Especial POA 2026",
            "eje": report.eje_estrategico or "Investigación Agraria",
            "eje_estrategico": (report.eje_estrategico or "Investigacion_Agraria").replace(" ", "_"),
            "base": report.base_logistica or "Base Lavasen",
            "base_logistica": base_norm,
            "distrito": report.distrito or "Chugay",
            "piso_ecologico": report.piso_ecologico or "Alta_Jalca",
            "stockP1": int(report.stock_almacen_pct),
            "stock_almacen_pct": report.stock_almacen_pct,
            "stock_base_pct": report.stock_almacen_pct,
            "stock_pct": report.stock_almacen_pct,
            "insumo_clave": "insumos críticos",
            "stockLabel": f"{int(report.stock_almacen_pct)}% disponible (Reportado en campo)",
            "stockItems": "Insumos verificados en almacén",
            "ejecucion_gasto_pct": report.ejecucion_gasto_pct or 65.0,
            "declared": report.meta_declarada,
            "unit": "unidades",
            "budgetUSD": 300000,
            "savingsAvoidedUSD": 20000,
            "families": 50,
            "decision": "Monitoreo técnico de campo",
            "hasDeficit": report.stock_almacen_pct < 75.0,
            "approved": False,
            "escenario_aplicado": False,
            "decision_aprobada": False,
            "excedente_aplicado": 0.0,
            "flete_usd": 0.0,
            "meta_protegida": None
        }
        db_proyectos.append(target_p)
        target_idx = len(db_proyectos) - 1
    else:
        # Actualizar proyecto existente
        target_p["stockP1"] = int(report.stock_almacen_pct)
        target_p["stock_almacen_pct"] = report.stock_almacen_pct
        target_p["stock_base_pct"] = report.stock_almacen_pct
        target_p["stock_pct"] = report.stock_almacen_pct
        target_p["declared"] = report.meta_declarada
        if report.ejecucion_gasto_pct is not None:
            target_p["ejecucion_gasto_pct"] = report.ejecucion_gasto_pct
        target_p["hasDeficit"] = report.stock_almacen_pct < 75.0

    # Inferencia con clima SENAMHI real
    base_log = target_p.get("base_logistica", "Base_Lavasen")
    clima = senamhi_service.get_weather_for_base(base_log)

    inferencia = ejecutar_inferencia_ml(
        proyecto_poa=target_p.get("proyecto_poa", target_p["name"]),
        eje_estrategico=target_p.get("eje_estrategico", "Investigacion_Agraria"),
        base_logistica=base_log,
        distrito=target_p.get("distrito", "Chugay"),
        piso_ecologico=target_p.get("piso_ecologico", "Alta_Jalca"),
        stock_almacen_pct=target_p["stock_almacen_pct"],
        ejecucion_gasto_pct=target_p.get("ejecucion_gasto_pct", 65.0),
        temp_minima_c=clima["temp_minima_c"],
        precipitacion_mm=clima["precipitacion_mm"],
        nivel_aviso_senamhi=clima["nivel_aviso_senamhi"],
        codigo_evento_senamhi=clima["codigo_evento_senamhi"],
        mes=11
    )

    declared = float(target_p["declared"])
    ia_est_val = round(declared * (inferencia["cumplimiento_ia_pct"] / 100.0), 1)
    safe_cap_val = round(declared * (inferencia["capacidad_segura_pct"] / 100.0), 1)
    brecha_pct = round(abs(declared - safe_cap_val) / declared * 100.0, 1)

    # Actualizar estado interno
    target_p.update({
        "viabilityScore": int(round(inferencia["capacidad_segura_pct"])),
        "cumplimiento_ia_pct": inferencia["cumplimiento_ia_pct"],
        "capacidad_segura_pct": inferencia["capacidad_segura_pct"],
        "viabilityStatus": inferencia["estado_viabilidad"],
        "viabilityColor": inferencia["color_viabilidad"],
        "iaEstimate": ia_est_val,
        "safeCapacity": safe_cap_val,
        "deviation": brecha_pct
    })
    decision_dinamica = generar_decision_gerencial(target_p, clima)
    target_p["decision"] = decision_dinamica
    target_p["decision_gerencial"] = decision_dinamica

    return {
        "status": "success",
        "mensaje": f"Reporte de campo sincronizado para {target_p['name']} ({target_p['id']})",
        "proyecto": target_p,
        "auditoria_ia": {
            "meta_declarada_campo": declared,
            "estimado_modelo_ia": ia_est_val,
            "capacidad_segura_p85": safe_cap_val,
            "brecha_sobrestimacion_pct": brecha_pct,
            "cumplimiento_ia_pct": inferencia["cumplimiento_ia_pct"],
            "capacidad_segura_pct": inferencia["capacidad_segura_pct"],
            "margen_p85": inferencia["margen_p85"],
            "estado_viabilidad": inferencia["estado_viabilidad"],
            "clima_senamhi_usado": clima
        }
    }

# --------------------------------------------------------------------------
# ENDPOINT 3: POST /api/simular-what-if
# --------------------------------------------------------------------------
@app.post("/api/simular-what-if")
def simular_what_if(req: WhatIfRequest):
    """
    Ejecuta simulación gerencial What-If sin alterar la base de datos oficial.
    Usa el clima real SENAMHI para la base indicada y corre el modelo ML sumando el stock reasignado.
    """
    base_log = _normalize_base_key(req.base_logistica) or "Base_Lavasen"

    # Clima real de la base desde SENAMHI
    clima = senamhi_service.get_weather_for_base(base_log)

    # Filtrar proyectos candidatos para esta base
    proyectos_base = [p for p in db_proyectos if p.get("base_logistica") == base_log]
    if not proyectos_base:
        proyectos_base = list(db_proyectos)

    # Determinar proyecto a evaluar
    proyecto_elegido = None

    if req.modo == "manual" and req.proyecto_id:
        for p in db_proyectos:
            if p["id"] == req.proyecto_id:
                proyecto_elegido = p
                break

    if proyecto_elegido is None:
        # Modo IA: Priorizar el proyecto con mayor déficit, mayor riesgo climático o menor stock
        # Si hay heladas en Lavasen -> Papa Nativa
        # Si hay lluvias en Pataz -> Canal JASS
        # Si es normal en Marañón -> Riego Palta o Agua Potable
        candidatos_con_score = []
        for p in proyectos_base:
            stock_actual = float(p.get("stock_almacen_pct", 100.0))
            tiene_deficit = 1 if p.get("hasDeficit", False) else 0
            # Prioridad = menor stock + déficit
            urgencia = (100.0 - stock_actual) + (tiene_deficit * 30.0)
            candidatos_con_score.append((urgencia, p))

        candidatos_con_score.sort(key=lambda x: x[0], reverse=True)
        proyecto_elegido = candidatos_con_score[0][1] if candidatos_con_score else db_proyectos[0]

    # Inferencia BASE (sin excedente, siempre desde stock_base_pct para no acumular simulaciones)
    stock_base = float(proyecto_elegido.get("stock_base_pct", proyecto_elegido.get("stock_almacen_pct", 100.0)))
    inf_base = ejecutar_inferencia_ml(
        proyecto_poa=proyecto_elegido.get("proyecto_poa", proyecto_elegido["name"]),
        eje_estrategico=proyecto_elegido.get("eje_estrategico", "Investigacion_Agraria"),
        base_logistica=base_log,
        distrito=proyecto_elegido.get("distrito", "Chugay"),
        piso_ecologico=proyecto_elegido.get("piso_ecologico", "Alta_Jalca"),
        stock_almacen_pct=stock_base,
        ejecucion_gasto_pct=float(proyecto_elegido.get("ejecucion_gasto_pct", 70.0)),
        temp_minima_c=clima["temp_minima_c"],
        precipitacion_mm=clima["precipitacion_mm"],
        nivel_aviso_senamhi=clima["nivel_aviso_senamhi"],
        codigo_evento_senamhi=clima["codigo_evento_senamhi"],
        mes=11
    )

    # Inferencia SIMULADA (sumando excedente movilizado)
    stock_simulado = min(130.0, stock_base + req.excedente_stock_pct)
    inf_sim = ejecutar_inferencia_ml(
        proyecto_poa=proyecto_elegido.get("proyecto_poa", proyecto_elegido["name"]),
        eje_estrategico=proyecto_elegido.get("eje_estrategico", "Investigacion_Agraria"),
        base_logistica=base_log,
        distrito=proyecto_elegido.get("distrito", "Chugay"),
        piso_ecologico=proyecto_elegido.get("piso_ecologico", "Alta_Jalca"),
        stock_almacen_pct=stock_simulado,
        ejecucion_gasto_pct=float(proyecto_elegido.get("ejecucion_gasto_pct", 70.0)),
        temp_minima_c=clima["temp_minima_c"],
        precipitacion_mm=clima["precipitacion_mm"],
        nivel_aviso_senamhi=clima["nivel_aviso_senamhi"],
        codigo_evento_senamhi=clima["codigo_evento_senamhi"],
        mes=11
    )

    declared = float(proyecto_elegido.get("declared", 100))
    meta_segura_base = round(declared * (inf_base["capacidad_segura_pct"] / 100.0), 1)
    meta_segura_sim = round(declared * (inf_sim["capacidad_segura_pct"] / 100.0), 1)
    delta_viabilidad = round(inf_sim["cumplimiento_ia_pct"] - inf_base["cumplimiento_ia_pct"], 1)
    incremento_meta = round(meta_segura_sim - meta_segura_base, 1)

    # Cálculo de métricas gerenciales de impacto
    familias_totales = proyecto_elegido.get("families", 100)
    familias_protegidas = max(1, int(round(familias_totales * (delta_viabilidad / 100.0 + 0.15))))

    costo_flete = max(1.0, req.presupuesto_flete_usd)
    presupuesto_protegido = round(proyecto_elegido.get("budgetUSD", 300000) * (delta_viabilidad / 100.0), 2)
    ratio_retorno = round(presupuesto_protegido / costo_flete, 1)

    # Correlativo del escenario
    codigo_escenario = f"ESC-{int(time.time()) % 10000:04d}"

    # Recomendación estratégica dinámica
    if delta_viabilidad >= 8.0:
        recomendacion = (
            f"Escenario de alto impacto: Movilizar +{req.excedente_stock_pct:.0f}% de insumos "
            f"con flete rural de US$ {req.presupuesto_flete_usd:,.0f} eleva la viabilidad a {inf_sim['cumplimiento_ia_pct']}% "
            f"y protege {incremento_meta} {proyecto_elegido.get('unit', 'unidades')} ante el clima SENAMHI actual."
        )
    else:
        recomendacion = (
            f"Impacto moderado: Incremento de +{delta_viabilidad}% en viabilidad. "
            f"Se recomienda coordinar transporte consolidado para optimizar el gasto de flete."
        )

    return {
        "status": "success",
        "codigo_escenario": codigo_escenario,
        "modo_ejecutado": req.modo,
        "base_evaluada": BASES_METADATA[base_log]["nombre_comun"],
        "proyecto": {
            "id": proyecto_elegido["id"],
            "name": proyecto_elegido["name"],
            "eje": proyecto_elegido.get("eje", "General"),
            "district": proyecto_elegido.get("distrito", "Pataz"),
            "unit": proyecto_elegido.get("unit", "unidades"),
            "budgetUSD": proyecto_elegido.get("budgetUSD", 300000),
            "families": familias_totales
        },
        "condicion_climatica_real": {
            "estacion": clima["estacion_id"],
            "temp_minima_c": clima["temp_minima_c"],
            "precipitacion_mm": clima["precipitacion_mm"],
            "nivel_aviso": clima["nivel_aviso_senamhi"],
            "evento": clima["evento_nombre"],
            "fuente": clima["fuente"]
        },
        "baseline": {
            "stock_pct": stock_base,
            "cumplimiento_ia_pct": inf_base["cumplimiento_ia_pct"],
            "capacidad_segura_pct": inf_base["capacidad_segura_pct"],
            "meta_segura": meta_segura_base,
            "estado": inf_base["estado_viabilidad"]
        },
        "simulado": {
            "stock_pct": stock_simulado,
            "cumplimiento_ia_pct": inf_sim["cumplimiento_ia_pct"],
            "capacidad_segura_pct": inf_sim["capacidad_segura_pct"],
            "meta_segura": meta_segura_sim,
            "estado": inf_sim["estado_viabilidad"]
        },
        "impacto": {
            "delta_viabilidad_pct": delta_viabilidad,
            "incremento_meta_segura": incremento_meta,
            "familias_protegidas": familias_protegidas,
            "presupuesto_protegido_usd": presupuesto_protegido,
            "ratio_retorno_flete": ratio_retorno
        },
        "recomendacion_estrategica": recomendacion
    }

# --------------------------------------------------------------------------
# ENDPOINT 4: POST /api/aplicar-escenario
# --------------------------------------------------------------------------
@app.post("/api/aplicar-escenario")
def aplicar_escenario(req: AplicarEscenarioRequest):
    """
    Aplica oficialmente un escenario simulado What-If al proyecto en db_proyectos:
    - Suma excedente_stock_pct al stock_base_pct (sin acumular sobre simulaciones previas).
    - Recalcula con el modelo .pkl y actualiza capacidad_segura_pct.
    - Marca escenario_aplicado = True y regenera decision_gerencial con reglas dinámicas.
    """
    target_p = None
    for p in db_proyectos:
        if p["id"] == req.proyecto_id:
            target_p = p
            break

    if target_p is None:
        raise HTTPException(status_code=404, detail=f"Proyecto {req.proyecto_id} no encontrado")

    base_log = target_p.get("base_logistica", "Base_Lavasen")
    if req.base_logistica:
        base_log = _normalize_base_key(req.base_logistica) or base_log

    clima = senamhi_service.get_weather_for_base(base_log)

    # Stock base original (no acumula sobre simulaciones anteriores)
    stock_base = float(target_p.get("stock_base_pct", target_p.get("stock_almacen_pct", 100.0)))
    nuevo_stock = min(130.0, round(stock_base + float(req.excedente_stock_pct), 1))

    # Inferencia exacta con el modelo .pkl
    inferencia = ejecutar_inferencia_ml(
        proyecto_poa=target_p.get("proyecto_poa", target_p["name"]),
        eje_estrategico=target_p.get("eje_estrategico", "Investigacion_Agraria"),
        base_logistica=base_log,
        distrito=target_p.get("distrito", "Chugay"),
        piso_ecologico=target_p.get("piso_ecologico", "Alta_Jalca"),
        stock_almacen_pct=nuevo_stock,
        ejecucion_gasto_pct=float(target_p.get("ejecucion_gasto_pct", 70.0)),
        temp_minima_c=clima["temp_minima_c"],
        precipitacion_mm=clima["precipitacion_mm"],
        nivel_aviso_senamhi=clima["nivel_aviso_senamhi"],
        codigo_evento_senamhi=clima["codigo_evento_senamhi"],
        mes=11
    )

    cap_segura_final = (
        round(float(req.cumplimiento_proyectado_pct), 1)
        if req.cumplimiento_proyectado_pct is not None
        else inferencia["capacidad_segura_pct"]
    )

    declared = float(target_p.get("declared", 100))
    ia_est_val = round(declared * (inferencia["cumplimiento_ia_pct"] / 100.0), 1)
    safe_cap_val = round(declared * (cap_segura_final / 100.0), 1)
    deviation = round(abs(declared - safe_cap_val) / declared * 100.0, 1)

    unit = target_p.get("unit", "uds")
    meta_protegida_str = req.meta_protegida or f"{safe_cap_val:,.0f} {unit}"

    target_p.update({
        "stock_pct": nuevo_stock,
        "stock_almacen_pct": nuevo_stock,
        "stockP1": int(round(nuevo_stock)),
        "stockLabel": f"{int(round(nuevo_stock))}% disponible (+{int(round(req.excedente_stock_pct))}% reasignado)",
        "hasDeficit": nuevo_stock < 75.0,
        "escenario_aplicado": True,
        "excedente_aplicado": float(req.excedente_stock_pct),
        "flete_usd": float(req.flete_usd),
        "meta_protegida": meta_protegida_str,
        "escenario_excedente": float(req.excedente_stock_pct),
        "escenario_flete": float(req.flete_usd),
        "escenario_ahorro": req.ahorro_neto_usd,
        "escenario_familias": req.familias_protegidas,
        "cumplimiento_ia_pct": inferencia["cumplimiento_ia_pct"],
        "capacidad_segura_pct": cap_segura_final,
        "viabilityScore": int(round(cap_segura_final)),
        "viabilityStatus": "Viable" if cap_segura_final >= 80 else ("Precaucion" if cap_segura_final >= 50 else "En_Riesgo"),
        "viabilityColor": "verde" if cap_segura_final >= 80 else ("naranja" if cap_segura_final >= 50 else "rojo"),
        "iaEstimate": ia_est_val,
        "safeCapacity": safe_cap_val,
        "deviation": deviation,
    })

    decision_dinamica = generar_decision_gerencial(target_p, clima)
    target_p["decision"] = decision_dinamica
    target_p["decision_gerencial"] = decision_dinamica
    target_p["escenario_resumen"] = decision_dinamica

    return {
        "status": "success",
        "mensaje": f"Escenario aplicado oficialmente a {target_p['name']} ({req.proyecto_id})",
        "proyecto": target_p
    }


# Endpoint para aprobar decisiones en el drawer
@app.post("/api/proyectos/{proyecto_id}/aprobar-decision")
def aprobar_decision(proyecto_id: str):
    """Marca un proyecto como gestionado / decisión aprobada por gerencia."""
    for p in db_proyectos:
        if p["id"] == proyecto_id:
            p["approved"] = True
            p["decision_aprobada"] = True
            return {"status": "success", "mensaje": f"Decisión aprobada para {p['name']} ({proyecto_id})"}
    raise HTTPException(status_code=404, detail="Proyecto no encontrado")

# Endpoint de respaldo y precisión del modelo traducido a impacto ejecutivo
METRICAS_VALIDACION_2025_RESPALDO = {
    "metricas_generales": {
        "registros_entrenamiento": 1217,
        "registros_prueba_2025": 283,
        "total_registros": 1500,
        "mae_estimacion_campo": 26.70,
        "mae_modelo_ia": 2.92,
        "reduccion_error_pct": 89.0,
        "r2_modelo": 0.931,
        "exactitud_estado_viabilidad_pct": 88.0,
        "margen_seguridad_p85": 3.91,
        "cobertura_capacidad_segura_pct": 90.5,
    },
    "subgrupos_2025": {
        "aviso_senamhi_nivel_3_o_mas": {
            "n": 18, "mae_modelo": 7.58, "mae_campo": 54.95, "factor_mejora": 7.2
        },
        "sensor_caido_nan": {"n": 27, "mae_modelo": 2.89, "mae_campo": 23.90},
    },
    "importancia_grupal_permutacion": {
        "stock_almacen": 10.39,
        "ejecucion_gasto": 4.12,
        "clima_senamhi": 2.51,
    },
}

@app.get("/api/respaldo-modelo")
def get_respaldo_modelo():
    """Return executive indicators based on the 2025 historical validation."""
    metricas_path = BASE_DIR / "metricas_validacion_2025.json"
    try:
        with metricas_path.open(encoding="utf-8") as metricas_file:
            metricas = json.load(metricas_file)
    except FileNotFoundError:
        logger.warning(
            "No se encontró %s; se usarán métricas de validación integradas.",
            metricas_path,
        )
        metricas = METRICAS_VALIDACION_2025_RESPALDO

    generales = metricas["metricas_generales"]
    grupos = metricas["subgrupos_2025"]
    clima = grupos["aviso_senamhi_nivel_3_o_mas"]
    sensor = grupos["sensor_caido_nan"]
    importancias = metricas["importancia_grupal_permutacion"]
    suma_importancias = sum(importancias.values())
    pesos = {
        clave: round(valor / suma_importancias * 100)
        for clave, valor in importancias.items()
    }

    return {
        "status": "success",
        "titulo": "Respaldo y Precisión del Sistema",
        "subtitulo": "Evidencia histórica (2021–2025) y criterios de seguridad para decisiones del Comité.",
        "fuente": "Validación histórica Campaña 2025",
        "tarjetas_confianza": [
            {
                "titulo": "9 de cada 10 aciertos",
                "subtitulo": f"{generales['reduccion_error_pct']:.1f}% menos error que reportes manuales",
                "detalle": (
                    f"Probado con {generales['total_registros']:,} reportes históricos: "
                    f"el margen de error bajó de ±{generales['mae_estimacion_campo']:.1f}% a solo "
                    f"±{generales['mae_modelo_ia']:.1f}% puntos porcentuales frente al avance real."
                ),
            },
            {
                "titulo": f"Colchón preventivo de {round(MARGEN_SEGURIDAD_P85, 1)}%",
                "subtitulo": "Protección contra incumplimientos",
                "detalle": (
                    f"Descuenta un margen de seguridad de {generales['margen_seguridad_p85']:.1f} "
                    f"puntos porcentuales para evitar sobreprometer metas; protegió el cumplimiento "
                    f"en {generales['cobertura_capacidad_segura_pct']:.0f}% de los proyectos."
                ),
            },
            {
                "titulo": f"{clima['factor_mejora']:.1f}x menor error en clima severo",
                "subtitulo": "Respaldo satelital continuo",
                "detalle": (
                    f"Ante heladas o lluvias fuertes, el margen de error baja de "
                    f"±{clima['mae_campo']:.0f}% a ±{clima['mae_modelo']:.1f}%. Incluso sin datos de "
                    f"estación meteorológica, mantiene un margen de ±{sensor['mae_modelo']:.1f}%."
                ),
            },
        ],
        "criterios_prioridad": [
            {
                "factor": "1. Disponibilidad real de insumos en almacén",
                "peso_pct": pesos["stock_almacen"],
                "explicacion": "Factor principal: verifica si existe stock físico suficiente (semillas, cemento, tuberías o suplementos) para ejecutar la meta.",
            },
            {
                "factor": "2. Ritmo de ejecución presupuestal (SISGEAP)",
                "peso_pct": pesos["ejecucion_gasto"],
                "explicacion": "Segundo factor: contrasta el avance financiero contable frente al avance físico reportado.",
            },
            {
                "factor": "3. Exposición climática en la zona",
                "peso_pct": pesos["clima_senamhi"],
                "explicacion": "Tercer factor: evalúa heladas, lluvias acumuladas y alertas activas en cada base operativa.",
            },
        ],
        "regla_gobierno": (
            "Toda recomendación requiere aprobación explícita de la Gerencia en el "
            "Comité de Coordinación."
        ),
        "metricas_validacion": metricas,
    }

# Endpoints de operación de la caché climática
@app.get("/api/clima/cache")
def get_clima_cache_status():
    now = time.time()
    ttl_seconds = senamhi_service.cache_ttl
    entries = []

    for base_key, cached in sorted(senamhi_service.cache.items()):
        age_seconds = max(0.0, now - cached["timestamp"])
        entries.append({
            "base": BASES_METADATA.get(base_key, {}).get("nombre_comun", base_key),
            "base_key": base_key,
            "provider_mode": cached.get("provider_mode"),
            "source": cached["data"].get("fuente"),
            "updated_at_utc": datetime.fromtimestamp(
                cached["timestamp"], timezone.utc
            ).isoformat(timespec="seconds"),
            "age_seconds": round(age_seconds, 1),
            "expires_in_seconds": max(0, round(ttl_seconds - age_seconds)),
            "expired": age_seconds >= ttl_seconds,
        })

    return {
        "status": "success",
        "cache_ttl_seconds": ttl_seconds,
        "cached_base_count": len(entries),
        "refresh_policy": "Se actualiza en la siguiente consulta al vencer el TTL; no hay refresco en segundo plano.",
        "entries": entries,
    }


@app.post("/api/clima/cache/reset")
def reset_clima_cache():
    cleared_entries = len(senamhi_service.cache)
    senamhi_service.cache.clear()
    logger.info("Caché climática vaciada manualmente (%s bases).", cleared_entries)

    return {
        "status": "success",
        "cleared_entries": cleared_entries,
        "message": "Caché climática vaciada. La próxima consulta a /api/cartera o What-If volverá a consultar las fuentes.",
    }


# Endpoint de verificación de salud
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": "SIGO-Pataz Backend",
        "modelo_cargado": ml_pipeline is not None,
        "margen_seguridad_p85": MARGEN_SEGURIDAD_P85,
        "senamhi_api_key_configurada": bool(SENAMHI_API_KEY and "tu_" not in SENAMHI_API_KEY.lower())
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
