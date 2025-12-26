
import React, { useEffect, useRef } from 'react';
import { Waypoint } from '../types';

declare const L: any; // Leaflet global

interface MapDisplayProps {
  waypoints: Waypoint[];
  currentLocation?: { latitude: number; longitude: number };
}

export const MapDisplay: React.FC<MapDisplayProps> = ({ waypoints, currentLocation }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const vehicleMarkerRef = useRef<any>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize map if not exists
    if (!mapRef.current) {
      const initialLat = currentLocation?.latitude || -1.286389;
      const initialLng = currentLocation?.longitude || 36.817223;

      mapRef.current = L.map(mapContainerRef.current).setView([initialLat, initialLng], 14);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(mapRef.current);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update Waypoints
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const polylineCoords: [number, number][] = [];

    waypoints.forEach(wp => {
      const marker = L.marker([wp.lat, wp.lng], {
        icon: L.divIcon({
          className: 'custom-div-icon',
          html: `<div class="w-4 h-4 bg-green-500 border-2 border-white rounded-full shadow-lg"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        })
      }).addTo(mapRef.current).bindPopup(`<b>${wp.name}</b><br/>Matatu Stop`);
      
      markersRef.current.push(marker);
      polylineCoords.push([wp.lat, wp.lng]);
    });

    // Draw route line
    if (polylineCoords.length > 1) {
      const polyline = L.polyline(polylineCoords, { color: '#16a34a', weight: 4, opacity: 0.7 }).addTo(mapRef.current);
      markersRef.current.push(polyline);
      mapRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50] });
    }

    // Vehicle Marker (Mock Live Movement)
    if (waypoints.length > 0 && !vehicleMarkerRef.current) {
      vehicleMarkerRef.current = L.marker([waypoints[0].lat, waypoints[0].lng], {
        icon: L.divIcon({
          className: 'vehicle-icon',
          html: `<div class="w-6 h-6 bg-blue-600 border-2 border-white rounded-full flex items-center justify-center shadow-xl animate-bounce">
                  <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4h12l1 5v7H3V9l1-5z"/></svg>
                 </div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        })
      }).addTo(mapRef.current);
    }
  }, [waypoints]);

  // Update Current Location
  useEffect(() => {
    if (mapRef.current && currentLocation) {
      L.circle([currentLocation.latitude, currentLocation.longitude], {
        radius: 100,
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.2
      }).addTo(mapRef.current);
      mapRef.current.panTo([currentLocation.latitude, currentLocation.longitude]);
    }
  }, [currentLocation]);

  return (
    <div className="w-full h-full relative group shadow-inner border border-gray-100 rounded-3xl overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur p-2 rounded-lg shadow-sm text-[10px] text-gray-500 z-10">
        Live Traffic Data • Real Locations
      </div>
    </div>
  );
};
