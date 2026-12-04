import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  Coffee,
  Feather,
  Pencil,
  RotateCcw,
  Search,
  Sprout,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';
type Difficulty = 'easy' | 'normal';

interface CardItem {
  uid: number;
  pairId: string;
  label: string;
  matched: boolean;
}

interface PairDefinition {
  id: string;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const PAIR_POOL: PairDefinition[] = [
  { id: 'storybook', label: '동화책', Icon: BookOpen },
  { id: 'bookmark', label: '책갈피', Icon: Bookmark },
  { id: 'pen', label: '만년필', Icon: Feather },
  { id: 'magnifier', label: '돋보기', Icon: Search },
  { id: 'sprout', label: '초록잎', Icon: Sprout },
  { id: 'tea', label: '따뜻한 차', Icon: Coffee },
  { id: 'pencil', label: '연필', Icon: Pencil },
  { id: 'sun', label: '아침 해', Icon: Sun },
];

const ENCOURAGEMENTS = [
  '책 한 권이 아이의 마음속에 넓은 마루를 만들어 줍니다.',
  '잠시 쉬어 가는 시간도 다음 이야기를 여는 좋은 쉼표입니다.',
  '작은 질문 하나를 기억하는 눈이 큰 생각을 키웁니다.',
];

const BEST_RECORD_KEY = 'chaekmaru_game_best_v1';

interface BestRecords {
  easy?: number;
  normal?: number;
}

function readBestRecords(): BestRecords {
  try {
    const raw = window.localStorage.getItem(BEST_RECORD_KEY);
    return raw ? (JSON.parse(raw) as BestRecords) : {};
  } catch {
    return {};
  }
}

function shuffleCards(pairCount: number): CardItem[] {
  const chosen = PAIR_POOL.slice(0, pairCount);
  const deck: CardItem[] = [];
  let uid = 1;
  chosen.forEach((pair) => {
    deck.push({ uid: uid++, pairId: pair.id, label: pair.label, matched: false });
    deck.push({ uid: uid++, pairId: pair.id, label: pair.label, matched: false });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

interface RestPageGameProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RestPageGame({ isOpen, onClose }: RestPageGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [cards, setCards] = useState<CardItem[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bestRecords, setBestRecords] = useState<BestRecords>(readBestRecords);
  const [quoteIndex, setQuoteIndex] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const checkTimerRef = useRef<number | null>(null);

  const playSound = useCallback(
    (kind: 'flip' | 'match' | 'win') => {
      if (!soundEnabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const now = ctx.currentTime;
        const notes =
          kind === 'flip'
            ? [523.25]
            : kind === 'match'
              ? [523.25, 659.25]
              : [523.25, 659.25, 783.99, 1046.5];

        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.001, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.2);
        });
      } catch {
        // Ignore audio context restriction errors
      }
    },
    [soundEnabled],
  );

  const clearPendingCheck = useCallback(() => {
    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
  }, []);

  const startNewRound = useCallback(
    (selectedDiff: Difficulty) => {
      clearPendingCheck();
      const pairCount = selectedDiff === 'easy' ? 6 : 8;
      setDifficulty(selectedDiff);
      setCards(shuffleCards(pairCount));
      setFlippedIndices([]);
      setIsChecking(false);
      setMoves(0);
      setElapsedSeconds(0);
      setGameState('PLAYING');
    },
    [clearPendingCheck],
  );

  useEffect(() => {
    if (!isOpen) {
      clearPendingCheck();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, clearPendingCheck]);

  useEffect(() => {
    if (!isOpen || gameState !== 'PLAYING') return;
    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isOpen, gameState]);

  useEffect(() => {
    return () => {
      clearPendingCheck();
    };
  }, [clearPendingCheck]);

  const matchedPairs = useMemo(
    () => cards.filter((c) => c.matched).length / 2,
    [cards],
  );
  const totalPairs = difficulty === 'easy' ? 6 : 8;

  const handleCardClick = (index: number) => {
    if (gameState !== 'PLAYING' || isChecking) return;
    const target = cards[index];
    if (!target || target.matched || flippedIndices.includes(index)) return;

    playSound('flip');
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = cards[firstIdx];
      const secondCard = cards[secondIdx];
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      setIsChecking(true);

      if (firstCard.pairId === secondCard.pairId) {
        checkTimerRef.current = window.setTimeout(() => {
          setCards((prev) => {
            const updated = prev.map((c, idx) =>
              idx === firstIdx || idx === secondIdx ? { ...c, matched: true } : c,
            );
            const allMatched = updated.every((c) => c.matched);
            if (allMatched) {
              playSound('win');
              setQuoteIndex((q) => (q + 1) % ENCOURAGEMENTS.length);
              setBestRecords((prevBest) => {
                const currentBest = prevBest[difficulty];
                if (currentBest === undefined || nextMoves < currentBest) {
                  const nextBest = { ...prevBest, [difficulty]: nextMoves };
                  try {
                    window.localStorage.setItem(BEST_RECORD_KEY, JSON.stringify(nextBest));
                  } catch {
                    // Ignore storage error
                  }
                  return nextBest;
                }
                return prevBest;
              });
              setGameState('ROUND_SUMMARY');
            } else {
              playSound('match');
            }
            return updated;
          });
          setFlippedIndices([]);
          setIsChecking(false);
        }, 280);
      } else {
        checkTimerRef.current = window.setTimeout(() => {
          setFlippedIndices([]);
          setIsChecking(false);
        }, 680);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B18]/40 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rest-page-title"
    >
      <div className="relative w-full max-w-3xl bg-white rounded-3xl p-6 sm:p-8 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.22)] my-auto">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#EBEEEC]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#F0F7F2] flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="rest-page-title"
                className="text-xl sm:text-2xl font-editorial font-bold text-[#171B18] truncate"
              >
                쉬어가는 페이지 · 책마루 짝맞추기
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#171B18] bg-[#F3F5F4] rounded-xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#15803D]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>닫기</span>
          </button>
        </div>

        {gameState === 'TITLE_MENU' && (
          <div className="py-8 sm:py-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#F0F7F2] shadow-[0_8px_20px_-6px_rgba(21,128,61,0.18)] flex items-center justify-center mb-5">
              <BookOpen className="w-8 h-8 text-[#15803D]" aria-hidden="true" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-editorial font-bold text-[#171B18] mb-3">
              잠시 숨 고르는 독서 소품 카드 놀이
            </h3>
            <p className="text-base sm:text-lg text-[#4B5550] max-w-lg leading-relaxed mb-8">
              카드를 한 장씩 뒤집어 같은 독서 소품 짝을 모두 찾아보세요. 서두르지 않고 편안하게 즐기시면 됩니다.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 mb-8">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F3F5F4] rounded-2xl">
                <button
                  type="button"
                  onClick={() => setDifficulty('easy')}
                  className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === 'easy'
                      ? 'bg-white text-[#171B18] shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                      : 'text-[#4B5550] hover:text-[#171B18]'
                  }`}
                >
                  가볍게 (12장 · 6쌍)
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('normal')}
                  className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === 'normal'
                      ? 'bg-white text-[#171B18] shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                      : 'text-[#4B5550] hover:text-[#171B18]'
                  }`}
                >
                  차분하게 (16장 · 8쌍)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#171B18] bg-[#F3F5F4] rounded-2xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                    <span>소리 켜짐</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-[#4B5550]" aria-hidden="true" />
                    <span>소리 꺼짐</span>
                  </>
                )}
              </button>
            </div>

            {bestRecords[difficulty] !== undefined && (
              <p className="text-sm text-[#4B5550] mb-6 tabular-nums">
                이 난이도 최고 기록: <strong className="text-[#171B18]">{bestRecords[difficulty]}번</strong> 시도
              </p>
            )}

            <button
              type="button"
              onClick={() => startNewRound(difficulty)}
              className="px-8 py-3.5 text-lg font-semibold text-white bg-[#15803D] rounded-2xl shadow-[0_8px_20px_-4px_rgba(21,128,61,0.35)] hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
            >
              게임 시작하기
            </button>
          </div>
        )}

        {gameState === 'PLAYING' && (
          <div className="pt-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-[#EBEEEC]">
              <div className="flex flex-wrap items-center gap-5 text-base text-[#4B5550] tabular-nums">
                <span>
                  찾은 짝 <strong className="text-[#171B18] font-semibold">{matchedPairs} / {totalPairs}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  시도 <strong className="text-[#171B18] font-semibold">{moves}회</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  시간 <strong className="text-[#171B18] font-semibold">{formatSeconds(elapsedSeconds)}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#171B18] bg-[#F3F5F4] rounded-xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={soundEnabled ? '소리 끄기' : '소리 켜기'}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#4B5550]" aria-hidden="true" />
                  )}
                  <span>{soundEnabled ? '소리 켜짐' : '소리 꺼짐'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewRound(difficulty)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#171B18] bg-[#F3F5F4] rounded-xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>새로 섞기</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
              {cards.map((card, index) => {
                const isFlipped = card.matched || flippedIndices.includes(index);
                const pairDef = PAIR_POOL.find((p) => p.id === card.pairId);
                const IconComp = pairDef?.Icon ?? BookOpen;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleCardClick(index)}
                    disabled={card.matched}
                    aria-label={
                      isFlipped
                        ? `${card.label} 카드${card.matched ? ' (짝 맞춤)' : ''}`
                        : `${index + 1}번 뒷면 카드`
                    }
                    className={`min-h-[90px] sm:min-h-[106px] rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] ${
                      card.matched
                        ? 'bg-[#EEF7F0] text-[#14532D] shadow-[inset_0_0_0_2px_#15803D] cursor-default'
                        : isFlipped
                          ? 'bg-white text-[#171B18] shadow-[0_8px_22px_-4px_rgba(21,128,61,0.18)] ring-2 ring-[#15803D] scale-[1.01]'
                          : 'bg-[#F3F5F4] text-[#4B5550] shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] hover:bg-[#EAEFEA] active:scale-95'
                    }`}
                  >
                    {isFlipped ? (
                      <>
                        <div className="relative flex items-center justify-center">
                          <IconComp className="w-7 h-7 sm:w-8 sm:h-8 text-[#15803D]" aria-hidden={true} />
                          {card.matched && (
                            <Check className="w-4 h-4 text-[#15803D] ml-1" aria-hidden="true" />
                          )}
                        </div>
                        <span className="text-sm sm:text-base font-semibold whitespace-nowrap">
                          {card.label}
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 opacity-75">
                        <BookOpen className="w-6 h-6 text-[#5B7463]" aria-hidden="true" />
                        <span className="text-xs font-medium text-[#5B7463]">책마루</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {gameState === 'ROUND_SUMMARY' && (
          <div className="py-8 sm:py-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#EEF7F0] shadow-[0_8px_20px_-6px_rgba(21,128,61,0.2)] flex items-center justify-center mb-5">
              <Check className="w-8 h-8 text-[#15803D]" aria-hidden="true" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-editorial font-bold text-[#171B18] mb-3">
              짝을 모두 찾으셨습니다!
            </h3>
            <p className="text-base sm:text-lg text-[#4B5550] mb-6 max-w-md leading-relaxed">
              “{ENCOURAGEMENTS[quoteIndex]}”
            </p>

            <div className="flex flex-wrap items-center justify-center gap-6 px-6 py-4 bg-[#F5F7F5] rounded-2xl mb-8 text-base tabular-nums">
              <span>
                총 시도 <strong className="text-[#171B18] font-bold">{moves}회</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                걸린 시간 <strong className="text-[#171B18] font-bold">{formatSeconds(elapsedSeconds)}</strong>
              </span>
              {bestRecords[difficulty] !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    최고 기록 <strong className="text-[#15803D] font-bold">{bestRecords[difficulty]}회</strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startNewRound(difficulty)}
                className="inline-flex items-center gap-2 px-6 py-3 text-base font-semibold text-white bg-[#15803D] rounded-2xl shadow-[0_8px_20px_-4px_rgba(21,128,61,0.32)] hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>다시 하기</span>
              </button>
              <button
                type="button"
                onClick={() => setGameState('TITLE_MENU')}
                className="px-5 py-3 text-base font-medium text-[#171B18] bg-[#F3F5F4] rounded-2xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                난이도 고르기
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 text-base font-medium text-[#4B5550] bg-[#F3F5F4] rounded-2xl hover:text-[#171B18] hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                소개 페이지로 돌아가기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
