import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  UserCheck,
  ShoppingBag,
  Send,
  ArrowRight,
} from 'lucide-react';

export const AboutGuide = () => {
  const [activeRoleTab, setActiveRoleTab] = useState<'buyer' | 'seller'>('buyer');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const buyerSteps = [
    {
      folio: '01',
      title: 'Tìm kiếm & Lọc món đồ',
      desc: 'Vào trang Chợ, sử dụng bộ lọc để tìm theo mức giá, danh mục, hoặc trạm tủ Locker gần bạn nhất.',
    },
    {
      folio: '02',
      title: 'Đặt hàng & Thanh toán QR',
      desc: 'Bấm Đặt mua hoặc Chọn ngày thuê. Quét mã QR PayOS để thanh toán. Tiền được lưu giữ an toàn trong hệ thống Escrow.',
    },
    {
      folio: '03',
      title: 'Nhận mã PIN mở tủ',
      desc: 'Sau khi người bán mang đồ gửi vào tủ, hệ thống lập tức gửi mã PIN lấy hàng 6 số bảo mật vào trang chi tiết đơn hàng của bạn.',
    },
    {
      folio: '04',
      title: 'Mở tủ nhận đồ 24/7',
      desc: 'Đến vị trí tủ Smart Locker, nhập mã PIN để mở ngăn tủ và lấy đồ. (Nếu là đồ thuê, mang trả lại tủ khi hết hạn để nhận lại cọc).',
    },
  ];

  const sellerSteps = [
    {
      folio: '01',
      title: 'Xác thực CCCD chính chủ',
      desc: 'Đăng nhập và quét mã QR trên thẻ CCCD để kích hoạt quyền đăng bán. Hoàn tất trong 30 giây.',
    },
    {
      folio: '02',
      title: 'Đăng tin & Chọn tủ Locker',
      desc: 'Tải ảnh sản phẩm, điền giá bán/thuê và chọn vị trí trạm tủ Locker thuận tiện nhất với bạn để gửi hàng.',
    },
    {
      folio: '03',
      title: 'Mang đồ đặt vào ngăn tủ',
      desc: 'Khi có người mua thanh toán, bạn nhận mã PIN gửi đồ. Mang đồ ra tủ Locker, nhập mã để mở ngăn và đặt đồ vào trong.',
    },
    {
      folio: '04',
      title: 'Nhận tiền tự động',
      desc: 'Ngay khi người mua đến mở tủ lấy đồ thành công, tiền bán hàng lập tức được giải ngân tự động về tài khoản của bạn.',
    },
  ];

  const faqs = [
    {
      q: 'Hệ thống Smart Locker hoạt động như thế nào?',
      a: 'Sau khi người mua thanh toán đơn hàng qua PayOS, hệ thống sẽ tự động gán một ngăn tủ Locker tại vị trí người bán chọn. Người bán nhận mã PIN gửi đồ để đặt hàng vào ngăn tủ. Khi đồ đã nằm trong tủ, người mua sẽ nhận được mã PIN lấy đồ 6 số để tự đến mở tủ lấy hàng 24/7 mà không cần gặp mặt.',
    },
    {
      q: 'Tiền của tôi có được an toàn khi mua hàng không?',
      a: 'Hoàn toàn an toàn! CampusHub áp dụng cơ chế thanh toán tạm giữ Escrow: Tiền của người mua sẽ được hệ thống giữ an toàn và chỉ chuyển cho người bán sau khi người mua mở tủ kiểm tra và nhận hàng thành công. Nếu người bán không gửi đồ đúng hẹn, hệ thống sẽ tự động hoàn 100% tiền cho người mua.',
    },
    {
      q: 'Quy trình thuê đồ và hoàn tiền cọc diễn ra thế nào?',
      a: 'Khi thuê đồ, bạn chỉ cần trả phí thuê tính theo ngày và một khoản tiền cọc đảm bảo. Khi hết thời hạn thuê, bạn mang đồ gửi lại vào trạm tủ Smart Locker. Người cho thuê nhận lại đồ và kiểm tra, sau đó hệ thống sẽ tự động hoàn trả 100% tiền cọc về tài khoản của bạn.',
    },
    {
      q: 'Tại sao tôi cần xác minh danh tính bằng CCCD?',
      a: 'Để đảm bảo an toàn tuyệt đối cho cộng đồng sinh viên, loại trừ tài khoản ảo, lừa đảo và gian lận. Hệ thống tích hợp camera quét mã QR trên thẻ CCCD theo chuẩn Bộ Công an, giúp xác thực danh tính nhanh chóng, không lưu giữ ảnh thô nhạy cảm.',
    },
    {
      q: 'Tôi có thể đến lấy đồ vào ban đêm hoặc cuối tuần không?',
      a: 'Có! Hệ thống tủ Smart Locker đặt tại các sảnh chính Tòa nhà A, Thư viện và Ký túc xá hoạt động tự động 24/7. Bạn có thể đến nhập mã PIN mở tủ lấy đồ bất kỳ lúc nào thuận tiện trong thời hạn nhận hàng.',
    },
  ];

  const currentSteps = activeRoleTab === 'buyer' ? buyerSteps : sellerSteps;

  return (
    <div className="min-h-screen bg-[#F5EFE2] text-[#2C241B] font-sans pb-16">
      {/* 1. Editorial Ledger Hero */}
      <section className="ledger-paper-surface border-b border-[#2C241B] py-12 sm:py-16">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-4xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF5EB] border border-[#D5C7AE] font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C4F3E]">
              <span>// SỐ 01 · KÝ QUỸ PAYOS &amp; SMART LOCKER 24/7</span>
            </div>

            <p className="font-serif-editorial italic text-lg sm:text-xl text-[#514537]">
              Nền tảng giao nhận tự động dành cho cộng đồng sinh viên
            </p>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold text-[#2C241B] tracking-tight leading-[1.08]">
              Mua bán, cho thuê &amp; giao nhận qua{' '}
              <span className="text-[#0F6B52] underline decoration-[#CDBB98] decoration-2 underline-offset-8">
                Smart Locker
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#514537] max-w-2xl mx-auto leading-relaxed">
              CampusHub kết nối sinh viên trao đổi giáo trình, máy tính và đồ dùng ký túc xá.
              Tự động hóa giao nhận 24/7 không cần hẹn gặp, bảo đảm thanh toán 100% qua cơ chế ký quỹ Escrow.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/marketplace"
                className="px-6 py-3 bg-[#2C241B] hover:bg-[#423629] text-[#FAF5EB] rounded-none text-sm font-semibold transition inline-flex items-center gap-2 min-h-[44px]"
              >
                <ShoppingBag size={16} />
                <span>Khám phá Chợ sinh viên</span>
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/marketplace/new"
                className="px-5 py-3 bg-[#FAF5EB] hover:bg-[#ECE3D0] border border-[#2C241B] text-[#2C241B] rounded-none text-sm font-semibold transition inline-flex items-center gap-2 min-h-[44px]"
              >
                <Send size={15} />
                <span>Đăng tin thanh lý ngay</span>
              </Link>
            </div>
          </div>

          {/* 3 Value Pillars in Ledger Frame */}
          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#2C241B] bg-[#FAF5EB] divide-y md:divide-y-0 md:divide-x divide-[#D5C7AE] max-w-5xl mx-auto">
            <div className="p-6 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#5C4F3E]">
                  MỤC 01
                </span>
                <Lock size={16} className="text-[#0F6B52]" />
              </div>
              <h3 className="font-display font-bold text-[#2C241B] text-base">
                Giao nhận Tủ Smart Locker
              </h3>
              <p className="text-xs sm:text-[13px] text-[#514537] leading-relaxed">
                Người bán gửi đồ vào ngăn tủ, người mua tự nhập mã PIN lấy đồ 24/7. Không tốn thời gian hẹn gặp.
              </p>
            </div>

            <div className="p-6 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#5C4F3E]">
                  MỤC 02
                </span>
                <ShieldCheck size={16} className="text-[#0F6B52]" />
              </div>
              <h3 className="font-display font-bold text-[#2C241B] text-base">
                Thanh toán Bảo đảm Escrow
              </h3>
              <p className="text-xs sm:text-[13px] text-[#514537] leading-relaxed">
                Tiền được hệ thống tạm giữ an toàn. Chỉ giải ngân cho người bán khi người mua đã kiểm tra và nhận đồ.
              </p>
            </div>

            <div className="p-6 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#5C4F3E]">
                  MỤC 03
                </span>
                <UserCheck size={16} className="text-[#0F6B52]" />
              </div>
              <h3 className="font-display font-bold text-[#2C241B] text-base">
                Xác minh Danh tính CCCD
              </h3>
              <p className="text-xs sm:text-[13px] text-[#514537] leading-relaxed">
                Công nghệ quét mã QR CCCD chuẩn hóa, đảm bảo mọi thành viên giao dịch đều là sinh viên thật.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Folio Spread: Về Dự Án & Tác giả */}
      <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-[#FAF5EB] border border-[#2C241B] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F6B52] font-semibold block">
                // VỀ DỰ ÁN &amp; SỨ MỆNH
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight leading-snug">
                Tái sinh vòng đời đồ dùng sinh viên — Văn minh, Tiết kiệm &amp; Tự động hóa
              </h2>
              <p className="font-serif-editorial italic text-base text-[#514537] leading-relaxed">
                “Mỗi món giáo trình hay thiết bị học tập được chuyển giao gọn gàng qua một ngăn tủ là một lần tiết kiệm chi phí cho tân sinh viên.”
              </p>
              <div className="ledger-rule-dashed pt-4 space-y-3 text-[#514537] text-sm leading-relaxed">
                <p>
                  Mỗi kỳ học kết thúc, hàng nghìn cuốn giáo trình đại cương, sách bài tập, máy tính cầm tay và đồ dùng sinh hoạt KTX còn mới nguyên nhưng không còn nhu cầu sử dụng. Ngược lại, tân sinh viên lại phải bỏ ra chi phí lớn để mua mới.
                </p>
                <p>
                  <strong className="text-[#2C241B]">CampusHub</strong> ra đời để kết nối hai nhu cầu đó, đồng thời loại bỏ rào cản lớn nhất: <em>sự bất tiện và rủi ro khi hẹn gặp mặt trực tiếp</em>. Bằng việc ứng dụng mạng lưới tủ <strong className="text-[#2C241B]">Smart Locker</strong> đặt ngay tại sảnh KTX và giảng đường, việc trao đổi đồ dùng trở nên đơn giản như nhận bưu phẩm tự động.
                </p>
              </div>
            </div>

            {/* Dark Glass Author Card */}
            <div className="lg:col-span-4 ledger-glass-panel p-6 space-y-4">
              <div className="flex items-center gap-3 border-b border-white/15 pb-4">
                <div className="w-11 h-11 bg-[#0F6B52] text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
                  C
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#FAF5EB]">Phạm Hữu Cảnh</h3>
                  <span className="text-xs text-[#D2EBE2] font-medium block">
                    Tác giả &amp; Nhà phát triển hệ thống
                  </span>
                  <span className="font-mono text-[11px] text-[#C9C9C9] block mt-0.5">
                    Khoa Công nghệ Thông tin
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-[#D4D4D4]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#4ADE80] shrink-0 mt-0.5" />
                  <span>Kiến trúc Full-Stack Spring Boot &amp; React</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#4ADE80] shrink-0 mt-0.5" />
                  <span>Tích hợp hệ thống Smart Locker &amp; QR CCCD</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#4ADE80] shrink-0 mt-0.5" />
                  <span>Cổng thanh toán tự động PayOS &amp; VietQR</span>
                </div>
              </div>

              <div className="pt-3 border-t border-white/15 flex items-center justify-between font-mono text-[11px] text-[#C9C9C9]">
                <span>LIÊN HỆ</span>
                <strong className="text-[#FAF5EB]">canh.ph@campushub.vn</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Quy trình 4 bước (Ledger Folio) */}
      <section id="how-it-works" className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#D5C7AE]">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] font-semibold text-[#0F6B52] uppercase tracking-[0.1em] block">
              // QUY TRÌNH SỔ CÁI
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight">
              Giao nhận qua Smart Locker trong 4 bước
            </h2>
          </div>

          {/* Role Tabs */}
          <div className="inline-flex border border-[#2C241B] bg-[#FAF5EB] p-0.5 text-xs font-semibold self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveRoleTab('buyer')}
              className={`px-4 py-2 transition min-h-[40px] ${
                activeRoleTab === 'buyer'
                  ? 'bg-[#2C241B] text-[#FAF5EB]'
                  : 'text-[#5C4F3E] hover:text-[#2C241B]'
              }`}
            >
              Người Mua / Thuê đồ
            </button>
            <button
              type="button"
              onClick={() => setActiveRoleTab('seller')}
              className={`px-4 py-2 transition min-h-[40px] ${
                activeRoleTab === 'seller'
                  ? 'bg-[#2C241B] text-[#FAF5EB]'
                  : 'text-[#5C4F3E] hover:text-[#2C241B]'
              }`}
            >
              Người Bán / Cho thuê
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[#2C241B] bg-[#FAF5EB] divide-y md:divide-y-0 md:divide-x divide-[#D5C7AE]">
          {currentSteps.map((step) => (
            <div key={step.folio} className="p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-dashed border-[#D5C7AE] pb-2">
                <span className="font-mono text-xs font-bold tabular-nums text-[#0F6B52]">
                  BƯỚC {step.folio}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C4F3E]">
                  {activeRoleTab === 'buyer' ? 'MUA / THUÊ' : 'BÁN / GỬI'}
                </span>
              </div>
              <h3 className="font-display font-bold text-[#2C241B] text-base">{step.title}</h3>
              <p className="text-xs sm:text-[13px] text-[#514537] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Mạng lưới trạm tủ Smart Locker (Dark Glass Panel) */}
      <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="ledger-glass-panel p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="font-mono text-[11px] font-semibold text-[#4ADE80] uppercase tracking-[0.1em] block">
                // HỆ SINH THÁI TRẠM TỦ
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EB] tracking-tight">
                Mạng Lưới Smart Locker trong Khuôn Viên
              </h2>
              <p className="text-[#D4D4D4] text-xs sm:text-sm max-w-xl leading-relaxed">
                Các trạm tủ được bố trí tại những điểm nút sinh hoạt chính của sinh viên, mở cửa 24/7 với khóa điện tử tự động.
              </p>
            </div>
            <Link
              to="/smart-locker"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F6B52] hover:bg-[#117A5E] text-white text-xs font-semibold transition self-start md:self-auto min-h-[44px]"
            >
              <span>Xem mô phỏng tủ 3D</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { code: 'LK-A1', name: 'Tủ Khu A - Tầng 1', loc: 'Sảnh chính Tòa nhà A, Giảng đường Trung tâm' },
              { code: 'LK-B2', name: 'Tủ Thư Viện - Tầng 2', loc: 'Khu tự học Thư viện Trung tâm sinh viên' },
              { code: 'LK-C1', name: 'Tủ Ký Túc Xá C1', loc: 'Sảnh Ký túc xá Khu B, Tòa nhà C1' },
            ].map((station) => (
              <div key={station.code} className="bg-white/5 p-5 border border-white/15 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 font-mono text-[10px] font-semibold bg-[#0F6B52]/30 text-[#6EE7B7] border border-[#0F6B52]/60">
                    HOẠT ĐỘNG 24/7
                  </span>
                  <span className="text-xs font-mono text-[#C9C9C9]">{station.code}</span>
                </div>
                <h4 className="font-display font-bold text-[#FAF5EB] text-base">{station.name}</h4>
                <p className="text-xs text-[#D4D4D4]">{station.loc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Câu hỏi thường gặp (FAQ) */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="font-mono text-[11px] font-semibold text-[#0F6B52] uppercase tracking-[0.1em] block">
            // HỖ TRỢ &amp; GIẢI ĐÁP
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight">
            Câu Hỏi Thường Gặp (FAQ)
          </h2>
        </div>

        <div className="border border-[#2C241B] bg-[#FAF5EB] divide-y divide-[#D5C7AE]">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 text-[#2C241B] font-semibold text-sm hover:text-[#0F6B52] transition min-h-[52px]"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle size={16} className="text-[#0F6B52] shrink-0" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 transition-transform text-[#5C4F3E] ${
                      isOpen ? 'rotate-180 text-[#0F6B52]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-3 text-xs sm:text-[13px] text-[#514537] leading-relaxed border-t border-dashed border-[#D5C7AE] bg-[#F5EFE2]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Call to Action */}
      <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="ledger-paper-surface border border-[#2C241B] p-8 sm:p-12 text-center space-y-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C4F3E] block">
            // BẮT ĐẦU GIAO DỊCH
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#2C241B] tracking-tight">
            Sẵn sàng trải nghiệm CampusHub ngay hôm nay?
          </h2>
          <p className="font-serif-editorial italic text-[#514537] text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Tham gia cộng đồng sinh viên văn minh, trao gửi đồ dùng và trải nghiệm giao nhận Smart Locker 24/7 an tâm tuyệt đối.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/marketplace"
              className="px-6 py-3 bg-[#0F6B52] hover:bg-[#0A5440] text-white rounded-none text-sm font-semibold transition min-h-[44px] inline-flex items-center"
            >
              Xem các món đồ đang bán &amp; cho thuê
            </Link>
            <Link
              to="/marketplace/new"
              className="px-6 py-3 bg-[#FAF5EB] hover:bg-[#ECE3D0] text-[#2C241B] border border-[#2C241B] rounded-none text-sm font-semibold transition min-h-[44px] inline-flex items-center"
            >
              Đăng tin thanh lý đầu tiên
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
