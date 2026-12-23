"use client"

import { useState, useMemo, useEffect } from "react"
import { GraduationCap, Pencil, Ghost, Mic, CalendarDays } from "lucide-react"
import { WordQuiz, type QuizWord } from "@/components/word-quiz"
import { WordManager } from "@/components/word-manager"
import { ScriptTrainer } from "@/components/script-trainer"
import { HapticButton } from "./haptic-button"
import { startWordDefenseGame, type Profile, type WordDefenseStatus } from "@/app/actions/words"
import { WordDefenseGame } from "@/components/arcade/word-defense-game"
import { cn } from "@/lib/utils"
import { MonthlyTest } from "@/components/monthly-test"

type Mode = "quiz" | "wrong" | "script" | "manage" | "monthly"

const ALL_SUBJECTS = ["전체", "리딩", "스피킹", "문법", "단어"]

export function StudyApp({ profile, date, words, wrongWords, allWords, defenseStatus, accent }: { profile: Profile; date: string; words: QuizWord[]; wrongWords: QuizWord[]; allWords: QuizWord[]; defenseStatus: WordDefenseStatus; accent: string }) {
  const [mode, setMode] = useState<Mode>("quiz")
  const [filter, setFilter] = useState("전체")
  const [isDefenseOpen, setIsDefenseOpen] = useState(false)
  const [defenseRemainingPlays, setDefenseRemainingPlays] = useState(defenseStatus.remainingPlays)
  const [defenseError, setDefenseError] = useState("")

  useEffect(() => { setDefenseRemainingPlays(defenseStatus.remainingPlays) }, [defenseStatus.remainingPlays])

  async function reserveDefensePlay() {
    try {
      const result = await startWordDefenseGame(profile)
      setDefenseRemainingPlays(result.remainingPlays)
      setDefenseError("")
      return true
    } catch (err) {
      setDefenseError(err instanceof Error ? err.message : "게임을 시작하지 못했어요.")
      return false
    }
  }

  const availableSubjects = useMemo(() => {
    return ALL_SUBJECTS.filter(subject => subject === "전체" || words.some(word => word.subject === subject))
  }, [words])

  useEffect(() => {
    if (!availableSubjects.includes(filter)) setFilter("전체")
  }, [availableSubjects, filter])

  const displayWords = filter === "전체" ? words : words.filter((w) => w.subject === filter)
  const displayWrongWords = filter === "전체" ? wrongWords : wrongWords.filter((w) => w.subject === filter)
  const defenseStartWords = displayWords.length > 0 ? displayWords : words.length > 0 ? words : allWords

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5 rounded-2xl border border-border bg-muted/50 p-1 sm:p-1.5">
        <HapticButton
          hapticLabel="날짜별 퀴즈 탭"
          onClick={() => setMode("quiz")}
          wrapperClassName="relative flex h-full"
          className={cn("w-full h-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors", mode === "quiz" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground/80")}
        >
          <GraduationCap className="size-4 shrink-0" /> <span className="hidden sm:inline">날짜별</span> 퀴즈
        </HapticButton>
        
        <HapticButton
          hapticLabel="오답 몬스터 탭"
          onClick={() => setMode("wrong")}
          wrapperClassName="relative flex h-full"
          className={cn("w-full h-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors", mode === "wrong" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground/80")}
        >
          <Ghost className={cn("size-4 shrink-0", mode === "wrong" ? "animate-monster-hop" : "")} style={mode === "wrong" ? { color: accent } : undefined} /> 
          <span className="hidden sm:inline">오답</span> 몬스터
        </HapticButton>

        <HapticButton
          hapticLabel="발표 대본 탭"
          onClick={() => setMode("script")}
          wrapperClassName="relative flex h-full"
          className={cn("w-full h-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors", mode === "script" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground/80")}
        >
          <Mic className={cn("size-4 shrink-0", mode === "script" ? "animate-pulse" : "")} style={mode === "script" ? { color: accent } : undefined} /> 
          <span className="hidden sm:inline">발표</span> 대본
        </HapticButton>
        
        <HapticButton
          hapticLabel="월간 테스트 탭"
          onClick={() => setMode("monthly")}
          wrapperClassName="relative flex h-full"
          className={cn("w-full h-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors", mode === "monthly" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground/80")}
        >
          <CalendarDays className="size-4 shrink-0" /> <span className="hidden sm:inline">월간</span> 테스트
        </HapticButton>
        <HapticButton
          hapticLabel="단어 입력 탭"
          onClick={() => setMode("manage")}
          wrapperClassName="relative flex h-full"
          className={cn("w-full h-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors", mode === "manage" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground/80")}
        >
          <Pencil className="size-4 shrink-0" /> 단어 입력
        </HapticButton>
      </div>

      {mode !== "manage" && mode !== "script" && mode !== "monthly" && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {availableSubjects.map((s) => (
            <HapticButton
              key={s}
              hapticLabel={`${s} 과목 필터`}
              onClick={() => setFilter(s)}
              wrapperClassName="relative inline-flex shrink-0"
              className={cn("px-3.5 py-1.5 text-xs font-bold rounded-xl w-full h-full transition-all", filter === s ? "bg-foreground text-background shadow-md" : "bg-muted text-muted-foreground hover:bg-muted/80 border border-transparent")}
              style={filter === s ? { backgroundColor: accent, color: "white" } : undefined}
            >
              {s}
            </HapticButton>
          ))}
        </div>
      )}

      {mode === "quiz" && <WordQuiz key={`quiz-${filter}`} words={displayWords} accent={accent} />}
      
      {mode === "wrong" && (
        <>
        {displayWrongWords.length > 0 ? (
          <WordQuiz key={`wrong-${filter}`} words={displayWrongWords} accent={accent} isMonsterMode={true} />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center animate-in fade-in zoom-in duration-500">
            <div className="mb-5 text-6xl drop-shadow-md">✨🛡️✨</div>
            <h3 className="mb-2 text-2xl font-black text-foreground">몬스터 전멸!</h3>
            <p className="text-sm font-bold text-muted-foreground leading-relaxed">
              완벽해요! 더 이상 물리칠 오답 몬스터가 없어요.<br />우리 동네의 평화를 지켜냈습니다!
            </p>
          </div>
        )}

        <section className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-3xl dark:bg-sky-900/40">👾</div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold">보너스 게임</h3>
              <p className="text-xs text-muted-foreground">오늘 남은 게임 {defenseRemainingPlays} / {defenseStatus.dailyPlayLimit}판</p>
            </div>
          </div>
          {!defenseStatus.eligible && (
            <div className="rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
              <p>오늘 푼 단어학습 문제: <strong>{defenseStatus.dailyQuestionCount} / {defenseStatus.minDailyQuestions}개</strong></p>
              <p>남은 오답: <strong>{defenseStatus.outstandingWrongCount}개</strong> · 모두 정리해야 해요.</p>
              {defenseStatus.dailyQuestionCount < defenseStatus.minDailyQuestions && <p>최소 문제 수를 채우면 보너스 게임이 열려요!</p>}
            </div>
          )}
          {defenseError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{defenseError}</p>}
          {allWords.length === 0 && <p className="text-xs text-muted-foreground">단어 디펜스를 시작하려면 먼저 단어를 등록해 주세요.</p>}
          <HapticButton
            hapticLabel="영단어 몬스터 디펜스 시작"
            disabled={!defenseStatus.eligible || defenseRemainingPlays <= 0 || allWords.length === 0}
            onClick={async () => { if (await reserveDefensePlay()) setIsDefenseOpen(true) }}
            wrapperClassName="relative flex w-full"
            className="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-black text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-700"
          >
            영단어 몬스터 디펜스 👾
          </HapticButton>
          <p className="text-[11px] text-muted-foreground">오늘 단어학습 문제를 {defenseStatus.minDailyQuestions}개 이상 풀고 오답이 하나도 없을 때, 하루 최대 {defenseStatus.dailyPlayLimit}판까지 할 수 있어요. 시작 시 1판이 차감되며 중간에 나가도 복구되지 않아요.</p>
        </section>
        </>
      )}

      {isDefenseOpen && (
        <div className="fixed inset-0 z-[130] overflow-y-auto bg-background/95 p-3 backdrop-blur-sm sm:p-6">
          <div className="mx-auto min-h-full w-full max-w-lg rounded-3xl border border-border bg-card p-3 shadow-2xl sm:p-5">
            <WordDefenseGame
              words={defenseStartWords.map((item) => ({ id: item.id, word: item.word, meaning: item.meaning }))}
              subjectWords={words.map((item) => ({ id: item.id, word: item.word, meaning: item.meaning }))}
              allWords={allWords.map((item) => ({ id: item.id, word: item.word, meaning: item.meaning }))}
              onReplay={reserveDefensePlay}
              onClose={() => setIsDefenseOpen(false)}
            />
          </div>
        </div>
      )}

      {mode === "script" && <ScriptTrainer accent={accent} profileName={profile} />}
      {mode === "monthly" && <MonthlyTest profile={profile} initialMonth={date.slice(0, 7)} accent={accent} />}
      {mode === "manage" && <WordManager profile={profile} date={date} words={words} accent={accent} />}
    </div>
  )
}
