"use client";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { GeoJsonObject } from "geojson";
import { Expand, Layers, MapPin, WifiOff } from "lucide-react";
import geometry from "./bolivia.geojson.json";
import { validPoint } from "./model";

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
};
type Props = {
  points: MapPoint[];
  selected?: string;
  department?: string;
  onSelect?: (id: string) => void;
  onDepartment?: (name: string) => void;
  onPoint?: (lat: number, lng: number) => void;
  compact?: boolean;
};
export default function GeographyMap(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    map = useRef<Leaflet.Map | null>(null),
    lib = useRef<typeof Leaflet | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null),
    departments = useRef<Leaflet.GeoJSON | null>(null),
    tiles = useRef<Leaflet.TileLayer | null>(null);
  const handlers = useRef(props);
  handlers.current = props;
  const [ready, setReady] = useState(false),
    [streets, setStreets] = useState(false),
    [tileError, setTileError] = useState(false),
    [local, setLocal] = useState(true);
  const lastFocus = useRef("");
  useEffect(() => {
    let closed = false,
      instance: Leaflet.Map | undefined,
      observer: ResizeObserver | undefined;
    setLocal(window.location.protocol === "file:");
    void import("leaflet")
      .then((L) => {
        if (closed || !host.current) return;
        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        lib.current = L;
        instance = L.map(host.current, {
          zoomControl: false,
          scrollWheelZoom: false,
          zoomAnimation: !reduced,
          fadeAnimation: !reduced,
          minZoom: 4,
          maxZoom: 19,
          maxBounds: [
            [-28, -76],
            [-3, -50],
          ],
          attributionControl: true,
        });
        map.current = instance;
        instance.fitBounds(
          [
            [-23.1, -69.8],
            [-9.5, -57.2],
          ],
          { padding: [20, 20] },
        );
        L.control
          .zoom({
            position: "bottomleft",
            zoomInTitle: "Acercar",
            zoomOutTitle: "Alejar",
          })
          .addTo(instance);
        instance.attributionControl.setPrefix(
          '<a href="https://leafletjs.com">Leaflet</a>',
        );
        instance.attributionControl.addAttribution(
          '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
        );
        departments.current = L.geoJSON(geometry as GeoJsonObject, {
          style: {
            color: "#759dc7",
            weight: 1.2,
            fillColor: "#dce9f6",
            fillOpacity: 0.9,
          },
          onEachFeature(feature, shape) {
            const label = document.createElement("span");
            label.textContent = feature.properties.name;
            shape.bindTooltip(label, {
              sticky: true,
              className: "church-map-tooltip",
            });
            shape.on("click", () => {
              if (!handlers.current.onPoint)
                handlers.current.onDepartment?.(feature.properties.name);
            });
          },
        }).addTo(instance);
        layer.current = L.layerGroup().addTo(instance);
        instance.on("click", (event: Leaflet.LeafletMouseEvent) => {
          if (
            handlers.current.onPoint &&
            validPoint(event.latlng.lat, event.latlng.lng)
          )
            handlers.current.onPoint(event.latlng.lat, event.latlng.lng);
        });
        if (typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(() =>
            instance?.invalidateSize({ animate: false }),
          );
          observer.observe(host.current);
        }
        setReady(true);
      })
      .catch(() => setReady(false));
    return () => {
      closed = true;
      observer?.disconnect();
      instance?.remove();
      map.current = null;
      layer.current = null;
      lib.current = null;
      departments.current = null;
      tiles.current = null;
    };
  }, []);
  useEffect(() => {
    const L = lib.current,
      m = map.current,
      group = layer.current;
    if (!ready || !L || !m || !group) return;
    group.clearLayers();
    for (const point of props.points) {
      if (!validPoint(point.latitude, point.longitude)) continue;
      const active = point.id === props.selected;
      const marker = L.circleMarker([point.latitude, point.longitude], {
        radius: active ? 10 : 7,
        color: active ? "#fff" : "#143f75",
        weight: active ? 3 : 2,
        fillColor: active ? "#e9b957" : "#2b67a9",
        fillOpacity: 1,
      });
      const label = document.createElement("span");
      label.textContent = point.name;
      marker.bindTooltip(label, {
        direction: "top",
        className: "church-map-tooltip",
      });
      marker.on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        handlers.current.onSelect?.(point.id);
      });
      marker.addTo(group);
    }
    const selected = props.points.find((p) => p.id === props.selected);
    const focus = selected
      ? selected.id + ":" + selected.latitude + ":" + selected.longitude
      : "";
    if (selected && focus !== lastFocus.current) {
      m.setView(
        [selected.latitude, selected.longitude],
        tiles.current ? 14 : 8,
        { animate: false },
      );
      lastFocus.current = focus;
    }
  }, [ready, props.points, props.selected]);
  useEffect(() => {
    departments.current?.eachLayer((shape) => {
      const feature = (
        shape as Leaflet.Polygon & {
          feature?: { properties: { name: string } };
        }
      ).feature;
      const active = feature?.properties.name === props.department;
      (shape as Leaflet.Path).setStyle({
        fillColor: active ? "#9fbedf" : "#dce9f6",
        fillOpacity: streets ? (active ? 0.08 : 0) : active ? 0.98 : 0.85,
        color: active ? "#3f6b9e" : "#93b1cf",
        weight: active ? 2 : 1.1,
      });
    });
  }, [ready, props.department, streets]);
  function reset() {
    map.current?.fitBounds(
      [
        [-23.1, -69.8],
        [-9.5, -57.2],
      ],
      { padding: [20, 20], animate: false },
    );
    lastFocus.current = "";
  }
  function toggleStreets() {
    const L = lib.current,
      m = map.current;
    if (!L || !m || local) return;
    if (tiles.current) {
      m.removeLayer(tiles.current);
      tiles.current = null;
      setStreets(false);
      setTileError(false);
      return;
    }
    const tile = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      keepBuffer: 1,
      updateWhenIdle: true,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    tile.on("tileerror", () => setTileError(true));
    tile.addTo(m);
    tiles.current = tile;
    setStreets(true);
    const selected = props.points.find((p) => p.id === props.selected);
    if (selected)
      m.setView([selected.latitude, selected.longitude], 14, {
        animate: false,
      });
  }
  return (
    <div
      className={
        "church-map-shell" +
        (props.compact ? " is-compact" : "") +
        (props.onPoint ? " is-editor" : "")
      }
    >
      <div
        ref={host}
        className="church-geography"
        role="region"
        aria-label={
          props.onPoint
            ? "Seleccionar ubicación de la iglesia en Bolivia"
            : "Mapa de ubicaciones verificadas de iglesias en Bolivia"
        }
      />
      {!ready && (
        <div className="church-map-loading">
          <MapPin size={25} />
          <span>Preparando mapa de Bolivia…</span>
        </div>
      )}
      <div className="church-map-controls">
        <button onClick={reset} type="button" aria-label="Ver Bolivia completa">
          <Expand size={15} />
          <span>Bolivia</span>
        </button>
        {!local && (
          <button
            type="button"
            onClick={toggleStreets}
            aria-pressed={streets}
            disabled={!ready}
          >
            <Layers size={15} />
            <span>Calles</span>
          </button>
        )}
      </div>
      {!props.points.length && !props.onPoint && (
        <div className="church-map-waiting">
          <span className="church-map-pin">
            <MapPin size={20} />
          </span>
          <div>
            <strong>Ubicaciones por confirmar</strong>
            <p>
              Los puntos aparecerán cuando cada iglesia tenga sus coordenadas
              verificadas.
            </p>
          </div>
        </div>
      )}
      {props.onPoint && (
        <div className="church-map-hint">
          Pulsa el mapa para elegir un punto. Confirma su ubicación antes de
          publicarlo.
        </div>
      )}
      {tileError && (
        <p className="church-tile-error" role="status">
          <WifiOff size={13} />
          Las calles no están disponibles. Puedes seguir usando el mapa y la
          lista.
        </p>
      )}
    </div>
  );
}
