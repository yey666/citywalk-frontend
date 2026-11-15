import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

export default function H5TripPage() {
  const { routeId } = useParams()
  const [route, setRoute] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!routeId) return
    axios.get(`/api/route/${routeId}`)
      .then(res => setRoute(res.data))
      .catch(err => console.error('加载行程失败：', err))
      .finally(() => setLoading(false))
  }, [routeId])

  if (loading) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-stone-50 [color-scheme:light] flex items-center justify-center text-stone-400 text-sm">
        加载中…
      </div>
    )
  }

  if (!route) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-stone-50 [color-scheme:light] flex items-center justify-center text-stone-400 text-sm">
        行程不存在
      </div>
    )
  }

  // 从 tripDataJson 还原城市与景点
  const cities = (() => {
    if (!route.tripDataJson) return []
    try {
      const arr = JSON.parse(route.tripDataJson)
      return Array.isArray(arr) ? arr.filter(n => n.type === 'city') : []
    } catch {
      return []
    }
  })()

  const totalPois = cities.reduce((sum, c) => sum + (c.pois?.length || 0), 0)
  const days = cities.length >= 2 ? `${cities.length}天${cities.length - 1}晚` : cities.length === 1 ? '1天' : ''

  return (
    <div className="max-w-md mx-auto min-h-screen bg-stone-50 pb-20 [color-scheme:light]">
      {/* 吸顶栏 */}
      <div className="sticky top-0 z-10 bg-stone-50/90 backdrop-blur-md border-b border-stone-100 px-5 py-4">
        <h1 className="text-lg font-bold text-stone-900 truncate">{route.title || '未命名行程'}</h1>
        <p className="text-xs text-stone-400 mt-0.5">
          {days && <span>{days} · </span>}
          {cities.length} 座城市 · {totalPois} 个景点
        </p>
      </div>

      {/* 内容 */}
      <div className="px-5 pt-5 space-y-7">
        {cities.length === 0 ? (
          <p className="text-center text-stone-400 text-sm py-16">暂无行程数据</p>
        ) : (
          cities.map((city, ci) => (
            <div key={city.cityId || ci}>
              {/* 城市标题 */}
              <div className="flex items-end gap-2 mb-3">
                <span className="text-2xl font-black text-stone-300 leading-none">{String(ci + 1).padStart(2, '0')}</span>
                <h2 className="text-xl font-bold text-stone-900 leading-none">{city.cityName}</h2>
              </div>

              {/* 景点卡片 */}
              <div className="space-y-3">
                {(city.pois || []).length === 0 ? (
                  <p className="text-sm text-stone-400">还没有景点</p>
                ) : (
                  (city.pois || []).map((poi, pi) => (
                    <div key={poi.poiId || pi} className="flex items-start gap-3 bg-white rounded-2xl border border-stone-100 shadow-sm px-4 py-3.5">
                      {/* 打卡圆圈（后续打勾用） */}
                      <span className="w-6 h-6 rounded-full border-2 border-stone-200 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-stone-900">{poi.name}</div>
                        {poi.tip && <div className="text-xs text-stone-400 mt-1 truncate">{poi.tip}</div>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
