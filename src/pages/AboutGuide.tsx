import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ChevronDown,
  ShoppingBag,
  Send,
  ArrowRight,
  KeyRound,
  ScanLine,
  Camera,
  UserCheck,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import { NocheGuideHero } from '../components/guide/NocheGuideHero';

export const AboutGuide = () => {
  const { hash } = useLocation();
  const [activeRoleTab, setActiveRoleTab] = useState<'buyer' | 'seller'>('buyer');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const buyerSteps = [
    {
      folio: '01',
      title: 'Tìm kiếm & lọc món đồ',
      desc: 'Vào trang Chợ, dùng bộ lọc theo mức giá, danh mục hoặc trạm tủ Locker gần khu giảng đường của bạn.',
    },
    {
      folio: '02',
      title: 'Đặt hàng & thanh toán VietQR',
      desc: 'Chọn mua hoặc chọn ngày thuê, sau đó quét mã QR PayOS. Tiền được tạm giữ an toàn trong hệ thống ký quỹ.',
    },
    {
      folio: '03',
      title: 'Nhận mã PIN mở tủ',
      desc: 'Khi người bán gửi đồ vào ngăn tủ, hệ thống gửi ngay mã PIN 6 số bảo mật vào chi tiết đơn hàng của bạn.',
    },
    {
      folio: '04',
      title: 'Mở tủ nhận đồ 24/7',
      desc: 'Đến trạm Smart Locker, nhập mã PIN để mở ngăn tủ và nhận đồ. Với đồ thuê, gửi lại tủ khi hết hạn để hoàn cọc.',
    },
  ];

  const sellerSteps = [
    {
      folio: '01',
      title: 'Xác thực CCCD chính chủ',
      desc: 'Quét mã QR trên thẻ CCCD để kích hoạt quyền đăng bán và cho thuê, đảm bảo cộng đồng sinh viên minh bạch.',
    },
    {
      folio: '02',
      title: 'Đăng tin & chọn trạm tủ',
      desc: 'Tải ảnh sản phẩm, điền giá bán hoặc giá thuê theo ngày và chọn trạm Smart Locker thuận tiện nhất để gửi đồ.',
    },
    {
      folio: '03',
      title: 'Đặt đồ vào ngăn tủ',
      desc: 'Khi người mua đã thanh toán, dùng mã PIN gửi đồ để mở ngăn tủ và đặt sản phẩm vào bên trong.',
    },
    {
      folio: '04',
      title: 'Nhận tiền tự động',
      desc: 'Ngay sau khi người mua mở tủ nhận đồ thành công, tiền bán hàng được giải ngân về ví CampusHub của bạn.',
    },
  ];

  const ekycSteps = [
    {
      folio: '01',
      icon: ScanLine,
      title: 'Chuẩn bị thẻ CCCD gắn chip',
      desc: 'Đặt thẻ CCCD ở nơi đủ sáng, không bị lóa đèn hoặc che mờ góc mã QR ở mặt trước thẻ.',
    },
    {
      folio: '02',
      icon: Camera,
      title: 'Quét mã QR & nhận diện trực tiếp',
      desc: 'Cho phép trình duyệt truy cập camera để đọc thông tin QR theo chuẩn và thực hiện kiểm tra khuôn mặt sống (liveness).',
    },
    {
      folio: '03',
      icon: UserCheck,
      title: 'Hoàn tất & mở khóa đăng tin',
      desc: 'Hệ thống đối chiếu trong vài giây. Sau khi xác minh thành công, tài khoản của bạn có thể đăng bán, cho thuê và rút tiền.',
    },
  ];

  const faqs = [
    {
      q: 'Hệ thống Smart Locker hoạt động như thế nào?',
      a: 'Sau khi người mua thanh toán đơn hàng qua PayOS, hệ thống sẽ tự động gán một ngăn tủ Locker tại vị trí người bán chọn. Người bán nhận mã PIN gửi đồ để đặt hàng vào ngăn tủ. Khi đồ đã nằm trong tủ, người mua sẽ nhận được mã PIN lấy đồ 6 số để tự đến mở tủ lấy hàng 24/7 mà không cần gặp mặt.',
    },
    {
      q: 'Tiền của tôi có được an toàn khi mua hàng không?',
      a: 'Hoàn toàn an toàn. CampusHub áp dụng cơ chế thanh toán tạm giữ Escrow: tiền của người mua được giữ an toàn và chỉ giải ngân cho người bán sau khi người mua mở tủ kiểm tra và nhận hàng thành công. Nếu người bán không gửi đồ đúng hẹn, hệ thống hoàn 100% tiền.',
    },
    {
      q: 'Quy trình thuê đồ và hoàn tiền cọc diễn ra thế nào?',
      a: 'Khi thuê đồ, bạn trả phí thuê theo ngày kèm khoản tiền cọc đảm bảo. Khi hết hạn thuê, bạn mang đồ gửi lại vào trạm Smart Locker. Sau khi người cho thuê nhận lại đồ và kiểm tra nguyên vẹn, hệ thống hoàn trả tiền cọc về ví của bạn.',
    },
    {
      q: 'Tại sao tôi cần xác minh danh tính bằng CCCD (eKYC)?',
      a: 'Để đảm bảo an toàn cho cộng đồng sinh viên, hạn chế tài khoản ảo và gian lận. Hệ thống tích hợp camera quét mã QR trên thẻ CCCD kết hợp kiểm tra khuôn mặt sống, không lưu trữ ảnh thô nhạy cảm không cần thiết.',
    },
    {
      q: 'Tôi có thể đến lấy đồ vào ban đêm hoặc cuối tuần không?',
      a: 'Có. Hệ thống tủ Smart Locker đặt tại sảnh chính Tòa nhà A, Thư viện và Ký túc xá hoạt động tự động 24/7. Bạn có thể đến nhập mã PIN mở tủ lấy đồ bất kỳ lúc nào trong thời hạn nhận hàng.',
    },
  ];

  const currentSteps = activeRoleTab === 'buyer' ? buyerSteps : sellerSteps;

  return (
    <div className="min-h-screen bg-[#0b0b0c] text-[#f4f2ee] font-sans">
      {/* Split-facade + WebGL2 Day-to-Night Interactive Hero */}
      <NocheGuideHero />

      {/* Seamless Dark Editorial Guide Body */}
      <div className="relative z-[3] bg-[#0b0b0c] pb-24">
        {/* Sticky quick section index */}
        <div className="sticky top-0 z-30 border-y border-white/10 bg-[#0b0b0c]/90 backdrop-blur-md">
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-5 sm:gap-7 text-xs sm:text-[13px] whitespace-nowrap">
              <a
                href="#overview"
                className="text-[#b8b5ad] hover:text-white transition-colors"
              >
                01. Tổng quan nền tảng
              </a>
              <a
                href="#how-it-works"
                className="text-[#b8b5ad] hover:text-white transition-colors"
              >
                02. Quy trình Smart Locker
              </a>
              <a
                href="#ekyc"
                className="text-[#b8b5ad] hover:text-white transition-colors"
              >
                03. Xác thực CCCD eKYC
              </a>
              <a
                href="#faq"
                className="text-[#b8b5ad] hover:text-white transition-colors"
              >
                04. Câu hỏi thường gặp
              </a>
            </div>
            <Link
              to="/marketplace"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#6ee7b7] hover:text-emerald-300 shrink-0 transition-colors"
            >
              <span>Về Chợ sinh viên</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* 1. Tổng quan nền tảng (#overview) */}
        <section
          id="overview"
          className="scroll-mt-16 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-white/10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6ee7b7] block">
                01 · Tổng quan nền tảng
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.025em] leading-[1.08] text-[#f4f2ee]">
                Mua bán, cho thuê và giao nhận qua Smart Locker.
              </h2>
              <p className="text-base text-[#b8b5ad] max-w-xl leading-relaxed">
                Trao đổi giáo trình, máy tính và đồ dùng ký túc xá mà không cần hẹn gặp mặt. Thanh toán được giữ ký quỹ qua PayOS cho đến khi bạn mở tủ nhận đúng món đồ.
              </p>

              <div className="space-y-3 text-sm sm:text-[15px] text-[#9f9b93] leading-relaxed max-w-2xl pt-2">
                <p>
                  Mỗi kỳ học kết thúc, hàng nghìn cuốn giáo trình đại cương, máy tính cầm tay và đồ dùng ký túc xá còn mới nhưng không còn nhu cầu sử dụng. Ngược lại, tân sinh viên lại phải chi trả lớn để mua mới.
                </p>
                <p>
                  <strong className="text-[#f4f2ee]">CampusHub</strong> gỡ bỏ rào cản lớn nhất của giao dịch đồ cũ trong trường học — sự bất tiện khi phải hẹn gặp mặt. Nhờ mạng lưới tủ <strong className="text-[#f4f2ee]">Smart Locker</strong> đặt tại sảnh giảng đường và ký túc xá, mua bán hoặc thuê đồ diễn ra tự nhiên như nhận bưu phẩm.
                </p>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <Link
                  to="/marketplace"
                  className="px-6 h-11 bg-[#0F6B52] hover:bg-[#117A5E] text-white rounded-full text-sm font-semibold transition-all inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag size={16} />
                  <span>Khám phá Chợ sinh viên</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to="/marketplace/new"
                  className="px-6 h-11 bg-white/6 hover:bg-white/12 border border-white/15 text-[#f4f2ee] rounded-full text-sm font-semibold transition-all inline-flex items-center justify-center gap-2"
                >
                  <Send size={15} />
                  <span>Đăng tin ngay</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] backdrop-blur-sm p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#9f9b93] block">
                      Cơ chế bảo vệ
                    </span>
                    <span className="text-base font-semibold text-[#f4f2ee]">
                      Ký quỹ PayOS · Tủ LK-A1
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#0F6B52]/30 text-[#6ee7b7] font-mono text-[11px] font-medium border border-[#0F6B52]/60">
                    24/7
                  </span>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={18} className="text-[#6ee7b7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#f4f2ee]">Tiền giữ ký quỹ an toàn</p>
                      <p className="text-xs text-[#9f9b93] leading-relaxed mt-0.5">
                        Chỉ giải ngân cho người bán sau khi bạn xác nhận đã mở tủ lấy hàng.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-4 flex items-start gap-3">
                    <KeyRound size={18} className="text-[#6ee7b7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#f4f2ee]">Mã PIN 6 số riêng biệt</p>
                      <p className="text-xs text-[#9f9b93] leading-relaxed mt-0.5">
                        Người bán gửi vào tủ, người mua tự nhập PIN mở ngăn bất kỳ lúc nào.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-4 flex items-start gap-3">
                    <Lock size={18} className="text-[#6ee7b7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#f4f2ee]">Xác thực sinh viên bằng CCCD</p>
                      <p className="text-xs text-[#9f9b93] leading-relaxed mt-0.5">
                        Quét mã QR CCCD giúp loại trừ tài khoản ảo và hạn chế rủi ro giao dịch.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-1 pt-2 flex flex-col gap-1 text-xs text-[#9f9b93]">
                <span className="font-serif-editorial italic text-sm text-[#b8b5ad]">
                  Tác giả &amp; phát triển hệ thống
                </span>
                <span className="text-base font-semibold text-[#f4f2ee]">
                  Phạm Hữu Cảnh · Khoa Công nghệ Thông tin
                </span>
                <span className="font-mono text-[11px] text-[#6ee7b7]">
                  canh.ph@campushub.vn
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Quy trình Smart Locker (#how-it-works) */}
        <section
          id="how-it-works"
          className="scroll-mt-16 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-white/10 space-y-12"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6ee7b7] block">
                02 · Quy trình Smart Locker
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#f4f2ee] tracking-tight">
                Giao nhận tự động trong 4 bước
              </h2>
            </div>

            <div className="inline-flex rounded-full border border-white/15 bg-white/[0.04] p-1 text-xs font-semibold self-start md:self-auto">
              <button
                type="button"
                onClick={() => setActiveRoleTab('buyer')}
                className={`px-4 h-10 rounded-full inline-flex items-center justify-center transition ${
                  activeRoleTab === 'buyer'
                    ? 'bg-[#0F6B52] text-white'
                    : 'text-[#b8b5ad] hover:text-white'
                }`}
              >
                Người Mua / Thuê đồ
              </button>
              <button
                type="button"
                onClick={() => setActiveRoleTab('seller')}
                className={`px-4 h-10 rounded-full inline-flex items-center justify-center transition ${
                  activeRoleTab === 'seller'
                    ? 'bg-[#0F6B52] text-white'
                    : 'text-[#b8b5ad] hover:text-white'
                }`}
              >
                Người Bán / Cho thuê
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 border-t border-white/10 pt-8">
            {currentSteps.map((step) => (
              <div
                key={step.folio}
                className="flex items-start gap-5 pb-6 border-b border-dashed border-white/12"
              >
                <span className="font-mono text-2xl font-semibold tabular-nums text-[#6ee7b7] shrink-0 leading-none pt-0.5">
                  {step.folio}
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-[#f4f2ee] text-base sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#a6a29a] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Mạng lưới trạm tủ */}
          <div className="rounded-2xl border border-white/12 bg-gradient-to-br from-white/[0.05] to-[#0F6B52]/[0.08] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#6ee7b7]">
                  <MapPin size={13} />
                  <span>Hệ sinh thái trạm tủ trong khuôn viên</span>
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#f4f2ee]">
                  Mạng lưới Smart Locker 24/7
                </h3>
              </div>
              <Link
                to="/smart-locker"
                className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-full bg-[#0F6B52] hover:bg-[#117A5E] text-white text-xs font-semibold transition self-start sm:self-auto"
              >
                <span>Thử mô phỏng tủ 3D</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="divide-y divide-white/10 border-t border-white/10">
              {[
                { code: 'LK-A1', name: 'Tủ Khu A - Tầng 1', loc: 'Sảnh chính Tòa nhà A, Giảng đường Trung tâm' },
                { code: 'LK-B2', name: 'Tủ Thư Viện - Tầng 2', loc: 'Khu tự học Thư viện Trung tâm sinh viên' },
                { code: 'LK-C1', name: 'Tủ Ký Túc Xá C1', loc: 'Sảnh Ký túc xá Khu B, Tòa nhà C1' },
              ].map((station) => (
                <div
                  key={station.code}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-[#6ee7b7] w-14 shrink-0">
                      {station.code}
                    </span>
                    <div>
                      <h4 className="font-semibold text-[#f4f2ee] text-sm sm:text-base">
                        {station.name}
                      </h4>
                      <p className="text-xs text-[#a6a29a]">{station.loc}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#6ee7b7]/90 self-start sm:self-center">
                    Hoạt động 24/7
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Hướng dẫn Xác thực CCCD eKYC (#ekyc) */}
        <section
          id="ekyc"
          className="scroll-mt-16 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-white/10 space-y-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6ee7b7] block">
                03 · Xác thực CCCD eKYC
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#f4f2ee] tracking-tight">
                Xác minh danh tính sinh viên trong 1 phút
              </h2>
              <p className="text-sm sm:text-[15px] text-[#a6a29a] leading-relaxed">
                Người mua có thể xem và tìm đồ ngay, nhưng để đăng bán, cho thuê hoặc rút tiền về tài khoản ngân hàng, bạn cần hoàn tất xác thực CCCD chính chủ.
              </p>
            </div>
            <Link
              to="/verify-identity"
              className="px-6 h-11 rounded-full bg-[#f4f2ee] hover:bg-white text-[#0b0b0c] text-sm font-semibold inline-flex items-center justify-center gap-2 transition self-start md:self-auto shrink-0"
            >
              <ScanLine size={16} />
              <span>Bắt đầu xác thực eKYC</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ekycSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.folio}
                  className="rounded-2xl border border-white/12 bg-white/[0.03] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded-xl bg-[#0F6B52]/25 border border-[#0F6B52]/50 text-[#6ee7b7] flex items-center justify-center">
                      <Icon size={18} />
                    </span>
                    <span className="font-mono text-xs text-[#7c7972]">
                      BƯỚC {step.folio}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#f4f2ee]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#a6a29a] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-[#e7d8b5]">
            <AlertCircle size={18} className="text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#f4f2ee]">
                Lưu ý để quét nhanh &amp; an toàn dữ liệu
              </p>
              <p className="text-[#cfc5ae] leading-relaxed">
                Giữ thẻ phẳng trong khung camera, tránh bóng đèn chiếu thẳng vào mã QR. Trình duyệt cần được cấp quyền Camera và chỉ dùng để đối chiếu xác thực tài khoản sinh viên — bạn cần đăng nhập trước khi vào trang{' '}
                <Link
                  to="/verify-identity"
                  className="text-[#6ee7b7] underline underline-offset-4 hover:text-emerald-300"
                >
                  /verify-identity
                </Link>
                .
              </p>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs sm:text-sm text-[#b8b5ad]">
            <li className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-[#6ee7b7] shrink-0" />
              <span>Chặn tài khoản ảo &amp; gian lận</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-[#6ee7b7] shrink-0" />
              <span>Quét QR CCCD trực tiếp qua camera</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-[#6ee7b7] shrink-0" />
              <span>Kiểm tra liveness chống dùng ảnh giả</span>
            </li>
          </ul>
        </section>

        {/* 4. Câu hỏi thường gặp (#faq) */}
        <section
          id="faq"
          className="scroll-mt-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-6"
        >
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6ee7b7] block">
              04 · Giải đáp nhanh
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#f4f2ee] tracking-tight">
              Câu hỏi thường gặp
            </h2>
          </div>

          <div className="border-t border-white/12 divide-y divide-white/12">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 text-left flex items-center justify-between gap-4 text-[#f4f2ee] font-semibold text-sm sm:text-base hover:text-[#6ee7b7] transition min-h-[56px]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 transition-transform text-[#8c8982] ${
                        isOpen ? 'rotate-180 text-[#6ee7b7]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 text-sm text-[#a6a29a] leading-relaxed pr-8">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="border-t border-white/12 pt-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-[#f4f2ee] tracking-tight">
                Sẵn sàng trao đổi đồ dùng cùng CampusHub?
              </h2>
              <p className="font-serif-editorial italic text-[#a6a29a] text-base">
                Khám phá các món đồ đang mở bán &amp; cho thuê tại các trạm Smart Locker ngay hôm nay.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/marketplace"
                className="px-6 h-11 bg-[#0F6B52] hover:bg-[#117A5E] text-white rounded-full text-sm font-semibold transition inline-flex items-center justify-center"
              >
                Xem Chợ sinh viên
              </Link>
              <Link
                to="/marketplace/new"
                className="px-6 h-11 bg-white/6 hover:bg-white/12 text-[#f4f2ee] border border-white/15 rounded-full text-sm font-semibold transition inline-flex items-center justify-center"
              >
                Đăng tin đầu tiên
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
