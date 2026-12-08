export interface City {
  name: string
  lat: number
  lng: number
}

export const CITIES: City[] = [
  { name: 'Bangalore', lat: 12.9716, lng: 77.5946 },
  { name: 'Mysore', lat: 12.2958, lng: 76.6394 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Mangalore', lat: 12.9141, lng: 74.856 },
]

export function findCity(name: string | null): City | undefined {
  return CITIES.find((c) => c.name === name)
}
