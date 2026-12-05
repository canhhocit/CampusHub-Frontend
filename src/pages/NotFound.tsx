import { Link } from 'react-router-dom';
import { Compass, Home, SearchX } from 'lucide-react';

export const NotFound = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-16 font-sans">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
          <SearchX size={32} />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Lỗi 404
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Không tìm thấy trang này
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            Đường dẫn bạn truy cập có thể đã bị thay đổi, xóa hoặc không tồn tại trên CampusHub.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition min-h-[44px]"
          >
            <Home size={16} />
            Về trang chủ
          </Link>
          <Link
            to="/marketplace"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition min-h-[44px]"
          >
            <Compass size={16} />
            Khám phá Chợ
          </Link>
        </div>
      </div>
    </div>
  );
};
