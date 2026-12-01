import unittest
from unittest.mock import Mock, patch

from backend import main
from backend.main import SenamhiService


class SenamhiServiceTests(unittest.TestCase):
    def test_reporting_station_must_be_in_la_libertad(self):
        service = SenamhiService("configured-key")
        response = Mock(status_code=200)
        response.json.return_value = {
            "data": [
                {"stationId": "111286", "ubigeo": "150101"},
            ]
        }
        department_response = Mock(status_code=200)
        department_response.json.return_value = {
            "data": [
                {"stationId": "111999", "ubigeo": "190201"},
                {"stationId": "111998", "ubigeo": "130801"},
            ]
        }

        with patch(
            "backend.main.requests.get",
            side_effect=[response, department_response],
        ) as get:
            station = service._fetch_reporting_station(
                {"apikey": "test"}, "111286", "08"
            )

        self.assertEqual(station["stationId"], "111998")
        self.assertEqual(station["ubigeo"], "130801")
        self.assertEqual(get.call_args_list[0].kwargs["params"], {
            "departmentId": "13",
            "provinceId": "08",
        })
        self.assertEqual(get.call_args_list[1].kwargs["params"], {
            "departmentId": "13",
        })

    def test_no_la_libertad_station_uses_open_meteo_coordinates(self):
        expected_coordinates = {
            "Base_Lavasen": (-7.7341, -77.6215, "110137", "130902"),
            "Base_Maranon": (-8.2772, -77.2964, "111286", "130801"),
            "Base_Pataz": (-7.7336, -77.6119, "111290", "130809"),
        }

        for base, expected in expected_coordinates.items():
            with self.subTest(base=base):
                service = SenamhiService("configured-key")
                response = Mock(status_code=200)
                response.json.return_value = {
                    "data": [{"stationId": "foreign", "ubigeo": "150101"}]
                }
                open_meteo = {"fuente": "Open-Meteo"}

                with patch(
                    "backend.main.requests.get", return_value=response
                ), patch.object(
                    service,
                    "_get_senamhi_warnings",
                    return_value={
                        "nivel_aviso_senamhi": 0,
                        "codigo_evento_senamhi": "00",
                        "evento_nombre": "Sin avisos",
                        "has_official_alert": False,
                    },
                ), patch.object(
                    service, "_fetch_open_meteo", return_value=open_meteo
                ) as fallback, patch.object(
                    service, "_fetch_senamhi_station"
                ) as fetch_station:
                    result = service.get_weather_for_base(base)

                self.assertEqual(result["fuente"], "Open-Meteo")
                fallback.assert_called_once_with(*expected)
                fetch_station.assert_not_called()
                self.assertEqual(service.cache_ttl, 300)

    def test_regional_warning_is_combined_with_open_meteo_fallback(self):
        service = SenamhiService("configured-key")
        district_response = Mock(status_code=200)
        district_response.json.return_value = {"data": []}
        regional_response = Mock(status_code=200)
        regional_response.json.return_value = {
            "data": [{
                "level": "3",
                "title": "Aviso regional",
                "events": [{"code": "08", "name": "Lluvia regional"}],
            }]
        }
        open_meteo = {
            "temp_minima_c": 12.0,
            "precipitacion_mm": 4.0,
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Condición estable",
            "fuente": "Open-Meteo",
            "estacion_id": "111286",
            "ubigeo": "130801",
        }

        def warning_response(url, headers, params, timeout):
            return district_response if params["ubigeo"] == "130801" else regional_response

        with patch(
            "backend.main.requests.get", side_effect=warning_response
        ) as get, patch.object(
            service, "_fetch_reporting_station", return_value=None
        ), patch.object(
            service, "_fetch_open_meteo", return_value=open_meteo
        ):
            result = service.get_weather_for_base("Base_Maranon")

        self.assertEqual(
            [call.kwargs["params"]["ubigeo"] for call in get.call_args_list],
            ["130801", "13"],
        )
        self.assertEqual(result["temp_minima_c"], 12.0)
        self.assertEqual(result["nivel_aviso_senamhi"], 3)
        self.assertEqual(result["codigo_evento_senamhi"], "08")
        self.assertEqual(result["evento_nombre"], "Lluvia regional")
        self.assertEqual(
            result["fuente"], "Open-Meteo + SENAMHI (avisos La Libertad)"
        )

    def test_senamhi_station_uses_regional_source_label(self):
        service = SenamhiService("configured-key")
        warnings = {
            "nivel_aviso_senamhi": 0,
            "codigo_evento_senamhi": "00",
            "evento_nombre": "Sin avisos meteorológicos vigentes",
            "has_official_alert": False,
        }
        station = {"stationId": "111998", "ubigeo": "130801"}
        readings = {"temp_minima_c": 28.0, "precipitacion_mm": 1.2}

        with patch.object(
            service, "_get_senamhi_warnings", return_value=warnings
        ), patch.object(
            service, "_fetch_reporting_station", return_value=station
        ), patch.object(
            service, "_fetch_senamhi_station", return_value=readings
        ):
            result = service.get_weather_for_base("Base_Maranon")

        self.assertEqual(result["estacion_id"], "111998")
        self.assertEqual(result["ubigeo"], "130801")
        self.assertEqual(
            result["fuente"], "API Oficial SENAMHI (Región La Libertad)"
        )

    def test_cache_status_reports_ttl_and_expiration(self):
        cached_entry = {
            "data": {"fuente": "Open-Meteo"},
            "timestamp": 1_700_000_000.0,
            "provider_mode": "open-meteo",
        }

        with patch.dict(
            main.senamhi_service.cache,
            {"Base_Maranon": cached_entry},
            clear=True,
        ), patch("backend.main.time.time", return_value=1_700_000_060.0):
            status = main.get_clima_cache_status()

        self.assertEqual(status["cache_ttl_seconds"], 300)
        self.assertEqual(status["cached_base_count"], 1)
        self.assertEqual(status["entries"][0]["age_seconds"], 60.0)
        self.assertEqual(status["entries"][0]["expires_in_seconds"], 240)
        self.assertFalse(status["entries"][0]["expired"])

    def test_cache_reset_clears_only_weather_entries(self):
        with patch.dict(
            main.senamhi_service.cache,
            {
                "Base_Lavasen": {
                    "data": {"fuente": "Open-Meteo"},
                    "timestamp": 1_700_000_000.0,
                    "provider_mode": "open-meteo",
                }
            },
            clear=True,
        ):
            result = main.reset_clima_cache()
            self.assertEqual(result["cleared_entries"], 1)
            self.assertEqual(main.senamhi_service.cache, {})


if __name__ == "__main__":
    unittest.main()
