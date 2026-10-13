"use client";

import { useState, type ReactNode } from "react";
import { isRegionValue } from "@/lib/regions";
import { LocationPicker, type LocationValue } from "@/components/ui/LocationPicker";

/**
 * The search form's single "location" field: a whole region or one city.
 * Submits `region` for a whole region, or `cityId` alone for a city.
 */
export function LocationFields({
  cities,
  initialRegion = "",
  initialCityId = "",
  fieldClassName,
  placeholder = "מיקום",
  caret,
}: {
  cities: { id: string; name: string }[];
  initialRegion?: string;
  initialCityId?: string;
  fieldClassName: string;
  placeholder?: string;
  caret?: ReactNode;
}) {
  const initialCity = cities.find((c) => c.id === initialCityId);
  const [location, setLocation] = useState<LocationValue>({
    cityId: initialCity?.id ?? "",
    region: !initialCity && isRegionValue(initialRegion) ? initialRegion : "",
  });

  return (
    <>
      {location.region && <input type="hidden" name="region" value={location.region} />}
      {location.cityId && <input type="hidden" name="cityId" value={location.cityId} />}
      <LocationPicker
        cities={cities}
        value={location}
        onChange={setLocation}
        allowRegion
        placeholder={placeholder}
        clearLabel="כל הארץ"
        fieldName="מיקום"
        fieldClassName={fieldClassName}
        caret={caret}
      />
    </>
  );
}
