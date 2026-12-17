"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarDays, Loader2, BookOpenCheck } from "lucide-react"
import { getMonthlyWords, type Profile } from "@/app/actions/words"
import { WordQuiz, type QuizWord } from "@/components/word-quiz"
import { HapticButton } from "@/components/haptic-button"
import { cn } from "@/lib/utils"

const SUBJECT_ORDER = ["리딩", "스피킹", "문법", "단어"]

export function MonthlyTest({ profile, initialMonth, accent }: { profile: Profile; initialMonth: string; accent: string }) {
  const [month, setMonth] = useState(initialMonth)
  const [words, setWords] = useState<QuizWord[]>([])
  const [selectedSubject, setSelectedSubject] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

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

  return (
    <section className="flex flex-col gap-5">
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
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
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm font-semibold text-foreground"
        />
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
          <WordQuiz
            key={`monthly-${profile}-${month}-${selectedSubject}`}
            words={subjectWords}
            accent={accent}
            allowedQuizTypes={["standard", "context"]}
            initialQuizType="standard"
            monthlyTest
          />
        </div>
      )}
    </section>
  )
}
