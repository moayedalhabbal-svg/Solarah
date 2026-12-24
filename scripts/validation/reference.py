"""Reference values from pvlib, an independent open-source solar library.

Nothing here imports Solarah code. Run from the repo root:
    python3 -m venv /tmp/pv && /tmp/pv/bin/pip install pvlib==0.16.2
    /tmp/pv/bin/python scripts/validation/reference.py

Writes docs/validation/sun-spa.json  (sun position and sunrise, NREL SPA)
       docs/validation/pvlib-yield.json  (yearly yield on the same NASA weather as Solarah)
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
import pvlib

OUT = Path("docs/validation")
DELTA_T = 69.0  # seconds, 2025
TOOL = f"pvlib {pvlib.__version__}"


def altitude(time, lat, lon):
    return float(pvlib.solarposition.spa_python(pd.DatetimeIndex([time]), lat, lon, altitude=0, delta_t=DELTA_T)["elevation"].iloc[0])


def crossing(low, high, lat, lon):
    """Moment between two times when the sun's centre passes -0.8333 degrees, or None if it never does.

    pvlib's own sun_rise_set_transit_spa is not used for this. When sunrise falls on the previous
    UTC day (Sydney, Singapore) it returns the next day's sunrise with the date moved back, up to
    85 seconds wrong: SPA itself puts the sun at -1.13 degrees at that moment, not -0.83.
    """
    above = altitude(low, lat, lon) > -0.8333
    if above == (altitude(high, lat, lon) > -0.8333):
        return None
    while high - low > pd.Timedelta(seconds=0.5):
        middle = low + (high - low) / 2
        low, high = (middle, high) if (altitude(middle, lat, lon) > -0.8333) == above else (low, middle)
    return low


def sun():
    places = {"Cairo": (30.05, 31.25), "Sydney": (-33.87, 151.21), "Quito": (-0.18, -78.47),
              "Singapore": (1.35, 103.82), "Tromsø": (69.65, 18.96)}
    days = ["2025-03-20", "2025-06-21", "2025-09-22", "2025-12-21"]
    rows = []
    for name, (lat, lon) in places.items():
        offset = pd.Timedelta(hours=round(lon / 15))
        for day in days:
            midnight = pd.Timestamp(day, tz="UTC") - offset  # start of the local day
            times = pd.DatetimeIndex([midnight + pd.Timedelta(hours=h) for h in range(24)])
            pos = pvlib.solarposition.spa_python(times, lat, lon, altitude=0, delta_t=DELTA_T)
            local = pd.DatetimeIndex([pd.Timestamp(day)]).tz_localize(f"Etc/GMT{-round(lon / 15):+d}")
            ev = pvlib.solarposition.sun_rise_set_transit_spa(local, lat, lon, delta_t=DELTA_T).iloc[0]
            noon, half = ev["transit"].tz_convert("UTC"), pd.Timedelta(hours=12)
            rise, set_ = crossing(noon - half, noon, lat, lon), crossing(noon, noon + half, lat, lon)
            stamp = lambda t: None if t is None else t.isoformat(timespec="seconds")
            rows.append({"place": name, "lat": lat, "lon": lon, "date": day,
                         "sunrise": stamp(rise), "sunset": stamp(set_), "transit": stamp(noon),
                         "hours": [[t.isoformat(), round(a, 4), round(z, 4)] for t, a, z in zip(times, pos["elevation"], pos["azimuth"])]})
    return {"source": f"NREL Solar Position Algorithm (Reda and Andreas, 2004) as implemented in {TOOL}",
            "columns": ["time UTC", "altitude of the sun's centre without refraction, degrees", "azimuth from north, degrees"], "rows": rows}


def yields():
    cases = {"cairo": 25, "alexandria": 25, "dubai": 25, "riyadh": 25, "berlin": 35, "madrid": 35,
             "nairobi": 5, "mumbai": 20, "sydney": 30, "phoenix": 30}
    # The same itemised losses as Solarah: shading, soiling, light-induced, nameplate, mismatch, wiring, connections, availability.
    keep = np.prod([1 - x for x in (0.03, 0.02, 0.015, 0.01, 0.02, 0.02, 0.005, 0.03)])
    gamma, efficiency = -0.0029, 580 / 1000 / (2.278 * 1.134)
    rows = []
    for city, tilt in cases.items():
        w = json.loads(Path(f"public/data/cities/{city}.json").read_text())
        lat, lon = w["lat"], w["lon"]
        times = pd.date_range("2025-01-01 00:30", periods=8760, freq="h", tz="UTC")
        ghi, dni, dhi = (pd.Series(w[k], index=times, dtype=float) for k in ("ghi", "dni", "dhi"))
        air, wind = (pd.Series(w[k], index=times) / 10 for k in ("tempC", "windMs"))
        pos = pvlib.solarposition.spa_python(times, lat, lon, delta_t=DELTA_T)
        azimuth = 180 if lat >= 0 else 0
        zenith = pos["zenith"].clip(upper=90)
        poa = pvlib.irradiance.get_total_irradiance(
            tilt, azimuth, zenith, pos["azimuth"], dni, ghi, dhi, dni_extra=pvlib.irradiance.get_extra_radiation(times),
            airmass=pvlib.atmosphere.get_relative_airmass(zenith), albedo=0.2, model="perez").fillna(0)
        aoi = pvlib.irradiance.aoi(tilt, azimuth, zenith, pos["azimuth"])
        sky, ground = (pvlib.iam.marion_diffuse("physical", tilt)[k] for k in ("sky", "ground"))
        effective = poa["poa_direct"] * pvlib.iam.physical(aoi) + poa["poa_sky_diffuse"] * sky + poa["poa_ground_diffuse"] * ground
        cell = pvlib.temperature.sapm_cell(poa["poa_global"], air, wind, **pvlib.temperature.TEMPERATURE_MODEL_PARAMETERS["sapm"]["open_rack_glass_polymer"])
        dc = pvlib.pvsystem.pvwatts_dc(effective, cell, 1.0, gamma)
        rows.append({"city": city, "tiltDeg": tilt, "azimuthDeg": azimuth,
                     "poaKwhPerM2": round(float(poa["poa_global"].sum()) / 1000, 1), "dcKwhPerKwp": round(float(dc.sum() * keep), 1)})
    return {"source": f"{TOOL}: SPA sun position, Perez 1990 sky, physical reflection model, Sandia cell temperature with wind",
            "weather": "The NASA POWER typical years in public/data/cities", "module": "LONGi LR5-72HTH-580M, open rack", "rows": rows}


for name, data in (("sun-spa", sun()), ("pvlib-yield", yields())):
    (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print(name, len(data["rows"]), "rows")
