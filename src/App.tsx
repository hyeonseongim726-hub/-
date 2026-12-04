import { useState } from 'react';
import { Coffee, ArrowUpRight, Download, FolderArchive } from 'lucide-react';
import { PhotoUploaderCircle } from './components/PhotoUploaderCircle';
import { RestPageGame } from './components/RestPageGame';

const STRENGTHS = [
  {
    number: '01',
    title: '아이 눈높이에 맞춘 교실 장악력',
    description:
      '20년간 두 딸과 매일 책을 읽고 대화한 경험으로 산만한 아이도 따뜻하게 집중시키는 힘',
  },
  {
    number: '02',
    title: '꽉 찬 1차시 수업 설계',
    description:
      '도입–활동–마무리를 알차게 구성해 매주 아이만의 작은 결과물 완성하기',
  },
  {
    number: '03',
    title: '빈틈없는 소통과 성실함',
    description:
      '학부모님께 아이의 변화를 친절히 전하고, 학교 행정·일정 약속을 끝까지 지키는 책임감',
  },
] as const;

type DownloadMode = 'web' | 'source';

export default function App() {
  const [isRestPageOpen, setIsRestPageOpen] = useState(false);
  const [downloadingMode, setDownloadingMode] = useState<DownloadMode | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const handleDownloadZip = async (mode: DownloadMode) => {
    if (downloadingMode) return;
    setDownloadingMode(mode);
    setDownloadNotice(null);

    try {
      const response = await fetch(`/api/download-project?mode=${mode}`);
      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('zip')) {
        setDownloadNotice('현재 정적 웹서버 환경에서는 압축파일 내려받기를 지원하지 않습니다.');
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download =
        mode === 'web' ? 'chaekmaru-web-deploy.zip' : 'chaekmaru-source-code.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setDownloadNotice('압축파일을 내려받는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setDownloadingMode(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#171B18] flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="bg-white/90 backdrop-blur-xs shadow-[0_1px_0_rgba(15,23,42,0.06)]">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 h-18 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-editorial font-bold tracking-tight text-[#171B18] whitespace-nowrap shrink-0"
          >
            책마루 선생님
          </a>

          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-8 text-base font-medium text-[#4B5550]"
          >
            <a
              href="#top"
              className="hover:text-[#171B18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              소개
            </a>
            <a
              href="#strengths"
              className="hover:text-[#171B18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              잘하는 일
            </a>
            <a
              href="#goal"
              className="hover:text-[#171B18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              하고 싶은 일
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsRestPageOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm sm:text-base font-semibold text-white bg-[#15803D] rounded-xl shadow-[0_4px_14px_-2px_rgba(21,128,61,0.3)] hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
            >
              <Coffee className="w-4 h-4" aria-hidden="true" />
              <span>쉬어가는 페이지</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* 12-Column Bento Grid: Top (Name + Quote + Photo) -> Middle (3 Strength Cards) -> Bottom (Goal + Rest Game) */}
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Row 1 Left (8 cols): 맨 위 — 이름, 별명, 한마디 */}
          <section
            id="top"
            className="md:col-span-6 lg:col-span-8 bg-white rounded-3xl p-8 sm:p-10 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.07)] flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-sm sm:text-base font-medium text-[#4B5550] mb-5">
                <span>초등 독서논술 방과후 강사</span>
                <span aria-hidden="true">·</span>
                <span>한 장 소개</span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 mb-3">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-editorial font-bold tracking-tight text-[#171B18] text-balance">
                  김현
                </h1>
                <span className="text-xl sm:text-2xl font-editorial font-bold text-[#15803D]">
                  책마루 선생님
                </span>
              </div>

              <p className="text-lg sm:text-xl text-[#4B5550] leading-relaxed mb-8">
                아이들과 책 읽고 생각의 마루를 넓혀 주는 선생님
              </p>
            </div>

            <div className="pt-6 border-t border-[#EBEEEC]">
              <p className="text-sm font-semibold text-[#15803D] mb-2">
                선생님의 한마디
              </p>
              <blockquote className="text-xl sm:text-2xl font-editorial font-bold leading-relaxed text-[#171B18] text-balance">
                “책 속 작은 질문 하나가 아이의 큰 생각이 됩니다. 아이들과 함께 읽고, 묻고, 자라는 수업을 만들겠습니다!”
              </blockquote>
            </div>
          </section>

          {/* Row 1 Right (4 cols): 동그란 사진 자리 + 사진 올리기 */}
          <section
            aria-label="선생님 사진 자리"
            className="md:col-span-6 lg:col-span-4 bg-white rounded-3xl p-8 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.07)] flex flex-col items-center justify-center"
          >
            <PhotoUploaderCircle />
          </section>

          {/* Row 2 (3 x 4 cols): 가운데 — 잘하는 일 3가지를 카드 3개로 */}
          <section
            id="strengths"
            aria-label="잘하는 일 세 가지"
            className="md:col-span-6 lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6"
          >
            {STRENGTHS.map((item) => (
              <article
                key={item.number}
                className="bg-white rounded-3xl p-7 sm:p-8 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.07)] hover:shadow-[0_16px_40px_-8px_rgba(15,23,42,0.11)] transition-shadow duration-200 flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-lg font-bold text-[#15803D] tabular-nums">
                    {item.number}
                  </span>
                  <span className="text-xs font-medium text-[#6B756F]">잘하는 일</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-editorial font-bold text-[#171B18] leading-snug mb-3.5">
                  {item.title}
                </h2>
                <p className="text-base sm:text-lg text-[#3E4742] leading-relaxed">
                  {item.description}
                </p>
              </article>
            ))}
          </section>

          {/* Row 3 Left (8 cols): 아래 — 하고 싶은 일 (취업) */}
          <section
            id="goal"
            className="md:col-span-6 lg:col-span-8 bg-white rounded-3xl p-8 sm:p-10 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.07)] flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base font-semibold text-[#15803D] mb-4">
                <span>하고 싶은 일</span>
                <span aria-hidden="true">·</span>
                <span>취업 목표</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-editorial font-bold text-[#171B18] leading-snug text-balance mb-6">
                아이들이 책 읽는 즐거움을 느끼고, 자기 생각을 말과 글로 자유롭게 표현하도록 돕는 초등 독서논술 방과후 강사
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm sm:text-base text-[#4B5550] pt-4 border-t border-[#EBEEEC]">
              <span>초등 방과후학교 출강 희망</span>
              <span aria-hidden="true">·</span>
              <span>도입–활동–마무리 맞춤 교안 운영</span>
              <span aria-hidden="true">·</span>
              <span>학부모 소통 및 일정 준수</span>
            </div>
          </section>

          {/* Row 3 Right (4 cols): 쉬어가는 페이지 · 심심풀이 게임 벤토 카드 */}
          <section
            aria-label="쉬어가는 페이지 심심풀이 게임"
            className="md:col-span-6 lg:col-span-4 bg-[#15803D] text-white rounded-3xl p-8 shadow-[0_12px_32px_-8px_rgba(21,128,61,0.36)] flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mb-5">
                <Coffee className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-editorial font-bold mb-2.5">
                쉬어가는 페이지
              </h2>
              <p className="text-base text-white/90 leading-relaxed mb-7">
                잠시 숨 고르며 독서 소품 카드 짝을 맞추는 가벼운 심심풀이 게임입니다.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsRestPageOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-base font-semibold text-[#15803D] bg-white rounded-2xl shadow-[0_6px_18px_-4px_rgba(0,0,0,0.18)] hover:bg-[#F4FAF6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>심심풀이 게임 열기</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>

          {/* Row 4 (12 cols): 프로젝트 파일 압축 다운로드 벤토 카드 */}
          <section
            aria-label="프로젝트 파일 압축 다운로드"
            className="md:col-span-6 lg:col-span-12 bg-white rounded-3xl p-7 sm:p-8 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.07)] flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div>
              <h2 className="text-xl sm:text-2xl font-editorial font-bold text-[#171B18] mb-1.5">
                다른 웹서버에 올릴 전체 파일 받기
              </h2>
              <p className="text-sm sm:text-base text-[#4B5550] leading-relaxed">
                웹서버에 바로 올릴 수 있는 완성 파일 묶음이나 직접 수정 가능한 전체 소스코드를 압축파일(.zip)로 내려받을 수 있습니다.
              </p>
              {downloadNotice && (
                <p className="mt-2.5 text-sm font-medium text-[#B91C1C]" role="alert">
                  {downloadNotice}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={downloadingMode !== null}
                onClick={() => void handleDownloadZip('web')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold text-white bg-[#15803D] rounded-2xl shadow-[0_6px_18px_-4px_rgba(21,128,61,0.3)] hover:bg-[#166534] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  {downloadingMode === 'web'
                    ? '웹서버용 파일 압축 중...'
                    : '웹서버 올리기용 (.zip)'}
                </span>
              </button>

              <button
                type="button"
                disabled={downloadingMode !== null}
                onClick={() => void handleDownloadZip('source')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-medium text-[#171B18] bg-[#F3F5F4] rounded-2xl hover:bg-[#E7ECE8] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <FolderArchive className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                <span>
                  {downloadingMode === 'source'
                    ? '소스코드 압축 중...'
                    : '전체 소스코드 (.zip)'}
                </span>
              </button>

              <a
                href="https://vercel.com/signup"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3 text-sm sm:text-base font-medium text-[#15803D] bg-[#EEF7F0] rounded-2xl hover:bg-[#E1F1E5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <span>버셀 가입·배포 열기</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>
      </main>

      {/* 하단 안내 */}
      <footer className="max-w-6xl w-full mx-auto px-6 sm:px-8 pb-10 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#5B655F]">
        <p>김현 · 책마루 선생님 소개 페이지</p>
        <p>초등 독서논술 방과후 강사 포트폴리오</p>
      </footer>

      <RestPageGame
        isOpen={isRestPageOpen}
        onClose={() => setIsRestPageOpen(false)}
      />
    </div>
  );
}
