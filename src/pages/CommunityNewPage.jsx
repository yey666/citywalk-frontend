import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { useTripStore } from '../store/tripStore'
import Navbar from '../components/Navbar'

const INPUT_CLS =
  'w-full bg-stone-100 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 border border-transparent focus:outline-none focus:ring-2 focus:ring-blue-300 focus:bg-white transition'

export default function CommunityNewPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const prePoiId = searchParams.get('poiId')

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 关联我的行程
  const [plans, setPlans] = useState([])
  const [routeId, setRouteId] = useState('')
  const currentRouteId = useTripStore(s => s.tripRouteId)

  useEffect(() => {
    axios.get('/api/user/my-plans')
      .then(res => setPlans(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPlans([]))
  }, [])

  const onPickFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    setUploading(true)
    try {
      for (const file of files) {
        const fd = new FormData()
        fd.append('file', file)
        const res = await axios.post('/api/upload', fd)
        setImages(prev => [...prev, res.data.url])
      }
    } catch (err) {
      console.error('上传失败：', err)
      alert('图片上传失败，请重试')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const submit = async () => {
    if (!title.trim() && !content.trim() && images.length === 0) {
      alert('标题、正文、图片至少填一样')
      return
    }
    setSubmitting(true)
    try {
      const res = await axios.post('/api/post', {
        poiId: prePoiId ? Number(prePoiId) : null,
        routeId: routeId ? Number(routeId) : null,
        title: title.trim(),
        content: content.trim(),
        images,
      })
      navigate(`/community/${res.data.id}`)
    } catch (err) {
      console.error('发帖失败：', err)
      alert('发帖失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
      {/* 顶部导航（二级页面：Logo 右侧带返回箭头） */}
      <Navbar back />

      {/* 表单卡片 */}
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16">
        <div className="bg-white rounded-3xl shadow-sm border border-stone-100 p-8 space-y-6">
          <h1 className="text-2xl font-bold text-stone-900">发帖</h1>

          {/* 图片上传 */}
          <div>
            <label className="text-sm text-stone-500 mb-2 block">图片</label>
            <div className="grid grid-cols-3 gap-3">
              {images.map((url, i) => (
                <div key={i} className="relative aspect-square rounded-2xl overflow-hidden">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 text-white text-xs hover:bg-black/75 transition"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <label className="aspect-square rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50 flex flex-col items-center justify-center text-stone-400 hover:border-stone-300 hover:text-stone-500 cursor-pointer transition">
                <span className="text-3xl font-light leading-none">+</span>
                <span className="text-xs mt-1">{uploading ? '上传中…' : '添加图片'}</span>
                <input type="file" accept="image/*" multiple hidden onChange={onPickFiles} disabled={uploading} />
              </label>
            </div>
          </div>

          {/* 标题 */}
          <div>
            <label className="text-sm text-stone-500 mb-2 block">标题</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="起个标题…" className={INPUT_CLS} />
          </div>

          {/* 正文 */}
          <div>
            <label className="text-sm text-stone-500 mb-2 block">正文</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="分享你的见闻、路线和心得…"
              rows={7}
              className={`${INPUT_CLS} resize-none`}
            />
          </div>

          {/* 关联我的行程 */}
          <div>
            <label className="text-sm text-stone-500 mb-2 block">关联我的行程（可选）</label>
            <select value={routeId} onChange={e => setRouteId(e.target.value)} className={INPUT_CLS}>
              <option value="">不关联行程</option>
              {currentRouteId && <option value={currentRouteId}>当前正在规划的行程</option>}
              {plans.map(p => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          {/* 发布 */}
          <div className="flex justify-end pt-2">
            <button
              onClick={submit}
              disabled={submitting}
              className="px-8 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-black transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '发布中…' : '发布'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
