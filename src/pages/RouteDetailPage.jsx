import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Skeleton from '../components/ui/Skeleton'
import { useTripStore } from '../store/tripStore'

// 根据交通备注猜一个图标
function transportIcon(note) {
  const s = note || ''
  if (s.includes('自驾') || s.includes('开车') || s.includes('拼车') || s.includes('打车')) return '🚗'
  if (s.includes('大巴') || s.includes('客车') || s.includes('汽车')) return '🚌'
  if (s.includes('飞机') || s.includes('飞')) return '✈️'
  return '🚄'
}

// 城际交通胶囊文案
function transportLabel(t) {
  if (!t) return null
  if (t.trainCode) {
    const base = `🚄 高铁 ${t.trainCode}`
    if (t.fromStation && t.toStation) return `${base} · ${t.fromStation} → ${t.toStation}`
    return base
  }
  if (t.note && t.note.trim()) {
    return `${transportIcon(t.note)} ${t.note}`
  }
  return null
}

export default function RouteDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const routeId = Number(id)

  const [route, setRoute] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!routeId) return
    axios.get(`/api/route/${routeId}`)
      .then(res => setRoute(res.data))
      .catch(err => console.error('加载路线失败：', err))
      .finally(() => setLoading(false))
  }, [routeId])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
        <button onClick={() => navigate(-1)} className="fixed top-6 left-6 z-50 px-4 py-2 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-stone-700 text-sm font-medium shadow-lg hover:bg-white transition">← 返回</button>
        <div className="max-w-4xl mx-auto px-6 pt-24 space-y-4">
          <Skeleton className="h-[400px] w-full rounded-3xl bg-stone-200/60" />
          <Skeleton className="h-24 w-full rounded-3xl bg-stone-200/60" />
          <Skeleton className="h-64 w-full rounded-3xl bg-stone-200/60" />
        </div>
      </div>
    )
  }

  if (!route) {
    return (
      <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
        <button onClick={() => navigate(-1)} className="fixed top-6 left-6 z-50 px-4 py-2 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-stone-700 text-sm font-medium shadow-lg hover:bg-white transition">← 返回</button>
        <div className="flex items-center justify-center pt-40 text-stone-500">路线不存在</div>
      </div>
    )
  }

  // 从 tripDataJson 还原城市顺序与交通信息（真实数据源，不依赖 poi 表 join）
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
  const totalHours = route.duration != null ? route.duration : Math.round((route.nodes?.reduce((s, n) => s + (n.stayDuration || 0), 0) || 0) / 60 * 10) / 10

  // 继续编辑：把 tripDataJson 还原回 Zustand 并跳回首页
  const handleContinueEdit = () => {
    useTripStore.getState().restoreTrip(cities, route.id)
    navigate('/')
  }

  return (
    <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
      {/* 极简悬浮返回键 */}
      <button onClick={() => navigate(-1)} className="fixed top-6 left-6 z-50 px-4 py-2 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-stone-700 text-sm font-medium shadow-lg hover:bg-white transition">← 返回</button>

      {/* Hero：温和米白风 */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#FDFBF7] to-[#F2EFE9] border border-white">
        {/* 右上角光晕 */}
        <div className="absolute -top-10 -right-10 bg-[#FCD34D]/15 blur-[60px] w-72 h-72 rounded-full pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-6 py-16">
          <h1 className="text-4xl font-black text-[#3E3A33] leading-tight">{route.title || '未命名行程'}</h1>
          <div className="flex items-center gap-2 mt-5 text-sm flex-wrap">
            {days && <span className="text-[#8A8478] bg-white/60 rounded-full px-3 py-1">{days}</span>}
            <span className="text-[#8A8478] bg-white/60 rounded-full px-3 py-1">{cities.length} 座城市 · {totalPois} 个景点</span>
            <span className="text-[#8A8478] bg-white/60 rounded-full px-3 py-1">{route.theme || '混合'}</span>
            <span className="text-[#8A8478] bg-white/60 rounded-full px-3 py-1">{totalHours} 小时</span>
          </div>
        </div>
      </div>

      {/* 悬浮操作卡（吸顶） */}
      <div className="max-w-4xl mx-auto px-6">
        <div className="-mt-8 sticky top-20 z-40 bg-white rounded-3xl shadow-lg border border-stone-100 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-sm text-stone-500 flex-wrap">
            <span className="font-semibold text-stone-900 text-base">{cities.length} 座城市</span>
            <span>·</span>
            <span>{days || '单日'}</span>
            <span>·</span>
            <span>{totalHours} 小时</span>
            <span>·</span>
            <span>{route.difficulty || '轻松'}</span>
          </div>
          <button
            onClick={handleContinueEdit}
            className="px-6 py-2.5 rounded-full bg-blue-500 text-white text-sm font-bold hover:bg-blue-600 hover:-translate-y-0.5 transition shadow-md shrink-0"
          >
            ✏️ 继续编辑
          </button>
        </div>
      </div>

      {/* 杂志时间轴 */}
      <div className="max-w-4xl mx-auto px-6 pb-24">
        <div className="bg-white rounded-3xl shadow-sm border border-stone-100 p-8 mt-8">
          {cities.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-16">这篇行程还没有城市数据</p>
          ) : (
            <div>
              {cities.map((city, ci) => {
                const label = transportLabel(city.transport)
                return (
                  <div key={city.cityId || ci}>
                    {/* 城际交通：虚线 + 胶囊标签 */}
                    {ci > 0 && label && (
                      <div className="flex flex-col items-center py-6">
                        <div className="w-px h-8 border-l-2 border-dashed border-stone-200" />
                        <span className="my-3 px-4 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-stone-600 text-xs font-medium">
                          {label}
                        </span>
                        <div className="w-px h-8 border-l-2 border-dashed border-stone-200" />
                      </div>
                    )}

                    {/* 城市标题 */}
                    <div className="flex items-end gap-3 mb-5">
                      <span className="text-5xl font-black text-stone-200 leading-none">{String(ci + 1).padStart(2, '0')}</span>
                      <h2 className="text-3xl font-bold text-stone-900 leading-none">{city.cityName}</h2>
                    </div>

                    {/* 景点卡片 */}
                    <div className="space-y-3">
                      {(city.pois || []).length === 0 ? (
                        <p className="text-sm text-stone-400">还没有添加景点</p>
                      ) : (
                        (city.pois || []).map((poi, pi) => (
                          <div key={poi.poiId || pi} className="flex items-center gap-4 bg-stone-50 border border-stone-100 rounded-2xl px-4 py-3">
                            <span className={`w-8 h-8 rounded-full border text-sm font-bold flex items-center justify-center shrink-0 ${
                              poi.is_completed ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-stone-200 text-stone-700'
                            }`}>
                              {poi.is_completed ? '✓' : pi + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className={`font-semibold ${poi.is_completed ? 'text-stone-400 line-through' : 'text-stone-900'}`}>{poi.name}</div>
                              {poi.user_note && <div className="text-xs text-stone-400 mt-1 leading-relaxed">{poi.user_note}</div>}
                              {poi.tip && <div className="text-xs text-stone-400 truncate mt-0.5">{poi.tip}</div>}
                            </div>
                            {poi.user_photo && (
                              <img src={poi.user_photo} alt="" className="w-12 h-12 rounded-xl object-cover border border-stone-100 shrink-0" />
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )
              })}

              {/* 收尾 */}
              <div className="flex flex-col items-center pt-10">
                <div className="w-px h-6 border-l-2 border-dashed border-stone-200" />
                <span className="mt-3 text-xs text-stone-400">行程结束 · 数据仅供参考，出发前请确认开放时间</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
