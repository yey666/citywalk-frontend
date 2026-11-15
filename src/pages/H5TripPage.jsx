import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

// 图片压缩：缩放 + JPEG 降质，控制 Base64 长度在约 500KB 内
function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img
        const MAX = 1024
        if (width > MAX || height > MAX) {
          const ratio = Math.min(MAX / width, MAX / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        let quality = 0.8
        let dataUrl = canvas.toDataURL('image/jpeg', quality)
        while (dataUrl.length > 700 * 1024 && quality > 0.3) {
          quality -= 0.1
          dataUrl = canvas.toDataURL('image/jpeg', quality)
        }
        resolve(dataUrl)
      }
      img.onerror = () => resolve(null)
      img.src = e.target.result
    }
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}

export default function H5TripPage() {
  const { routeId } = useParams()
  const [route, setRoute] = useState(null)
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)

  const noteTimersRef = useRef({})
  const fileInputRef = useRef(null)
  const photoTargetRef = useRef(null) // { cityIdx, poiIdx, poiId }

  useEffect(() => {
    if (!routeId) return
    axios.get(`/api/route/${routeId}`)
      .then(res => {
        setRoute(res.data)
        const parsed = parseCities(res.data?.tripDataJson)
        setCities(parsed)
      })
      .catch(err => console.error('加载行程失败：', err))
      .finally(() => setLoading(false))
  }, [routeId])

  function parseCities(json) {
    if (!json) return []
    try {
      const arr = JSON.parse(json)
      return Array.isArray(arr) ? arr.filter(n => n.type === 'city') : []
    } catch {
      return []
    }
  }

  // 本地更新某个景点字段
  const updatePoiLocal = (cityIdx, poiIdx, patch) => {
    setCities(prev => {
      const next = [...prev]
      const pois = [...(next[cityIdx].pois || [])]
      pois[poiIdx] = { ...pois[poiIdx], ...patch }
      next[cityIdx] = { ...next[cityIdx], pois }
      return next
    })
  }

  // 静默保存到后端
  const savePoi = async (poiId, patch) => {
    try {
      await axios.put(`/api/route/${routeId}/h5/poi`, { poiId, ...patch })
    } catch (err) {
      console.error('保存失败：', err)
    }
  }

  // 打卡
  const toggleComplete = (cityIdx, poiIdx, poi) => {
    const next = !poi.is_completed
    updatePoiLocal(cityIdx, poiIdx, { is_completed: next })
    savePoi(poi.poiId, { isCompleted: next })
  }

  // 日记：本地即时更新 + 失焦 1 秒防抖保存
  const handleNoteChange = (cityIdx, poiIdx, value) => {
    updatePoiLocal(cityIdx, poiIdx, { user_note: value })
  }

  const handleNoteBlur = (poiId, cityIdx, poiIdx) => {
    const key = `${cityIdx}-${poiIdx}`
    if (noteTimersRef.current[key]) clearTimeout(noteTimersRef.current[key])
    noteTimersRef.current[key] = setTimeout(() => {
      const poi = cities[cityIdx]?.pois?.[poiIdx]
      if (poi) savePoi(poiId, { userNote: poi.user_note || '' })
    }, 1000)
  }

  // 传照片
  const openPhotoPicker = (cityIdx, poiIdx, poi) => {
    photoTargetRef.current = { cityIdx, poiIdx, poiId: poi.poiId }
    fileInputRef.current?.click()
  }

  const onPhotoSelected = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !photoTargetRef.current) return
    const { cityIdx, poiIdx, poiId } = photoTargetRef.current
    photoTargetRef.current = null
    const base64 = await compressImage(file)
    if (!base64) return
    updatePoiLocal(cityIdx, poiIdx, { user_photo: base64 })
    savePoi(poiId, { userPhoto: base64 })
  }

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
              <div className="flex items-end gap-2 mb-3">
                <span className="text-2xl font-black text-stone-300 leading-none">{String(ci + 1).padStart(2, '0')}</span>
                <h2 className="text-xl font-bold text-stone-900 leading-none">{city.cityName}</h2>
              </div>

              <div className="space-y-3">
                {(city.pois || []).map((poi, pi) => (
                  <div key={poi.poiId || pi} className="bg-white rounded-2xl border border-stone-100 shadow-sm px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      {/* 打卡圆圈 */}
                      <button
                        onClick={() => toggleComplete(ci, pi, poi)}
                        className={`w-6 h-6 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center text-white text-xs transition ${
                          poi.is_completed ? 'bg-green-500 border-green-500' : 'border-stone-200'
                        }`}
                      >
                        {poi.is_completed ? '✓' : ''}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`font-semibold ${poi.is_completed ? 'text-stone-400 line-through' : 'text-stone-900'}`}>{poi.name}</div>
                        {poi.tip && <div className="text-xs text-stone-400 mt-1 truncate">{poi.tip}</div>}
                      </div>
                    </div>

                    {/* 日记 */}
                    <textarea
                      value={poi.user_note || ''}
                      onChange={e => handleNoteChange(ci, pi, e.target.value)}
                      onBlur={() => handleNoteBlur(poi.poiId, ci, pi)}
                      placeholder="记录你的旅行感悟..."
                      rows={2}
                      className="w-full mt-3 bg-transparent border-none resize-none text-sm text-stone-700 placeholder-stone-300 focus:outline-none focus:ring-0"
                    />

                    {/* 照片 */}
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        onClick={() => openPhotoPicker(ci, pi, poi)}
                        className="text-xs text-stone-500 hover:text-stone-700 transition"
                      >
                        📷 添加照片
                      </button>
                      {poi.user_photo && (
                        <img src={poi.user_photo} alt="" className="w-14 h-14 rounded-xl object-cover border border-stone-100" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 隐藏的图片选择器 */}
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onPhotoSelected} />
    </div>
  )
}
