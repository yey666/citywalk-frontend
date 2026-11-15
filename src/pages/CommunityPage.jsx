import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import Skeleton from '../components/ui/Skeleton'
import Navbar from '../components/Navbar'

const PAGE_SIZE = 12
const CATEGORIES = ['周末游', '西北环线', '美食', '避坑']

function PostCard({ post, onOpen }) {
  const tag = post.tag || '游记'
  return (
    <div
      onClick={onOpen}
      className="bg-white rounded-3xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden border border-stone-100 cursor-pointer group"
    >
      <div className="relative overflow-hidden">
        {post.images && post.images.length > 0 ? (
          <img
            src={post.images[0]}
            alt=""
            className="w-full aspect-[4/5] object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full aspect-[4/5] bg-stone-200" />
        )}
        <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/35 backdrop-blur-sm text-white text-xs font-medium">
          {tag}
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-stone-900 text-[15px] leading-snug line-clamp-2">
          {post.title || '无标题'}
        </h3>

        <div className="flex items-center gap-2 mt-3 text-sm text-stone-500">
          {post.authorAvatar ? (
            <img src={post.authorAvatar} alt="" className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
          ) : (
            <span className="w-5 h-5 rounded-full bg-stone-200 flex-shrink-0" />
          )}
          <span className="truncate">{post.authorNickname || '匿名'}</span>
          {post.days && <span className="text-stone-400 shrink-0">· {post.days}</span>}
          <span className="ml-auto flex items-center gap-1 text-stone-400 shrink-0">
            <span className={post.liked ? 'text-red-500' : 'text-stone-400'}>
              {post.liked ? '♥' : '♡'}
            </span>
            {post.likeCount || 0}
          </span>
        </div>
      </div>
    </div>
  )
}

function PostCardSkeleton() {
  return (
    <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
      <Skeleton className="w-full aspect-[4/5] rounded-none bg-stone-200/60" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-3/4 bg-stone-200/60" />
        <Skeleton className="h-3 w-1/2 bg-stone-200/60" />
      </div>
    </div>
  )
}

function LightEmpty({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-20">
      <div className="w-14 h-14 mb-3 rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center">
        <svg className="w-6 h-6 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 15c1.5 1.5 3.5 1.5 4 1.5s2.5 0 4-1.5" />
          <path d="M9 9h.01M15 9h.01" />
        </svg>
      </div>
      {title && <h3 className="text-sm font-medium text-stone-700 mb-1">{title}</h3>}
      {description && <p className="text-xs text-stone-400 max-w-xs leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export default function CommunityPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const poiId = searchParams.get('poiId')

  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [poiName, setPoiName] = useState('')
  const [keyword, setKeyword] = useState('')
  const [activeTag, setActiveTag] = useState(null)

  useEffect(() => {
    const params = { page: 1, size: PAGE_SIZE }
    if (poiId) params.poiId = poiId
    axios.get('/api/post/list', { params })
      .then(res => {
        setPosts(res.data.list)
        setHasMore(res.data.hasMore)
        setPage(1)
        const first = res.data.list[0]
        if (poiId && first && first.poiName) setPoiName(first.poiName)
      })
      .catch(err => console.error('加载帖子失败：', err))
      .finally(() => setLoading(false))
  }, [poiId])

  const loadMore = () => {
    setLoading(true)
    const next = page + 1
    const params = { page: next, size: PAGE_SIZE }
    if (poiId) params.poiId = poiId
    axios.get('/api/post/list', { params })
      .then(res => {
        setPosts(prev => [...prev, ...res.data.list])
        setHasMore(res.data.hasMore)
        setPage(next)
      })
      .catch(err => console.error('加载更多失败：', err))
      .finally(() => setLoading(false))
  }

  // 本地极简过滤：关键词 + 分类 Tag（后续可接后端分类字段）
  const filtered = useMemo(() => {
    let list = posts
    if (keyword.trim()) {
      const kw = keyword.trim()
      list = list.filter(p => (p.title || '').includes(kw) || (p.content || '').includes(kw))
    }
    if (activeTag) {
      list = list.filter(p => (p.title || '').includes(activeTag) || (p.content || '').includes(activeTag))
    }
    return list
  }, [posts, keyword, activeTag])

  return (
    <div className="min-h-screen w-full bg-stone-50 text-stone-900 [color-scheme:light]">
      {/* 顶部：全局统一毛玻璃胶囊导航 */}
      <Navbar />

      {/* 页头 */}
      <div className="max-w-[1400px] mx-auto w-full px-8 pt-24 pb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-stone-900">社区</h1>
          <button
            onClick={() => navigate(poiId ? `/community/new?poiId=${poiId}` : '/community/new')}
            className="px-5 py-2 text-sm rounded-full bg-stone-900 text-white font-medium hover:bg-black transition shadow-sm"
          >
            + 发帖
          </button>
        </div>

        {/* 搜索 + 分类 */}
        <div className="mt-6 flex flex-col gap-4">
          <div className="relative max-w-xl">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 text-sm pointer-events-none">🔍</span>
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="搜索游记、城市、景点…"
              className="w-full bg-white border border-stone-200 rounded-full pl-11 pr-5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {CATEGORIES.map(tag => (
              <button
                key={tag}
                onClick={() => setActiveTag(prev => (prev === tag ? null : tag))}
                className={`px-4 py-1.5 text-sm rounded-full border font-medium transition ${
                  activeTag === tag
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-500 border-stone-200 hover:border-stone-300'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 筛选提示 */}
      {poiId && (
        <div className="max-w-[1400px] mx-auto w-full px-8 pb-2 flex items-center gap-2 text-sm">
          <span className="text-stone-500">正在看</span>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
            {poiName || `POI #${poiId}`}
          </span>
          <button onClick={() => navigate('/community')} className="text-stone-400 hover:text-stone-700 transition">✕ 取消筛选</button>
        </div>
      )}

      {/* 4 列瀑布流 */}
      <div className="max-w-[1400px] mx-auto w-full px-8 pb-16">
        {filtered.length === 0 && !loading && (
          <LightEmpty
            title="还没有帖子"
            description="来发第一帖，记录你的 Citywalk 见闻吧"
            action={
              <button
                onClick={() => navigate(poiId ? `/community/new?poiId=${poiId}` : '/community/new')}
                className="px-5 py-2 text-sm rounded-full bg-stone-900 text-white hover:bg-black transition"
              >
                + 发帖
              </button>
            }
          />
        )}

        {loading && posts.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => <PostCardSkeleton key={i} />)}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map(post => (
            <PostCard key={post.id} post={post} onOpen={() => navigate(`/community/${post.id}`)} />
          ))}
        </div>

        {loading && posts.length > 0 && <p className="text-stone-400 text-center py-6">加载中...</p>}

        {hasMore && !loading && (
          <div className="text-center pt-8">
            <button
              onClick={loadMore}
              className="px-6 py-2 text-sm text-stone-600 bg-white border border-stone-200 rounded-full hover:bg-stone-50 transition"
            >
              加载更多
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
