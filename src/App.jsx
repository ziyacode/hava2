import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import './App.css'

const API_KEY = '49cb85d9a0c9f6ab209d9addb7aec597'
const DEFAULT_LOCATION = {
  city: 'Baku',
  country: 'AZ',
  lat: 40.4093,
  lon: 49.8671,
}
const REFRESH_INTERVAL = 10 * 60 * 1000

const weatherThemes = {
  Clear: 'sunny',
  Clouds: 'cloudy',
  Rain: 'rainy',
  Drizzle: 'rainy',
  Thunderstorm: 'stormy',
  Snow: 'snowy',
  Mist: 'foggy',
  Smoke: 'foggy',
  Haze: 'foggy',
  Dust: 'foggy',
  Fog: 'foggy',
  Sand: 'foggy',
  Ash: 'foggy',
  Squall: 'stormy',
  Tornado: 'stormy',
}

function formatTemp(value) {
  return `${Math.round(value)}°`
}

function formatClock(value) {
  return new Date(value).toLocaleTimeString('az-AZ', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDay(value) {
  return new Date(value).toLocaleDateString('az-AZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function formatTime(unixTime) {
  if (!unixTime) return ''
  return new Date(unixTime * 1000).toLocaleTimeString('az-AZ', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatWeekday(value) {
  return new Date(value).toLocaleDateString('az-AZ', {
    weekday: 'long',
  })
}

function formatUpdatedAt(value) {
  if (!value) {
    return ''
  }

  return new Date(value).toLocaleTimeString('az-AZ', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

async function getJson(url, errorMessage) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(errorMessage)
  }

  return response.json()
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng)
    },
  })

  return null
}

function RecenterMap({ center }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, 6, { animate: true })
  }, [center, map])

  return null
}

function App() {
  const [query, setQuery] = useState(DEFAULT_LOCATION.city)
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mapCenter, setMapCenter] = useState([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lon])
  const [selectedPoint, setSelectedPoint] = useState([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lon])
  const [activeLocation, setActiveLocation] = useState(DEFAULT_LOCATION)
  const [lastUpdated, setLastUpdated] = useState('')

  async function loadForecastByCoords(location) {
    const weatherData = await getJson(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${location.lat}&lon=${location.lon}&appid=${API_KEY}&units=metric&lang=az`,
      'Bu nöqtə üçün hava məlumatı alınmadı.',
    )

    setForecast(weatherData)
    setActiveLocation(location)
    setMapCenter([location.lat, location.lon])
    setSelectedPoint([location.lat, location.lon])
    setQuery(location.city ?? weatherData.city.name)
    setLastUpdated(new Date().toISOString())
  }

  async function searchCity(cityName) {
    const city = cityName.trim()

    if (!city) {
      setError('Zəhmət olmasa şəhər adını daxil edin.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const [match] = await getJson(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`,
        'Şəhər axtarışı alınmadı.',
      )

      if (!match) {
        throw new Error('Şəhər tapılmadı.')
      }

      await loadForecastByCoords({
        city: match.name,
        country: match.country,
        lat: match.lat,
        lon: match.lon,
      })
    } catch (fetchError) {
      setForecast(null)
      setError(fetchError.message)
    } finally {
      setLoading(false)
    }
  }

  async function searchByMap(latlng) {
    setLoading(true)
    setError('')

    try {
      const [match] = await getJson(
        `https://api.openweathermap.org/geo/1.0/reverse?lat=${latlng.lat}&lon=${latlng.lng}&limit=1&appid=${API_KEY}`,
        'Xəritə nöqtəsi üçün ünvan tapılmadı.',
      )

      const location = {
        city: match?.name ?? 'Seçilən nöqtə',
        country: match?.country ?? '',
        lat: latlng.lat,
        lon: latlng.lng,
      }

      await loadForecastByCoords(location)
    } catch (fetchError) {
      setError(fetchError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    searchCity(DEFAULT_LOCATION.city)
  }, [])

  useEffect(() => {
    if (!activeLocation) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      loadForecastByCoords(activeLocation).catch(() => {})
    }, REFRESH_INTERVAL)

    return () => window.clearInterval(intervalId)
  }, [activeLocation])

  const current = forecast?.list?.[0]
  const upcoming = forecast?.list?.slice(1, 6) ?? []
  const dailyForecast = forecast?.list?.filter(item => item.dt_txt.includes('12:00:00')) ?? []
  const themeClass = weatherThemes[current?.weather?.[0]?.main] ?? 'sunny'
  const locationLabel = forecast ? `${forecast.city.name}, ${forecast.city.country}` : 'Canlı hava paneli'
  const heroMetrics = current
    ? [
        { label: 'Rütubət', value: `${current.main.humidity}%` },
        { label: 'Külək', value: `${Math.round(current.wind.speed)} m/s` },
        { label: 'Görünmə', value: `${Math.round((current.visibility ?? 0) / 1000)} km` },
      ]
    : []

  return (
    <main className={`app-shell ${themeClass}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grid-glow" />

      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">Canlı hava proqnozu</span>
          <h1>Şəhəri yaz, xəritədə seç, havanı zövqlə izləmə.</h1>
          <p className="lead">
            Daha təmiz vizual quruluş, daha sürətli baxış və seçdiyin nöqtə üçün
            anında yenilənən hava mənzərəsi.
          </p>

          {current ? (
            <div className="hero-band glass">
              <div>
                <span className="meta">Aktiv məkan</span>
                <strong>{locationLabel}</strong>
              </div>
              <div>
                <span className="meta">Son yenilənmə</span>
                <strong>{formatUpdatedAt(lastUpdated)}</strong>
              </div>
              <div>
                <span className="meta">Durum</span>
                <strong>{current.weather[0].description}</strong>
              </div>
            </div>
          ) : null}
        </div>

        <form
          className="search-card"
          onSubmit={(event) => {
            event.preventDefault()
            searchCity(query)
          }}
        >
          <div className="search-card-head">
            <span className="eyebrow">Axtarış</span>
            <h2>Şəhər və Ölkə axtarışı</h2>
            <p>Şəhər adını və ya ölkə kodunu daxil et (məs: Ankara, TR).</p>
          </div>

          <label className="search-label" htmlFor="city">
            Məkan adı (Şəhər, Ölkə kodu)
          </label>
          <div className="search-row">
            <input
              id="city"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Məsələn: Baku, AZ və ya London, GB"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Yüklənir...' : 'Gətir'}
            </button>
          </div>

          <div className="search-notes">
            <p className="message">Məsləhət: xəritədə klik etməklə də proqnoz ala bilərsən.</p>
            {error ? <p className="message error">{error}</p> : null}
            {!error && loading ? <p className="message">Məlumat yenilənir...</p> : null}
          </div>
        </form>
      </section>

      <section className="weather-grid">
        {current ? (
          <>
            <article className="current-card glass">
              <div className="current-top">
                <div>
                  <p className="meta">Hazırda</p>
                  <h2>{locationLabel}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                <img src={`https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`} alt={current.weather[0].description} style={{ width: '50px', height: '50px', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                <p className="description" style={{ margin: 0, textTransform: 'capitalize' }}>{current.weather[0].description}</p>
              </div>
                </div>
                <div className="temp-wrap">
                  <strong>{formatTemp(current.main.temp)}</strong>
                  <span>Hiss olunur {formatTemp(current.main.feels_like)}</span>
                </div>
              </div>

              <div className="current-details">
                <div>
                  <span>Külək</span>
                  <strong>{Math.round(current.wind.speed)} m/s</strong>
                </div>
                <div>
                  <span>Rütubət</span>
                  <strong>{current.main.humidity}%</strong>
                </div>
                <div>
                  <span>Təzyiq</span>
                  <strong>{current.main.pressure} hPa</strong>
                </div>
                <div>
                  <span>Görünmə</span>
                  <strong>{Math.round((current.visibility ?? 0) / 1000)} km</strong>
                </div>
            <div>
              <span>Günçıxış</span>
              <strong>{formatTime(forecast.city.sunrise)}</strong>
            </div>
            <div>
              <span>Günbatış</span>
              <strong>{formatTime(forecast.city.sunset)}</strong>
            </div>
              </div>
            </article>

            <article className="forecast-card glass">
              <div className="section-head">
                <div>
                  <p className="meta">Yaxın saatlar</p>
                  <h3>3 saatlıq proqnoz</h3>
                </div>
              </div>

              <div className="forecast-list">
                {upcoming.map((item) => (
              <div className="forecast-item" key={item.dt} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <span>{formatClock(item.dt_txt)}</span>
                <img src={`https://openweathermap.org/img/wn/${item.weather[0].icon}.png`} alt="icon" style={{ width: '40px' }} />
                    <strong>{formatTemp(item.main.temp)}</strong>
                    <p>{item.weather[0].main}</p>
                  </div>
                ))}
              </div>
            </article>

        <article className="forecast-card glass">
          <div className="section-head">
            <div>
              <p className="meta">Gələcək günlər</p>
              <h3>Həftəlik proqnoz (5 gün)</h3>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            {dailyForecast.map((item) => (
              <div key={item.dt} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ flex: 1, fontWeight: '500', textTransform: 'capitalize' }}>{formatWeekday(item.dt_txt)}</span>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <img src={`https://openweathermap.org/img/wn/${item.weather[0].icon}.png`} alt={item.weather[0].main} style={{ width: '30px' }} />
                  <span style={{ fontSize: '0.9em', opacity: 0.9, textTransform: 'capitalize' }}>{item.weather[0].description}</span>
                </div>
                <strong style={{ flex: 1, textAlign: 'right' }}>{formatTemp(item.main.temp)}</strong>
              </div>
            ))}
          </div>
        </article>

            <article className="highlight-card glass">
              <div className="section-head">
                <div>
                  <p className="meta">Bu gün</p>
                  <h3>{formatDay(current.dt_txt)}</h3>
                </div>
              </div>

              <p className="highlight-text">
                Minimum {formatTemp(current.main.temp_min)}, maksimum{' '}
                {formatTemp(current.main.temp_max)}. Buludluluq dərəcəsi{' '}
                {current.clouds.all}% səviyyəsindədir.
              </p>

              <div className="metrics-strip">
                {heroMetrics.map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>

              <div className="location-copy">
                <span>Koordinatlar</span>
                <strong>
                  {activeLocation.lat.toFixed(3)}, {activeLocation.lon.toFixed(3)}
                </strong>
              </div>
            </article>
          </>
        ) : (
          <section className="empty-state glass">
            <p>Şəhər daxil etdikdən sonra hava məlumatı burada görünəcək.</p>
          </section>
        )}

        <article className="map-card glass">
          <div className="section-head">
            <div>
              <p className="meta">Xəritə seçimi</p>
              <h3>Klik et və uyğun şəhəri gətir</h3>
            </div>
          </div>
          <div className="map-wrap">
            <MapContainer
              center={mapCenter}
              zoom={6}
              scrollWheelZoom
              className="leaflet-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <RecenterMap center={mapCenter} />
              <MapClickHandler onSelect={searchByMap} />
              <CircleMarker center={selectedPoint} pathOptions={{ color: '#f97316' }} radius={10} />
            </MapContainer>
          </div>
          <p className="map-note">
            Xəritə üzərində istənilən nöqtəyə kliklə. Sistem həmin koordinata uyğun
            şəhəri və ölkəni tapıb hava proqnozunu yeniləyəcək.
          </p>
        </article>
      </section>
    </main>
  )
}

export default App
