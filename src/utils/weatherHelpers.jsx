import {
  Sun, Moon, Cloud, CloudRain, Snowflake, CloudLightning,
  CloudFog, Umbrella, CloudSun, CloudMoon, CloudDrizzle, Wind
} from "lucide-react";

export const getWMOInfo = (code, isDay = 1) => {
  const isDayTime = isDay === 1;

  if (code === 0) return { label: "Açık", Icon: isDayTime ? Sun : Moon, color: isDayTime ? "text-amber-300" : "text-blue-200" };
  if (code === 1 || code === 2) return { label: "Parçalı Bulutlu", Icon: isDayTime ? CloudSun : CloudMoon, color: "text-slate-100" };
  if (code === 3) return { label: "Çok Bulutlu", Icon: Cloud, color: "text-slate-200" };
  if (code === 45 || code === 48) return { label: "Sisli", Icon: CloudFog, color: "text-slate-200" };
  if (code >= 51 && code <= 57) return { label: "Çiseleyen Yağmur", Icon: CloudDrizzle, color: "text-sky-200" };
  if (code >= 61 && code <= 67) return { label: "Sağanak Yağış", Icon: CloudRain, color: "text-sky-300" };
  if (code >= 71 && code <= 77) return { label: "Karlı", Icon: Snowflake, color: "text-white" };
  if (code >= 80 && code <= 82) return { label: "Sürekli Yağmur", Icon: CloudRain, color: "text-sky-300" };
  if (code >= 85 && code <= 86) return { label: "Kar Sağanağı", Icon: Snowflake, color: "text-slate-100" };
  if (code >= 95 && code <= 99) return { label: "Fırtına", Icon: CloudLightning, color: "text-amber-300" };

  return { label: "Bilinmeyen", Icon: Cloud, color: "text-slate-200" };
};

export const getDynamicBackground = (code, isDay) => {
  if (isDay === 0) {
    if (code === 0 || code === 1) {
      return { bgClass: "bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950", themeColor: "#312e81" };
    }
    if (code >= 51 && code <= 82) {
      return { bgClass: "bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950", themeColor: "#1e293b" };
    }
    return { bgClass: "bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900", themeColor: "#334155" };
  } else {
    if (code === 0 || code === 1) {
      return { bgClass: "bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600", themeColor: "#0284c7" };
    }
    if (code === 2 || code === 3) {
      return { bgClass: "bg-gradient-to-br from-slate-500 via-blue-600 to-slate-700", themeColor: "#64748b" };
    }
    if (code >= 51 && code <= 82) {
      return { bgClass: "bg-gradient-to-br from-slate-600 via-slate-700 to-blue-800", themeColor: "#475569" };
    }
    if (code >= 71 && code <= 77) {
      return { bgClass: "bg-gradient-to-br from-sky-400 via-slate-500 to-slate-600", themeColor: "#38bdf8" };
    }
    return { bgClass: "bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-800", themeColor: "#2563eb" };
  }
};

export const getWeatherDetails = (current, daily) => {
  if (!current || !daily) return null;

  const currentTemp = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature ?? current.temperature_2m);
  const windSpeed = Math.round(current.wind_speed_10m ?? 0);
  const rainProb = daily.precipitation_probability_max?.[7] ?? 0;

  const wmoInfo = getWMOInfo(current.weather_code, current.is_day);
  const bgData = getDynamicBackground(current.weather_code, current.is_day);

  const yesterdayMin = Math.round(daily.temperature_2m_min[6]);
  const yesterdayMax = Math.round(daily.temperature_2m_max[6]);
  const todayMin = Math.round(daily.temperature_2m_min[7]);
  const todayMax = Math.round(daily.temperature_2m_max[7]);

  const diffYesterday = currentTemp - Math.round((yesterdayMax + yesterdayMin) / 2);
  const formatDiff = (diff) => {
    if (diff > 0) return `${Math.abs(diff)}° daha sıcak`;
    if (diff < 0) return `${Math.abs(diff)}° daha serin`;
    return "hemen hemen aynı";
  };

  const comparisonText = `Düne göre ${formatDiff(diffYesterday)}`;
  const comparisonDetail = `(dün ${yesterdayMin}–${yesterdayMax}°)`;

  // Eski samimi tonu koruyan, hissedilen sıcaklık, rüzgar ve yağışla tutarlı tavsiyeler
  let advice = "";
  let AdviceIcon = Sun;

  const code = current.weather_code;
  const isStorm = code >= 95 && code <= 99;
  const isSnowing = (code >= 71 && code <= 77) || (code >= 85 && code <= 86);
  const isRaining = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
  const isRainLikely = !isRaining && !isSnowing && rainProb >= 50;
  const isWindy = windSpeed >= 25;

  if (isStorm) {
    advice = "Dışarıda fırtına var. Mümkünse kapalı alanlarda kalın, çıkacaksanız tedbirli giyinin.";
    AdviceIcon = CloudLightning;
  } else if (isSnowing) {
    advice = "Dondurucu soğuk ve kar var. Atkı, bere ve eldiven kombini şart.";
    AdviceIcon = Snowflake;
  } else if (isRaining) {
    AdviceIcon = Umbrella;
    if (feelsLike < 10) {
      advice = "Hava soğuk ve yağışlı. Kalın bir kaban giyin ve şemsiyenizi unutmayın.";
    } else if (feelsLike < 20) {
      advice = "Ilık ama yağmurlu. İnce bir ceket ve yağmurluk yeterli olacaktır.";
    } else {
      advice = "Hava sıcak ama yaz yağmuru var. Rahat kıyafetler seçin, şemsiyenizi alın.";
    }
  } else if (feelsLike < 5) {
    AdviceIcon = isWindy ? Wind : Snowflake;
    advice = isWindy
      ? "Hava oldukça soğuk ve rüzgarlı. Kalın kaban, atkı ve berenizi unutmayın."
      : "Hava epey soğuk. Sıcak tutan kalın bir kaban giymeyi ihmal etmeyin.";
  } else if (feelsLike < 12) {
    AdviceIcon = isRainLikely ? Umbrella : (isWindy ? Wind : Cloud);
    if (isRainLikely) {
      advice = "Hava serin ve yağış ihtimali var. Kabanınızı giyin, şemsiyenizi yanınıza alın.";
    } else if (isWindy) {
      advice = "Hava serin ve rüzgarlı. Rüzgar kesen bir mont veya kaban iyi olacaktır.";
    } else {
      advice = "Hava oldukça serin. Dışarı çıkarken kabanınızı yanınıza almayı ihmal etmeyin.";
    }
  } else if (feelsLike < 20) {
    AdviceIcon = isRainLikely ? Umbrella : (isWindy ? Wind : CloudSun);
    if (isRainLikely) {
      advice = "Hava ılık ama gün içinde yağmur geçebilir. İnce bir ceket ve şemsiye yeterli olacaktır.";
    } else if (isWindy) {
      advice = "Hava ılık ama biraz rüzgarlı. İnce bir ceket veya rüzgarlık rahat ettirir.";
    } else {
      advice = "Tam kararında bir hava. İnce bir kazak veya ceket yürüyüş için ideal.";
    }
  } else if (feelsLike < 27) {
    AdviceIcon = isRainLikely ? Umbrella : Sun;
    advice = isRainLikely
      ? "Hava güzel ama kısa süreli yağış olabilir. Rahat giyinin, şemsiyenizi yanınızda bulundurun."
      : "Harika bir hava! Rahat kıyafetler seçin ve dışarının tadını çıkarın.";
  } else {
    AdviceIcon = Sun;
    advice = "Hava oldukça sıcak. İnce giyinin, güneş gözlüğünüzü ve suyunuzu unutmayın.";
  }

  return {
    condition: wmoInfo.label,
    Icon: wmoInfo.Icon,
    iconColor: wmoInfo.color,
    advice,
    AdviceIcon,
    comparisonText,
    comparisonDetail,
    bgStyle: bgData.bgClass,
    themeColor: bgData.themeColor,
    todayMin,
    todayMax
  };
};

export const getDayName = (dateString, isToday) => {
  if (isToday) return "Bugün";
  const date = new Date(dateString);
  return date.toLocaleDateString("tr-TR", { weekday: "long" });
};

export const getHourlySummary = (nextHours) => {
  const rainHours = nextHours.slice(0, 12).filter(h => h.wmo.label.includes("Yağmur") || h.wmo.label.includes("Sağanak"));
  const snowHours = nextHours.slice(0, 12).filter(h => h.wmo.label.includes("Kar"));
  if (snowHours.length > 0) return "Önümüzdeki saatlerde kar yağışı bekleniyor.";
  if (rainHours.length > 2) return "Önümüzdeki saatlerde yağmur bekleniyor.";
  if (rainHours.length > 0) return "Yakın saatlerde kısa süreli yağış geçişleri olabilir.";
  const temps = nextHours.slice(0, 12).map(h => h.temp);
  const tempDiff = temps[11] - temps[0];
  if (tempDiff < -3) return "İlerleyen saatlerde giderek soğuyacak.";
  if (tempDiff > 3) return "Önümüzdeki saatlerde hava ısınacak.";
  return "Belirgin bir değişiklik beklenmiyor.";
};

export const getDailySummary = (nextDays) => {
  const rainDays = nextDays.filter(d => d.wmo.label.includes("Yağmur") || d.wmo.label.includes("Sağanak"));
  const snowDays = nextDays.filter(d => d.wmo.label.includes("Kar"));
  const firstDayTemp = nextDays[0].maxTemp;
  const lastDayTemp = nextDays[nextDays.length - 1].maxTemp;
  const tempTrend = lastDayTemp - firstDayTemp > 2 ? "günler ısınacak" : (lastDayTemp - firstDayTemp < -2 ? "sıcaklıklar düşecek" : "sıcaklıklar normallerinde");

  if (snowDays.length > 0) return `Önümüzdeki günlerde kar yağışı var, ${tempTrend}.`;
  if (rainDays.length > 3) return `Hafta boyunca çoğunlukla yağışlı, ${tempTrend}.`;
  if (rainDays.length > 0) return `Hafta içinde birkaç gün yağışlı, ${tempTrend}.`;
  return `Önümüzdeki günlerde yağış beklenmiyor, ${tempTrend}.`;
};