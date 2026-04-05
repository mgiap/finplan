import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CompositionEvent, FormEvent } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import './App.css'

type LanguageCode = 'en' | 'vi'
type CurrencyCode = 'USD' | 'EUR' | 'VND'
type ChartPoint = {
  age: number
  actual: number | null
  expected: number | null
  retirement: number | null
}

type SeriesKey = 'actual' | 'expected' | 'retirement'
type LabelPosition = 'top' | 'right' | 'left' | 'bottom'

const content = {
  en: {
    title: 'Financial Freedom Planner',
    subtitle: 'Estimate how much you need to save every month from now.',
    language: 'Language',
    currency: 'Currency',
    desiredMonthlySpending: 'Desired monthly spending when retired',
    startSavingAge: 'Age that starts saving',
    retirementAge: 'Retirement age',
    yearsInRetirement: 'Number of years in retirement',
    desiredMonthlySaving: 'Your monthly saving (actual)',
    calculate: 'Calculate monthly saving',
    placeholder: 'Fill in all fields and click calculate.',
    invalidValues: 'Please enter valid positive values for all fields.',
    invalidAges: 'Retirement age must be greater than the age you start saving.',
    monthly: 'month',
    basedOnPrefix: 'Based on',
    basedOnMiddle: 'needed over',
    basedOnSuffix: 'months before retirement.',
    english: 'English',
    vietnamese: 'Vietnamese',
    startAgePlaceholder: 'For example: 25',
    retirementAgePlaceholder: 'For example: 60',
    retirementYearsPlaceholder: 'For example: 25',
    savingPlaceholder: 'For example: 1500',
    chartTitle: 'Savings Journey by Age',
    axisAge: 'Age',
    axisTotalSaving: 'Total saving',
    actualLine: 'Actual saving line',
    expectedLine: 'Expected saving line',
    retirementLine: 'Retirement spending line',
    actualMeetLabelEarly: 'Early Freedom',
    actualMeetLabelLate: 'Delayed Freedom',
    expectedMeetLabel: 'Expected Freedom Point',
    actualMeetAt: 'Actual line meets retirement line at age',
    expectedMeetAt: 'Expected line meets retirement line at age',
    expectedMonthlySavingLabel: 'Expected monthly saving needed',
    targetFundLabel: 'Target retirement fund',
    savingWindowLabel: 'Saving window',
    retirementGuideLabel: 'Retirement age',
    yearsWord: 'years',
    monthsWord: 'months',
  },
  vi: {
    title: 'Kế hoạch Tự do Tài chính',
    subtitle: 'Ước tính số tiền bạn cần tiết kiệm mỗi tháng từ bây giờ.',
    language: 'Ngôn ngữ',
    currency: 'Tiền tệ',
    desiredMonthlySpending: 'Chi tiêu mong muốn mỗi tháng khi nghỉ hưu',
    startSavingAge: 'Độ tuổi bắt đầu tiết kiệm',
    retirementAge: 'Độ tuổi nghỉ hưu',
    yearsInRetirement: 'Số năm nghỉ hưu',
    desiredMonthlySaving: 'Khoản tiết kiệm hàng tháng (thực tế)',
    calculate: 'Tính mức tiết kiệm hàng tháng',
    placeholder: 'Nhập đầy đủ thông tin và bấm tính toán.',
    invalidValues: 'Vui lòng nhập giá trị hợp lệ và dương cho tất cả các ô.',
    invalidAges: 'Độ tuổi nghỉ hưu phải lớn hơn độ tuổi bắt đầu tiết kiệm.',
    monthly: 'tháng',
    basedOnPrefix: 'Được tính từ',
    basedOnMiddle: 'cần cho',
    basedOnSuffix: 'tháng trước khi nghỉ hưu.',
    english: 'Tiếng Anh',
    vietnamese: 'Tiếng Việt',
    startAgePlaceholder: 'Ví dụ: 25',
    retirementAgePlaceholder: 'Ví dụ: 60',
    retirementYearsPlaceholder: 'Ví dụ: 25',
    savingPlaceholder: 'Ví dụ: 2.000.000',
    chartTitle: 'Hành trình tiết kiệm theo độ tuổi',
    axisAge: 'Tuổi',
    axisTotalSaving: 'Tổng tiết kiệm',
    actualLine: 'Đường tiết kiệm thực tế',
    expectedLine: 'Đường tiết kiệm kỳ vọng',
    retirementLine: 'Đường chi tiêu khi nghỉ hưu',
    actualMeetLabelEarly: 'Tự do sớm',
    actualMeetLabelLate: 'Tự do muộn',
    expectedMeetLabel: 'Mốc tự do kỳ vọng',
    actualMeetAt: 'Đường thực tế giao với đường nghỉ hưu tại tuổi',
    expectedMeetAt: 'Đường kỳ vọng giao với đường nghỉ hưu tại tuổi',
    expectedMonthlySavingLabel: 'Mức tiết kiệm kỳ vọng mỗi tháng',
    targetFundLabel: 'Quỹ mục tiêu khi nghỉ hưu',
    savingWindowLabel: 'Giai đoạn tiết kiệm',
    retirementGuideLabel: 'Tuổi nghỉ hưu',
    yearsWord: 'năm',
    monthsWord: 'tháng',
  },
} as const

function App() {
  const [language, setLanguage] = useState<LanguageCode>('en')
  const [currency, setCurrency] = useState<CurrencyCode>('USD')
  const [desiredMonthlySpendingDigits, setDesiredMonthlySpendingDigits] = useState('')
  const [spendingComposingValue, setSpendingComposingValue] = useState('')
  const [isComposingSpending, setIsComposingSpending] = useState(false)
  const [pendingCaretDigitIndex, setPendingCaretDigitIndex] = useState<number | null>(null)
  const [desiredMonthlySavingDigits, setDesiredMonthlySavingDigits] = useState('')
  const [savingComposingValue, setSavingComposingValue] = useState('')
  const [isComposingSaving, setIsComposingSaving] = useState(false)
  const [pendingSavingCaretDigitIndex, setPendingSavingCaretDigitIndex] = useState<number | null>(null)
  const [startSavingAge, setStartSavingAge] = useState('')
  const [retirementAge, setRetirementAge] = useState('')
  const [yearsInRetirement, setYearsInRetirement] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const spendingInputRef = useRef<HTMLInputElement>(null)
  const savingInputRef = useRef<HTMLInputElement>(null)
  const t = content[language]

  const numberLocale = language === 'vi' ? 'vi-VN' : 'en-US'

  const formatSmartNumber = (value: string) => {
    if (!value) {
      return ''
    }

    const parsed = Number(value)

    if (Number.isNaN(parsed)) {
      return ''
    }

    return new Intl.NumberFormat(numberLocale, {
      maximumFractionDigits: 0,
    }).format(parsed)
  }

  const parseSmartNumber = (value: string) => value.replace(/\D/g, '')

  const findCaretPositionByDigitIndex = (formattedValue: string, digitIndex: number) => {
    if (digitIndex <= 0) {
      return 0
    }

    let seenDigits = 0

    for (let i = 0; i < formattedValue.length; i += 1) {
      if (/\d/.test(formattedValue[i])) {
        seenDigits += 1
      }

      if (seenDigits >= digitIndex) {
        return i + 1
      }
    }

    return formattedValue.length
  }

  const handleSpendingChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isComposingSpending) {
      setSpendingComposingValue(event.currentTarget.value)
      return
    }

    const rawValue = event.currentTarget.value
    const caretStart = event.currentTarget.selectionStart ?? rawValue.length
    const digitsBeforeCaret = parseSmartNumber(rawValue.slice(0, caretStart)).length
    const digitsOnly = parseSmartNumber(rawValue)

    setDesiredMonthlySpendingDigits(digitsOnly)
    setPendingCaretDigitIndex(digitsBeforeCaret)
  }

  const handleSpendingCompositionStart = (event: CompositionEvent<HTMLInputElement>) => {
    setIsComposingSpending(true)
    setSpendingComposingValue(event.currentTarget.value)
  }

  const handleSpendingCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    const digitsOnly = parseSmartNumber(event.currentTarget.value)
    setDesiredMonthlySpendingDigits(digitsOnly)
    setPendingCaretDigitIndex(digitsOnly.length)
    setSpendingComposingValue('')
    setIsComposingSpending(false)
  }

  const handleSpendingBlur = () => {
    setDesiredMonthlySpendingDigits((currentValue) => parseSmartNumber(currentValue))
  }

  const handleSavingChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isComposingSaving) {
      setSavingComposingValue(event.currentTarget.value)
      return
    }

    const rawValue = event.currentTarget.value
    const caretStart = event.currentTarget.selectionStart ?? rawValue.length
    const digitsBeforeCaret = parseSmartNumber(rawValue.slice(0, caretStart)).length
    const digitsOnly = parseSmartNumber(rawValue)

    setDesiredMonthlySavingDigits(digitsOnly)
    setPendingSavingCaretDigitIndex(digitsBeforeCaret)
  }

  const handleSavingCompositionStart = (event: CompositionEvent<HTMLInputElement>) => {
    setIsComposingSaving(true)
    setSavingComposingValue(event.currentTarget.value)
  }

  const handleSavingCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    const digitsOnly = parseSmartNumber(event.currentTarget.value)
    setDesiredMonthlySavingDigits(digitsOnly)
    setPendingSavingCaretDigitIndex(digitsOnly.length)
    setSavingComposingValue('')
    setIsComposingSaving(false)
  }

  const handleSavingBlur = () => {
    setDesiredMonthlySavingDigits((currentValue) => parseSmartNumber(currentValue))
  }

  useLayoutEffect(() => {
    if (isComposingSpending) {
      return
    }

    if (pendingCaretDigitIndex === null) {
      return
    }

    const inputElement = spendingInputRef.current

    if (!inputElement) {
      return
    }

    const formattedValue = formatSmartNumber(desiredMonthlySpendingDigits)
    const nextCaretPosition = findCaretPositionByDigitIndex(
      formattedValue,
      pendingCaretDigitIndex,
    )

    inputElement.setSelectionRange(nextCaretPosition, nextCaretPosition)
    setPendingCaretDigitIndex(null)
  }, [
    desiredMonthlySpendingDigits,
    pendingCaretDigitIndex,
    numberLocale,
    isComposingSpending,
  ])

  useLayoutEffect(() => {
    if (isComposingSaving) {
      return
    }

    if (pendingSavingCaretDigitIndex === null) {
      return
    }

    const inputElement = savingInputRef.current

    if (!inputElement) {
      return
    }

    const formattedValue = formatSmartNumber(desiredMonthlySavingDigits)
    const nextCaretPosition = findCaretPositionByDigitIndex(
      formattedValue,
      pendingSavingCaretDigitIndex,
    )

    inputElement.setSelectionRange(nextCaretPosition, nextCaretPosition)
    setPendingSavingCaretDigitIndex(null)
  }, [
    desiredMonthlySavingDigits,
    pendingSavingCaretDigitIndex,
    numberLocale,
    isComposingSaving,
  ])

  const result = useMemo(() => {
    if (!isSubmitted) {
      return null
    }

    const monthlySpending = Number(desiredMonthlySpendingDigits)
    const startAge = Number(startSavingAge)
    const retireAge = Number(retirementAge)
    const retirementYears = Number(yearsInRetirement)
    const actualMonthlySaving = Number(desiredMonthlySavingDigits)

    const hasInvalidInput =
      Number.isNaN(monthlySpending) ||
      Number.isNaN(startAge) ||
      Number.isNaN(retireAge) ||
      Number.isNaN(retirementYears) ||
      Number.isNaN(actualMonthlySaving) ||
      monthlySpending <= 0 ||
      startAge < 0 ||
      retireAge <= 0 ||
      retirementYears <= 0 ||
      actualMonthlySaving <= 0

    if (hasInvalidInput) {
      return {
        type: 'error' as const,
        message: t.invalidValues,
      }
    }

    if (retireAge <= startAge) {
      return {
        type: 'error' as const,
        message: t.invalidAges,
      }
    }

    const monthsToRetirement = (retireAge - startAge) * 12
    const yearsToRetirement = retireAge - startAge
    const totalRetirementNeed = monthlySpending * retirementYears * 12
    const monthlySavingRequired = totalRetirementNeed / monthsToRetirement

    const annualActualSaving = actualMonthlySaving * 12
    const annualExpectedSaving = monthlySavingRequired * 12
    const annualRetirementSpending = monthlySpending * 12
    const retirementEndAge = retireAge + retirementYears

    const retirementLineValueAtAge = (age: number) => {
      if (age <= retireAge) {
        return totalRetirementNeed
      }

      const remaining = totalRetirementNeed - annualRetirementSpending * (age - retireAge)
      return Math.max(0, remaining)
    }

    const actualMeetAge = (() => {
      const meetAgeBeforeRetirement = startAge + totalRetirementNeed / annualActualSaving

      if (meetAgeBeforeRetirement <= retireAge) {
        return meetAgeBeforeRetirement
      }

      const numerator =
        totalRetirementNeed + annualActualSaving * startAge + annualRetirementSpending * retireAge
      const denominator = annualActualSaving + annualRetirementSpending

      return denominator > 0 ? numerator / denominator : Number.NaN
    })()

    const expectedMeetAge = (() => {
      const meetAgeBeforeRetirement = startAge + totalRetirementNeed / annualExpectedSaving

      if (meetAgeBeforeRetirement <= retireAge) {
        return meetAgeBeforeRetirement
      }

      const numerator =
        totalRetirementNeed + annualExpectedSaving * startAge + annualRetirementSpending * retireAge
      const denominator = annualExpectedSaving + annualRetirementSpending

      return denominator > 0 ? numerator / denominator : Number.NaN
    })()

    const actualSavingAtAge = (age: number) => annualActualSaving * Math.max(age - startAge, 0)
    const expectedSavingAtAge = (age: number) => annualExpectedSaving * Math.max(age - startAge, 0)

    const createLineSeries = (
      fromAge: number,
      toAge: number,
      valueAtAge: (age: number) => number,
    ) => {
      const start = Math.max(fromAge, startAge)
      const end = Math.max(start, toAge)
      const ages = new Set<number>([start, end])

      for (let age = Math.ceil(start); age <= Math.floor(end); age += 1) {
        ages.add(age)
      }

      return Array.from(ages)
        .sort((a, b) => a - b)
        .map((age) => ({ age, value: valueAtAge(age) }))
    }

    const isActualEarlyFreedom = actualMeetAge <= retireAge

    const actualMarkerAge = Math.min(Math.max(actualMeetAge, startAge), retirementEndAge)

    const actualMarkerValue = isActualEarlyFreedom
      ? actualSavingAtAge(actualMarkerAge)
      : retirementLineValueAtAge(actualMarkerAge)

    const expectedMarkerAge = retireAge
    const expectedMarkerValue = totalRetirementNeed

    const actualLineEndAge = isActualEarlyFreedom ? retireAge : actualMarkerAge
    const actualLineAges = (() => {
      const ages = new Set<number>([startAge, retireAge, actualMarkerAge, actualLineEndAge])

      for (let age = Math.ceil(startAge); age <= Math.floor(actualLineEndAge); age += 1) {
        ages.add(age)
      }

      return Array.from(ages).sort((a, b) => a - b)
    })()

    const actualLinePoints = actualLineAges.map((age) => ({
      age,
      value:
        isActualEarlyFreedom && age >= actualMarkerAge
          ? actualMarkerValue
          : actualSavingAtAge(age),
    }))
    const expectedLinePoints = createLineSeries(startAge, retireAge, expectedSavingAtAge)
    const retirementLinePoints = createLineSeries(retireAge, retirementEndAge, retirementLineValueAtAge)

    const normalizeAge = (age: number) => Number(age.toFixed(4))
    const toPointMap = (linePoints: Array<{ age: number; value: number }>) =>
      new Map(linePoints.map((point) => [normalizeAge(point.age), point.value]))

    const actualMap = toPointMap(actualLinePoints)
    const expectedMap = toPointMap(expectedLinePoints)
    const retirementMap = toPointMap(retirementLinePoints)

    const chartAges = Array.from(
      new Set<number>([
        ...actualLinePoints.map((point) => normalizeAge(point.age)),
        ...expectedLinePoints.map((point) => normalizeAge(point.age)),
        ...retirementLinePoints.map((point) => normalizeAge(point.age)),
        normalizeAge(actualMarkerAge),
        normalizeAge(expectedMarkerAge),
        normalizeAge(retireAge),
      ]),
    ).sort((a, b) => a - b)

    const chartData = chartAges.map((age) => ({
      age,
      actual: actualMap.get(age) ?? null,
      expected: expectedMap.get(age) ?? null,
      retirement: retirementMap.get(age) ?? null,
    }))

    const xMin = Math.floor(startAge)
    const xMax = Math.ceil(retirementEndAge)

    return {
      type: 'success' as const,
      monthlySavingRequired,
      actualMonthlySaving,
      totalRetirementNeed,
      monthsToRetirement,
      yearsToRetirement,
      annualRetirementSpending,
      retirementAge: retireAge,
      retirementEndAge,
      actualMeetAge,
      expectedMeetAge,
      isActualEarlyFreedom,
      actualMarkerAge,
      actualMarkerValue,
      expectedMarkerAge,
      expectedMarkerValue,
      xMin,
      xMax,
      chartData,
    }
  }, [
    desiredMonthlySpendingDigits,
    startSavingAge,
    retirementAge,
    yearsInRetirement,
    desiredMonthlySavingDigits,
    isSubmitted,
    t.invalidValues,
    t.invalidAges,
  ])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitted(true)
  }

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(numberLocale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'VND' ? 0 : 2,
    }).format(value)

  const spendingExampleByCurrency: Record<CurrencyCode, number> = {
    USD: 2500,
    EUR: 2500,
    VND: 5000000,
  }

  const savingExampleByCurrency: Record<CurrencyCode, number> = {
    USD: 1500,
    EUR: 1500,
    VND: 2000000,
  }

  const exampleLabel = language === 'vi' ? 'Ví dụ' : 'For example'

  const spendingPlaceholder = `${exampleLabel}: ${new Intl.NumberFormat(
    numberLocale,
    {
      maximumFractionDigits: 0,
    },
  ).format(spendingExampleByCurrency[currency])} ${currency}`

  const savingPlaceholder = `${exampleLabel}: ${new Intl.NumberFormat(numberLocale, {
    maximumFractionDigits: 0,
  }).format(savingExampleByCurrency[currency])} ${currency}`

  const formatDuration = (months: number) => {
    const totalMonths = Math.max(0, Math.round(months))
    const years = Math.floor(totalMonths / 12)
    const remainingMonths = totalMonths % 12

    if (years > 0 && remainingMonths > 0) {
      return `${years} ${t.yearsWord} ${remainingMonths} ${t.monthsWord}`
    }

    if (years > 0) {
      return `${years} ${t.yearsWord}`
    }

    return `${remainingMonths} ${t.monthsWord}`
  }

  const interpolateSeriesValue = (
    data: ChartPoint[],
    age: number,
    key: SeriesKey,
  ): number | null => {
    const sorted = [...data].sort((a, b) => a.age - b.age)

    for (let index = 0; index < sorted.length - 1; index += 1) {
      const left = sorted[index]
      const right = sorted[index + 1]

      if (age < left.age || age > right.age) {
        continue
      }

      const leftValue = left[key]
      const rightValue = right[key]

      if (leftValue === null || rightValue === null) {
        return null
      }

      if (right.age === left.age) {
        return leftValue
      }

      const ratio = (age - left.age) / (right.age - left.age)
      return leftValue + (rightValue - leftValue) * ratio
    }

    const exact = sorted.find((point) => point.age === age)
    return exact ? exact[key] : null
  }

  const getLabelProbePoint = (
    markerAge: number,
    markerValue: number,
    position: LabelPosition,
    yMax: number,
  ) => {
    const probeOffsets: Record<LabelPosition, { ageOffset: number; valueOffset: number }> = {
      top: { ageOffset: 0, valueOffset: 0.11 * yMax },
      right: { ageOffset: 3, valueOffset: 0.03 * yMax },
      left: { ageOffset: -3, valueOffset: 0.03 * yMax },
      bottom: { ageOffset: 0, valueOffset: -0.12 * yMax },
    }

    const offset = probeOffsets[position]

    return {
      age: markerAge + offset.ageOffset,
      value: markerValue + offset.valueOffset,
    }
  }

  const chooseLabelPosition = (
    data: ChartPoint[],
    markerAge: number,
    markerValue: number,
    xMin: number,
    xMax: number,
    yMax: number,
    occupiedProbePoints: Array<{ age: number; value: number }>,
    preferredOrder: LabelPosition[] = ['top', 'right', 'left', 'bottom'],
  ): LabelPosition => {
    const safeYMax = Math.max(
      1,
      ...data.map((point) => Math.max(point.actual ?? 0, point.expected ?? 0, point.retirement ?? 0)),
    )
    const yRange = Math.max(safeYMax, yMax)
    const xRange = Math.max(1, xMax - xMin)

    const candidates = preferredOrder.map((position) => ({ position }))

    const scored = candidates
      .map((candidate) => {
        const probe = getLabelProbePoint(markerAge, markerValue, candidate.position, yRange)
        const probeAge = probe.age
        const probeValue = probe.value

        const isOutOfBounds =
          probeAge <= xMin || probeAge >= xMax || probeValue <= 0 || probeValue >= yRange * 1.05

        if (isOutOfBounds) {
          return {
            position: candidate.position,
            score: Number.NEGATIVE_INFINITY,
          }
        }

        const nearbySeries: SeriesKey[] = ['actual', 'expected', 'retirement']
        const minDistanceToAnyLine = nearbySeries.reduce((closest, seriesKey) => {
          const lineValue = interpolateSeriesValue(data, probeAge, seriesKey)

          if (lineValue === null) {
            return closest
          }

          return Math.min(closest, Math.abs(probeValue - lineValue))
        }, Number.POSITIVE_INFINITY)

        const minDistanceToOtherLabels = occupiedProbePoints.reduce((closest, occupied) => {
          const normalizedDistance = Math.hypot(
            (probeAge - occupied.age) / xRange,
            (probeValue - occupied.value) / yRange,
          )

          return Math.min(closest, normalizedDistance)
        }, Number.POSITIVE_INFINITY)

        const lineSeparationScore = minDistanceToAnyLine / yRange
        const labelSeparationScore = Number.isFinite(minDistanceToOtherLabels)
          ? minDistanceToOtherLabels
          : 1

        return {
          position: candidate.position,
          score: lineSeparationScore + 0.75 * labelSeparationScore,
        }
      })
      .sort((a, b) => b.score - a.score)

    const best = scored[0]
    return best && Number.isFinite(best.score) ? best.position : 'top'
  }

  return (
    <main className="app-shell">
      <section className="panel">
        <header className="panel-header">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </header>

        <section className="controls" aria-label="Display options">
          <label>
            {t.language}
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as LanguageCode)}
            >
              <option value="en">{t.english}</option>
              <option value="vi">{t.vietnamese}</option>
            </select>
          </label>

          <label>
            {t.currency}
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="VND">VND</option>
            </select>
          </label>
        </section>

        <form className="planner-form" onSubmit={handleSubmit}>
          <label>
            {t.desiredMonthlySpending}
            <input
              ref={spendingInputRef}
              type="text"
              inputMode="numeric"
              value={
                isComposingSpending
                  ? spendingComposingValue
                  : formatSmartNumber(desiredMonthlySpendingDigits)
              }
              onChange={handleSpendingChange}
              onCompositionStart={handleSpendingCompositionStart}
              onCompositionEnd={handleSpendingCompositionEnd}
              onBlur={handleSpendingBlur}
              placeholder={spendingPlaceholder}
              autoComplete="off"
              required
            />
          </label>

          <label>
            {t.startSavingAge}
            <input
              type="number"
              min="0"
              step="1"
              value={startSavingAge}
              onChange={(event) => setStartSavingAge(event.target.value)}
              placeholder={t.startAgePlaceholder}
              required
            />
          </label>

          <label>
            {t.retirementAge}
            <input
              type="number"
              min="1"
              step="1"
              value={retirementAge}
              onChange={(event) => setRetirementAge(event.target.value)}
              placeholder={t.retirementAgePlaceholder}
              required
            />
          </label>

          <label>
            {t.yearsInRetirement}
            <input
              type="number"
              min="1"
              step="1"
              value={yearsInRetirement}
              onChange={(event) => setYearsInRetirement(event.target.value)}
              placeholder={t.retirementYearsPlaceholder}
              required
            />
          </label>

          <label>
            {t.desiredMonthlySaving}
            <input
              ref={savingInputRef}
              type="text"
              inputMode="numeric"
              value={
                isComposingSaving
                  ? savingComposingValue
                  : formatSmartNumber(desiredMonthlySavingDigits)
              }
              onChange={handleSavingChange}
              onCompositionStart={handleSavingCompositionStart}
              onCompositionEnd={handleSavingCompositionEnd}
              onBlur={handleSavingBlur}
              placeholder={savingPlaceholder}
              autoComplete="off"
              required
            />
          </label>

          <button type="submit">{t.calculate}</button>
        </form>

        <section className="result" aria-live="polite">
          {!isSubmitted && (
            <p className="placeholder">{t.placeholder}</p>
          )}

          {result?.type === 'error' && <p className="error-text">{result.message}</p>}

          {result?.type === 'success' && (
            <>
              {(() => {
                const chartYMax = Math.max(
                  1,
                  ...result.chartData.map((point) =>
                    Math.max(point.actual ?? 0, point.expected ?? 0, point.retirement ?? 0),
                  ),
                )

                const occupiedLabelProbePoints: Array<{ age: number; value: number }> = []

                const expectedLabelPosition = chooseLabelPosition(
                  result.chartData,
                  result.expectedMarkerAge,
                  result.expectedMarkerValue,
                  result.xMin,
                  result.xMax,
                  chartYMax,
                  occupiedLabelProbePoints,
                  ['right', 'top', 'left', 'bottom'],
                )

                occupiedLabelProbePoints.push(
                  getLabelProbePoint(
                    result.expectedMarkerAge,
                    result.expectedMarkerValue,
                    expectedLabelPosition,
                    chartYMax,
                  ),
                )

                const actualLabelPosition = result.isActualEarlyFreedom
                  ? chooseLabelPosition(
                    result.chartData,
                    result.actualMarkerAge,
                    result.actualMarkerValue,
                    result.xMin,
                    result.xMax,
                    chartYMax,
                    occupiedLabelProbePoints,
                    ['right', 'top', 'left', 'bottom'],
                  )
                  : 'right'

                const actualLabelDy = result.isActualEarlyFreedom ? 0 : -10

                occupiedLabelProbePoints.push(
                  getLabelProbePoint(
                    result.actualMarkerAge,
                    result.actualMarkerValue,
                    actualLabelPosition,
                    chartYMax,
                  ),
                )

                return (
                  <>
              <h2>
                {formatCurrency(result.monthlySavingRequired)} / {t.monthly}
              </h2>
              <p>
                {t.expectedMonthlySavingLabel}: {formatCurrency(result.monthlySavingRequired)} / {t.monthly}
              </p>
              <p>
                {t.targetFundLabel}: {formatCurrency(result.totalRetirementNeed)}
              </p>
              <p>
                {t.savingWindowLabel}: {formatDuration(result.monthsToRetirement)} ({startSavingAge} to{' '}
                {retirementAge})
              </p>
              <p>
                {t.actualMeetAt} {result.actualMeetAge.toFixed(1)} ({
                  result.actualMeetAge < result.retirementAge
                    ? t.actualMeetLabelEarly
                    : t.actualMeetLabelLate
                })
              </p>
              <p>
                {t.expectedMeetAt} {result.expectedMeetAge.toFixed(1)} ({t.expectedMeetLabel})
              </p>

              <section className="chart-wrap" aria-label={t.chartTitle}>
                <h3>{t.chartTitle}</h3>
                <div className="interactive-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={result.chartData}
                      margin={{ top: 34, right: 6, bottom: 24, left: 32 }}
                    >
                      <CartesianGrid stroke="#dde3f0" strokeDasharray="4 4" />
                      <XAxis
                        type="number"
                        dataKey="age"
                        domain={[result.xMin, result.xMax]}
                        tickFormatter={(value) => String(Math.round(value))}
                        tick={{ fill: '#60708b', fontSize: 12 }}
                        label={{
                          value: t.axisAge,
                          position: 'insideBottom',
                          offset: -8,
                          fill: '#10203b',
                          fontWeight: 600,
                        }}
                      />
                      <YAxis
                        type="number"
                        width={112}
                        tickFormatter={(value) => formatSmartNumber(String(Math.round(value)))}
                        tick={{ fill: '#60708b', fontSize: 12 }}
                        label={{
                          value: t.axisTotalSaving,
                          angle: -90,
                          position: 'insideLeft',
                          dx: -26,
                          fill: '#10203b',
                          fontWeight: 600,
                        }}
                      />

                      <Tooltip
                        formatter={(value, name) => {
                          const numericValue =
                            typeof value === 'number'
                              ? value
                              : Array.isArray(value)
                                ? Number(value[0] ?? 0)
                                : Number(value ?? 0)
                          const lineName =
                            name === 'actual'
                              ? t.actualLine
                              : name === 'expected'
                                ? t.expectedLine
                                : t.retirementLine

                          return [formatCurrency(numericValue), lineName] as [string, string]
                        }}
                        labelFormatter={(label) => `${t.axisAge}: ${Number(label).toFixed(1)}`}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #d3d9e6',
                          padding: '8px 10px',
                          maxWidth: 220,
                        }}
                        itemStyle={{ margin: 0, paddingTop: 2, paddingBottom: 2, fontSize: 12 }}
                        labelStyle={{ marginBottom: 4, fontSize: 12, fontWeight: 600 }}
                      />

                      <ReferenceLine
                        x={result.retirementAge}
                        stroke="#8e5df5"
                        strokeDasharray="6 4"
                        label={{
                          value: `${t.retirementGuideLabel}: ${result.retirementAge}`,
                          position: 'top',
                          dy: -8,
                          fill: '#5535a8',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />

                      <Line
                        type="linear"
                        dataKey="expected"
                        stroke="#0ea56f"
                        strokeWidth={3}
                        strokeDasharray="8 5"
                        dot={false}
                        name="expected"
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                      <Line
                        type="linear"
                        dataKey="retirement"
                        stroke="#d14637"
                        strokeWidth={3}
                        dot={false}
                        name="retirement"
                        isAnimationActive={false}
                        connectNulls={false}
                      />

                      <Line
                        type="linear"
                        dataKey="actual"
                        stroke="#1d66ff"
                        strokeWidth={3}
                        dot={false}
                        name="actual"
                        isAnimationActive={false}
                        connectNulls={false}
                      />

                      <ReferenceDot
                        x={result.actualMarkerAge}
                        y={result.actualMarkerValue}
                        r={5}
                        fill="#1d66ff"
                        stroke="#ffffff"
                        strokeWidth={2}
                        label={{
                          value: result.isActualEarlyFreedom
                            ? t.actualMeetLabelEarly
                            : t.actualMeetLabelLate,
                          position: actualLabelPosition,
                          dy: actualLabelDy,
                          fill: '#10203b',
                          fontSize: 12,
                          fontWeight: 700,
                          style: {
                            paintOrder: 'stroke',
                            stroke: '#f8fbff',
                            strokeWidth: 4,
                            strokeLinejoin: 'round',
                          },
                        }}
                      />

                      <ReferenceDot
                        x={result.expectedMarkerAge}
                        y={result.expectedMarkerValue}
                        r={5}
                        fill="#0ea56f"
                        stroke="#ffffff"
                        strokeWidth={2}
                        label={{
                          value: t.expectedMeetLabel,
                          position: expectedLabelPosition,
                          fill: '#10203b',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="chart-legend" aria-label="chart legend">
                  <span><i className="legend-dot legend-actual" /> {t.actualLine}</span>
                  <span><i className="legend-dot legend-expected" /> {t.expectedLine}</span>
                  <span><i className="legend-dot legend-retirement" /> {t.retirementLine}</span>
                </div>
              </section>
                  </>
                )
              })()}
            </>
          )}
        </section>
      </section>
    </main>
  )
}

export default App
