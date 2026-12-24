/** Translation key of the nearest compass direction. */
export const directionKey = azimuthDeg => `form.directions.${(Math.round(azimuthDeg / 45) * 45) % 360}`
