import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// 全局统一的顶部导航条：居中悬浮米白毛玻璃胶囊
// back = true 时，在 Logo 右边显示一个灰色返回箭头（用于二级页面）
export default function Navbar({ back = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout } = useAuth()
  const nickname = localStorage.getItem('nickname') || '用户'

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  return (
    <nav className="fixed top-4 left-1/2 -translate-x-1/2 w-[95%] max-w-7xl h-14 bg-white/85 backdrop-blur-md border border-white/60 rounded-full shadow-sm z-50 flex items-center justify-between px-8 text-stone-900">
      {/* 左侧：Logo + 可选返回箭头 */}
      <div className="flex items-center gap-3">
        <div
          className="font-bold text-stone-900 tracking-wide cursor-pointer"
          onClick={() => navigate('/')}
        >
          Citywalk
        </div>
        {back && (
          <button
            onClick={() => navigate(-1)}
            className="text-stone-400 hover:text-stone-700 transition text-base leading-none px-1"
            title="返回"
          >
            ←
          </button>
        )}
      </div>

      {/* 中间：首页 / 社区 / 我的 */}
      <div className="flex items-center gap-6 text-sm">
        <button
          onClick={() => navigate('/')}
          className={`transition ${isActive('/') ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'}`}
        >
          首页
        </button>
        <button
          onClick={() => navigate('/community')}
          className={`transition ${isActive('/community') ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'}`}
        >
          社区
        </button>
        <button
          onClick={() => navigate('/profile')}
          className={`transition ${isActive('/profile') ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'}`}
        >
          我的
        </button>
      </div>

      {/* 右侧：用户信息 + 退出 */}
      <div className="flex items-center gap-3 text-sm">
        <span className="text-stone-500">{nickname}</span>
        <button onClick={handleLogout} className="text-stone-400 hover:text-stone-700 transition">
          退出
        </button>
      </div>
    </nav>
  )
}
