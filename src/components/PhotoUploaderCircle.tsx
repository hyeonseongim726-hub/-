import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, RotateCcw, Trash2, BookOpen } from 'lucide-react';

const DEFAULT_PHOTO_SRC = './src/assets/images/chaekmaru_reading_desk_1796266020474.jpg';
const STORAGE_KEY = 'chaekmaru_teacher_photo_v1';

type PhotoMode = 'default' | 'custom' | 'empty';

interface StoredPhotoState {
  mode: PhotoMode;
  customUrl?: string;
}

function readInitialPhotoState(): StoredPhotoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { mode: 'default' };
    const parsed = JSON.parse(raw) as StoredPhotoState;
    if (parsed.mode === 'custom' && parsed.customUrl) {
      return parsed;
    }
    if (parsed.mode === 'empty') {
      return { mode: 'empty' };
    }
    return { mode: 'default' };
  } catch {
    return { mode: 'default' };
  }
}

export function PhotoUploaderCircle() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoState, setPhotoState] = useState<StoredPhotoState>(readInitialPhotoState);
  const [imgError, setImgError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const persistState = (next: StoredPhotoState) => {
    setPhotoState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

  const handleFile = (file: File) => {
    setNotice(null);
    if (!file.type.startsWith('image/')) {
      setNotice('이미지 파일(JPG, PNG 등)만 올릴 수 있습니다.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setNotice('6MB 이하의 사진 파일을 선택해 주세요.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgError(false);
        persistState({ mode: 'custom', customUrl: reader.result });
      }
    };
    reader.onerror = () => {
      setNotice('사진을 불러오는 중 문제가 발생했습니다. 다시 시도해 주세요.');
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const resetToDefault = () => {
    setNotice(null);
    setImgError(false);
    persistState({ mode: 'default' });
  };

  const clearToEmpty = () => {
    setNotice(null);
    setImgError(false);
    persistState({ mode: 'empty' });
  };

  const activeSrc =
    photoState.mode === 'custom' && photoState.customUrl
      ? photoState.customUrl
      : photoState.mode === 'default'
        ? DEFAULT_PHOTO_SRC
        : null;

  return (
    <div className="flex flex-col items-center w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="선생님 사진 파일 선택"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group relative w-52 h-52 sm:w-56 sm:h-56 rounded-full overflow-hidden shadow-[0_10px_28px_-6px_rgba(15,23,42,0.14)] ring-4 ring-white transition-colors duration-200 ${
          isDragging ? 'bg-[#E6F2EA] ring-[#15803D]' : 'bg-[#F3F5F4]'
        }`}
      >
        {activeSrc && !imgError ? (
          <>
            <img
              src={activeSrc}
              alt={
                photoState.mode === 'custom'
                  ? '김현 책마루 선생님 프로필 사진'
                  : '따뜻한 햇살이 드는 독서 책상과 그림책 이미지'
              }
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <button
              type="button"
              onClick={triggerUpload}
              className="
                absolute inset-0 flex flex-col items-center justify-center gap-1.5
                bg-[#171B18]/45 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100
                transition-opacity duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white
              "
            >
              <Camera className="w-6 h-6" aria-hidden="true" />
              <span className="text-sm font-semibold whitespace-nowrap">사진 바꾸기</span>
            </button>
          </>
        ) : imgError ? (
          <button
            type="button"
            onClick={triggerUpload}
            className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-5 text-center bg-gradient-to-br from-[#F4F7F5] to-[#E9EFEA] text-[#2F4536] cursor-pointer hover:bg-[#EBF2ED] transition-colors"
          >
            <BookOpen className="w-9 h-9 text-[#15803D]" aria-hidden="true" />
            <span className="text-lg font-editorial font-bold">책마루 선생님</span>
            <span className="text-xs text-[#4B5550]">클릭해서 내 사진 올리기</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={triggerUpload}
            className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-5 text-center text-[#4B5550] hover:text-[#15803D] hover:bg-[#F0F7F2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#15803D]"
          >
            <div className="w-12 h-12 rounded-full border border-dashed border-[#B9C4BC] flex items-center justify-center bg-white shadow-xs">
              <ImagePlus className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold text-[#171B18]">사진 자리</span>
            <span className="text-xs leading-snug">
              클릭하거나 사진을 끌어다 놓아
              <br />
              내 사진을 추가해 보세요
            </span>
          </button>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={triggerUpload}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15803D] rounded-xl shadow-[0_4px_12px_-2px_rgba(21,128,61,0.28)] hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>{photoState.mode === 'custom' ? '사진 바꾸기' : '내 사진 올리기'}</span>
        </button>

        {photoState.mode !== 'default' && (
          <button
            type="button"
            onClick={resetToDefault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#171B18] bg-[#F3F5F4] rounded-xl hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>기본 그림</span>
          </button>
        )}

        {photoState.mode !== 'empty' && (
          <button
            type="button"
            onClick={clearToEmpty}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#4B5550] bg-[#F3F5F4] rounded-xl hover:text-[#171B18] hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>비우기</span>
          </button>
        )}
      </div>

      {notice && (
        <p className="mt-3 text-sm font-medium text-[#B91C1C]" role="alert">
          {notice}
        </p>
      )}
    </div>
  );
}
