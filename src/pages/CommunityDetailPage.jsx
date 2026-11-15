import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Skeleton from '../components/ui/Skeleton'
import { useTripStore } from '../store/tripStore'
import Navbar from '../components/Navbar'

function formatTime(s) {
  if (!s) return ''
  const d = new Date(s)
  const now = new Date()
  const diff = (now - d) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export default function CommunityDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [tripData, setTripData] = useState([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    axios.get(`/api/post/${id}`)
      .then(res => setPost(res.data))
      .catch(err => console.error('加载帖子失败：', err))
      .finally(() => setLoading(false))

    axios.get(`/api/post/${id}/comments`)
      .then(res => setComments(res.data))
      .catch(() => setComments([]))
  }, [id])

  // 帖子关联了行程，则拉取行程时间轴
  useEffect(() => {
    if (!post || !post.routeId) return
    axios.get(`/api/route/${post.routeId}`)
      .then(res => {
        const raw = res.data?.tripDataJson
        if (!raw) return
        try {
          const arr = JSON.parse(raw)
          if (Array.isArray(arr)) setTripData(arr.filter(n => n.type === 'city'))
        } catch {
          setTripData([])
        }
      })
      .catch(() => setTripData([]))
  }, [post])

  const toggleLike = async () => {
    if (!post) return
    const liked = !post.liked
    setPost(prev => ({ ...prev, liked, likeCount: (prev.likeCount || 0) + (liked ? 1 : -1) }))
    try {
      if (liked) await axios.post(`/api/post/${id}/like`)
      else await axios.delete(`/api/post/${id}/like`)
    } catch {
      setPost(prev => ({ ...prev, liked: !liked, likeCount: (prev.likeCount || 0) + (liked ? -1 : 1) }))
    }
  }

  const toggleCollect = async () => {
    if (!post) return
    const collected = !post.collected
    setPost(prev => ({ ...prev, collected, collectCount: (prev.collectCount || 0) + (collected ? 1 : -1) }))
    try {
      if (collected) await axios.post(`/api/post/${id}/collect`)
      else await axios.delete(`/api/post/${id}/collect`)
    } catch {
      setPost(prev => ({ ...prev, collected: !collected, collectCount: (prev.collectCount || 0) + (collected ? -1 : 1) }))
    }
  }

  const submitComment = async () => {
    if (!commentText.trim()) return
    try {
      const res = await axios.post(`/api/post/${id}/comment`, { content: commentText.trim() })
      setComments(prev => [...prev, res.data])
      setCommentText('')
    } catch (err) {
      console.error('评论失败：', err)
    }
  }

  const copyTrip = () => {
    useTripStore.getState().restoreTrip(tripData, null)
    setCopied(true)
    setTimeout(() => navigate('/'), 600)
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
        <div className="max-w-3xl mx-auto p-8 space-y-4">
          <Skeleton className="h-8 w-2/3 bg-stone-200/60" />
          <Skeleton className="h-4 w-1/3 bg-stone-200/60" />
          <Skeleton className="h-64 w-full bg-stone-200/60" />
          <Skeleton className="h-4 w-full bg-stone-200/60" />
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light] flex items-center justify-center text-stone-500">
        帖子不存在
      </div>
    )
  }

  const images = post.images || []

  return (
    <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
      {/* 顶部导航（二级页面：Logo 右侧带返回箭头） */}
      <Navbar back />

      {/* 大图 */}
      <div className="pt-16">
        {images.length > 0 ? (
          <div className="max-w-[1200px] mx-auto px-8 pt-8">
            <img src={images[0]} alt="" className="w-full max-h-[52vh] object-cover rounded-3xl shadow-sm" />
          </div>
        ) : null}
      </div>

      {/* 主体：左侧正文 + 右侧行程时间轴 */}
      <div className="max-w-[1200px] mx-auto px-8 py-8 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
        {/* 左侧 */}
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-stone-900 leading-tight">{post.title || '无标题'}</h1>

          <div className="flex items-center gap-3 mt-4 text-sm text-stone-500 flex-wrap">
            {post.authorAvatar ? (
              <img src={post.authorAvatar} alt="" className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <span className="w-9 h-9 rounded-full bg-stone-200" />
            )}
            <span className="text-stone-700 font-medium">{post.authorNickname || '匿名'}</span>
            <span className="text-stone-400">{formatTime(post.createdAt)}</span>
            {post.days && <span className="text-stone-400">· {post.days}</span>}
            <span className="text-stone-400">· {post.tag}</span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={toggleCollect}
                className="flex items-center gap-1 px-4 py-1.5 rounded-full border border-stone-200 bg-white text-sm hover:bg-stone-50 transition"
              >
                <span className={post.collected ? 'text-amber-500' : 'text-stone-400'}>{post.collected ? '★' : '☆'}</span>
                {post.collectCount || 0}
              </button>
              <button
                onClick={toggleLike}
                className="flex items-center gap-1 px-4 py-1.5 rounded-full border border-stone-200 bg-white text-sm hover:bg-stone-50 transition"
              >
                <span className={post.liked ? 'text-red-500' : 'text-stone-400'}>{post.liked ? '♥' : '♡'}</span>
                {post.likeCount || 0}
              </button>
            </div>
          </div>

          {post.content && (
            <article className="prose prose-stone max-w-none mt-6 text-stone-700 whitespace-pre-wrap">
              {post.content}
            </article>
          )}

          {/* 评论区 */}
          <div className="mt-10 border-t border-stone-200 pt-6">
            <h2 className="font-semibold text-stone-900 mb-4">评论（{comments.length}）</h2>
            <div className="flex gap-2 mb-6">
              <input
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submitComment()}
                placeholder="说点什么..."
                className="flex-1 bg-stone-100 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 border border-transparent focus:outline-none focus:ring-2 focus:ring-blue-300 focus:bg-white transition"
              />
              <button onClick={submitComment} className="px-5 py-2 text-sm rounded-full bg-stone-900 text-white font-medium hover:bg-black transition">
                发布
              </button>
            </div>

            <div className="space-y-4">
              {comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  {c.authorAvatar ? (
                    <img src={c.authorAvatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-stone-200 flex-shrink-0" />
                  )}
                  <div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-stone-800">{c.authorNickname || '匿名'}</span>
                      <span className="text-xs text-stone-400">{formatTime(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-stone-600 mt-1">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧：行程时间轴 */}
        <aside className="bg-white rounded-3xl border border-stone-100 shadow-sm p-5 lg:sticky lg:top-24">
          <h2 className="font-bold text-stone-900 mb-4">行程时间轴</h2>
          {tripData.length === 0 ? (
            <p className="text-sm text-stone-400">这篇游记没有关联行程</p>
          ) : (
            <>
              <div className="relative">
                <div className="absolute left-[13px] top-2 bottom-2 border-l-2 border-dashed border-stone-200" />
                <div className="space-y-5">
                  {tripData.map((city, i) => (
                    <div key={city.cityId || i} className="relative pl-9">
                      <span className="absolute left-2 top-1 w-3 h-3 rounded-full bg-blue-500 ring-4 ring-white" />
                      <div className="font-semibold text-stone-900">{city.cityName}</div>
                      {(city.pois || []).length > 0 && (
                        <div className="mt-1.5 space-y-1">
                          {(city.pois || []).map((p, j) => (
                            <div key={p.poiId || j} className="text-xs text-stone-400">
                              {j + 1}. {p.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 吸底超级大按钮 */}
              <button
                onClick={copyTrip}
                className="mt-5 w-full py-3.5 rounded-2xl bg-stone-900 text-white text-sm font-bold shadow-md hover:bg-black hover:-translate-y-0.5 transition"
              >
                {copied ? '✅ 已复制，即将打开…' : '📋 一键复制此行程'}
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
