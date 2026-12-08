import { useEffect, useState, useRef } from "react";
import { fetchWeather, fetchCoordinates } from "./services/weather";
import {
  getWeatherDetails, getWMOInfo, getDayName
} from "./utils/weatherHelpers";
import { Search, MapPin, Star, ArrowLeft, X, GripVertical } from "lucide-react";

const HOME_BG_CLASS = "bg-gradient-to-br from-slate-800 via-indigo-900 to-slate-900";
const HOME_THEME_COLOR = "#1e293b";

// --- FAVORİ KARTI BİLEŞENİ ---
function FavoriteCard({
  city, index, onClick, onRemove,
  onDragStart, onDragEnter, onDragEnd,
  onTouchStart, onTouchMove, onTouchEnd
}) {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchCoordinates(city).then(locData => {
      if (locData && mounted) {
        fetchWeather(locData.latitude, locData.longitude).then(data => {
          if (data && mounted) setWeather(data);
        });
      }
    });
    return () => { mounted = false; };
  }, [city]);

  if (!weather) {
    return (
      <div className="w-full h-[92px] bg-black/20 backdrop-blur-xl border border-white/15 rounded-[1.5rem] p-5 mb-3 flex items-center justify-center text-white/60 animate-pulse shadow-sm">
        <span className="font-semibold text-[15px] tracking-wide text-center">{city} Yükleniyor...</span>
      </div>
    );
  }

  const currentTemp = Math.round(weather.current.temperature_2m);
  const wmo = getWMOInfo(weather.current.weather_code, weather.current.is_day);
  const WeatherIcon = wmo.Icon;

  return (
    <div
      className="fav-card relative w-full mb-3 group"
      data-index={index}
      draggable
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
    >
      <button
        onClick={() => onClick(city)}
        className="w-full bg-black/20 backdrop-blur-xl border border-white/15 rounded-[1.5rem] p-4 pl-2 flex items-center justify-between shadow-lg hover:bg-black/30 transition-all text-left active:scale-[0.98]"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0 pr-3">
          <div
            className="p-3 -ml-1 touch-none cursor-grab active:cursor-grabbing"
            onTouchStart={(e) => { e.stopPropagation(); onTouchStart(e, index); }}
            onTouchMove={(e) => { e.stopPropagation(); onTouchMove(e); }}
            onTouchEnd={(e) => { e.stopPropagation(); onTouchEnd(e); }}
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical size={22} className="text-white/35 shrink-0 hover:text-white/70 transition-colors" />
          </div>

          <div className="min-w-0">
            <div className="text-white text-[17px] font-bold drop-shadow-md tracking-wide leading-snug truncate">{city}</div>
            <div className="text-white/80 text-[13px] font-semibold mt-0.5 drop-shadow-sm truncate">{wmo.label}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 pr-9 shrink-0">
          <WeatherIcon size={34} strokeWidth={2} className={`drop-shadow-lg ${wmo.color}`} />
          <span className="text-white text-[2.25rem] font-light drop-shadow-md">{currentTemp}°</span>
        </div>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onRemove(city); }}
        aria-label={`${city} favorilerden kaldır`}
        className="absolute top-1/2 -translate-y-1/2 right-3 p-2 text-white/45 hover:text-red-300 transition-colors z-10 active:scale-90"
      >
        <X size={20} strokeWidth={2.5} />
      </button>
    </div>
  );
}

// --- ANA UYGULAMA ---
function App() {
  const getSavedState = () => {
    try {
      const raw = localStorage.getItem("skymood_last_state");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const savedInitial = getSavedState();

  const [currentScreen, setCurrentScreen] = useState(savedInitial?.screen || "home");
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(savedInitial?.screen === "details");
  const [searchTerm, setSearchTerm] = useState("");
  const [displayTitle, setDisplayTitle] = useState(savedInitial?.city || "İstanbul");
  const [isUserLocation, setIsUserLocation] = useState(Boolean(savedInitial?.isUserLocation));
  const [lastCoords, setLastCoords] = useState(savedInitial?.coords || null);
  const [searchError, setSearchError] = useState("");

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem("skymood_favorites_v2");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const dragItem = useRef(null);
  const dragOverItem = useRef(null);

  useEffect(() => {
    localStorage.setItem("skymood_favorites_v2", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const stateToSave = {
      screen: currentScreen,
      city: displayTitle,
      isUserLocation,
      coords: lastCoords
    };
    localStorage.setItem("skymood_last_state", JSON.stringify(stateToSave));
  }, [currentScreen, displayTitle, isUserLocation, lastCoords]);

  useEffect(() => {
    if (savedInitial?.screen === "details") {
      if (savedInitial.isUserLocation && savedInitial.coords) {
        loadByCoords(savedInitial.coords.lat, savedInitial.coords.lon, savedInitial.city);
      } else if (savedInitial.city) {
        getWeatherData(savedInitial.city, false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadByCoords = async (lat, lon, fallbackTitle = "Bulunduğunuz Konum") => {
    setLoading(true);
    setCurrentScreen("details");
    setIsUserLocation(true);
    setLastCoords({ lat, lon });

    const data = await fetchWeather(lat, lon);
    if (data) {
      setWeatherData(data);
      setDisplayTitle(fallbackTitle);
    } else {
      setCurrentScreen("home");
      setSearchError("Hava durumu verisine ulaşılamadı. Lütfen tekrar deneyin.");
    }
    setLoading(false);
  };

  const getWeatherData = async (city, isInitial = false) => {
    if (!city || !city.trim()) return;

    setLoading(true);
    setIsUserLocation(false);
    setLastCoords(null);
    setSearchError("");

    if (!isInitial) setCurrentScreen("details");

    const locationData = await fetchCoordinates(city);
    if (locationData) {
      const data = await fetchWeather(locationData.latitude, locationData.longitude);
      if (data) {
        setWeatherData(data);
        setDisplayTitle(locationData.name);
      } else {
        if (!isInitial) {
          setCurrentScreen("home");
          setSearchError("Hava durumu verisine ulaşılamadı. Lütfen tekrar deneyin.");
        }
      }
    } else {
      if (!isInitial) {
        setCurrentScreen("home");
        setSearchError(`"${city}" adında bir konum bulunamadı. Lütfen yazımı kontrol edin.`);
      }
    }
    setLoading(false);
  };

  const handleGetLocation = () => {
    if ("geolocation" in navigator) {
      setLoading(true);
      setCurrentScreen("details");
      setIsUserLocation(true);
      setSearchError("");

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLastCoords({ lat: latitude, lon: longitude });
          const data = await fetchWeather(latitude, longitude);
          setWeatherData(data);

          try {
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=tr`
            );
            const geoData = await geoRes.json();
            const addr = geoData.address || {};

            const province = addr.province || addr.city || addr.state || "";
            const district = addr.town || addr.county || addr.city_district || addr.suburb || "";

            let locationName = "";
            if (district && province && district !== province) {
              locationName = `${district}, ${province}`;
            } else if (district || province) {
              locationName = district || province;
            } else {
              locationName = "Bilinmeyen Konum";
            }

            setDisplayTitle(locationName);
          } catch {
            setDisplayTitle("Bulunduğunuz Konum");
          }

          setLoading(false);
        },
        () => {
          setLoading(false);
          setCurrentScreen("home");
          setSearchError("Konum izni alınamadı veya konum bulunamadı.");
        }
      );
    } else {
      setSearchError("Cihazınız konum özelliğini desteklemiyor.");
    }
  };

  const handleSearch = (e) => {
    if (e.key === "Enter" && searchTerm.trim() !== "") {
      getWeatherData(searchTerm);
      setSearchTerm("");
    }
  };

  const toggleFavorite = () => {
    if (favorites.includes(displayTitle)) {
      setFavorites(favorites.filter(f => f !== displayTitle));
    } else {
      setFavorites([...favorites, displayTitle]);
    }
  };

  const removeFavorite = (cityToRemove) => {
    setFavorites(favorites.filter(f => f !== cityToRemove));
  };

  const handleDragStart = (e, position) => { dragItem.current = position; };
  const handleDragEnter = (e, position) => { dragOverItem.current = position; };
  const handleDrop = () => {
    if (dragItem.current !== null && dragOverItem.current !== null) {
      const copyListItems = [...favorites];
      const dragItemContent = copyListItems[dragItem.current];
      copyListItems.splice(dragItem.current, 1);
      copyListItems.splice(dragOverItem.current, 0, dragItemContent);
      dragItem.current = null;
      dragOverItem.current = null;
      setFavorites(copyListItems);
    }
  };

  const handleTouchStart = (e, index) => { dragItem.current = index; };
  const handleTouchMove = (e) => {
    if (dragItem.current === null) return;
    const touchLocation = e.targetTouches[0];
    const element = document.elementFromPoint(touchLocation.clientX, touchLocation.clientY);
    if (!element) return;
    const card = element.closest(".fav-card");
    if (card) {
      const targetIndex = parseInt(card.getAttribute("data-index"), 10);
      if (!isNaN(targetIndex) && targetIndex !== dragItem.current) {
        const copyListItems = [...favorites];
        const dragItemContent = copyListItems[dragItem.current];
        copyListItems.splice(dragItem.current, 1);
        copyListItems.splice(targetIndex, 0, dragItemContent);
        dragItem.current = targetIndex;
        setFavorites(copyListItems);
      }
    }
  };
  const handleTouchEnd = () => { dragItem.current = null; };

  const { current, daily, hourly } = weatherData || {};
  const details = weatherData ? getWeatherDetails(current, daily) : null;

  const bgClass = currentScreen === "home"
    ? HOME_BG_CLASS
    : (details ? details.bgStyle : HOME_BG_CLASS);

  const activeThemeColor = currentScreen === "home"
    ? HOME_THEME_COLOR
    : (details ? details.themeColor : HOME_THEME_COLOR);

  useEffect(() => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", activeThemeColor);
    document.documentElement.style.backgroundColor = activeThemeColor;
    document.body.style.backgroundColor = activeThemeColor;
  }, [activeThemeColor]);

  return (
    <div
      className={`min-h-[100dvh] w-full flex flex-col items-center px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] ${bgClass} font-sans overflow-x-hidden transition-colors duration-700`}
    >
      {/* MARKA LOGOSU */}
      <div className="w-full max-w-md flex justify-center mb-5 z-10">
        <button
          onClick={() => setCurrentScreen("home")}
          className="text-white/90 text-[13px] font-black tracking-[0.4em] uppercase drop-shadow-lg hover:text-white transition-colors py-1"
        >
          skymood
        </button>
      </div>

      {/* ANA EKRAN (ARAMA VE FAVORİLER) */}
      {currentScreen === "home" && (
        <div className="w-full max-w-md flex flex-col gap-3">
          <div className="w-full flex gap-3 mb-2">
            <div className="relative flex-1 bg-black/20 backdrop-blur-xl rounded-[1.5rem] shadow-lg border border-white/15 flex items-center px-4 h-[56px] focus-within:bg-black/30 transition-all">
              <input
                type="text"
                placeholder="Şehir veya ilçe arayın..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (searchError) setSearchError("");
                }}
                onKeyDown={handleSearch}
                className="w-full bg-transparent outline-none text-white placeholder-white/60 text-[16px] font-semibold"
              />
              <button
                onClick={() => {
                  if (searchTerm.trim() !== "") getWeatherData(searchTerm);
                  setSearchTerm("");
                }}
                aria-label="Ara"
                className="text-white/85 hover:text-white transition-colors p-1"
              >
                <Search size={22} strokeWidth={2.5} />
              </button>
            </div>
            <button
              onClick={handleGetLocation}
              aria-label="Mevcut konumu bul"
              className="w-[56px] h-[56px] bg-black/20 backdrop-blur-xl rounded-[1.5rem] shadow-lg border border-white/15 flex items-center justify-center text-white/90 hover:bg-black/30 transition-all active:scale-95 shrink-0"
            >
              <MapPin size={24} strokeWidth={2.5} />
            </button>
          </div>

          {searchError && (
            <div className="w-full bg-red-950/45 backdrop-blur-md border border-red-400/35 text-white/95 px-4 py-3 rounded-[1.25rem] text-[14px] font-medium flex items-center text-center shadow-lg">
              <span className="w-full leading-relaxed drop-shadow-sm">{searchError}</span>
            </div>
          )}

          <p className="text-[13px] font-bold tracking-[0.15em] text-white/85 mb-1 uppercase drop-shadow-md px-1 mt-3">
            Favori Konumlar
          </p>

          {favorites.length > 0 ? (
            favorites.map((city, index) => (
              <FavoriteCard
                key={city}
                city={city}
                index={index}
                onClick={getWeatherData}
                onRemove={removeFavorite}
                onDragStart={(e) => handleDragStart(e, index)}
                onDragEnter={(e) => handleDragEnter(e, index)}
                onDragEnd={handleDrop}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              />
            ))
          ) : (
            <div className="text-center bg-black/20 border border-white/15 rounded-[1.5rem] p-9 flex flex-col items-center shadow-inner mt-1">
              <Star size={36} className="mb-3 text-white/35" />
              <p className="text-[15px] text-white/75 font-semibold leading-relaxed">
                Henüz favori şehriniz yok.<br />Yukarıdan arayıp yıldızlayabilirsiniz.
              </p>
            </div>
          )}
        </div>
      )}

      {/* YÜKLENİYOR DURUMU */}
      {currentScreen === "details" && loading && (
        <div className="flex-1 flex items-center justify-center text-white/90 tracking-widest text-[15px] uppercase drop-shadow-md font-bold">
          YÜKLENİYOR...
        </div>
      )}

      {/* HAVA DURUMU DETAY EKRANI */}
      {currentScreen === "details" && !loading && weatherData && details && (
        <div className="w-full max-w-md flex flex-col gap-4">
          <div className="flex justify-between items-center mb-1">
            <button
              onClick={() => setCurrentScreen("home")}
              aria-label="Geri dön"
              className="w-11 h-11 flex items-center justify-center rounded-full bg-black/15 border border-white/15 text-white/90 hover:text-white transition-all active:scale-90"
            >
              <ArrowLeft size={24} strokeWidth={2.5} />
            </button>

            <div className="flex flex-col items-center justify-center flex-1 px-2 min-w-0">
              {isUserLocation && (
                <span className="text-[10px] font-black tracking-[0.25em] text-amber-300 uppercase mb-0.5 drop-shadow-md">
                  Konumunuz
                </span>
              )}
              <span className="text-[15px] font-black tracking-[0.08em] text-white uppercase drop-shadow-lg text-center leading-snug truncate w-full">
                {displayTitle}
              </span>
            </div>

            <button
              onClick={toggleFavorite}
              aria-label="Favorilere ekle veya çıkar"
              className={`w-11 h-11 flex items-center justify-center rounded-full bg-black/15 border border-white/15 transition-all active:scale-90 ${
                favorites.includes(displayTitle) ? "text-amber-300" : "text-white/90 hover:text-white"
              }`}
            >
              <Star
                size={24}
                strokeWidth={2.5}
                className={favorites.includes(displayTitle) ? "fill-amber-300 drop-shadow-md" : ""}
              />
            </button>
          </div>

          {/* ANA KART */}
          <div className="rounded-[2.25rem] bg-black/20 backdrop-blur-3xl shadow-2xl border border-white/15 p-7 flex flex-col items-center text-center">
            <details.Icon size={96} strokeWidth={1.5} className={`mb-2 drop-shadow-2xl ${details.iconColor}`} />
            <h1 className="text-[6rem] sm:text-[6.5rem] leading-none font-light text-white mb-2 tracking-tighter drop-shadow-xl">
              {Math.round(current.temperature_2m)}°
            </h1>
            <p className="text-[23px] text-white font-bold mb-2 drop-shadow-md">{details.condition}</p>

            <p className="text-[15px] text-white font-semibold mb-4 drop-shadow-md">
              Y: {details.todayMax}° <span className="mx-1.5 opacity-45">|</span> D: {details.todayMin}° <span className="mx-1.5 opacity-45">|</span> Hissedilen: {Math.round(current.apparent_temperature)}°
            </p>

            <p className="text-[15px] text-white/95 font-semibold leading-relaxed max-w-[280px] mb-6 drop-shadow-sm">
              {details.comparisonText} <br />
              <span className="text-[13px] text-white/70 font-medium">{details.comparisonDetail}</span>
            </p>

            <div className="flex w-full justify-between gap-2.5 mb-6">
              <div className="flex flex-col items-center bg-black/25 rounded-[1.25rem] py-3.5 w-1/3 border border-white/10 shadow-inner">
                <span className="text-[11px] font-bold tracking-widest text-white/75 uppercase mb-1">Nem</span>
                <span className="text-[16px] font-bold text-white drop-shadow-md">%{current.relative_humidity_2m}</span>
              </div>
              <div className="flex flex-col items-center bg-black/25 rounded-[1.25rem] py-3.5 w-1/3 border border-white/10 shadow-inner">
                <span className="text-[11px] font-bold tracking-widest text-white/75 uppercase mb-1">Rüzgar</span>
                <span className="text-[16px] font-bold text-white drop-shadow-md">
                  {Math.round(current.wind_speed_10m)} <span className="text-[11px]">km/s</span>
                </span>
              </div>
              <div className="flex flex-col items-center bg-black/25 rounded-[1.25rem] py-3.5 w-1/3 border border-white/10 shadow-inner">
                <span className="text-[11px] font-bold tracking-widest text-white/75 uppercase mb-1">Yağış</span>
                <span className="text-[16px] font-bold text-white drop-shadow-md">%{daily.precipitation_probability_max[7] || 0}</span>
              </div>
            </div>

            <div className="w-full flex items-center gap-3.5 bg-black/25 rounded-[1.5rem] p-4 border border-white/10 text-left shadow-inner">
              <details.AdviceIcon size={28} className="text-white/95 shrink-0 drop-shadow-lg" />
              <p className="text-[14px] text-white font-semibold leading-relaxed drop-shadow-sm">{details.advice}</p>
            </div>
          </div>

          {/* SAATLİK TAHMİN */}
          <div className="rounded-[2rem] bg-black/20 backdrop-blur-2xl border border-white/15 p-5 flex flex-col shadow-xl">
            <p className="text-[12px] font-bold tracking-[0.15em] text-white/90 mb-3 uppercase drop-shadow-md px-1">
              Saatlik Tahmin
            </p>

            <div className="flex overflow-x-auto pb-1 gap-2.5 hide-scrollbar">
              {hourly.time
                .slice(
                  hourly.time.findIndex(time => new Date(time) >= new Date()),
                  hourly.time.findIndex(time => new Date(time) >= new Date()) + 24
                )
                .map((time, index) => {
                  const currentHourIndex = hourly.time.findIndex(t => new Date(t) >= new Date());
                  const hourPrecip = hourly.precipitation_probability[currentHourIndex + index];
                  const hourWmo = getWMOInfo(
                    hourly.weather_code[currentHourIndex + index],
                    hourly.is_day[currentHourIndex + index]
                  );
                  const isRainOrSnow = /Yağmur|Sağanak|Kar|Çiseleyen/i.test(hourWmo.label);

                  return (
                    <div
                      key={index}
                      className="flex flex-col items-center justify-between bg-black/25 border border-white/10 rounded-[1.25rem] min-w-[76px] py-3.5 shadow-inner"
                    >
                      <span className="text-[14px] font-bold text-white mb-2.5 drop-shadow-sm">
                        {new Date(time).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <hourWmo.Icon size={28} strokeWidth={2} className={`mb-1 drop-shadow-lg ${hourWmo.color}`} />
                      <div className="h-4 mb-1">
                        {isRainOrSnow && hourPrecip >= 10 && (
                          <span className="text-[11px] font-bold text-sky-200 drop-shadow-md">%{hourPrecip}</span>
                        )}
                      </div>
                      <span className="text-[18px] font-bold text-white drop-shadow-lg">
                        {Math.round(hourly.temperature_2m[currentHourIndex + index])}°
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* 7 GÜNLÜK TAHMİN */}
          <div className="rounded-[2rem] bg-black/20 backdrop-blur-2xl border border-white/15 p-5 flex flex-col shadow-xl">
            <p className="text-[12px] font-bold tracking-[0.15em] text-white/90 mb-3 uppercase drop-shadow-md px-1">
              7 Günlük Tahmin
            </p>

            <div className="flex flex-col gap-2">
              {daily.time.slice(7, 14).map((time, index) => {
                const dayWmo = getWMOInfo(daily.weather_code[7 + index], 1);
                const dayPrecip = daily.precipitation_probability_max[7 + index];
                const isRainOrSnow = /Yağmur|Sağanak|Kar|Çiseleyen/i.test(dayWmo.label);

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-black/25 border border-white/10 rounded-[1.25rem] px-4 py-3.5 shadow-inner"
                  >
                    <span className="text-[15px] font-bold text-white w-1/3 drop-shadow-md">
                      {getDayName(time, index === 0)}
                    </span>
                    <div className="w-1/3 flex flex-col items-center justify-center">
                      <dayWmo.Icon size={26} strokeWidth={2} className={`drop-shadow-lg ${dayWmo.color}`} />
                      {isRainOrSnow && dayPrecip >= 10 && (
                        <span className="text-[11px] font-bold text-sky-200 mt-1 drop-shadow-md">%{dayPrecip}</span>
                      )}
                    </div>
                    <span className="text-[17px] font-bold text-white w-1/3 text-right drop-shadow-lg">
                      {Math.round(daily.temperature_2m_max[7 + index])}°{" "}
                      <span className="text-white/65 font-semibold">/ {Math.round(daily.temperature_2m_min[7 + index])}°</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;