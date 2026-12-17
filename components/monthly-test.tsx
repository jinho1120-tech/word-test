"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { CalendarDays, Loader2, BookOpenCheck, Volume2, ChevronDown, ChevronUp, Maximize2, X } from "lucide-react"
import { getMonthlyWords, getAzureSpeechToken, type Profile } from "@/app/actions/words"
import { WordQuiz, type QuizWord } from "@/components/word-quiz"
import { HapticButton } from "@/components/haptic-button"
import { haptic } from "@/lib/haptics"
import { cn } from "@/lib/utils"

const SUBJECT_ORDER = ["리딩", "스피킹", "문법", "단어"]
const pronunciationCache = new Map<string, string>()


export function MonthlyTest({ profile, initialMonth, accent }: { profile: Profile; initialMonth: string; accent: string }) {
  const [month, setMonth] = useState(initialMonth)
  const [questionCount, setQuestionCount] = useState("10")
  const [words, setWords] = useState<QuizWord[]>([])
  const [selectedSubject, setSelectedSubject] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showWordList, setShowWordList] = useState(true)
  const [isWordListFullscreen, setIsWordListFullscreen] = useState(false)
  const [playingWord, setPlayingWord] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError("")
    getMonthlyWords(profile, month)
      .then((result) => {
        if (!active) return
        setWords(result)
        const subjects = Array.from(new Set(result.map((word) => word.subject)))
        setSelectedSubject((current) => subjects.includes(current) ? current : subjects[0] || "")
      })
      .catch(() => {
        if (active) setError("월간 단어를 불러오지 못했어요. 다시 시도해 주세요.")
      })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [profile, month])

  const subjects = useMemo(() => {
    const found = Array.from(new Set(words.map((word) => word.subject)))
    return found.sort((a, b) => {
      const ai = SUBJECT_ORDER.findIndex((s) => a.includes(s))
      const bi = SUBJECT_ORDER.findIndex((s) => b.includes(s))
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b, "ko")
    })
  }, [words])


  const subjectWords = words.filter((word) => word.subject === selectedSubject)

  async function playWordPronunciation(word: string) {
    setPlayingWord(word)
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel()
      const cacheKey = word.trim().toLowerCase()
      let audioUrl = pronunciationCache.get(cacheKey)

      if (!audioUrl) {
        const tokenRes = await getAzureSpeechToken()
        if (tokenRes.success && tokenRes.token && tokenRes.region) {
          const sdk = await import("microsoft-cognitiveservices-speech-sdk")
          const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(tokenRes.token, tokenRes.region)
          speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm
          const synthesizer = new sdk.SpeechSynthesizer(speechConfig, null)
          audioUrl = await new Promise<string>((resolve, reject) => {
            synthesizer.speakTextAsync(
              word,
              (result) => {
                if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
                  resolve(URL.createObjectURL(new Blob([result.audioData], { type: "audio/wav" })))
                } else {
                  reject(new Error("발음을 만들지 못했어요."))
                }
                synthesizer.close()
              },
              (reason) => {
                synthesizer.close()
                reject(new Error(String(reason)))
              }
            )
          })
          pronunciationCache.set(cacheKey, audioUrl)
        }
      }

      if (audioUrl) {
        if (!audioRef.current) audioRef.current = new Audio()
        audioRef.current.pause()
        audioRef.current.src = audioUrl
        audioRef.current.onended = () => setPlayingWord(null)
        await audioRef.current.play()
      } else {
        const utterance = new SpeechSynthesisUtterance(word)
        utterance.lang = "en-US"
        utterance.rate = 0.9
        utterance.onend = () => setPlayingWord(null)
        utterance.onerror = () => setPlayingWord(null)
        window.speechSynthesis.speak(utterance)
      }
    } catch (error) {
      console.error("월간 단어 발음 재생 실패:", error)
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(word)
        utterance.lang = "en-US"
        utterance.rate = 0.9
        utterance.onend = () => setPlayingWord(null)
        utterance.onerror = () => setPlayingWord(null)
        window.speechSynthesis.speak(utterance)
      } else {
        setPlayingWord(null)
      }
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays className="size-5" style={{ color: accent }} />
          <h2 className="text-base font-black text-foreground">월간 테스트</h2>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          선택한 달에 등록된 단어로 시험을 봐요. 과목을 선택하면 그 과목의 단어만 출제돼요.
        </p>
        <label className="mb-2 block text-xs font-bold text-muted-foreground" htmlFor="monthly-test-month">시험 월</label>
        <input
          id="monthly-test-month"
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="block w-full min-w-0 max-w-full box-border appearance-none rounded-xl border border-input bg-background px-4 py-3 text-sm font-semibold text-foreground"
          style={{ width: "100%", minWidth: 0 }}
        />
        <label className="mb-2 mt-4 block text-xs font-bold text-muted-foreground" htmlFor="monthly-test-question-count">한 번에 출제할 문제 수</label>
        <select id="monthly-test-question-count" value={questionCount} onChange={(event) => setQuestionCount(event.target.value)} className="block w-full min-w-0 max-w-full box-border rounded-xl border border-input bg-background px-4 py-3 text-sm font-semibold text-foreground">
          {[10, 20, 30, 50].map((count) => <option key={count} value={String(count)}>{count}개</option>)}
          <option value="all">전체 ({subjectWords.length || words.length}개)</option>
        </select>
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm font-semibold text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> 해당 월의 단어를 모으고 있어요
          </div>
        ) : error ? (
          <p className="py-8 text-center text-sm font-semibold text-red-500">{error}</p>
        ) : words.length === 0 ? (
          <div className="py-8 text-center">
            <BookOpenCheck className="mx-auto mb-2 size-8 text-muted-foreground" />
            <p className="text-sm font-bold text-foreground">이 달에 등록된 단어가 없어요.</p>
            <p className="mt-1 text-xs text-muted-foreground">단어를 등록하면 월간 테스트 범위에 자동으로 포함돼요.</p>
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs font-bold text-muted-foreground">과목 선택</p>
              <p className="text-xs font-semibold text-muted-foreground">총 {words.length}개 단어</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {subjects.map((subject) => {
                const count = words.filter((word) => word.subject === subject).length
                return (
                  <HapticButton
                    key={subject}
                    hapticLabel={`${subject} 월간 테스트 선택`}
                    onClick={() => setSelectedSubject(subject)}
                    wrapperClassName="relative inline-flex"
                    className={cn(
                      "rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors",
                      selectedSubject === subject ? "border-transparent text-white shadow-sm" : "border-border bg-background text-muted-foreground"
                    )}
                    style={selectedSubject === subject ? { backgroundColor: accent } : undefined}
                  >
                    {subject} <span className="ml-1 opacity-80">{count}</span>
                  </HapticButton>
                )
              })}
            </div>
          </>
        )}
      </div>
      {!isLoading && !error && selectedSubject && subjectWords.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-border bg-muted/40 px-4 py-3">
            <p className="text-sm font-black text-foreground">{month.replace("-", "년 ")}월 · {selectedSubject}</p>
            <p className="mt-1 text-xs text-muted-foreground">{subjectWords.length}개 단어만 시험 범위에 포함됩니다.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center border-b border-border">
              <HapticButton
                hapticLabel={showWordList ? "시험 단어 목록 접기" : "시험 단어 목록 펼치기"}
                onClick={() => setShowWordList((current) => !current)}
                wrapperClassName="relative flex min-w-0 flex-1"
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm font-black text-foreground">
                  <BookOpenCheck className="size-4 shrink-0" style={{ color: accent }} />
                  <span className="truncate">시험 범위 단어 목록</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">{subjectWords.length}</span>
                </span>
                {showWordList ? <ChevronUp className="size-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="size-4 shrink-0 text-muted-foreground" />}
              </HapticButton>
              <button type="button" aria-label="단어 목록 전체 화면으로 보기" onClick={() => setIsWordListFullscreen(true)} className="mr-3 flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95">
                <Maximize2 className="size-5" />
              </button>
            </div>
            {showWordList && (
              <ul className="max-h-[min(55vh,440px)] touch-pan-y overscroll-y-contain overflow-y-auto border-t border-border p-2" style={{ WebkitOverflowScrolling: "touch" }}>
                {subjectWords.map((word, index) => (
                  <li key={word.id}>
                    <button
                      type="button"
                      aria-label={`${word.word} 발음 듣기`}
                      onClick={() => {
                        haptic()
                        void playWordPronunciation(word.word)
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/70 active:bg-muted"
                    >
                      <span className="w-6 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-black text-foreground">{word.word}</span>
                        <span className="mt-0.5 block break-words text-xs text-muted-foreground">{word.meaning}</span>
                      </span>
                      <Volume2 className={`size-5 shrink-0 ${playingWord === word.word ? "animate-pulse" : ""}`} style={{ color: playingWord === word.word ? accent : "var(--muted-foreground)" }} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-border bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
              영어 단어를 누르면 발음을 들을 수 있어요.
            </p>
          </div>
          {isWordListFullscreen && (
            <div className="fixed inset-0 z-[100] flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-black text-foreground">시험 범위 단어 목록</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{month.replace("-", "년 ")}월 · {selectedSubject} · {subjectWords.length}개</p>
                </div>
                <button type="button" aria-label="전체 화면 닫기" onClick={() => setIsWordListFullscreen(false)} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground active:scale-95">
                  <X className="size-6" />
                </button>
              </div>
              <ul className="min-h-0 flex-1 touch-pan-y overscroll-y-contain overflow-y-auto p-3" style={{ WebkitOverflowScrolling: "touch" }}>
                {subjectWords.map((word, index) => (
                  <li key={word.id}>
                    <button type="button" aria-label={`${word.word} 발음 듣기`} onClick={() => { haptic(); void playWordPronunciation(word.word) }} className="flex w-full items-center gap-4 rounded-xl px-4 py-4 text-left transition-colors hover:bg-muted/70 active:bg-muted">
                      <span className="w-7 shrink-0 text-center text-sm font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-base font-black text-foreground">{word.word}</span>
                        <span className="mt-1 block break-words text-sm text-muted-foreground">{word.meaning}</span>
                      </span>
                      <Volume2 className={`size-6 shrink-0 ${playingWord === word.word ? "animate-pulse" : ""}`} style={{ color: playingWord === word.word ? accent : "var(--muted-foreground)" }} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="shrink-0 border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">단어를 누르면 발음을 들을 수 있어요.</p>
            </div>
          )}
          <WordQuiz
            key={`monthly-${profile}-${month}-${selectedSubject}`}
            words={subjectWords}
            accent={accent}
            allowedQuizTypes={["standard", "context"]}
            initialQuizType="standard"
            monthlyTest
            questionCount={questionCount === "all" ? subjectWords.length : Math.min(Number(questionCount), subjectWords.length)}
          />
        </div>
      )}
    </section>
  )
}
