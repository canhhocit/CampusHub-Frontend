import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ChevronDown,
  ShoppingBag,
  Send,
  ArrowRight,
  KeyRound,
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
      title: 'Tìm kiếm & lọc món đồ',
      desc: 'Vào trang Chợ, dùng bộ lọc để tìm theo mức giá, danh mục hoặc trạm tủ Locker gần khu giảng đường của bạn.',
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
      desc: 'Đến trạm Smart Locker, nhập mã PIN để mở ngăn tủ và nhận đồ. Nếu là đồ thuê, gửi lại tủ khi hết hạn để hoàn cọc.',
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
    <div className="min-h-screen bg-[#F5EFE2] text-[#2C241B] font-sans pb-20">
      {/* 1. Asymmetric Editorial Hero */}
      <section className="ledger-paper-surface border-b border-[#DFD3BE] py-14 sm:py-20">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7 space-y-6">
              <p className="font-serif-editorial italic text-lg sm:text-xl text-[#514537]">
                Chợ sinh viên &amp; tủ nhận đồ tự động trong khuôn viên trường
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold text-[#2C241B] tracking-[-0.025em] leading-[1.06]">
                Mua bán, cho thuê và giao nhận qua Smart Locker.
              </h1>

              <p className="text-base text-[#514537] max-w-xl leading-relaxed">
                Trao đổi giáo trình, máy tính và đồ dùng ký túc xá mà không cần hẹn gặp mặt. Thanh toán được giữ ký quỹ qua PayOS cho đến khi bạn mở tủ nhận đúng món đồ.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/marketplace"
                  className="px-6 h-11 bg-[#2C241B] hover:bg-[#423629] text-[#FAF5EB] rounded-full text-sm font-semibold transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag size={16} />
                  <span>Khám phá Chợ sinh viên</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to="/marketplace/new"
                  className="px-6 h-11 bg-[#FAF5EB] hover:bg-[#ECE3D0] border border-[#DFD3BE] text-[#2C241B] rounded-full text-sm font-semibold transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
                >
                  <Send size={15} />
                  <span>Đăng tin ngay</span>
                </Link>
              </div>
            </div>

            {/* Right Tactile Dark-Glass Ledger Card */}
            <div className="lg:col-span-5">
              <div className="ledger-glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#C9C9C9] block">
                      Phiên giao nhận mẫu
                    </span>
                    <span className="text-base font-semibold text-[#FAF5EB]">
                      Ký quỹ PayOS · Tủ LK-A1
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#0F6B52]/35 text-[#6EE7B7] font-mono text-[11px] font-medium border border-[#0F6B52]/60">
                    24/7
                  </span>
                </div>

                <div className="space-y-3.5 text-sm">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={17} className="text-[#6EE7B7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#FAF5EB]">Tiền giữ ký quỹ an toàn</p>
                      <p className="text-xs text-[#C9C9C9] leading-relaxed">
                        Chỉ giải ngân cho người bán sau khi bạn xác nhận đã mở tủ lấy hàng.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-3.5 flex items-start gap-3">
                    <KeyRound size={17} className="text-[#6EE7B7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#FAF5EB]">Mã PIN 6 số riêng biệt</p>
                      <p className="text-xs text-[#C9C9C9] leading-relaxed">
                        Người bán gửi vào tủ, người mua tự nhập PIN mở ngăn bất kỳ lúc nào.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-3.5 flex items-start gap-3">
                    <Lock size={17} className="text-[#6EE7B7] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#FAF5EB]">Xác thực sinh viên bằng CCCD</p>
                      <p className="text-xs text-[#C9C9C9] leading-relaxed">
                        Quét mã QR CCCD giúp loại trừ tài khoản ảo và hạn chế rủi ro giao dịch.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Open Paper Editorial Story & Author */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-b border-[#DFD3BE]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight leading-snug">
              Tái sinh vòng đời đồ dùng sinh viên — Văn minh và chủ động hơn
            </h2>
            <p className="font-serif-editorial italic text-lg text-[#514537] leading-relaxed">
              “Mỗi cuốn giáo trình hay chiếc máy tính được chuyển giao gọn gàng qua một ngăn tủ là một lần tiết kiệm chi phí cho tân sinh viên.”
            </p>
            <div className="space-y-3 text-[#514537] text-[15px] leading-relaxed max-w-2xl">
              <p>
                Mỗi kỳ học kết thúc, hàng nghìn cuốn giáo trình đại cương, sách bài tập, máy tính cầm tay và đồ dùng ký túc xá còn mới nhưng không còn nhu cầu sử dụng. Ngược lại, tân sinh viên lại phải bỏ ra chi phí lớn để mua mới.
              </p>
              <p>
                <strong className="text-[#2C241B]">CampusHub</strong> giải quyết rào cản lớn nhất của việc trao đổi đồ cũ: sự bất tiện khi phải hẹn gặp mặt trực tiếp. Nhờ mạng lưới tủ <strong className="text-[#2C241B]">Smart Locker</strong> đặt tại sảnh giảng đường và ký túc xá, việc mua bán hoặc thuê đồ diễn ra tự nhiên như nhận bưu phẩm.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-8 lg:border-l lg:border-[#DFD3BE] space-y-5">
            <div className="space-y-1">
              <span className="font-serif-editorial italic text-sm text-[#5C4F3E]">
                Tác giả &amp; phát triển hệ thống
              </span>
              <h3 className="text-xl font-bold text-[#2C241B]">Phạm Hữu Cảnh</h3>
              <p className="text-xs text-[#5C4F3E]">Khoa Công nghệ Thông tin</p>
            </div>

            <ul className="space-y-2.5 text-sm text-[#514537] border-t border-dashed border-[#DFD3BE] pt-4">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F6B52] shrink-0 mt-0.5" />
                <span>Kiến trúc Full-Stack Spring Boot &amp; React</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F6B52] shrink-0 mt-0.5" />
                <span>Tích hợp hệ thống Smart Locker &amp; quét QR CCCD</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F6B52] shrink-0 mt-0.5" />
                <span>Cổng thanh toán ký quỹ tự động PayOS &amp; VietQR</span>
              </li>
            </ul>

            <div className="pt-2 text-xs font-mono text-[#5C4F3E]">
              canh.ph@campushub.vn
            </div>
          </div>
        </div>
      </section>

      {/* 3. Quy trình 4 bước (Editorial Numbered List, no boxy grid) */}
      <section id="how-it-works" className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="font-serif-editorial italic text-base text-[#514537]">
              Hướng dẫn theo vai trò
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight">
              Giao nhận qua Smart Locker trong 4 bước
            </h2>
          </div>

          <div className="inline-flex rounded-full border border-[#DFD3BE] bg-[#FAF5EB] p-1 text-xs font-semibold self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveRoleTab('buyer')}
              className={`px-4 h-10 rounded-full inline-flex items-center justify-center transition ${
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
              className={`px-4 h-10 rounded-full inline-flex items-center justify-center transition ${
                activeRoleTab === 'seller'
                  ? 'bg-[#2C241B] text-[#FAF5EB]'
                  : 'text-[#5C4F3E] hover:text-[#2C241B]'
              }`}
            >
              Người Bán / Cho thuê
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 border-t border-[#DFD3BE] pt-8">
          {currentSteps.map((step) => (
            <div key={step.folio} className="flex items-start gap-5 pb-6 border-b border-dashed border-[#DFD3BE]">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0F6B52] shrink-0 leading-none pt-0.5">
                {step.folio}
              </span>
              <div className="space-y-1.5">
                <h3 className="font-bold text-[#2C241B] text-base">{step.title}</h3>
                <p className="text-sm text-[#514537] leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Mạng lưới trạm tủ Smart Locker */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="ledger-glass-panel rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="font-serif-editorial italic text-base text-[#D2EBE2]">
                Hệ sinh thái trạm tủ trong khuôn viên
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#FAF5EB] tracking-tight">
                Mạng lưới Smart Locker 24/7
              </h2>
            </div>
            <Link
              to="/smart-locker"
              className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-full bg-[#0F6B52] hover:bg-[#117A5E] text-white text-xs font-semibold transition self-start md:self-auto"
            >
              <span>Xem mô phỏng tủ 3D</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-white/12 border-t border-white/12">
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
                  <span className="font-mono text-xs text-[#6EE7B7] w-14 shrink-0">{station.code}</span>
                  <div>
                    <h4 className="font-semibold text-[#FAF5EB] text-sm sm:text-base">{station.name}</h4>
                    <p className="text-xs text-[#C9C9C9]">{station.loc}</p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#D2EBE2] self-start sm:self-center">
                  Hoạt động 24/7
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Câu hỏi thường gặp (FAQ) */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="space-y-1.5">
          <p className="font-serif-editorial italic text-base text-[#514537]">
            Giải đáp nhanh
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2C241B] tracking-tight">
            Câu hỏi thường gặp
          </h2>
        </div>

        <div className="border-t border-[#DFD3BE] divide-y divide-[#DFD3BE]">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                  className="w-full py-4 sm:py-5 text-left flex items-center justify-between gap-4 text-[#2C241B] font-semibold text-sm sm:text-base hover:text-[#0F6B52] transition min-h-[52px]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={17}
                    className={`shrink-0 transition-transform text-[#5C4F3E] ${
                      isOpen ? 'rotate-180 text-[#0F6B52]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pb-5 text-sm text-[#514537] leading-relaxed pr-8">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Calm Editorial Closing */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="border-t border-[#DFD3BE] pt-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#2C241B] tracking-tight">
              Sẵn sàng trao đổi đồ dùng cùng CampusHub?
            </h2>
            <p className="font-serif-editorial italic text-[#514537] text-base">
              Khám phá các món đồ đang mở bán &amp; cho thuê tại các trạm Smart Locker ngay hôm nay.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/marketplace"
              className="px-6 h-11 bg-[#0F6B52] hover:bg-[#0A5440] text-white rounded-full text-sm font-semibold transition inline-flex items-center justify-center"
            >
              Xem Chợ sinh viên
            </Link>
            <Link
              to="/marketplace/new"
              className="px-6 h-11 bg-[#FAF5EB] hover:bg-[#ECE3D0] text-[#2C241B] border border-[#DFD3BE] rounded-full text-sm font-semibold transition inline-flex items-center justify-center"
            >
              Đăng tin đầu tiên
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
