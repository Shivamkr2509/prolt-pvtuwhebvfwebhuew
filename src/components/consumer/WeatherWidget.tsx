import { Card, CardContent } from "@/components/ui/card";
import { Cloud, Sun, Droplets, MapPin, CloudRain, CloudSun, Clock } from "lucide-react";

interface WeatherWidgetProps {
  location?: string;
  state?: string;
}

// Timezone mapping based on Indian states
const getTimezoneForState = (state: string): string => {
  // All of India uses IST, but we can show it clearly
  return "IST (UTC +5:30)";
};

// 7-day forecast data
const forecast7Days = [
  { day: 'Mon', date: '20', temp: { min: 17, max: 27 }, icon: 'sun' },
  { day: 'Tue', date: '21', temp: { min: 18, max: 28 }, icon: 'cloud-sun' },
  { day: 'Wed', date: '22', temp: { min: 16, max: 26 }, icon: 'cloud-rain' },
  { day: 'Thu', date: '23', temp: { min: 15, max: 25 }, icon: 'sun' },
  { day: 'Fri', date: '24', temp: { min: 17, max: 28 }, icon: 'sun' },
  { day: 'Sat', date: '25', temp: { min: 18, max: 29 }, icon: 'cloud' },
  { day: 'Sun', date: '26', temp: { min: 17, max: 27 }, icon: 'cloud-sun' },
];

const getWeatherIcon = (iconType: string, className: string = "w-3 h-3") => {
  switch (iconType) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'cloud':
      return <Cloud className={`${className} text-muted-foreground`} />;
    case 'cloud-rain':
      return <CloudRain className={`${className} text-blue-500`} />;
    case 'cloud-sun':
      return <CloudSun className={`${className} text-amber-400`} />;
    default:
      return <Sun className={`${className} text-amber-500`} />;
  }
};

export function WeatherWidget({ 
  location = "Pune", 
  state = "Maharashtra" 
}: WeatherWidgetProps) {
  // Static weather data - can be replaced with API data later
  const weatherData = {
    weather: "Cloudy~Few Clouds",
    sunshine: "06:06~17:34",
    tempRange: "17°C~28°C",
    humidity: "70.3%",
    latitude: "18.5204",
    longitude: "73.8567",
    timezone: getTimezoneForState(state),
    lastUpdated: "17-01-2026 14:30"
  };

  return (
    <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
      <CardContent className="p-4">
        {/* Location Header with Timezone */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="font-semibold text-foreground">{location}, {state}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{weatherData.timezone}</span>
          </div>
        </div>

        {/* Weather Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {/* Weather */}
          <div className="flex items-start gap-2">
            <Cloud className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Weather</p>
              <p className="text-foreground font-medium text-xs">{weatherData.weather}</p>
            </div>
          </div>

          {/* Sunshine */}
          <div className="flex items-start gap-2">
            <Sun className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Sunshine</p>
              <p className="text-foreground font-medium text-xs">{weatherData.sunshine}</p>
            </div>
          </div>

          {/* Temperature */}
          <div className="flex items-start gap-2">
            <div className="w-4 h-4 flex items-center justify-center text-orange-500 mt-0.5 shrink-0">
              <span className="text-xs font-bold">°C</span>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Temp</p>
              <p className="text-foreground font-medium text-xs">{weatherData.tempRange}</p>
            </div>
          </div>

          {/* Humidity */}
          <div className="flex items-start gap-2">
            <Droplets className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Humidity</p>
              <p className="text-foreground font-medium text-xs">{weatherData.humidity}</p>
            </div>
          </div>
        </div>

        {/* 7-Day Forecast */}
        <div className="mt-3 pt-3 border-t border-border/40">
          <p className="text-xs text-muted-foreground mb-2">7-Day Forecast</p>
          <div className="grid grid-cols-7 gap-1">
            {forecast7Days.map((day) => (
              <div key={day.date} className="text-center p-1 rounded hover:bg-muted/50 transition-colors">
                <p className="text-[10px] font-medium text-foreground">{day.day}</p>
                <p className="text-[9px] text-muted-foreground">{day.date}</p>
                <div className="flex justify-center my-1">
                  {getWeatherIcon(day.icon)}
                </div>
                <p className="text-[9px] text-foreground font-medium">{day.temp.max}°</p>
                <p className="text-[8px] text-muted-foreground">{day.temp.min}°</p>
              </div>
            ))}
          </div>
        </div>

        {/* Coordinates */}
        <div className="mt-3 pt-3 border-t border-border/40">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Lat: {weatherData.latitude}° | Lon: {weatherData.longitude}°</span>
          </div>
          <p className="text-xs text-muted-foreground/70 mt-1">
            Updated: {weatherData.lastUpdated}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
